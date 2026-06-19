import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect } from "react";
import { getLocalProductos, saveLocalProductos, getLocalMoldes, type Producto, type ProductoMaterial } from "@/lib/storage";
import { toast } from "sonner";
import { ArrowLeft, Calculator, Plus, Save, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/productos/$id")({
  head: () => ({ meta: [{ title: "Editar Producto · Inspira Scrap ERP" }] }),
  component: DetalleProducto,
});

function DetalleProducto() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ["session-user"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user;
    },
  });

  const ownerId = user?.id || "";

  // Obtener producto
  const { data: producto, isLoading } = useQuery({
    queryKey: ["producto", id, ownerId],
    queryFn: () => {
      if (!ownerId) return null;
      const list = getLocalProductos(ownerId);
      return list.find((p) => p.id === id) || null;
    },
    enabled: !!ownerId,
  });

  // Obtener moldes disponibles
  const { data: moldes = [] } = useQuery({
    queryKey: ["moldes-all", ownerId],
    queryFn: () => (ownerId ? getLocalMoldes(ownerId) : []),
    enabled: !!ownerId,
  });

  // Obtener materiales disponibles de Supabase
  const { data: materiales = [] } = useQuery({
    queryKey: ["materiales-all", ownerId],
    queryFn: async () => {
      const { data, error } = await supabase.from("materiales").select("*");
      if (error) throw error;
      return data || [];
    },
    enabled: !!ownerId,
  });

  // Campos de formulario
  const [nombre, setNombre] = useState("");
  const [precio, setPrecio] = useState("");
  const [moldeId, setMoldeId] = useState<string>("none");
  const [selectedMateriales, setSelectedMateriales] = useState<ProductoMaterial[]>([]);

  // Estados temporales para agregar material a la lista
  const [tempMaterialId, setTempMaterialId] = useState("");
  const [tempCantidad, setTempCantidad] = useState(1);

  // Rellenar formulario cuando se cargue el producto
  useEffect(() => {
    if (producto) {
      setNombre(producto.nombre);
      setPrecio(String(producto.precio));
      setMoldeId(producto.molde_id || "none");
      setSelectedMateriales(producto.materiales || []);
    }
  }, [producto]);

  // Agregar material seleccionado a la lista
  const addMaterialRow = () => {
    if (!tempMaterialId) {
      toast.error("Selecciona un material");
      return;
    }
    if (tempCantidad <= 0) {
      toast.error("La cantidad debe ser mayor a cero");
      return;
    }

    // Comprobar si ya existe
    const exists = selectedMateriales.some((m) => m.material_id === tempMaterialId);
    if (exists) {
      toast.error("El material ya está agregado. Edítalo o bórralo primero.");
      return;
    }

    setSelectedMateriales([...selectedMateriales, { material_id: tempMaterialId, cantidad: tempCantidad }]);
    setTempMaterialId("");
    setTempCantidad(1);
    toast.success("Material añadido");
  };

  // Quitar material
  const removeMaterialRow = (matId: string) => {
    setSelectedMateriales(selectedMateriales.filter((m) => m.material_id !== matId));
  };

  // Cálculos de costeo
  const costoTotalMateriales = selectedMateriales.reduce((total, sel) => {
    const mat = materiales.find((m) => m.id === sel.material_id);
    if (!mat) return total;
    return total + sel.cantidad * Number(mat.costo_unitario || 0);
  }, 0);

  const precioSugerido = costoTotalMateriales * 2.5;
  const precioNum = precio === "" ? 0 : Number(precio);
  const ganancia = precioNum - costoTotalMateriales;

  const updateProducto = useMutation({
    mutationFn: async () => {
      if (!ownerId) throw new Error("No hay sesión activa");
      if (!nombre.trim()) throw new Error("El nombre del producto es obligatorio");
      if (precio === "" || Number(precio) <= 0) throw new Error("El precio de venta debe ser mayor a 0");

      const list = getLocalProductos(ownerId);
      const index = list.findIndex((p) => p.id === id);
      if (index === -1) throw new Error("Producto no encontrado");

      list[index] = {
        ...list[index],
        nombre: nombre.trim(),
        molde_id: moldeId === "none" ? null : moldeId,
        materiales: selectedMateriales,
        precio: Number(precio),
      };

      saveLocalProductos(ownerId, list);
    },
    onSuccess: () => {
      toast.success("Producto actualizado correctamente");
      qc.invalidateQueries({ queryKey: ["productos"] });
      qc.invalidateQueries({ queryKey: ["producto", id] });
      navigate({ to: "/productos" });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteProducto = useMutation({
    mutationFn: async () => {
      if (!ownerId) return;
      const list = getLocalProductos(ownerId);
      const updated = list.filter((p) => p.id !== id);
      saveLocalProductos(ownerId, updated);
    },
    onSuccess: () => {
      toast.success("Producto eliminado del catálogo");
      qc.invalidateQueries({ queryKey: ["productos"] });
      navigate({ to: "/productos" });
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando detalles…</p>;
  if (!producto) {
    return (
      <div className="text-center py-10">
        <p className="text-muted-foreground">El producto solicitado no existe.</p>
        <Button asChild className="mt-4">
          <Link to="/productos">Volver al catálogo</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/productos">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-display text-mauve">{nombre || "Editar Producto"}</h1>
            <p className="text-sm text-muted-foreground">Ficha técnica y desglose de cotización</p>
          </div>
        </div>
        <div>
          <Button
            variant="outline"
            onClick={() => {
              if (confirm("¿Estás seguro de que deseas eliminar este producto del catálogo?")) {
                deleteProducto.mutate();
              }
            }}
            className="text-red-500 hover:text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4 mr-1.5" /> Eliminar Producto
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulario */}
        <div className="lg:col-span-7 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateProducto.mutate();
            }}
            className="paper-card p-6 space-y-4"
          >
            <div className="space-y-1">
              <Label htmlFor="nombre">Nombre del Producto *</Label>
              <Input
                id="nombre"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="precio">Precio de Venta ($) *</Label>
                <Input
                  id="precio"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Ingrese el precio"
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="molde">Molde Asociado</Label>
                <Select value={moldeId} onValueChange={setMoldeId}>
                  <SelectTrigger id="molde">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">-- Sin Molde --</SelectItem>
                    {moldes.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="border-t border-border/40 pt-4 space-y-3">
              <h3 className="text-md font-semibold text-mauve">Asociar Materiales de Fabricación</h3>

              {/* Selector de Material temporal */}
              <div className="grid grid-cols-[1fr_120px_auto] gap-2 items-end bg-muted/30 p-3 rounded-lg border">
                <div className="space-y-1">
                  <Label className="text-xs">Material</Label>
                  <Select value={tempMaterialId} onValueChange={setTempMaterialId}>
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Seleccionar material…" />
                    </SelectTrigger>
                    <SelectContent>
                      {materiales.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.nombre} (${Number(m.costo_unitario).toFixed(2)} / {m.unidad})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Cantidad</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={tempCantidad}
                    onChange={(e) => setTempCantidad(Number(e.target.value))}
                    className="bg-background"
                  />
                </div>
                <Button type="button" onClick={addMaterialRow} className="mt-auto">
                  <Plus className="h-4 w-4" /> Agregar
                </Button>
              </div>

              {/* Lista de materiales seleccionados */}
              <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                {selectedMateriales.length === 0 ? (
                  <p className="text-xs text-muted-foreground/60 italic text-center py-4 bg-muted/10 rounded border">
                    No has agregado materiales a este producto.
                  </p>
                ) : (
                  selectedMateriales.map((sel) => {
                    const mat = materiales.find((m) => m.id === sel.material_id);
                    if (!mat) return null;
                    const subtotal = sel.cantidad * Number(mat.costo_unitario || 0);

                    return (
                      <div key={sel.material_id} className="flex items-center justify-between p-2 rounded-lg border border-border/40 hover:bg-muted/30 text-xs">
                        <div className="flex-1 min-w-0">
                          <span className="font-semibold text-mauve block truncate">{mat.nombre}</span>
                          <span className="text-muted-foreground">
                            {sel.cantidad} {mat.unidad} x ${Number(mat.costo_unitario).toFixed(2)}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-medium text-slate-700">${subtotal.toFixed(2)}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeMaterialRow(sel.material_id)}
                            className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
              <Button type="button" variant="outline" asChild>
                <Link to="/productos">Cancelar</Link>
              </Button>
              <Button type="submit" disabled={updateProducto.isPending}>
                <Save className="h-4 w-4 mr-1.5" /> Guardar Producto
              </Button>
            </div>
          </form>
        </div>

        {/* Panel de Costeo Básico */}
        <div className="lg:col-span-5 space-y-4">
          <div className="paper-card p-6 border-l-4 border-l-mauve space-y-4">
            <h3 className="font-display text-xl text-mauve flex items-center gap-2">
              <Calculator className="h-5 w-5" /> Costeo de Fabricación
            </h3>

            <div className="space-y-3 pt-2">
              <div className="flex justify-between border-b pb-2">
                <span className="text-sm text-muted-foreground">Costo Total Materiales:</span>
                <span className="font-mono font-bold text-slate-700">${costoTotalMateriales.toFixed(2)}</span>
              </div>

              <div className="flex justify-between border-b pb-2">
                <span className="text-sm text-muted-foreground">Precio Sugerido (2.5x costo):</span>
                <span className="font-mono font-bold text-mauve">${precioSugerido.toFixed(2)}</span>
              </div>

              <div className="flex justify-between border-b pb-2 items-center">
                <span className="text-sm text-muted-foreground">Ganancia Estimada:</span>
                <span className={`font-mono font-bold text-lg ${ganancia >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                  ${ganancia.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Margen de Ganancia:</span>
                <span className={`font-medium ${precioNum > 0 && ganancia >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                  {precioNum > 0 ? ((ganancia / precioNum) * 100).toFixed(0) : "0"}%
                </span>
              </div>
            </div>

            <div className="bg-muted/40 p-3 rounded-lg text-[11px] text-muted-foreground leading-relaxed mt-4">
              <strong>Nota de Costeo:</strong> El precio sugerido se calcula multiplicando el costo total de los materiales por un margen estándar del 2.5x para cubrir mano de obra y gastos operativos básicos.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
