import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect } from "react";
import { getLocalMoldes, saveLocalMoldes, type Molde } from "@/lib/storage";
import { generateRectangularBoxSVG, generateGiftBoxSVG } from "@/lib/svg-generator";
import { toast } from "sonner";
import { ArrowLeft, Box, Download, Image as ImageIcon, Save, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/moldes/$id")({
  head: () => ({ meta: [{ title: "Detalle de Molde · Inspira Scrap ERP" }] }),
  component: DetalleMolde,
});

function DetalleMolde() {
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

  // Obtener molde
  const { data: molde, isLoading } = useQuery({
    queryKey: ["molde", id, ownerId],
    queryFn: () => {
      if (!ownerId) return null;
      const list = getLocalMoldes(ownerId);
      return list.find((m) => m.id === id) || null;
    },
    enabled: !!ownerId,
  });

  // Estado del formulario
  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState("Caja");
  const [largo, setLargo] = useState(100);
  const [ancho, setAncho] = useState(80);
  const [alto, setAlto] = useState(50);
  const [pestanas, setPestanas] = useState(15);
  const [material, setMaterial] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [imagenUrl, setImagenUrl] = useState<string | undefined>(undefined);
  const [svgContent, setSvgContent] = useState("");
  const [templateType, setTemplateType] = useState<"rectangular" | "regalo">("rectangular");

  // Rellenar formulario cuando se cargue el molde
  useEffect(() => {
    if (molde) {
      setNombre(molde.nombre);
      setCategoria(molde.categoria);
      setLargo(molde.largo);
      setAncho(molde.ancho);
      setAlto(molde.alto);
      setPestanas(molde.pestanas);
      setMaterial(molde.material);
      setObservaciones(molde.observaciones);
      setImagenUrl(molde.imagen_url);
      setSvgContent(molde.svgContent || "");
      // Intentar deducir la plantilla si no está guardada explícitamente
      if (molde.svgContent?.includes("capa-corte")) {
        // En base a nuestras firmas, podemos determinarla o mantener la actual
      }
    }
  }, [molde]);

  // Regenerar SVG al cambiar dimensiones
  useEffect(() => {
    if (molde) {
      if (templateType === "rectangular") {
        setSvgContent(generateRectangularBoxSVG(largo, ancho, alto, pestanas));
      } else {
        setSvgContent(generateGiftBoxSVG(largo, ancho, alto, pestanas));
      }
    }
  }, [largo, ancho, alto, pestanas, templateType, molde]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error("La imagen no debe superar los 2MB");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagenUrl(reader.result as string);
      toast.success("Nueva fotografía cargada");
    };
    reader.readAsDataURL(file);
  };

  const updateMolde = useMutation({
    mutationFn: async () => {
      if (!ownerId) throw new Error("No hay sesión de usuario activa");
      if (!nombre.trim()) throw new Error("El nombre es obligatorio");

      const list = getLocalMoldes(ownerId);
      const index = list.findIndex((m) => m.id === id);
      if (index === -1) throw new Error("Molde no encontrado");

      list[index] = {
        ...list[index],
        nombre: nombre.trim(),
        categoria,
        largo: Number(largo),
        ancho: Number(ancho),
        alto: Number(alto),
        pestanas: Number(pestanas),
        material,
        observaciones,
        svgContent,
        imagen_url: imagenUrl,
      };

      saveLocalMoldes(ownerId, list);
    },
    onSuccess: () => {
      toast.success("Molde actualizado correctamente");
      qc.invalidateQueries({ queryKey: ["moldes"] });
      qc.invalidateQueries({ queryKey: ["molde", id] });
      navigate({ to: "/moldes" });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteMolde = useMutation({
    mutationFn: async () => {
      if (!ownerId) return;
      const list = getLocalMoldes(ownerId);
      const updated = list.filter((m) => m.id !== id);
      saveLocalMoldes(ownerId, updated);
    },
    onSuccess: () => {
      toast.success("Molde eliminado");
      qc.invalidateQueries({ queryKey: ["moldes"] });
      navigate({ to: "/moldes" });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const downloadSVG = () => {
    if (!svgContent) return;
    const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${nombre.trim().replace(/\s+/g, "_")}_plantilla.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("SVG descargado. ¡Listo para Cricut!");
  };

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando detalles…</p>;
  if (!molde) {
    return (
      <div className="text-center py-10">
        <p className="text-muted-foreground">El molde solicitado no existe.</p>
        <Button asChild className="mt-4">
          <Link to="/moldes">Volver a biblioteca</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/moldes">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-display text-mauve">{nombre || "Editar Molde"}</h1>
            <p className="text-sm text-muted-foreground">Ficha técnica y diseño SVG</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={downloadSVG} className="text-mauve border-mauve/30 hover:bg-mauve/10">
            <Download className="h-4 w-4 mr-1.5" /> Descargar SVG
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (confirm("¿Estás seguro de que deseas eliminar este molde permanentemente?")) {
                deleteMolde.mutate();
              }
            }}
            className="text-red-500 hover:text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4 mr-1.5" /> Eliminar
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulario de Edición */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMolde.mutate();
          }}
          className="lg:col-span-5 paper-card p-6 space-y-4"
        >
          <div className="space-y-1">
            <Label htmlFor="nombre">Nombre del Molde *</Label>
            <Input
              id="nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="categoria">Categoría</Label>
              <Select value={categoria} onValueChange={setCategoria}>
                <SelectTrigger id="categoria">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Caja">Caja</SelectItem>
                  <SelectItem value="Bolsa">Bolsa</SelectItem>
                  <SelectItem value="Sobre">Sobre</SelectItem>
                  <SelectItem value="Dulcorero">Dulcerogero</SelectItem>
                  <SelectItem value="Otro">Otro</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="templateType">Tipo Plantilla</Label>
              <Select
                value={templateType}
                onValueChange={(v) => setTemplateType(v as "rectangular" | "regalo")}
              >
                <SelectTrigger id="templateType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rectangular">Caja Rectangular</SelectItem>
                  <SelectItem value="regalo">Caja Regalo Simple</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div className="space-y-1">
              <Label htmlFor="largo" className="text-xs">Largo (mm)</Label>
              <Input
                id="largo"
                type="number"
                min="10"
                value={largo}
                onChange={(e) => setLargo(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ancho" className="text-xs">Ancho (mm)</Label>
              <Input
                id="ancho"
                type="number"
                min="10"
                value={ancho}
                onChange={(e) => setAncho(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="alto" className="text-xs">Alto (mm)</Label>
              <Input
                id="alto"
                type="number"
                min="10"
                value={alto}
                onChange={(e) => setAlto(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="pestanas" className="text-xs">Solapa (mm)</Label>
              <Input
                id="pestanas"
                type="number"
                min="5"
                value={pestanas}
                onChange={(e) => setPestanas(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="material">Material Sugerido</Label>
            <Input
              id="material"
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="photo" className="flex items-center gap-2 cursor-pointer">
              <ImageIcon className="h-4 w-4 text-mauve" />
              <span>Fotografía del Prototipo</span>
            </Label>
            <Input id="photo" type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            {imagenUrl ? (
              <div className="relative aspect-video rounded-lg border overflow-hidden mt-1 group">
                <img src={imagenUrl} alt="Prototipo" className="w-full h-full object-cover" />
                <Button
                  type="button"
                  variant="destructive"
                  size="xs"
                  onClick={() => setImagenUrl(undefined)}
                  className="absolute bottom-2 right-2 opacity-90"
                >
                  Quitar Foto
                </Button>
              </div>
            ) : (
              <div className="border border-dashed border-border rounded-lg p-4 text-center hover:bg-muted/30 transition-colors mt-1" onClick={() => document.getElementById("photo")?.click()}>
                <p className="text-xs text-muted-foreground">Haz clic para subir fotografía real</p>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <Label htmlFor="observaciones">Observaciones</Label>
            <Textarea
              id="observaciones"
              rows={2}
              value={observaciones || ""}
              onChange={(e) => setObservaciones(e.target.value)}
            />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" asChild>
              <Link to="/moldes">Cancelar</Link>
            </Button>
            <Button type="submit" disabled={updateMolde.isPending}>
              <Save className="h-4 w-4 mr-1.5" /> Guardar Cambios
            </Button>
          </div>
        </form>

        {/* Previsualización del SVG */}
        <div className="lg:col-span-7 space-y-4">
          <div className="paper-card p-6">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-display text-lg text-mauve flex items-center gap-2">
                <Box className="h-4 w-4" /> Plantilla SVG Auto-Generada
              </h3>
              <Button size="xs" variant="outline" onClick={downloadSVG}>
                <Download className="h-3 w-3 mr-1" /> SVG
              </Button>
            </div>

            <div className="aspect-[4/3] bg-muted/30 border border-border/60 rounded-xl overflow-hidden flex items-center justify-center p-4 shadow-inner">
              <div
                className="w-full h-full max-h-[300px] flex items-center justify-center svg-preview-interactive"
                dangerouslySetInnerHTML={{ __html: svgContent }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-3 text-center">
              Plantilla escala real compatible con Cricut Design Space para corte y doblez.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
