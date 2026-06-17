import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Phone, MessageCircle, MapPin } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/clientes")({
  head: () => ({ meta: [{ title: "Clientes · Inspira Scrap ERP" }] }),
  component: ClientesLayout,
});

function ClientesLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // If on a child route, render only the child
  if (pathname !== "/clientes") return <Outlet />;
  return <ClientesList />;
}

function ClientesList() {
  const [q, setQ] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["clientes", q],
    queryFn: async () => {
      let query = supabase.from("clientes").select("*").order("created_at", { ascending: false });
      if (q.trim()) query = query.ilike("nombre", `%${q.trim()}%`);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="space-y-5">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-4xl font-display text-mauve">Clientes</h1>
          <p className="text-sm text-muted-foreground">Gestiona tu cartera y pedidos</p>
        </div>
        <Button asChild>
          <Link to="/clientes/nuevo"><Plus className="h-4 w-4 mr-1" /> Nuevo</Link>
        </Button>
      </header>

      <Input placeholder="Buscar por nombre…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : !data?.length ? (
        <div className="paper-card p-10 text-center">
          <p className="text-muted-foreground">Aún no tienes clientes.</p>
          <Button asChild className="mt-4"><Link to="/clientes/nuevo">Crear el primero</Link></Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((c) => (
            <Link key={c.id} to="/clientes/$id" params={{ id: c.id }} className="paper-card p-5 hover:shadow-soft transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-2xl text-mauve truncate">{c.nombre}</h3>
              </div>
              <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                {c.telefono && <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{c.telefono}</p>}
                {c.whatsapp && <p className="flex items-center gap-1.5"><MessageCircle className="h-3.5 w-3.5" />{c.whatsapp}</p>}
                {c.direccion && <p className="flex items-center gap-1.5 truncate"><MapPin className="h-3.5 w-3.5" />{c.direccion}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}