import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ClienteForm } from "@/components/cliente-form";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/clientes/$id")({
  head: () => ({ meta: [{ title: "Cliente · Inspira Scrap ERP" }] }),
  component: ClienteDetalle,
});

function ClienteDetalle() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["cliente", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("clientes").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const del = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("clientes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Cliente eliminado");
      qc.invalidateQueries({ queryKey: ["clientes"] });
      navigate({ to: "/clientes" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!data) return <p className="text-sm text-muted-foreground">No encontrado.</p>;

  return (
    <div className="max-w-2xl space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-4xl font-display text-mauve">Editar cliente</h1>
        <Button variant="outline" size="sm" onClick={() => { if (confirm("¿Eliminar este cliente?")) del.mutate(); }}>
          <Trash2 className="h-4 w-4 mr-1" /> Eliminar
        </Button>
      </header>
      <ClienteForm initial={data} onDone={() => navigate({ to: "/clientes" })} />
    </div>
  );
}