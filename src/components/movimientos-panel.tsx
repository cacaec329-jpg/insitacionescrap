import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Combobox } from "@/components/ui/combobox";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Sliders } from "lucide-react";

type Tipo = "entrada" | "salida" | "ajuste";

const MOTIVOS_SUGERIDOS = ["Compra proveedor", "Uso en pedido", "Ajuste de inventario", "Merma", "Devolución"];

export function MovimientosPanel({ materialId, ownerId, unidad, stock }: { materialId: string; ownerId: string; unidad: string; stock: number }) {
  const qc = useQueryClient();
  const [tipo, setTipo] = useState<Tipo>("entrada");
  const [cantidad, setCantidad] = useState<number>(1);
  const [motivo, setMotivo] = useState("");

  const { data: movs } = useQuery({
    queryKey: ["movimientos", materialId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("movimientos_inventario")
        .select("*")
        .eq("material_id", materialId)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      if (cantidad <= 0) throw new Error("Cantidad debe ser mayor a 0");
      const { error } = await supabase.from("movimientos_inventario").insert({
        material_id: materialId,
        owner_id: ownerId,
        tipo,
        cantidad,
        motivo: motivo.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Movimiento registrado");
      setCantidad(1);
      setMotivo("");
      qc.invalidateQueries({ queryKey: ["movimientos", materialId] });
      qc.invalidateQueries({ queryKey: ["material", materialId] });
      qc.invalidateQueries({ queryKey: ["materiales"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <aside className="paper-card p-5 space-y-4 h-fit">
      <div>
        <h3 className="font-display text-2xl text-mauve">Movimientos</h3>
        <p className="text-xs text-muted-foreground">Stock actual: <span className="tabular-nums">{stock} {unidad}</span></p>
      </div>
      <form
        onSubmit={(e) => { e.preventDefault(); add.mutate(); }}
        className="space-y-3"
      >
        <div className="space-y-1">
          <Label>Tipo</Label>
          <Select value={tipo} onValueChange={(v) => setTipo(v as Tipo)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="entrada"><span className="flex items-center gap-2"><ArrowDown className="h-3.5 w-3.5" /> Entrada</span></SelectItem>
              <SelectItem value="salida"><span className="flex items-center gap-2"><ArrowUp className="h-3.5 w-3.5" /> Salida</span></SelectItem>
              <SelectItem value="ajuste"><span className="flex items-center gap-2"><Sliders className="h-3.5 w-3.5" /> Ajuste (fijar)</span></SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>{tipo === "ajuste" ? "Stock final" : "Cantidad"}</Label>
          <Input type="number" step="0.001" min="0" value={cantidad} onChange={(e) => setCantidad(Number(e.target.value))} />
        </div>
        <div className="space-y-1">
          <Label>Motivo (opcional)</Label>
          <Combobox value={motivo} onChange={setMotivo} options={MOTIVOS_SUGERIDOS} placeholder="Seleccionar o escribir motivo…" />
        </div>
        <Button type="submit" className="w-full" disabled={add.isPending}>
          {add.isPending ? "Guardando…" : "Registrar"}
        </Button>
      </form>

      <div>
        <h4 className="text-sm font-medium mb-2">Recientes</h4>
        {!movs?.length ? (
          <p className="text-xs text-muted-foreground">Sin movimientos.</p>
        ) : (
          <ul className="space-y-1.5 text-xs">
            {movs.map((m) => (
              <li key={m.id} className="flex justify-between border-b border-border/40 pb-1">
                <span className="capitalize">{m.tipo}</span>
                <span className="tabular-nums">{Number(m.cantidad)} {unidad}</span>
                <span className="text-muted-foreground">{new Date(m.created_at).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}