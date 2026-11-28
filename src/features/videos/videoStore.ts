import { getSupabaseClient } from '../../lib/supabase'

const VIDEO_BUCKET = 'training-videos'
export const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024

const allowedVideoTypes = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-matroska',
])

export async function saveTrainingVideo(userId: string, exercise: string, file: File): Promise<void> {
  if (!allowedVideoTypes.has(file.type)) {
    throw new Error('Choose an MP4, WebM, QuickTime, or Matroska video file.')
  }
  if (file.size > MAX_VIDEO_SIZE_BYTES) {
    throw new Error('Videos must be 100 MB or smaller.')
  }

  const supabase = getSupabaseClient()
  const safeFilename = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100) || 'practice-video'
  const storagePath = `${userId}/${crypto.randomUUID()}-${safeFilename}`

  const { error: uploadError } = await supabase.storage
    .from(VIDEO_BUCKET)
    .upload(storagePath, file, { contentType: file.type, upsert: false })

  if (uploadError) {
    if (uploadError.message.toLowerCase().includes('bucket not found')) {
      throw new Error(`The private '${VIDEO_BUCKET}' bucket is missing. Run supabase/schema.sql in your Supabase project's SQL Editor, then retry.`)
    }
    throw new Error(`Video upload failed: ${uploadError.message}`)
  }

  const { error: metadataError } = await supabase.from('training_videos').insert({
    user_id: userId,
    exercise,
    original_filename: file.name,
    storage_path: storagePath,
    content_type: file.type,
    file_size: file.size,
  })

  if (metadataError) {
    const { error: cleanupError } = await supabase.storage.from(VIDEO_BUCKET).remove([storagePath])
    if (cleanupError) {
      throw new Error(`Video details could not be saved (${metadataError.message}), and the uploaded file could not be removed (${cleanupError.message}).`)
    }
    throw new Error(`Video details could not be saved: ${metadataError.message}`)
  }
}
