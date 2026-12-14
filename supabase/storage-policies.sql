-- Run once in the Supabase SQL Editor.
-- Source files remain private. Each user can access only their own top-level folder.
INSERT INTO storage.buckets (id, name, public)
VALUES ('resume-files', 'resume-files', false)
ON CONFLICT (id) DO UPDATE SET public = false;

CREATE POLICY "Users can read their own resume files"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'resume-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can upload their own resume files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'resume-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can update their own resume files"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'resume-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'resume-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can delete their own resume files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'resume-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
