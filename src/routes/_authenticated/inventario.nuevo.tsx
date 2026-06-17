import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { MaterialForm } from "@/components/material-form";

export const Route = createFileRoute("/_authenticated/inventario/nuevo")({
  head: () => ({ meta: [{ title: "Nuevo material · Inspira Scrap ERP" }] }),
  component: NuevoMaterial,
});

function NuevoMaterial() {
  const navigate = useNavigate();
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl font-display text-mauve mb-4">Nuevo material</h1>
      <MaterialForm onDone={() => navigate({ to: "/inventario" })} />
    </div>
  );
}