import { useState } from "react";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { CATEGORIAS, type Categoria } from "@/lib/inventory";

const schema = z.object({
  nombre: z.string().trim().min(1).max(120),
  categoria: z.enum(CATEGORIAS),
  unidad: z.string().trim().min(1).max(30),
  color: z.string().trim().max(60).optional().or(z.literal("")),
  ubicacion: z.string().trim().max(120).optional().or(z.literal("")),
  stock: z.coerce.number().min(0),
  stock_minimo: z.coerce.number().min(0),
  stock_critico: z.coerce.number().min(0),
  costo_unitario: z.coerce.number().min(0),
  notas: z.string().trim().max(2000).optional().or(z.literal("")),
});

type MaterialInput = z.infer<typeof schema>;

type MaterialInitial = { id?: string; nombre?: string | null; categoria?: string | null; unidad?: string | null; color?: string | null; ubicacion?: string | null; stock?: number | string | null; stock_minimo?: number | string | null; stock_critico?: number | string | null; costo_unitario?: number | string | null; notas?: string | null };

export function MaterialForm({ initial, onDone }: { initial?: MaterialInitial; onDone: () => void }) {
  const [form, setForm] = useState<MaterialInput>({
    nombre: initial?.nombre ?? "",
    categoria: (initial?.categoria as Categoria) ?? "otro",
    unidad: initial?.unidad ?? "unidad",
    color: initial?.color ?? "",
    ubicacion: initial?.ubicacion ?? "",
    stock: Number(initial?.stock ?? 0),
    stock_minimo: Number(initial?.stock_minimo ?? 5),
    stock_critico: Number(initial?.stock_critico ?? 2),
    costo_unitario: Number(initial?.costo_unitario ?? 0),
    notas: initial?.notas ?? "",
  });
  const qc = useQueryClient();

  const save = useMutation({
    mutationFn: async () => {
      const parsed = schema.parse(form);
      const payload: Record<string, unknown> = { ...parsed };
      for (const k of ["color", "ubicacion", "notas"]) if (payload[k] === "") payload[k] = null;
      const { data: u } = await supabase.auth.getUser();
      const owner_id = u.user!.id;
      if (initial?.id) {
        const { error } = await supabase.from("materiales").update(payload as never).eq("id", initial.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("materiales").insert({ ...payload, owner_id, nombre: parsed.nombre, categoria: parsed.categoria, unidad: parsed.unidad } as never);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(initial?.id ? "Material actualizado" : "Material creado");
      qc.invalidateQueries({ queryKey: ["materiales"] });
      qc.invalidateQueries({ queryKey: ["material"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function update<K extends keyof MaterialInput>(k: K, v: MaterialInput[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); save.mutate(); }}
      className="paper-card p-5 space-y-3"
    >
      <div className="grid sm:grid-cols-2 gap-3">
        <Text label="Nombre *" value={form.nombre} onChange={(v) => update("nombre", v)} required />
        <div className="space-y-1">
          <Label>Categoría</Label>
          <Select value={form.categoria} onValueChange={(v) => update("categoria", v as Categoria)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {CATEGORIAS.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <Text label="Unidad" value={form.unidad} onChange={(v) => update("unidad", v)} />
        <Text label="Color" value={form.color ?? ""} onChange={(v) => update("color", v)} />
        <Text label="Ubicación" value={form.ubicacion ?? ""} onChange={(v) => update("ubicacion", v)} />
      </div>
      <div className="grid sm:grid-cols-4 gap-3">
        <Num label="Stock" value={form.stock} onChange={(v) => update("stock", v)} />
        <Num label="Mínimo" value={form.stock_minimo} onChange={(v) => update("stock_minimo", v)} />
        <Num label="Crítico" value={form.stock_critico} onChange={(v) => update("stock_critico", v)} />
        <Num label="Costo unit." value={form.costo_unitario} onChange={(v) => update("costo_unitario", v)} step="0.01" />
      </div>
      <div className="space-y-1">
        <Label>Notas</Label>
        <Textarea rows={3} value={form.notas ?? ""} onChange={(e) => update("notas", e.target.value)} />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>Cancelar</Button>
        <Button type="submit" disabled={save.isPending}>{save.isPending ? "Guardando…" : "Guardar"}</Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Semáforo: verde &gt; mínimo, amarillo ≤ mínimo, rojo ≤ crítico.
      </p>
    </form>
  );
}

function Text({ label, value, onChange, required }: { label: string; value: string; onChange: (v: string) => void; required?: boolean }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} required={required} />
    </div>
  );
}
function Num({ label, value, onChange, step = "0.001" }: { label: string; value: number; onChange: (v: number) => void; step?: string }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Input type="number" step={step} min="0" value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}