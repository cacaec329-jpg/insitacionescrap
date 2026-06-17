import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus } from "lucide-react";
import { useState } from "react";
import { stockLevel, levelStyles, levelLabel } from "@/lib/inventory";

export const Route = createFileRoute("/_authenticated/inventario")({
  head: () => ({ meta: [{ title: "Inventario · Inspira Scrap ERP" }] }),
  component: InventarioLayout,
});

function InventarioLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (pathname !== "/inventario") return <Outlet />;
  return <InventarioList />;
}

function InventarioList() {
  const [q, setQ] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["materiales", q],
    queryFn: async () => {
      let query = supabase.from("materiales").select("*").order("nombre");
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
          <h1 className="text-4xl font-display text-mauve">Inventario</h1>
          <p className="text-sm text-muted-foreground">Materiales, stock y semaforización</p>
        </div>
        <Button asChild>
          <Link to="/inventario/nuevo"><Plus className="h-4 w-4 mr-1" /> Nuevo</Link>
        </Button>
      </header>

      <Input placeholder="Buscar material…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : !data?.length ? (
        <div className="paper-card p-10 text-center">
          <p className="text-muted-foreground">Aún no tienes materiales.</p>
          <Button asChild className="mt-4"><Link to="/inventario/nuevo">Agregar el primero</Link></Button>
        </div>
      ) : (
        <div className="paper-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground border-b border-border">
              <tr>
                <th className="p-3">Material</th>
                <th className="p-3 hidden sm:table-cell">Categoría</th>
                <th className="p-3 text-right">Stock</th>
                <th className="p-3 hidden md:table-cell text-right">Costo</th>
                <th className="p-3">Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((m) => {
                const lvl = stockLevel(Number(m.stock), Number(m.stock_minimo), Number(m.stock_critico));
                return (
                  <tr key={m.id} className="border-b border-border/40 last:border-0 hover:bg-muted/50">
                    <td className="p-3">
                      <Link to="/inventario/$id" params={{ id: m.id }} className="font-medium text-mauve hover:underline">
                        {m.nombre}
                      </Link>
                      {m.color && <span className="ml-2 text-xs text-muted-foreground">{m.color}</span>}
                    </td>
                    <td className="p-3 hidden sm:table-cell capitalize">{m.categoria}</td>
                    <td className="p-3 text-right tabular-nums">{Number(m.stock)} {m.unidad}</td>
                    <td className="p-3 hidden md:table-cell text-right tabular-nums">${Number(m.costo_unitario).toFixed(2)}</td>
                    <td className="p-3">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs ${levelStyles[lvl]}`}>
                        <span className="h-2 w-2 rounded-full bg-current opacity-70" />
                        {levelLabel[lvl]}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}