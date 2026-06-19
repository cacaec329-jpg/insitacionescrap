import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Trash2, Scissors, Eye } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/moldes")({
  ssr: false,
  head: () => ({ meta: [{ title: "Biblioteca de Moldes · Inspira Scrap ERP" }] }),
  component: MoldesLayout,
});

function MoldesLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (pathname !== "/moldes") return <Outlet />;
  return <MoldesList />;
}

function MoldesList() {
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState("todos");
  const qc = useQueryClient();

  const { data: moldes = [], isLoading, isError, error: queryError } = useQuery({
    queryKey: ["moldes", q, catFilter],
    queryFn: async () => {
      let query = supabase.from("moldes").select("*").order("created_at", { ascending: false });
      if (q.trim()) query = query.ilike("nombre", `%${q.trim()}%`);
      if (catFilter !== "todos") query = query.eq("categoria", catFilter);
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });

  const deleteMolde = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("moldes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Molde eliminado de la biblioteca");
      qc.invalidateQueries({ queryKey: ["moldes"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const categorias = ["todos", ...Array.from(new Set(moldes.map((m) => m.categoria))).filter(Boolean)];

  return (
    <div className="space-y-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-4xl font-display text-mauve">Biblioteca de Moldes</h1>
          <p className="text-sm text-muted-foreground">Administra y diseña tus plantillas de cajas</p>
        </div>
        <Button asChild>
          <Link to="/moldes/nuevo">
            <Plus className="h-4 w-4 mr-1" /> Nuevo Molde
          </Link>
        </Button>
      </header>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar molde…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
          {categorias.map((cat) => (
            <Button
              key={cat}
              variant={catFilter === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setCatFilter(cat)}
              className="capitalize whitespace-nowrap rounded-full"
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando biblioteca…</p>
      ) : isError ? (
        <div className="paper-card p-8 text-center border-red-200 bg-red-50">
          <Scissors className="h-10 w-10 mx-auto text-red-400 mb-3" />
          <p className="font-semibold text-red-700">No se pudo cargar la biblioteca</p>
          <p className="text-sm text-red-500 mt-1">{(queryError as Error)?.message || "Error de conexión con la base de datos"}</p>
          <p className="text-xs text-muted-foreground mt-3">Verifica que la tabla <code className="bg-muted px-1 rounded">moldes</code> existe en Supabase y recarga la página.</p>
        </div>
      ) : moldes.length === 0 ? (
        <div className="paper-card p-10 text-center">
          <Scissors className="h-12 w-12 mx-auto text-mauve/40 mb-3" />
          <p className="text-muted-foreground">No se encontraron moldes en la biblioteca.</p>
          <Button asChild className="mt-4">
            <Link to="/moldes/nuevo">Crear el primer molde</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {moldes.map((molde) => (
            <div key={molde.id} className="paper-card flex flex-col justify-between overflow-hidden">
              <div className="p-5 space-y-3">
                <div className="aspect-video bg-muted rounded-xl border border-border/50 overflow-hidden flex items-center justify-center relative">
                  {molde.svg_content ? (
                    <div
                      className="w-full h-full p-2 flex items-center justify-center svg-preview-container"
                      dangerouslySetInnerHTML={{ __html: molde.svg_content }}
                    />
                  ) : molde.imagen_url ? (
                    <img
                      src={molde.imagen_url}
                      alt={molde.nombre}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Scissors className="h-8 w-8 text-muted-foreground/35" />
                  )}
                  <span className="absolute top-2 right-2 text-xs bg-sidebar-primary text-sidebar-primary-foreground font-semibold px-2 py-0.5 rounded-full shadow-soft capitalize">
                    {molde.categoria}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-xl text-mauve line-clamp-1">{molde.nombre}</h3>
                  <div className="text-xs text-muted-foreground grid grid-cols-3 gap-1 mt-1 bg-muted/40 p-2 rounded-lg">
                    <div>L: <span className="font-medium text-foreground">{Number(molde.largo)}mm</span></div>
                    <div>A: <span className="font-medium text-foreground">{Number(molde.ancho)}mm</span></div>
                    <div>H: <span className="font-medium text-foreground">{Number(molde.alto)}mm</span></div>
                  </div>
                </div>

                {molde.observaciones && (
                  <p className="text-xs text-muted-foreground line-clamp-2 italic">
                    "{molde.observaciones}"
                  </p>
                )}
              </div>

              <div className="border-t border-border/40 p-3 bg-muted/10 flex justify-between gap-2">
                <Button variant="outline" size="sm" asChild className="flex-1">
                  <Link to="/moldes/$id" params={{ id: molde.id }}>
                    <Eye className="h-3.5 w-3.5 mr-1" /> Detalle
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (confirm("¿Seguro que deseas eliminar este molde?")) {
                      deleteMolde.mutate(molde.id);
                    }
                  }}
                  className="text-red-500 hover:text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
