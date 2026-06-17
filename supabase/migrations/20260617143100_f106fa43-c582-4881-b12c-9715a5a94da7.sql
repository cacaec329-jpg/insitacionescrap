
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('admin','user');
CREATE TYPE public.material_categoria AS ENUM (
  'cartulina','papel','vinilo','cinta','flor','chocolate','peluche','globo','decoracion','accesorio','otro'
);
CREATE TYPE public.movimiento_tipo AS ENUM ('entrada','salida','ajuste');

-- ============ UTIL: updated_at ============
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile read"  ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "own profile write" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "own profile insert"ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  RETURN NEW;
END $$;

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- Trigger for new user
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ CLIENTES ============
CREATE TABLE public.clientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  telefono TEXT,
  whatsapp TEXT,
  email TEXT,
  direccion TEXT,
  ciudad TEXT,
  observaciones TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX clientes_owner_idx ON public.clientes(owner_id);
CREATE INDEX clientes_nombre_idx ON public.clientes USING gin (to_tsvector('spanish', nombre));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clientes TO authenticated;
GRANT ALL ON public.clientes TO service_role;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own clientes" ON public.clientes FOR ALL TO authenticated
  USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE TRIGGER trg_clientes_updated BEFORE UPDATE ON public.clientes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ MATERIALES ============
CREATE TABLE public.materiales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  categoria public.material_categoria NOT NULL DEFAULT 'otro',
  sku TEXT,
  unidad TEXT NOT NULL DEFAULT 'unidad',
  color TEXT,
  ubicacion TEXT,
  stock NUMERIC(12,3) NOT NULL DEFAULT 0,
  stock_minimo NUMERIC(12,3) NOT NULL DEFAULT 0,
  stock_critico NUMERIC(12,3) NOT NULL DEFAULT 0,
  costo_unitario NUMERIC(12,2) NOT NULL DEFAULT 0,
  notas TEXT,
  imagen_url TEXT,
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX materiales_owner_idx ON public.materiales(owner_id);
CREATE INDEX materiales_categoria_idx ON public.materiales(categoria);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.materiales TO authenticated;
GRANT ALL ON public.materiales TO service_role;
ALTER TABLE public.materiales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own materiales" ON public.materiales FOR ALL TO authenticated
  USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE TRIGGER trg_materiales_updated BEFORE UPDATE ON public.materiales FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ MOVIMIENTOS DE INVENTARIO ============
CREATE TABLE public.movimientos_inventario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  material_id UUID NOT NULL REFERENCES public.materiales(id) ON DELETE CASCADE,
  tipo public.movimiento_tipo NOT NULL,
  cantidad NUMERIC(12,3) NOT NULL CHECK (cantidad > 0),
  costo_unitario NUMERIC(12,2),
  motivo TEXT,
  referencia TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX mov_owner_idx ON public.movimientos_inventario(owner_id);
CREATE INDEX mov_material_idx ON public.movimientos_inventario(material_id);
CREATE INDEX mov_created_idx ON public.movimientos_inventario(created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.movimientos_inventario TO authenticated;
GRANT ALL ON public.movimientos_inventario TO service_role;
ALTER TABLE public.movimientos_inventario ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own movimientos" ON public.movimientos_inventario FOR ALL TO authenticated
  USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

-- Trigger: apply movimiento -> update stock
CREATE OR REPLACE FUNCTION public.apply_movimiento()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
DECLARE delta NUMERIC(12,3);
BEGIN
  IF NEW.tipo = 'entrada' THEN delta := NEW.cantidad;
  ELSIF NEW.tipo = 'salida' THEN delta := -NEW.cantidad;
  ELSE delta := NEW.cantidad; -- ajuste: cantidad puede ser firmada via motivo; tratamos como fijar diferencia positiva
  END IF;
  IF NEW.tipo = 'ajuste' THEN
    UPDATE public.materiales SET stock = NEW.cantidad WHERE id = NEW.material_id AND owner_id = NEW.owner_id;
  ELSE
    UPDATE public.materiales SET stock = stock + delta WHERE id = NEW.material_id AND owner_id = NEW.owner_id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_apply_movimiento AFTER INSERT ON public.movimientos_inventario
FOR EACH ROW EXECUTE FUNCTION public.apply_movimiento();
