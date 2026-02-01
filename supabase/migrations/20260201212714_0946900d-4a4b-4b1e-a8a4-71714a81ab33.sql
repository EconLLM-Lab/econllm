-- Create storage bucket for team profile images
INSERT INTO storage.buckets (id, name, public)
VALUES ('team-profile-images', 'team-profile-images', true);

-- Create storage policies for team profile images
CREATE POLICY "Public can view team profile images"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'team-profile-images');

CREATE POLICY "Admins can upload team profile images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'team-profile-images' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update team profile images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'team-profile-images' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete team profile images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'team-profile-images' AND public.has_role(auth.uid(), 'admin'));