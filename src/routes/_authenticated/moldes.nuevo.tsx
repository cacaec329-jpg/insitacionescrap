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
import { ArrowLeft, Box, Image as ImageIcon, Scissors } from "lucide-react";

export const Route = createFileRoute("/_authenticated/moldes/nuevo")({
  head: () => ({ meta: [{ title: "Nuevo Molde · Inspira Scrap ERP" }] }),
  component: NuevoMolde,
});

function NuevoMolde() {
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

  // Campos del constructor manual
  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState("Caja");
  const [largo, setLargo] = useState(100); // mm
  const [ancho, setAncho] = useState(80);  // mm
  const [alto, setAlto] = useState(50);   // mm
  const [pestanas, setPestanas] = useState(15); // mm
  const [material, setMaterial] = useState("Cartulina 220g");
  const [observaciones, setObservaciones] = useState("");
  const [templateType, setTemplateType] = useState<"rectangular" | "regalo">("rectangular");

  // Imagen cargada (Base64)
  const [imagenUrl, setImagenUrl] = useState<string | undefined>(undefined);

  // SVG generado
  const [svgContent, setSvgContent] = useState("");

  // Actualizar SVG al cambiar dimensiones o plantilla
  useEffect(() => {
    if (templateType === "rectangular") {
      setSvgContent(generateRectangularBoxSVG(largo, ancho, alto, pestanas));
    } else {
      setSvgContent(generateGiftBoxSVG(largo, ancho, alto, pestanas));
    }
  }, [largo, ancho, alto, pestanas, templateType]);

  // Manejar subida de foto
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
      toast.success("Fotografía cargada");
    };
    reader.readAsDataURL(file);
  };

  const saveMolde = useMutation({
    mutationFn: async () => {
      if (!ownerId) throw new Error("No hay sesión de usuario activa");
      if (!nombre.trim()) throw new Error("El nombre es obligatorio");

      const nuevoMolde: Molde = {
        id: crypto.randomUUID(),
        owner_id: ownerId,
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
        created_at: new Date().toISOString(),
      };

      const existentes = getLocalMoldes(ownerId);
      existentes.unshift(nuevoMolde);
      saveLocalMoldes(ownerId, existentes);
    },
    onSuccess: () => {
      toast.success("Molde guardado exitosamente");
      qc.invalidateQueries({ queryKey: ["moldes"] });
      navigate({ to: "/moldes" });
    },
    onError: (err: any) => toast.error(err.message),
  });

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/moldes">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-4xl font-display text-mauve">Constructor Manual de Moldes</h1>
          <p className="text-sm text-muted-foreground">Diseña y genera plantillas SVG listas para Cricut</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulario */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMolde.mutate();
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
              placeholder="Ej. Caja para Taza del Día de las Madres"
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
              <Label htmlFor="templateType">Plantilla SVG</Label>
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
              placeholder="Ej. Cartulina Kraft 280g"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="photo" className="flex items-center gap-2 cursor-pointer">
              <ImageIcon className="h-4 w-4 text-mauve" />
              <span>Cargar Fotografía / Prototipo (Opcional)</span>
            </Label>
            <Input id="photo" type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            {imagenUrl ? (
              <div className="relative aspect-video rounded-lg border overflow-hidden mt-1 group">
                <img src={imagenUrl} alt="Prototipo" className="w-full h-full object-cover" />
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setImagenUrl(undefined)}
                  className="absolute bottom-2 right-2 opacity-90"
                >
                  Quitar Foto
                </Button>
              </div>
            ) : (
              <div className="border border-dashed border-border rounded-lg p-4 text-center hover:bg-muted/30 transition-colors mt-1" onClick={() => document.getElementById("photo")?.click()}>
                <p className="text-xs text-muted-foreground">Haz clic para buscar o arrastra una imagen</p>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <Label htmlFor="observaciones">Observaciones</Label>
            <Textarea
              id="observaciones"
              rows={2}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Notas sobre el armado, configuración de corte, etc."
            />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" asChild>
              <Link to="/moldes">Cancelar</Link>
            </Button>
            <Button type="submit" disabled={saveMolde.isPending}>
              {saveMolde.isPending ? "Guardando…" : "Guardar Molde"}
            </Button>
          </div>
        </form>

        {/* Previsualización del SVG */}
        <div className="lg:col-span-7 space-y-4">
          <div className="paper-card p-6">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-display text-lg text-mauve flex items-center gap-2">
                <Box className="h-4 w-4" /> Previsualización SVG del Molde
              </h3>
              <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full font-mono">
                {largo}x{ancho}x{alto} mm (Solapa: {pestanas}mm)
              </span>
            </div>

            <div className="aspect-[4/3] bg-muted/30 border border-border/60 rounded-xl overflow-hidden flex items-center justify-center p-4 shadow-inner relative">
              <div
                className="w-full h-full max-h-[300px] flex items-center justify-center svg-preview-interactive"
                dangerouslySetInnerHTML={{ __html: svgContent }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-3 text-center">
              Línea <span className="text-slate-800 font-bold">negra</span> representa corte, línea <span className="text-red-500 font-bold">punteada roja</span> representa línea de doblez (score) para Cricut.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
