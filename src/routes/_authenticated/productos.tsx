import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Trash2, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { ProductoMaterial } from "@/lib/storage";

export const Route = createFileRoute("/_authenticated/productos")({
  head: () => ({ meta: [{ title: "Productos · Inspira Scrap ERP" }] }),
  component: ProductosLayout,
});

function ProductosLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (pathname !== "/productos") return <Outlet />;
  return <ProductosList />;
}

function ProductosList() {
  const [q, setQ] = useState("");
  const qc = useQueryClient();

  const { data: materiales = [] } = useQuery({
    queryKey: ["materiales-all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("materiales").select("id, nombre, costo_unitario, unidad");
      if (error) throw error;
      return data || [];
    },
  });

  const { data: moldes = [] } = useQuery({
    queryKey: ["moldes-all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("moldes").select("id, nombre");
      if (error) throw error;
      return data || [];
    },
  });

  const { data: productos = [], isLoading } = useQuery({
    queryKey: ["productos", q],
    queryFn: async () => {
      let query = supabase.from("productos").select("*").order("created_at", { ascending: false });
      if (q.trim()) query = query.ilike("nombre", `%${q.trim()}%`);
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });

  const deleteProducto = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("productos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Producto eliminado");
      qc.invalidateQueries({ queryKey: ["productos"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const calcularCosto = (materialesJson: unknown) => {
    const mats = (materialesJson as ProductoMaterial[]) || [];
    return mats.reduce((total, pMat) => {
      const mat = materiales.find((m) => m.id === pMat.material_id);
      if (!mat) return total;
      return total + pMat.cantidad * Number(mat.costo_unitario || 0);
    }, 0);
  };

  return (
    <div className="space-y-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-4xl font-display text-mauve">Productos</h1>
          <p className="text-sm text-muted-foreground">Catálogo de productos, costeo de fabricación y ganancias</p>
        </div>
        <Button asChild>
          <Link to="/productos/nuevo"><Plus className="h-4 w-4 mr-1" /> Nuevo Producto</Link>
        </Button>
      </header>

      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar producto…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando catálogo…</p>
      ) : productos.length === 0 ? (
        <div className="paper-card p-10 text-center">
          <ShoppingBag className="h-12 w-12 mx-auto text-mauve/40 mb-3" />
          <p className="text-muted-foreground">Aún no tienes productos en el catálogo.</p>
          <Button asChild className="mt-4"><Link to="/productos/nuevo">Crear el primer producto</Link></Button>
        </div>
      ) : (
        <div className="paper-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground border-b border-border">
              <tr>
                <th className="p-3">Producto</th>
                <th className="p-3">Molde Asociado</th>
                <th className="p-3 text-right">Costo Materiales</th>
                <th className="p-3 text-right">Precio de Venta</th>
                <th className="p-3 text-right">Ganancia</th>
                <th className="p-3 text-right">Margen</th>
                <th className="p-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {productos.map((p) => {
                const associatedMold = moldes.find((m) => m.id === p.molde_id);
                const cost = calcularCosto(p.materiales);
                const price = Number(p.precio || 0);
                const profit = price - cost;
                const margin = price > 0 ? (profit / price) * 100 : 0;

                return (
                  <tr key={p.id} className="border-b border-border/40 last:border-0 hover:bg-muted/50">
                    <td className="p-3">
                      <Link to="/productos/$id" params={{ id: p.id }} className="font-semibold text-mauve hover:underline">
                        {p.nombre}
                      </Link>
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {associatedMold ? (
                        <Link to="/moldes/$id" params={{ id: associatedMold.id }} className="hover:underline text-xs bg-sidebar-primary/20 text-mauve px-2 py-0.5 rounded-full font-medium">
                          {associatedMold.nombre}
                        </Link>
                      ) : (
                        <span className="text-xs text-muted-foreground/60 italic">Ninguno</span>
                      )}
                    </td>
                    <td className="p-3 text-right tabular-nums font-mono text-xs text-slate-600">${cost.toFixed(2)}</td>
                    <td className="p-3 text-right tabular-nums font-mono font-medium">${price.toFixed(2)}</td>
                    <td className="p-3 text-right tabular-nums font-mono font-semibold text-emerald-600">${profit.toFixed(2)}</td>
                    <td className="p-3 text-right tabular-nums text-xs">
                      <span className={`inline-flex px-1.5 py-0.5 rounded font-medium ${margin >= 40 ? "bg-emerald-100 text-emerald-800" : margin >= 15 ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800"}`}>
                        {margin.toFixed(0)}%
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button variant="ghost" size="icon" asChild className="h-8 w-8">
                          <Link to="/productos/$id" params={{ id: p.id }}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => { if (confirm("¿Seguro que deseas eliminar este producto?")) deleteProducto.mutate(p.id); }}
                          className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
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
