-- ============================================================
-- MIGRATION: 20260626000001_initial_schema
-- App: Alerta Sismo Venezuela - Registro de Afectados
-- ============================================================

-- ============================================================
-- SECTION 1: ENUM TYPES
-- ============================================================

CREATE TYPE user_role AS ENUM ('user', 'moderator', 'admin');
CREATE TYPE post_status AS ENUM ('missing', 'found', 'closed');
CREATE TYPE health_status AS ENUM ('good', 'injured', 'deceased');


-- ============================================================
-- SECTION 2: TABLES
-- ============================================================

-- ── users ────────────────────────────────────────────────────
-- Profile table synchronized with auth.users on each signup.
-- Acts as the authoritative source for role management.
CREATE TABLE public.users (
    id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email       TEXT UNIQUE NOT NULL,
    role        user_role   NOT NULL DEFAULT 'user',
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE public.users IS 'Public profile linked to auth.users. Stores role and email.';
COMMENT ON COLUMN public.users.role IS 'Access level: user (default), moderator, admin.';


-- ── missing_posts ─────────────────────────────────────────────
-- Main registry of missing or affected persons.
CREATE TABLE public.missing_posts (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id              UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    first_name           VARCHAR(100) NOT NULL,
    last_name            VARCHAR(100) NOT NULL,
    national_id          VARCHAR(20)  NULL,           -- Cédula de Identidad venezolana
    contact_phones       TEXT         NOT NULL,        -- One or multiple phones (free text)
    city                 VARCHAR(100) NOT NULL,
    building_name        VARCHAR(150) NULL,
    last_known_location  TEXT         NOT NULL,
    status               post_status  NOT NULL DEFAULT 'missing',
    is_approved          BOOLEAN      NOT NULL DEFAULT false,
    is_hidden            BOOLEAN      NOT NULL DEFAULT false,
    deleted_at           TIMESTAMP WITH TIME ZONE NULL,  -- Soft-delete anchor
    created_at           TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE public.missing_posts IS 'Registry of missing/affected persons reported after the earthquake.';
COMMENT ON COLUMN public.missing_posts.national_id IS 'Venezuelan Cédula de Identidad (optional).';
COMMENT ON COLUMN public.missing_posts.contact_phones IS 'One or multiple contact phone numbers as free text.';
COMMENT ON COLUMN public.missing_posts.is_approved IS 'Moderator approval flag — only approved posts are public.';
COMMENT ON COLUMN public.missing_posts.is_hidden IS 'Admin override to hide a post without deleting it.';
COMMENT ON COLUMN public.missing_posts.deleted_at IS 'Soft-delete timestamp. NULL = active record.';


-- ── post_photos ───────────────────────────────────────────────
-- Tracks photos uploaded to Supabase Storage for each post.
CREATE TABLE public.post_photos (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id     UUID NOT NULL REFERENCES public.missing_posts(id) ON DELETE CASCADE,
    photo_url   TEXT NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE public.post_photos IS 'Photos associated with a missing_post, stored in Supabase Storage.';


-- ── closure_details ───────────────────────────────────────────
-- Filled only when a post is resolved (status = found or closed).
CREATE TABLE public.closure_details (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id                     UUID UNIQUE NOT NULL REFERENCES public.missing_posts(id) ON DELETE CASCADE,
    health_status               health_status NOT NULL,
    description                 TEXT         NOT NULL,
    is_transferred_to_hospital  BOOLEAN      NOT NULL DEFAULT false,
    hospital_name               VARCHAR(255) NULL,
    created_at                  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE public.closure_details IS 'Resolution data captured when a missing post is closed or person is found.';
COMMENT ON COLUMN public.closure_details.post_id IS 'One-to-one with missing_posts (UNIQUE constraint).';


-- ============================================================
-- SECTION 3: PERFORMANCE INDEXES
-- ============================================================

-- Partial index: only indexes active, approved, visible posts.
-- Dramatically reduces index size and speeds up the public search query.
CREATE INDEX idx_missing_posts_search_lookup
    ON public.missing_posts (national_id, first_name, last_name, city, building_name)
    WHERE deleted_at IS NULL
      AND is_approved = true
      AND is_hidden   = false;

-- Supporting index for moderator/admin filtered queries by status
CREATE INDEX idx_missing_posts_status
    ON public.missing_posts (status, created_at DESC)
    WHERE deleted_at IS NULL;

-- Index for ownership lookups (user's own posts dashboard)
CREATE INDEX idx_missing_posts_user_id
    ON public.missing_posts (user_id, created_at DESC);


-- ============================================================
-- SECTION 4: AUTOMATED TRIGGERS
-- ============================================================

-- Automatically creates a public.users row when a new auth user signs up.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, role)
  VALUES (NEW.id, NEW.email, 'user')
  ON CONFLICT (id) DO NOTHING;  -- Idempotent: safe if called multiple times
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();


-- ============================================================
-- SECTION 5: ROW LEVEL SECURITY (RLS)
-- ============================================================

-- ── 5.1 users table ──────────────────────────────────────────
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Public: anyone can read any user profile
CREATE POLICY "users_select_public"
  ON public.users
  FOR SELECT
  USING (true);

-- Authenticated: a user can update only their own profile
CREATE POLICY "users_update_self"
  ON public.users
  FOR UPDATE
  USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid() AND u.role = 'admin'
    )
  )
  WITH CHECK (
    id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid() AND u.role = 'admin'
    )
  );


-- ── 5.2 missing_posts table ───────────────────────────────────
ALTER TABLE public.missing_posts ENABLE ROW LEVEL SECURITY;

-- SELECT: Public sees only approved, visible, non-deleted posts.
--         Moderators and admins see everything (including pending/hidden).
CREATE POLICY "missing_posts_select_public"
  ON public.missing_posts
  FOR SELECT
  USING (
    -- Unrestricted access for moderators and admins
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND u.role IN ('moderator', 'admin')
    )
    OR
    -- Public access: approved, visible, and not soft-deleted
    (
      is_approved = true
      AND is_hidden   = false
      AND deleted_at  IS NULL
    )
  );

