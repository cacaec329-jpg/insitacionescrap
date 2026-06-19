import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Combobox } from "@/components/ui/combobox";
import { toast } from "sonner";
import { Plus, TrendingUp, TrendingDown, DollarSign } from "lucide-react";

export const Route = createFileRoute("/_authenticated/contabilidad")({
  head: () => ({ meta: [{ title: "Contabilidad · Inspira Scrap ERP" }] }),
  component: Contabilidad,
});

const today = () => new Date().toISOString().split("T")[0];

function startOfMonth() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split("T")[0];
}

function startOfYear() {
  const d = new Date();
  return new Date(d.getFullYear(), 0, 1).toISOString().split("T")[0];
}

type RangoTipo = "mes" | "año" | "personalizado";

const CATEGORIAS_GASTO = ["Materiales", "Transporte", "Servicios", "Arriendo", "Publicidad", "Otro"];

function Contabilidad() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-4xl font-display text-mauve">Contabilidad</h1>
        <p className="text-muted-foreground">Estado de resultados, cartera y gastos</p>
      </header>

      <Tabs defaultValue="resultados" className="w-full">
        <TabsList className="flex w-full overflow-x-auto">
          <TabsTrigger value="resultados" className="flex-1 min-w-[120px]">Estado de Resultados</TabsTrigger>
          <TabsTrigger value="cartera" className="flex-1 min-w-[100px]">Cartera</TabsTrigger>
          <TabsTrigger value="gastos" className="flex-1 min-w-[100px]">Gastos</TabsTrigger>
        </TabsList>

        <TabsContent value="resultados" className="mt-4">
          <EstadoResultados />
        </TabsContent>
        <TabsContent value="cartera" className="mt-4">
          <CarteraTab />
        </TabsContent>
        <TabsContent value="gastos" className="mt-4">
          <GastosTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ─── Estado de Resultados ───────────────────────────────────────────────────

