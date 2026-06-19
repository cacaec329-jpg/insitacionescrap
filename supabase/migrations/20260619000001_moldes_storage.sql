-- Bucket público para fotografías de moldes
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'moldes-imagenes',
  'moldes-imagenes',
  true,
  5242880,
  ARRAY['image/jpeg','image/png','image/webp','image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Política: usuarios autenticados pueden subir fotos
CREATE POLICY "moldes_img_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'moldes-imagenes');

-- Política: acceso público para ver las fotos
CREATE POLICY "moldes_img_select" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'moldes-imagenes');

-- Política: usuarios autenticados pueden actualizar fotos
CREATE POLICY "moldes_img_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'moldes-imagenes');

-- Política: usuarios autenticados pueden borrar fotos
CREATE POLICY "moldes_img_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'moldes-imagenes');
