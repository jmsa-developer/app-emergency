'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/utils/supabase/client'

interface PostPhoto {
  photo_url: string
}

interface MissingPost {
  id: string
  first_name: string
  last_name: string
  national_id: string | null
  contact_phones: string
  city: string
  building_name: string | null
  last_known_location: string
  created_at: string
  post_photos: PostPhoto[]
}

export default function ModerationDashboard() {
  const { user, role, loading: authLoading } = useAuth()
  const supabase = createClient()

  const [posts, setPosts] = useState<MissingPost[]>([])
  const [loadingPosts, setLoadingPosts] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionInProgress, setActionInProgress] = useState<string | null>(null)

  // Fetch pending reports
  useEffect(() => {
    if (authLoading) return
    if (role !== 'moderator' && role !== 'admin') return

    async function fetchPendingPosts() {
      setLoadingPosts(true)
      setError(null)
      try {
        const { data, error: fetchError } = await supabase
          .from('missing_posts')
          .select('*, post_photos(photo_url)')
          .eq('is_approved', false)
          .eq('is_hidden', false)
          .is('deleted_at', null)
          .order('created_at', { ascending: false })

        if (fetchError) {
          throw new Error(fetchError.message)
        }

        setPosts(data as MissingPost[] || [])
      } catch (err: any) {
        console.error('Error al cargar reportes pendientes:', err)
        setError('No se pudieron cargar los reportes pendientes de moderación.')
      } finally {
        setLoadingPosts(false)
      }
    }

    fetchPendingPosts()
  }, [authLoading, role, supabase])

  // Handle Approve Action
  const handleApprove = async (postId: string) => {
    setActionInProgress(postId)
    setError(null)
    try {
      const { error: updateError } = await supabase
        .from('missing_posts')
        .update({ is_approved: true })
        .eq('id', postId)

      if (updateError) {
        throw new Error(updateError.message)
      }

      // Remove from list
      setPosts((prev) => prev.filter((p) => p.id !== postId))
    } catch (err: any) {
      console.error('Error al aprobar reporte:', err)
      setError(`Error al aprobar el reporte: ${err.message}`)
    } finally {
      setActionInProgress(null)
    }
  }

  // Handle Reject/Hide Action
  const handleReject = async (postId: string) => {
    setActionInProgress(postId)
    setError(null)
    try {
      // Rejection updates is_hidden = true according to specifications
      const { error: updateError } = await supabase
        .from('missing_posts')
        .update({ is_hidden: true })
        .eq('id', postId)

      if (updateError) {
        throw new Error(updateError.message)
      }

      // Remove from list
      setPosts((prev) => prev.filter((p) => p.id !== postId))
    } catch (err: any) {
      console.error('Error al rechazar reporte:', err)
      setError(`Error al rechazar el reporte: ${err.message}`)
    } finally {
      setActionInProgress(null)
    }
  }

  // If loading auth state, display skeleton
  if (authLoading) {
    return (
      <div className="main-container py-12">
        <div className="max-w-6xl mx-auto px-4">
          <div className="h-8 w-48 skeleton mb-4" />
          <div className="h-4 w-72 skeleton mb-8" />
          <div className="moderation-grid">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="moderation-card" style={{ height: '320px' }}>
                <div className="h-6 w-1/2 skeleton mb-4" />
                <div className="h-4 w-3/4 skeleton mb-2" />
                <div className="h-4 w-2/3 skeleton mb-2" />
                <div className="h-20 w-full skeleton mb-4" />
                <div className="mt-auto flex gap-4">
                  <div className="h-10 flex-1 skeleton" />
                  <div className="h-10 flex-1 skeleton" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // If user is not authorized, render Access Denied
  if (role !== 'moderator' && role !== 'admin') {
    return (
      <div className="main-container py-12 flex items-center justify-center min-h-[70vh]">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-red-600/10 rounded-full blur-[100px] pointer-events-none" />

        <div 
          className="max-w-md w-full p-8 text-center relative z-10 animate-fade-in-up"
          style={{
            background: 'rgba(30, 41, 59, 0.45)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <span className="text-5xl block mb-2 filter drop-shadow-[0_0_8px_rgba(220,38,38,0.5)]">
            🛡️
          </span>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            Acceso Restringido
          </h1>
          <p className="mt-4 text-slate-400 text-sm leading-relaxed">
            Esta sección es exclusiva para personal de moderación y administración. Tu cuenta actual no cuenta con los privilegios requeridos.
          </p>
          <div className="mt-8">
            <Link
              href="/"
              className="btn-secondary py-3 px-6 rounded-lg font-semibold inline-block"
            >
              Volver al Inicio
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="main-container py-12">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
              🛡️ Panel de Moderación
            </h1>
            <p className="mt-2 text-slate-400 text-sm">
              Revise y apruebe los reportes de personas afectadas o desaparecidas antes de que se muestren en la búsqueda pública.
            </p>
          </div>
          <div className="flex gap-2">
            <div className="px-3 py-1.5 bg-slate-800 rounded-md text-xs font-semibold text-slate-300 border border-slate-700 flex items-center gap-1.5">
              <span>Rol:</span>
              <span className="text-orange-400 capitalize">{role}</span>
            </div>
            <div className="px-3 py-1.5 bg-slate-800 rounded-md text-xs font-semibold text-slate-300 border border-slate-700 flex items-center gap-1.5">
              <span>Pendientes:</span>
              <span className="text-orange-400">{posts.length}</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="auth-alert auth-alert-danger mb-6">
            <span className="font-bold">Error:</span> {error}
          </div>
        )}

        {/* Content list */}
        {loadingPosts ? (
          <div className="moderation-grid">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="moderation-card" style={{ height: '320px' }}>
                <div className="h-6 w-1/2 skeleton mb-4" />
                <div className="h-4 w-3/4 skeleton mb-2" />
                <div className="h-4 w-2/3 skeleton mb-2" />
                <div className="h-20 w-full skeleton mb-4" />
                <div className="mt-auto flex gap-4">
                  <div className="h-10 flex-1 skeleton" />
                  <div className="h-10 flex-1 skeleton" />
                </div>
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon">✅</span>
            <h3 className="text-lg font-semibold text-white">No hay reportes pendientes</h3>
            <p className="text-sm max-w-md">
              Todos los reportes de personas desaparecidas han sido moderados. Buen trabajo.
            </p>
          </div>
        ) : (
          <div className="moderation-grid">
            {posts.map((post) => (
              <div key={post.id} className="moderation-card">
                <div className="moderation-card-header">
                  <div>
                    <h2 className="moderation-person-name">
                      {post.first_name} {post.last_name}
                    </h2>
                    <span className="text-[10px] text-slate-400 font-mono">ID: {post.id}</span>
                  </div>
                  <span className="badge-status badge-status-missing">
                    Pendiente
                  </span>
                </div>

                <div className="moderation-meta-grid">
                  <div className="moderation-meta-item">
                    <span className="moderation-meta-label">Cédula</span>
                    <span className="moderation-meta-value">
                      {post.national_id || 'No especificada'}
                    </span>
                  </div>
                  <div className="moderation-meta-item">
                    <span className="moderation-meta-label">Ciudad</span>
                    <span className="moderation-meta-value">{post.city}</span>
                  </div>
                  <div className="moderation-meta-item">
                    <span className="moderation-meta-label">Ubicación / Edificio</span>
                    <span className="moderation-meta-value">
                      {post.building_name || 'No especificado'}
                    </span>
                  </div>
                  <div className="moderation-meta-item">
                    <span className="moderation-meta-label">Fecha Reporte</span>
                    <span className="moderation-meta-value">
                      {new Date(post.created_at).toLocaleString('es-VE', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  <div className="moderation-meta-item form-group-col-span-2">
                    <span className="moderation-meta-label">Teléfonos del Informante</span>
                    <span className="moderation-meta-value text-orange-200">
                      {post.contact_phones}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-3">
                  <span className="moderation-meta-label">Detalles / Última Ubicación</span>
                  <p className="text-slate-300 text-sm mt-1 bg-slate-950/30 p-2.5 rounded-md border border-slate-800/50 min-h-[60px] whitespace-pre-line">
                    {post.last_known_location}
                  </p>
                </div>

                {/* Photos associated with the post */}
                {post.post_photos && post.post_photos.length > 0 ? (
                  <div className="border-t border-slate-800 pt-3">
                    <span className="moderation-meta-label">Fotos Adjuntas ({post.post_photos.length})</span>
                    <div className="moderation-card-photos mt-1">
                      {post.post_photos.map((photo, index) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={index}
                          src={photo.photo_url}
                          alt={`Foto de ${post.first_name} ${index + 1}`}
                          className="moderation-card-photo"
                          onClick={() => window.open(photo.photo_url, '_blank')}
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="border-t border-slate-800 pt-3 text-xs text-slate-500 italic">
                    Sin fotos adjuntas
                  </div>
                )}

                {/* Actions */}
                <div className="moderation-actions">
                  <button
                    onClick={() => handleReject(post.id)}
                    disabled={actionInProgress !== null}
                    className="btn-reject"
                    title="Rechazar y ocultar este reporte de la base de datos pública"
                  >
                    {actionInProgress === post.id ? (
                      'Procesando...'
                    ) : (
                      <>
                        <span>❌</span> Rechazar / Ocultar
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handleApprove(post.id)}
                    disabled={actionInProgress !== null}
                    className="btn-approve"
                    title="Aprobar reporte y hacerlo visible al público"
                  >
                    {actionInProgress === post.id ? (
                      'Procesando...'
                    ) : (
                      <>
                        <span>✓</span> Aprobar Reporte
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