function EstadoResultados() {
  const [rango, setRango] = useState<RangoTipo>("mes");
  const [desde, setDesde] = useState(startOfMonth());
  const [hasta, setHasta] = useState(today());
  const [ventaOpen, setVentaOpen] = useState(false);
  const [gastoOpen, setGastoOpen] = useState(false);

  const fechaDesde = rango === "mes" ? startOfMonth() : rango === "año" ? startOfYear() : desde;
  const fechaHasta = rango === "personalizado" ? hasta : today();

  const { data, isLoading } = useQuery({
    queryKey: ["resultados", fechaDesde, fechaHasta],
    queryFn: async () => {
      const [ventasRes, abonosRes, gastosRes, movsRes] = await Promise.all([
        supabase.from("ventas").select("monto").gte("fecha", fechaDesde).lte("fecha", fechaHasta),
        supabase.from("abonos_cartera").select("monto").gte("fecha", fechaDesde).lte("fecha", fechaHasta),
        supabase.from("gastos").select("monto").gte("fecha", fechaDesde).lte("fecha", fechaHasta),
        supabase
          .from("movimientos_inventario")
          .select("cantidad, material_id, materiales(costo_unitario)")
          .eq("tipo", "salida")
          .gte("created_at", fechaDesde + "T00:00:00")
          .lte("created_at", fechaHasta + "T23:59:59"),
      ]);

      const totalVentas = (ventasRes.data ?? []).reduce((s, v) => s + Number(v.monto), 0);
      const totalAbonos = (abonosRes.data ?? []).reduce((s, a) => s + Number(a.monto), 0);
      const totalGastos = (gastosRes.data ?? []).reduce((s, g) => s + Number(g.monto), 0);
      const costoMateriales = (movsRes.data ?? []).reduce((s, m) => {
        const costo = (m as any).materiales?.costo_unitario ?? 0;
        return s + Number(m.cantidad) * Number(costo);
      }, 0);

      return { totalVentas, totalAbonos, totalGastos, costoMateriales };
    },
  });

  const totalIngresos = (data?.totalVentas ?? 0) + (data?.totalAbonos ?? 0);
  const totalEgresos = (data?.totalGastos ?? 0) + (data?.costoMateriales ?? 0);
  const utilidad = totalIngresos - totalEgresos;

  return (
    <div className="space-y-4">
      {/* Filtro de rango */}
      <div className="paper-card p-4 flex flex-wrap gap-3 items-center">
        <div className="flex gap-2">
          {(["mes", "año", "personalizado"] as RangoTipo[]).map((r) => (
            <Button
              key={r}
              size="sm"
              variant={rango === r ? "default" : "outline"}
              onClick={() => setRango(r)}
              className="capitalize"
            >
              {r === "mes" ? "Este mes" : r === "año" ? "Este año" : "Personalizado"}
            </Button>
          ))}
        </div>
        {rango === "personalizado" && (
          <div className="flex gap-2 items-center flex-wrap">
            <Input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className="w-40" />
            <span className="text-muted-foreground">—</span>
            <Input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className="w-40" />
          </div>
        )}
        <div className="ml-auto flex gap-2 flex-wrap">
          <Button size="sm" onClick={() => setVentaOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Registrar venta
          </Button>
          <Button size="sm" variant="outline" onClick={() => setGastoOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Registrar gasto
          </Button>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {/* Ingresos */}
          <div className="paper-card p-5 space-y-3">
            <h2 className="font-display text-2xl text-mauve flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-500" /> Ingresos
            </h2>
            <LineResult label="Ventas registradas" value={data!.totalVentas} />
            <LineResult label="Abonos recibidos" value={data!.totalAbonos} />
            <div className="border-t pt-2 flex justify-between font-semibold">
              <span>Total ingresos</span>
              <span className="text-emerald-600">${totalIngresos.toFixed(2)}</span>
            </div>
          </div>

          {/* Egresos */}
          <div className="paper-card p-5 space-y-3">
            <h2 className="font-display text-2xl text-mauve flex items-center gap-2">
              <TrendingDown className="h-5 w-5 text-red-500" /> Egresos
            </h2>
            <LineResult label="Gastos generales" value={data!.totalGastos} />
            <LineResult label="Costo materiales usados" value={data!.costoMateriales} />
            <div className="border-t pt-2 flex justify-between font-semibold">
              <span>Total egresos</span>
              <span className="text-red-600">${totalEgresos.toFixed(2)}</span>
            </div>
          </div>

          {/* Utilidad */}
          <div className="md:col-span-2 paper-card p-5">
            <div className="flex items-center justify-between">
              <span className="font-display text-2xl text-mauve flex items-center gap-2">
                <DollarSign className="h-5 w-5" /> Utilidad Neta
              </span>
              <span className={`text-4xl font-display ${utilidad >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                ${utilidad.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}

      <VentaDialog open={ventaOpen} onClose={() => setVentaOpen(false)} />
      <GastoDialog open={gastoOpen} onClose={() => setGastoOpen(false)} />
    </div>
  );
}

function LineResult({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono">${value.toFixed(2)}</span>
    </div>
  );
}

// ─── Cartera ────────────────────────────────────────────────────────────────

type CarteraRow = {
  id: string;
  cliente_id: string | null;
  concepto: string;
  monto_total: number;
  monto_pagado: number;
  fecha_vencimiento: string;
  estado: string;
  notas: string | null;
  clientes?: { nombre: string } | null;
};

function semaforo(row: CarteraRow): { label: string; color: string; order: number } {
  if (row.estado === "pagado") return { label: "Pagado", color: "bg-gray-200 text-gray-700", order: 4 };
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const vence = new Date(row.fecha_vencimiento + "T00:00:00");
  const diff = (vence.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24);
  if (diff < 0) return { label: "Vencido", color: "bg-red-100 text-red-700", order: 1 };
  if (diff <= 7) return { label: "Próximo a vencer", color: "bg-yellow-100 text-yellow-700", order: 2 };
  return { label: "Al día", color: "bg-green-100 text-green-700", order: 3 };
}

function CarteraTab() {
  const [nuevaOpen, setNuevaOpen] = useState(false);
  const [abonoOpen, setAbonoOpen] = useState<string | null>(null);

  const { data: cartera = [], isLoading } = useQuery({
    queryKey: ["cartera"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cartera")
        .select("*, clientes(nombre)")
        .order("fecha_vencimiento", { ascending: true });
      if (error) throw error;
      return (data ?? []) as CarteraRow[];
    },
  });

  const sorted = [...cartera].sort((a, b) => semaforo(a).order - semaforo(b).order);

  const total = cartera.reduce((s, r) => s + r.monto_total, 0);
  const vencido = cartera.filter((r) => semaforo(r).order === 1).reduce((s, r) => s + (r.monto_total - r.monto_pagado), 0);
  const alDia = cartera.filter((r) => semaforo(r).order === 3).reduce((s, r) => s + (r.monto_total - r.monto_pagado), 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Total cartera" value={total} color="text-mauve" />
        <SummaryCard label="Vencido" value={vencido} color="text-red-600" />
        <SummaryCard label="Al día" value={alDia} color="text-emerald-600" />
      </div>

      <div className="flex justify-end">
        <Button onClick={() => setNuevaOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> Nueva cuenta por cobrar
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground paper-card p-5">No hay cuentas por cobrar.</p>
      ) : (
        <div className="paper-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Concepto</TableHead>
                <TableHead className="text-right hidden sm:table-cell">Total</TableHead>
                <TableHead className="text-right hidden sm:table-cell">Pagado</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
                <TableHead className="hidden md:table-cell">Vence</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((row) => {
                const sem = semaforo(row);
                const saldo = row.monto_total - row.monto_pagado;
                return (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{(row as any).clientes?.nombre ?? "—"}</TableCell>
                    <TableCell className="max-w-[140px] truncate">{row.concepto}</TableCell>
                    <TableCell className="text-right hidden sm:table-cell">${row.monto_total.toFixed(2)}</TableCell>
                    <TableCell className="text-right hidden sm:table-cell">${row.monto_pagado.toFixed(2)}</TableCell>
                    <TableCell className="text-right font-semibold">${saldo.toFixed(2)}</TableCell>
                    <TableCell className="hidden md:table-cell">{row.fecha_vencimiento}</TableCell>
                    <TableCell>
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${sem.color}`}>{sem.label}</span>
                    </TableCell>
                    <TableCell>
                      {row.estado !== "pagado" && (
                        <Button size="sm" variant="outline" onClick={() => setAbonoOpen(row.id)}>
                          Abonar
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <NuevaCarteraDialog open={nuevaOpen} onClose={() => setNuevaOpen(false)} />
      {abonoOpen && <AbonoDialog carteraId={abonoOpen} onClose={() => setAbonoOpen(null)} />}
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="paper-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`text-2xl font-display mt-1 ${color}`}>${value.toFixed(2)}</p>
    </div>
  );
}

// ─── Gastos Tab ──────────────────────────────────────────────────────────────

function GastosTab() {
  const [gastoOpen, setGastoOpen] = useState(false);
  const [filterCat, setFilterCat] = useState("all");
  const [filterDesde, setFilterDesde] = useState("");
  const [filterHasta, setFilterHasta] = useState("");

  const { data: gastos = [], isLoading } = useQuery({
    queryKey: ["gastos-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gastos")
        .select("*")
        .order("fecha", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const categorias = [...new Set(gastos.map((g) => g.categoria))];

  const filtered = gastos.filter((g) => {
    if (filterCat !== "all" && g.categoria !== filterCat) return false;
    if (filterDesde && g.fecha < filterDesde) return false;
    if (filterHasta && g.fecha > filterHasta) return false;
    return true;
  });

  const totalesPorCat = filtered.reduce((acc: Record<string, number>, g) => {
    acc[g.categoria] = (acc[g.categoria] ?? 0) + Number(g.monto);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div className="paper-card p-4 flex flex-wrap gap-3 items-center">
        <Select value={filterCat} onValueChange={setFilterCat}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Categoría" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las categorías</SelectItem>
            {categorias.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input type="date" value={filterDesde} onChange={(e) => setFilterDesde(e.target.value)} className="w-40" placeholder="Desde" />
        <Input type="date" value={filterHasta} onChange={(e) => setFilterHasta(e.target.value)} className="w-40" placeholder="Hasta" />
        <div className="ml-auto">
          <Button onClick={() => setGastoOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Nuevo gasto
          </Button>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground paper-card p-5">No hay gastos registrados.</p>
      ) : (
        <div className="paper-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead>Concepto</TableHead>
                <TableHead className="text-right">Monto</TableHead>
                <TableHead className="hidden sm:table-cell">Notas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((g) => (
                <TableRow key={g.id}>
                  <TableCell>{g.fecha}</TableCell>
                  <TableCell>
                    <span className="text-xs bg-lilac px-2 py-0.5 rounded-full capitalize">{g.categoria}</span>
                  </TableCell>
                  <TableCell>{g.concepto}</TableCell>
                  <TableCell className="text-right font-mono">${Number(g.monto).toFixed(2)}</TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground text-sm">{g.notas ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {Object.keys(totalesPorCat).length > 0 && (
        <div className="paper-card p-4">
          <h3 className="font-display text-lg text-mauve mb-3">Totales por categoría</h3>
          <div className="flex flex-wrap gap-3">
            {Object.entries(totalesPorCat).map(([cat, total]) => (
              <div key={cat} className="bg-muted/40 px-3 py-2 rounded-lg text-sm">
                <span className="font-medium capitalize">{cat}</span>
                <span className="ml-2 font-mono text-muted-foreground">${total.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <GastoDialog open={gastoOpen} onClose={() => setGastoOpen(false)} />
    </div>
  );
}

// ─── Dialogs ────────────────────────────────────────────────────────────────

function VentaDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [concepto, setConcepto] = useState("");
  const [clienteId, setClienteId] = useState("");
  const [monto, setMonto] = useState("");
  const [fecha, setFecha] = useState(today());
  const [notas, setNotas] = useState("");

  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes-list"],
    queryFn: async () => {
      const { data } = await supabase.from("clientes").select("id, nombre").order("nombre");
      return data ?? [];
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!concepto.trim()) throw new Error("El concepto es obligatorio");
      if (!monto || Number(monto) <= 0) throw new Error("El monto debe ser mayor a 0");
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("ventas").insert({
        owner_id: u.user!.id,
        concepto: concepto.trim(),
        cliente_id: clienteId || null,
        monto: Number(monto),
        fecha,
        notas: notas.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Venta registrada");
      qc.invalidateQueries({ queryKey: ["resultados"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      setConcepto(""); setClienteId(""); setMonto(""); setFecha(today()); setNotas("");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-mauve">Registrar Venta</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <Field label="Concepto *">
            <Input value={concepto} onChange={(e) => setConcepto(e.target.value)} placeholder="Ej. Caja de chocolates San Valentín" />
          </Field>
          <Field label="Cliente (opcional)">
            <Select value={clienteId} onValueChange={setClienteId}>
              <SelectTrigger><SelectValue placeholder="Sin cliente" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">Sin cliente</SelectItem>
                {clientes.map((c) => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Monto *">
            <Input type="number" min="0" step="0.01" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="Ingrese el monto" />
          </Field>
          <Field label="Fecha">
            <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </Field>
          <Field label="Notas (opcional)">
            <Textarea rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending ? "Guardando…" : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function GastoDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [categoria, setCategoria] = useState("");
  const [concepto, setConcepto] = useState("");
  const [monto, setMonto] = useState("");
  const [fecha, setFecha] = useState(today());
  const [notas, setNotas] = useState("");

  const save = useMutation({
    mutationFn: async () => {
      if (!concepto.trim()) throw new Error("El concepto es obligatorio");
      if (!monto || Number(monto) <= 0) throw new Error("El monto debe ser mayor a 0");
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("gastos").insert({
        owner_id: u.user!.id,
        categoria: categoria || "Otro",
        concepto: concepto.trim(),
        monto: Number(monto),
        fecha,
        notas: notas.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Gasto registrado");
      qc.invalidateQueries({ queryKey: ["resultados"] });
      qc.invalidateQueries({ queryKey: ["gastos-all"] });
      setCategoria(""); setConcepto(""); setMonto(""); setFecha(today()); setNotas("");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-mauve">Registrar Gasto</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <Field label="Categoría">
            <Combobox value={categoria} onChange={setCategoria} options={CATEGORIAS_GASTO} placeholder="Seleccionar categoría…" />
          </Field>
          <Field label="Concepto *">
            <Input value={concepto} onChange={(e) => setConcepto(e.target.value)} placeholder="Descripción del gasto" />
          </Field>
          <Field label="Monto *">
            <Input type="number" min="0" step="0.01" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="Ingrese el monto" />
          </Field>
          <Field label="Fecha">
            <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </Field>
          <Field label="Notas (opcional)">
            <Textarea rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending ? "Guardando…" : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NuevaCarteraDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [clienteId, setClienteId] = useState("");
  const [concepto, setConcepto] = useState("");
  const [montoTotal, setMontoTotal] = useState("");
  const [fechaVencimiento, setFechaVencimiento] = useState(today());
  const [notas, setNotas] = useState("");

  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes-list"],
    queryFn: async () => {
      const { data } = await supabase.from("clientes").select("id, nombre").order("nombre");
      return data ?? [];
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!concepto.trim()) throw new Error("El concepto es obligatorio");
      if (!montoTotal || Number(montoTotal) <= 0) throw new Error("El monto total debe ser mayor a 0");
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("cartera").insert({
        owner_id: u.user!.id,
        cliente_id: clienteId || null,
        concepto: concepto.trim(),
        monto_total: Number(montoTotal),
        monto_pagado: 0,
        fecha_vencimiento: fechaVencimiento,
        estado: "pendiente",
        notas: notas.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Cuenta por cobrar creada");
      qc.invalidateQueries({ queryKey: ["cartera"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      setClienteId(""); setConcepto(""); setMontoTotal(""); setFechaVencimiento(today()); setNotas("");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-mauve">Nueva Cuenta por Cobrar</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <Field label="Cliente">
            <Select value={clienteId} onValueChange={setClienteId}>
              <SelectTrigger><SelectValue placeholder="Seleccionar cliente" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">Sin cliente</SelectItem>
                {clientes.map((c) => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Concepto *">
            <Input value={concepto} onChange={(e) => setConcepto(e.target.value)} placeholder="Descripción del cobro" />
          </Field>
          <Field label="Monto total *">
            <Input type="number" min="0" step="0.01" value={montoTotal} onChange={(e) => setMontoTotal(e.target.value)} placeholder="Monto total" />
          </Field>
          <Field label="Fecha de vencimiento *">
            <Input type="date" value={fechaVencimiento} onChange={(e) => setFechaVencimiento(e.target.value)} />
          </Field>
          <Field label="Notas (opcional)">
            <Textarea rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending ? "Guardando…" : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AbonoDialog({ carteraId, onClose }: { carteraId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [monto, setMonto] = useState("");
  const [fecha, setFecha] = useState(today());
  const [notas, setNotas] = useState("");

  const save = useMutation({
    mutationFn: async () => {
      if (!monto || Number(monto) <= 0) throw new Error("El monto debe ser mayor a 0");
      const { data: u } = await supabase.auth.getUser();
      const { error: abonoError } = await supabase.from("abonos_cartera").insert({
        cartera_id: carteraId,
        owner_id: u.user!.id,
        monto: Number(monto),
        fecha,
        notas: notas.trim() || null,
      });
      if (abonoError) throw abonoError;

      // Update monto_pagado on cartera
      const { data: carteraData, error: fetchError } = await supabase
        .from("cartera")
        .select("monto_total, monto_pagado")
        .eq("id", carteraId)
        .single();
      if (fetchError) throw fetchError;

      const newPagado = Number(carteraData.monto_pagado) + Number(monto);
      const newEstado = newPagado >= Number(carteraData.monto_total) ? "pagado" : "pendiente";
      const { error: updateError } = await supabase
        .from("cartera")
        .update({ monto_pagado: newPagado, estado: newEstado, updated_at: new Date().toISOString() })
        .eq("id", carteraId);
      if (updateError) throw updateError;
    },
    onSuccess: () => {
      toast.success("Abono registrado");
      qc.invalidateQueries({ queryKey: ["cartera"] });
      qc.invalidateQueries({ queryKey: ["resultados"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      setMonto(""); setFecha(today()); setNotas("");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-mauve">Registrar Abono</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <Field label="Monto del abono *">
            <Input type="number" min="0" step="0.01" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="Monto del abono" />
          </Field>
          <Field label="Fecha">
            <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </Field>
          <Field label="Notas (opcional)">
            <Textarea rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending ? "Guardando…" : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
