import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ClienteForm } from "@/components/cliente-form";

export const Route = createFileRoute("/_authenticated/clientes/nuevo")({
  head: () => ({ meta: [{ title: "Nuevo cliente · Inspira Scrap ERP" }] }),
  component: NuevoCliente,
});

function NuevoCliente() {
  const navigate = useNavigate();
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl font-display text-mauve mb-4">Nuevo cliente</h1>
      <ClienteForm onDone={() => navigate({ to: "/clientes" })} />
    </div>
  );
}