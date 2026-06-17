import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MaterialForm } from "@/components/material-form";
import { MovimientosPanel } from "@/components/movimientos-panel";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/inventario/$id")({
  head: () => ({ meta: [{ title: "Material · Inspira Scrap ERP" }] }),
  component: MaterialDetalle,
});

function MaterialDetalle() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["material", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("materiales").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const del = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("materiales").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Material eliminado");
      qc.invalidateQueries({ queryKey: ["materiales"] });
      navigate({ to: "/inventario" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!data) return <p className="text-sm text-muted-foreground">No encontrado.</p>;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4 min-w-0">
        <header className="flex items-center justify-between gap-2">
          <h1 className="text-4xl font-display text-mauve truncate">{data.nombre}</h1>
          <Button variant="outline" size="sm" onClick={() => { if (confirm("¿Eliminar este material?")) del.mutate(); }}>
            <Trash2 className="h-4 w-4 mr-1" /> Eliminar
          </Button>
        </header>
        <MaterialForm initial={data} onDone={() => navigate({ to: "/inventario" })} />
      </div>
      <MovimientosPanel materialId={id} ownerId={data.owner_id} unidad={data.unidad} stock={Number(data.stock)} />
    </div>
  );
}