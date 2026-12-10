import { supabase } from './supabase'

/**
 * Uploads an image file to a public Supabase Storage bucket under the user's folder
 * so Storage RLS policies (`(storage.foldername(name))[1] = auth.uid()::text`) pass.
 */
export async function uploadMediaFile({ bucket, userId, file, folder = '' }) {
  if (!file) throw new Error('No file selected.')
  if (!userId) throw new Error('You must be signed in to upload files.')

  const maxBytes = 5 * 1024 * 1024 // 5MB
  if (file.size > maxBytes) {
    throw new Error('File size must be 5 MB or less.')
  }

  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '')
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const pathParts = [userId, folder, uniqueName].filter(Boolean)
  const filePath = pathParts.join('/')

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    })

  if (uploadError) throw uploadError

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath)
  return data.publicUrl
}
