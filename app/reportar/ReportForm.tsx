'use client'

import { useState, useRef, DragEvent, ChangeEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import imageCompression from 'browser-image-compression'
import type { User } from '@supabase/supabase-js'

interface ImageFile {
  id: string
  file: File
  previewUrl: string
  originalSize: number
  compressedSize: number
}

interface ReportFormProps {
  user: User
}

export default function ReportForm({ user }: ReportFormProps) {
  const router = useRouter()
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Form fields state
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [nationalId, setNationalId] = useState('')
  const [contactPhones, setContactPhones] = useState('')
  const [city, setCity] = useState('')
  const [buildingName, setBuildingName] = useState('')
  const [lastKnownLocation, setLastKnownLocation] = useState('')

  // Images state
  const [images, setImages] = useState<ImageFile[]>([])
  const [compressing, setCompressing] = useState(false)
  const [dragActive, setDragActive] = useState(false)

  // Status state
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [createdPostId, setCreatedPostId] = useState<string | null>(null)

  // Compress and add images
  const processFiles = async (files: FileList | File[]) => {
    setCompressing(true)
    setError(null)

    const currentCount = images.length
    const remainingSlots = 3 - currentCount

    if (remainingSlots <= 0) {
      setError('Solo se permiten hasta 3 imágenes por reporte.')
      setCompressing(false)
      return
    }

    let filesToProcess = Array.from(files)
    if (filesToProcess.length > remainingSlots) {
      setError(`Solo se permiten hasta 3 imágenes por reporte. Se han descartado las imágenes sobrantes.`)
      filesToProcess = filesToProcess.slice(0, remainingSlots)
    }

    const newImages: ImageFile[] = []

    for (let i = 0; i < filesToProcess.length; i++) {
      const file = filesToProcess[i]

      // Validate file type
      if (!file.type.startsWith('image/')) {
        setError('Solo se permiten archivos de imagen.')
        continue
      }

      try {
        const originalSize = file.size

        // Compression configuration as per requirements:
        // - Max dimensions: 800px (width/height threshold)
        // - Max file capacity: 300KB compressed payload (0.29 MB to be safe)
        // - Output format constraint: image/jpeg
        const options = {
          maxSizeMB: 0.29,
          maxWidthOrHeight: 800,
          useWebWorker: true,
          fileType: 'image/jpeg'
        }

        const compressedBlob = await imageCompression(file, options)
        const compressedFile = new File([compressedBlob], `${file.name.split('.')[0] || 'photo'}-${Date.now()}.jpg`, {
          type: 'image/jpeg',
          lastModified: Date.now()
        })

        const previewUrl = URL.createObjectURL(compressedFile)

        newImages.push({
          id: Math.random().toString(36).substring(2, 9),
          file: compressedFile,
          previewUrl,
          originalSize,
          compressedSize: compressedFile.size
        })
      } catch (err) {
        console.error('Error al comprimir la imagen:', err)
        setError('Error al procesar y comprimir una de las imágenes.')
      }
    }

    if (newImages.length > 0) {
      setImages((prev) => [...prev, ...newImages])
    }
    setCompressing(false)
  }

  // Handle file input selection
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(Array.from(e.target.files))
    }
  }

  // Drag and drop events
  const handleDrag = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(Array.from(e.dataTransfer.files))
    }
  }

  // Remove image from state
  const handleRemoveImage = (id: string) => {
    setImages((prev) => {
      const target = prev.find((img) => img.id === id)
      if (target) {
        URL.revokeObjectURL(target.previewUrl)
      }
      return prev.filter((img) => img.id !== id)
    })
  }

  // Handle submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return

    setSubmitting(true)
    setError(null)

    // Validations
    if (!firstName.trim() || !lastName.trim() || !contactPhones.trim() || !city.trim() || !lastKnownLocation.trim()) {
      setError('Por favor, rellene todos los campos requeridos.')
      setSubmitting(false)
      return
    }

    try {
      // 1. Insert post record with is_approved = false
      const { data: postData, error: postError } = await supabase
        .from('missing_posts')
        .insert({
          user_id: user.id,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          national_id: nationalId.trim() || null,
          contact_phones: contactPhones.trim(),
          city: city.trim(),
          building_name: buildingName.trim() || null,
          last_known_location: lastKnownLocation.trim(),
          status: 'missing',
          is_approved: false,
          is_hidden: false
        })
        .select('id')
        .single()

      if (postError) {
        throw new Error(`Error de base de datos: ${postError.message}`)
      }

      const postId = postData.id
      setCreatedPostId(postId)

      // 2. Upload images and insert photo records
      for (const img of images) {
        const fileExt = 'jpg'
        const fileName = `${postId}/${img.id}.${fileExt}`
        const filePath = `posts/${fileName}`

        // Upload compressed file to bucket 'post-photos'
        const { error: uploadError } = await supabase.storage
          .from('post-photos')
          .upload(filePath, img.file, {
            contentType: 'image/jpeg',
            cacheControl: '3600',
            upsert: false
          })

        if (uploadError) {
          console.error(`Error de Storage para ${filePath}:`, uploadError.message)
          // Continue with next images even if one fails
          continue
        }

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('post-photos')
          .getPublicUrl(filePath)

        // Insert into post_photos table
        const { error: photoDbError } = await supabase
          .from('post_photos')
          .insert({
            post_id: postId,
            photo_url: publicUrl
          })

        if (photoDbError) {
          console.error(`Error de BD al insertar url de foto:`, photoDbError.message)
        }
      }

      // Success
      setSuccess(true)
      window.history.pushState(null, '', '/reportar?exito=true')
    } catch (err: any) {
      console.error('Error al enviar el reporte:', err)
      setError(err.message || 'Ocurrió un error inesperado al guardar el reporte.')
    } finally {
      setSubmitting(false)
    }
  }

  // Format bytes for data-saving badge display
  const formatBytes = (bytes: number, decimals = 1) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
  }

  // Render confirmation screen if success
  if (success) {
    return (
      <div className="main-container py-12">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-orange-600/10 rounded-full blur-[100px] pointer-events-none" />

        <div
          className="max-w-2xl mx-auto p-8 sm:p-10 relative z-10 animate-fade-in-up"
          style={{
            background: 'rgba(30, 41, 59, 0.45)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <div className="text-center mb-8">
            <span className="text-5xl block mb-2 filter drop-shadow-[0_0_8px_rgba(249,115,22,0.5)]">
              ⏳
            </span>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Reporte en Revisión
            </h1>
            <p className="mt-2 text-slate-400">
              Tu reporte ha sido enviado y se encuentra en cola de moderación.
            </p>
          </div>

          <div className="space-y-6 text-slate-300 leading-relaxed text-sm sm:text-base border-t border-slate-800 pt-6">
            <p>
              El registro de <strong>{firstName} {lastName}</strong> ha sido guardado exitosamente. Por motivos de seguridad y para evitar información falsa durante la emergencia, todos los reportes son validados por nuestro equipo de moderadores antes de hacerse públicos.
            </p>

            <div className="p-4 bg-orange-950/20 border border-orange-500/30 rounded-lg text-orange-200 text-xs sm:text-sm">
              <strong>Nota Importante:</strong> El proceso de verificación suele tardar unos minutos. Tan pronto como sea aprobado, estará disponible para búsquedas generales y aparecerá en el feed principal.
            </div>

            <div className="form-actions">
              <button
                onClick={() => {
                  // Reset form state
                  setFirstName('')
                  setLastName('')
                  setNationalId('')
                  setContactPhones('')
                  setCity('')
                  setBuildingName('')
                  setLastKnownLocation('')
                  setImages([])
                  setSuccess(false)
                  setCreatedPostId(null)
                  window.history.pushState(null, '', '/reportar')
                }}
                className="flex-1 btn-secondary py-3 text-center rounded-lg font-semibold block cursor-pointer"
              >
                Registrar Otro Reporte
              </button>
              <Link
                href="/"
                className="flex-1 py-3 text-center bg-orange-600 hover:bg-orange-500 text-white rounded-lg font-semibold block transition-colors"
              >
                Volver al Inicio
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="main-container py-12">
      {/* Background visual glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-orange-600/10 rounded-full blur-[100px] pointer-events-none" />

      <div
        className="form-container p-6 sm:p-10 relative z-10 animate-fade-in-up"
        style={{
          background: 'rgba(30, 41, 59, 0.45)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span className="text-orange-500">🆘</span> Reportar Persona Afectada
          </h1>
          <p className="mt-2 text-slate-400 text-sm">
            Proporcione los detalles de la persona desaparecida o afectada. La información ingresada estará oculta de la búsqueda pública hasta ser aprobada.
          </p>
        </div>

        {error && (
          <div className="auth-alert auth-alert-danger">
            <span className="font-bold">Error:</span> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="form-group-grid">
            {/* Nombre */}
            <div>
              <label htmlFor="first_name" className="form-label">
                Nombre <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="first_name"
                required
                placeholder="Ej. Juan"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                disabled={submitting}
                className="form-input"
              />
            </div>

            {/* Apellido */}
            <div>
              <label htmlFor="last_name" className="form-label">
                Apellido <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="last_name"
                required
                placeholder="Ej. Pérez"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                disabled={submitting}
                className="form-input"
              />
            </div>

            {/* Cédula */}
            <div>
              <label htmlFor="national_id" className="form-label">
                Cédula de Identidad (Opcional)
              </label>
              <input
                type="text"
                id="national_id"
                placeholder="Ej. V-12345678"
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                disabled={submitting}
                className="form-input"
              />
            </div>

            {/* Teléfonos de Contacto */}
            <div>
              <label htmlFor="contact_phones" className="form-label">
                Teléfonos de Contacto del Informante <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="contact_phones"
                required
                placeholder="Ej. +58 412 1234567, +58 212 9998877"
                value={contactPhones}
                onChange={(e) => setContactPhones(e.target.value)}
                disabled={submitting}
                className="form-input"
              />
            </div>

            {/* Ciudad */}
            <div>
              <label htmlFor="city" className="form-label">
                Ciudad <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="city"
                required
                placeholder="Ej. Caracas"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                disabled={submitting}
                className="form-input"
              />
            </div>

            {/* Nombre Edificio/Residencia */}
            <div>
              <label htmlFor="building_name" className="form-label">
                Edificio / Urbanización (Opcional)
              </label>
              <input
                type="text"
                id="building_name"
                placeholder="Ej. Res. Los Ruices, Apto 4B"
                value={buildingName}
                onChange={(e) => setBuildingName(e.target.value)}
                disabled={submitting}
                className="form-input"
              />
            </div>

            {/* Última Ubicación Conocida */}
            <div className="form-group-col-span-2">
              <label htmlFor="last_known_location" className="form-label">
                Última Ubicación Conocida y Detalles Adicionales <span className="text-red-500">*</span>
              </label>
              <textarea
                id="last_known_location"
                required
                placeholder="Describa brevemente dónde fue vista por última vez, vestimenta, estado de salud conocido, etc."
                value={lastKnownLocation}
                onChange={(e) => setLastKnownLocation(e.target.value)}
                disabled={submitting}
                className="form-textarea"
                rows={3}
              />
            </div>

            {/* File Upload Dropzone */}
            <div className="form-group-col-span-2">
              <label className="form-label">
                Fotos de la Persona (Máximo 3 recomendadas)
              </label>
              <div
                className={`dropzone-container ${dragActive ? 'drag-active' : ''}`}
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <span className="dropzone-icon">📸</span>
                <p className="dropzone-text">
                  Arrastre imágenes aquí o haga clic para buscar
                </p>
                <p className="dropzone-hint">
                  Las fotos se optimizan y comprimen localmente antes de subirse para ahorrar sus datos móviles.
                </p>
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  multiple
                  accept="image/*"
                  onChange={handleFileChange}
                  disabled={submitting}
                />
              </div>

              {compressing && (
                <div className="text-center py-4 text-orange-400 text-sm flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-orange-500" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Optimizando y comprimiendo imágenes localmente...
                </div>
              )}

              {images.length > 0 && (
                <div className="preview-gallery">
                  {images.map((img) => {
                    const saved = img.originalSize - img.compressedSize
                    const savedPercent = Math.max(0, Math.round((saved / img.originalSize) * 100))
                    return (
                      <div key={img.id} className="preview-item group">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.previewUrl}
                          alt="Previsualización"
                          className="preview-img"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(img.id)}
                          className="preview-delete-btn"
                          aria-label="Eliminar imagen"
                        >
                          ✕
                        </button>
                        {/* Info badge showing cellular data saved! */}
                        <div className="absolute bottom-0 left-0 right-0 bg-slate-950/80 px-1 py-0.5 text-[9px] text-center text-orange-300">
                          {formatBytes(img.compressedSize)} (-{savedPercent}%)
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Submit Action */}
          <div className="form-actions">
            <Link
              href="/"
              className="flex-1 btn-secondary py-3.5 text-center rounded-lg font-semibold block transition-colors"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="flex-1 py-3.5 bg-orange-600 hover:bg-orange-500 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Enviando Reporte...
                </>
              ) : (
                'Enviar Reporte para Moderación'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
