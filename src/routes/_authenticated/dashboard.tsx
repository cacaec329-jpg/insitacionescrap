import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AlertTriangle, Boxes, Users, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · Inspira Scrap ERP" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      const [clientesRes, materialesRes, movimientosRes, carteraRes] = await Promise.all([
        supabase.from("clientes").select("id", { count: "exact", head: true }),
        supabase.from("materiales").select("id, nombre, stock, stock_minimo, stock_critico, unidad"),
        supabase
          .from("movimientos_inventario")
          .select("id, tipo, cantidad, created_at, material_id")
          .order("created_at", { ascending: false })
          .limit(8),
        supabase
          .from("cartera")
          .select("id", { count: "exact", head: true })
          .lt("fecha_vencimiento", today)
          .eq("estado", "pendiente"),
      ]);
      const materiales = materialesRes.data ?? [];
      const criticos = materiales.filter((m) => Number(m.stock) <= Number(m.stock_critico));
      const bajos = materiales.filter(
        (m) => Number(m.stock) > Number(m.stock_critico) && Number(m.stock) <= Number(m.stock_minimo),
      );
      return {
        totalClientes: clientesRes.count ?? 0,
        totalMateriales: materiales.length,
        criticos,
        bajos,
        movimientos: movimientosRes.data ?? [],
        carteraVencida: carteraRes.count ?? 0,
      };
    },
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-4xl font-display text-mauve">Hola ✨</h1>
        <p className="text-muted-foreground">Bienvenida a tu taller digital</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Clientes" value={isLoading ? "…" : String(data?.totalClientes ?? 0)} icon={<Users />} accent="mint" />
        <Kpi label="Materiales" value={isLoading ? "…" : String(data?.totalMateriales ?? 0)} icon={<Boxes />} accent="lilac" />
        <Kpi
          label="Stock crítico"
          value={isLoading ? "…" : String(data?.criticos.length ?? 0)}
          icon={<AlertTriangle />}
          accent="danger"
        />
        <Kpi
          label="Stock bajo"
          value={isLoading ? "…" : String(data?.bajos.length ?? 0)}
          icon={<TrendingUp />}
          accent="warning"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/contabilidad" className="block">
          <div className="paper-card p-5 border-l-4 border-l-destructive hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Cartera vencida</span>
              <div className="h-9 w-9 rounded-xl bg-destructive/20 grid place-items-center text-mauve">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-display text-destructive">
              {isLoading ? "…" : String(data?.carteraVencida ?? 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Ver cartera →</p>
          </div>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="paper-card p-5">
          <h2 className="text-2xl font-display text-mauve mb-3">Alertas de inventario</h2>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Cargando…</p>
          ) : (data?.criticos.length ?? 0) + (data?.bajos.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">Todo en orden 💚</p>
          ) : (
            <ul className="space-y-2">
              {data!.criticos.map((m) => (
                <AlertRow key={m.id} nombre={m.nombre} stock={Number(m.stock)} unidad={m.unidad} level="danger" />
              ))}
              {data!.bajos.map((m) => (
                <AlertRow key={m.id} nombre={m.nombre} stock={Number(m.stock)} unidad={m.unidad} level="warning" />
              ))}
            </ul>
          )}
          <Link to="/inventario" className="inline-block mt-4 text-sm text-mauve underline">
            Ver inventario →
          </Link>
        </section>

        <section className="paper-card p-5">
          <h2 className="text-2xl font-display text-mauve mb-3">Movimientos recientes</h2>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Cargando…</p>
          ) : (data?.movimientos.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">Aún no hay movimientos.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {data!.movimientos.map((m) => (
                <li key={m.id} className="flex justify-between border-b border-border/40 pb-1.5">
                  <span className="capitalize">{m.tipo}</span>
                  <span className="text-muted-foreground">{Number(m.cantidad)}</span>
                  <span className="text-muted-foreground">{new Date(m.created_at).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Kpi({ label, value, icon, accent }: { label: string; value: string; icon: React.ReactNode; accent: "mint" | "lilac" | "danger" | "warning" }) {
  const bg = { mint: "bg-mint", lilac: "bg-lilac", danger: "bg-destructive/20", warning: "bg-warning/30" }[accent];
  return (
    <div className="paper-card p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <div className={`h-9 w-9 rounded-xl ${bg} grid place-items-center text-mauve`}>{icon}</div>
      </div>
      <div className="mt-2 text-3xl font-display text-mauve">{value}</div>
    </div>
  );
}

function AlertRow({ nombre, stock, unidad, level }: { nombre: string; stock: number; unidad: string; level: "danger" | "warning" }) {
  const dot = level === "danger" ? "bg-destructive" : "bg-warning";
  return (
    <li className="flex items-center justify-between text-sm">
      <span className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
        {nombre}
      </span>
      <span className="text-muted-foreground">
        {stock} {unidad}
      </span>
    </li>
  );
}