-- INSERT: Any authenticated user with a confirmed email can create a post.
CREATE POLICY "missing_posts_insert_authenticated"
  ON public.missing_posts
  FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND auth.jwt() ->> 'email_confirmed_at' IS NOT NULL
    AND user_id = auth.uid()
  );

-- UPDATE: Post owner, moderator, or admin can modify a post.
CREATE POLICY "missing_posts_update_owner_or_staff"
  ON public.missing_posts
  FOR UPDATE
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND u.role IN ('moderator', 'admin')
    )
  )
  WITH CHECK (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND u.role IN ('moderator', 'admin')
    )
  );

-- DELETE: Only soft-delete via UPDATE is allowed through policies.
--         Hard DELETE is restricted to admins only.
CREATE POLICY "missing_posts_delete_admin_only"
  ON public.missing_posts
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid() AND u.role = 'admin'
    )
  );


-- ── 5.3 post_photos table ─────────────────────────────────────
ALTER TABLE public.post_photos ENABLE ROW LEVEL SECURITY;

-- Photos inherit visibility from their parent post
CREATE POLICY "post_photos_select_via_post"
  ON public.post_photos
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.missing_posts p
      WHERE p.id = post_id
        AND (
          -- Staff sees all
          EXISTS (
            SELECT 1 FROM public.users u
            WHERE u.id = auth.uid()
              AND u.role IN ('moderator', 'admin')
          )
          -- Public sees only approved/visible posts
          OR (p.is_approved = true AND p.is_hidden = false AND p.deleted_at IS NULL)
        )
    )
  );

-- INSERT: Owner of the parent post can add photos
CREATE POLICY "post_photos_insert_owner"
  ON public.post_photos
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.missing_posts p
      WHERE p.id = post_id AND p.user_id = auth.uid()
    )
  );

-- DELETE: Owner or admin can delete photos
CREATE POLICY "post_photos_delete_owner_or_admin"
  ON public.post_photos
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.missing_posts p
      WHERE p.id = post_id AND p.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid() AND u.role = 'admin'
    )
  );


-- ── 5.4 closure_details table ─────────────────────────────────
ALTER TABLE public.closure_details ENABLE ROW LEVEL SECURITY;

-- SELECT: Same visibility as parent post
CREATE POLICY "closure_details_select_via_post"
  ON public.closure_details
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.missing_posts p
      WHERE p.id = post_id
        AND (
          EXISTS (
            SELECT 1 FROM public.users u
            WHERE u.id = auth.uid()
              AND u.role IN ('moderator', 'admin')
          )
          OR (p.is_approved = true AND p.is_hidden = false AND p.deleted_at IS NULL)
        )
    )
  );

-- INSERT/UPDATE: Post owner or staff
CREATE POLICY "closure_details_write_owner_or_staff"
  ON public.closure_details
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.missing_posts p
      WHERE p.id = post_id
        AND (
          p.user_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.users u
            WHERE u.id = auth.uid()
              AND u.role IN ('moderator', 'admin')
          )
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.missing_posts p
      WHERE p.id = post_id
        AND (
          p.user_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.users u
            WHERE u.id = auth.uid()
              AND u.role IN ('moderator', 'admin')
          )
        )
    )
  );
