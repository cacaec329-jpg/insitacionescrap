
-- ============ MOLDES ============
CREATE TABLE public.moldes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  categoria TEXT NOT NULL DEFAULT 'Caja',
  largo NUMERIC(10,2) NOT NULL DEFAULT 100,
  ancho NUMERIC(10,2) NOT NULL DEFAULT 80,
  alto NUMERIC(10,2) NOT NULL DEFAULT 50,
  pestanas NUMERIC(10,2) NOT NULL DEFAULT 15,
  material TEXT NOT NULL DEFAULT '',
  observaciones TEXT,
  svg_content TEXT,
  imagen_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX moldes_owner_idx ON public.moldes(owner_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.moldes TO authenticated;
GRANT ALL ON public.moldes TO service_role;
ALTER TABLE public.moldes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own moldes" ON public.moldes FOR ALL TO authenticated
  USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE TRIGGER trg_moldes_updated BEFORE UPDATE ON public.moldes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ PRODUCTOS ============
CREATE TABLE public.productos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  molde_id UUID REFERENCES public.moldes(id) ON DELETE SET NULL,
  materiales JSONB NOT NULL DEFAULT '[]',
  precio NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX productos_owner_idx ON public.productos(owner_id);
CREATE INDEX productos_molde_idx ON public.productos(molde_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.productos TO authenticated;
GRANT ALL ON public.productos TO service_role;
ALTER TABLE public.productos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own productos" ON public.productos FOR ALL TO authenticated
  USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE TRIGGER trg_productos_updated BEFORE UPDATE ON public.productos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
