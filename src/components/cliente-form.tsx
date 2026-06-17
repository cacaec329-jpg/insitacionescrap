import { useState } from "react";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const schema = z.object({
  nombre: z.string().trim().min(1, "Nombre obligatorio").max(120),
  telefono: z.string().trim().max(40).optional().or(z.literal("")),
  whatsapp: z.string().trim().max(40).optional().or(z.literal("")),
  email: z.string().trim().email("Correo inválido").max(255).optional().or(z.literal("")),
  direccion: z.string().trim().max(255).optional().or(z.literal("")),
  ciudad: z.string().trim().max(80).optional().or(z.literal("")),
  observaciones: z.string().trim().max(2000).optional().or(z.literal("")),
});

type ClienteInput = z.infer<typeof schema>;

type ClienteInitial = { id?: string } & { [K in keyof ClienteInput]?: string | null };

export function ClienteForm({ initial, onDone }: { initial?: ClienteInitial; onDone: () => void }) {
  const [form, setForm] = useState<ClienteInput>({
    nombre: initial?.nombre ?? "",
    telefono: initial?.telefono ?? "",
    whatsapp: initial?.whatsapp ?? "",
    email: initial?.email ?? "",
    direccion: initial?.direccion ?? "",
    ciudad: initial?.ciudad ?? "",
    observaciones: initial?.observaciones ?? "",
  });
  const qc = useQueryClient();

  const save = useMutation({
    mutationFn: async () => {
      const parsed = schema.parse(form);
      const payload = Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k, v === "" ? null : v]));
      const { data: u } = await supabase.auth.getUser();
      const owner_id = u.user!.id;
      if (initial?.id) {
        const { error } = await supabase.from("clientes").update(payload as never).eq("id", initial.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("clientes").insert({ ...payload, owner_id, nombre: parsed.nombre } as never);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(initial?.id ? "Cliente actualizado" : "Cliente creado");
      qc.invalidateQueries({ queryKey: ["clientes"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function update<K extends keyof ClienteInput>(k: K, v: ClienteInput[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); save.mutate(); }}
      className="paper-card p-5 space-y-3"
    >
      <Field label="Nombre *" value={form.nombre} onChange={(v) => update("nombre", v)} required />
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Teléfono" value={form.telefono ?? ""} onChange={(v) => update("telefono", v)} />
        <Field label="WhatsApp" value={form.whatsapp ?? ""} onChange={(v) => update("whatsapp", v)} />
      </div>
      <Field label="Email" type="email" value={form.email ?? ""} onChange={(v) => update("email", v)} />
      <div className="grid sm:grid-cols-[2fr_1fr] gap-3">
        <Field label="Dirección" value={form.direccion ?? ""} onChange={(v) => update("direccion", v)} />
        <Field label="Ciudad" value={form.ciudad ?? ""} onChange={(v) => update("ciudad", v)} />
      </div>
      <div className="space-y-1">
        <Label>Observaciones</Label>
        <Textarea rows={3} value={form.observaciones ?? ""} onChange={(e) => update("observaciones", e.target.value)} />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>Cancelar</Button>
        <Button type="submit" disabled={save.isPending}>{save.isPending ? "Guardando…" : "Guardar"}</Button>
      </div>
    </form>
  );
}

function Field({ label, value, onChange, type = "text", required }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required} />
    </div>
  );
}