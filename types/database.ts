/**
 * TypeScript Database Types
 * Auto-aligned with: supabase/migrations/20260626000001_initial_schema.sql
 *
 * Usage in components:
 *   import type { Database } from '@/types/database'
 *   import type { MissingPost, User } from '@/types/database'
 */

// ─── Enum Types ───────────────────────────────────────────────────────────────

export type UserRole = 'user' | 'moderator' | 'admin'
export type PostStatus = 'missing' | 'found' | 'closed'
export type HealthStatus = 'good' | 'injured' | 'deceased'

// ─── Row Types (what you GET from Supabase) ────────────────────────────────────

export type UserRow = {
  id: string            // UUID
  email: string
  role: UserRole
  created_at: string    // ISO 8601
}

export type MissingPostRow = {
  id: string            // UUID
  user_id: string       // UUID → users.id
  first_name: string
  last_name: string
  national_id: string | null     // Cédula de Identidad
  contact_phones: string
  city: string
  building_name: string | null
  last_known_location: string
  status: PostStatus
  is_approved: boolean
  is_hidden: boolean
  deleted_at: string | null      // Soft delete
  created_at: string
}

export type PostPhotoRow = {
  id: string            // UUID
  post_id: string       // UUID → missing_posts.id
  photo_url: string
  created_at: string
}

export type ClosureDetailRow = {
  id: string            // UUID
  post_id: string       // UUID → missing_posts.id (UNIQUE)
  health_status: HealthStatus
  description: string
  is_transferred_to_hospital: boolean
  hospital_name: string | null
  created_at: string
}

// ─── Insert Types (what you SEND to Supabase) ─────────────────────────────────

export type InsertMissingPost = Omit<
  MissingPostRow,
  'id' | 'is_approved' | 'is_hidden' | 'deleted_at' | 'created_at'
> & Partial<
  Pick<
    MissingPostRow,
    'id' | 'is_approved' | 'is_hidden' | 'deleted_at' | 'created_at'
  >
>

export type InsertPostPhoto = Omit<PostPhotoRow, 'id' | 'created_at'> & Partial<
  Pick<
    PostPhotoRow,
    'id' | 'created_at'
  >
>

export type InsertClosureDetail = Omit<ClosureDetailRow, 'id' | 'created_at'> & Partial<
  Pick<
    ClosureDetailRow,
    'id' | 'created_at'
  >
>

// ─── Update Types ─────────────────────────────────────────────────────────────

export type UpdateMissingPost = Partial<
  Pick<
    MissingPostRow,
    | 'first_name'
    | 'last_name'
    | 'national_id'
    | 'contact_phones'
    | 'city'
    | 'building_name'
    | 'last_known_location'
    | 'status'
    | 'is_approved'
    | 'is_hidden'
    | 'deleted_at'
  >
>

export type UpdateUser = Partial<Pick<UserRow, 'role'>>

// ─── Joined / Enriched Types ──────────────────────────────────────────────────

/** A post with its photos and optional closure details — used in detail views */
export type MissingPostFull = MissingPostRow & {
  post_photos: PostPhotoRow[]
  closure_details: ClosureDetailRow | null
  users: Pick<UserRow, 'email' | 'role'>
}

/** Lightweight list item for search results */
export type MissingPostSummary = Pick<
  MissingPostRow,
  | 'id'
  | 'first_name'
  | 'last_name'
  | 'national_id'
  | 'city'
  | 'building_name'
  | 'status'
  | 'created_at'
> & {
  photo_url: string | null   // First photo, if any
}

// ─── Database Schema Type (for createClient<Database>()) ──────────────────────

export type Database = {
  public: {
    Tables: {
      users: {
        Row: UserRow
        Insert: Omit<UserRow, 'created_at'> & Partial<Pick<UserRow, 'created_at'>>
        Update: UpdateUser
        Relationships: []
      }
      missing_posts: {
        Row: MissingPostRow
        Insert: InsertMissingPost
        Update: UpdateMissingPost
        Relationships: [
          {
            foreignKeyName: "missing_posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      post_photos: {
        Row: PostPhotoRow
        Insert: InsertPostPhoto
        Update: Partial<Pick<PostPhotoRow, 'photo_url'>>
        Relationships: [
          {
            foreignKeyName: "post_photos_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "missing_posts"
            referencedColumns: ["id"]
          }
        ]
      }
      closure_details: {
        Row: ClosureDetailRow
        Insert: InsertClosureDetail
        Update: Partial<Omit<ClosureDetailRow, 'id' | 'post_id' | 'created_at'>>
        Relationships: [
          {
            foreignKeyName: "closure_details_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "missing_posts"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      user_role: UserRole
      post_status: PostStatus
      health_status: HealthStatus
    }
  }
}
