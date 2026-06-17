export interface Molde {
  id: string;
  owner_id: string;
  nombre: string;
  categoria: string;
  largo: number;
  ancho: number;
  alto: number;
  pestanas: number;
  material: string;
  observaciones: string;
  svgContent?: string;
  imagen_url?: string; // base64 o link
  created_at: string;
}

export interface ProductoMaterial {
  material_id: string;
  cantidad: number;
}

export interface Producto {
  id: string;
  owner_id: string;
  nombre: string;
  molde_id: string | null;
  materiales: ProductoMaterial[];
  precio: number;
  created_at: string;
}

export function getLocalMoldes(ownerId: string): Molde[] {
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(`inspira_moldes_${ownerId}`);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Error reading moldes from localStorage", e);
    return [];
  }
}

export function saveLocalMoldes(ownerId: string, moldes: Molde[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`inspira_moldes_${ownerId}`, JSON.stringify(moldes));
  } catch (e) {
    console.error("Error saving moldes to localStorage", e);
  }
}

export function getLocalProductos(ownerId: string): Producto[] {
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(`inspira_productos_${ownerId}`);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Error reading productos from localStorage", e);
    return [];
  }
}

export function saveLocalProductos(ownerId: string, productos: Producto[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`inspira_productos_${ownerId}`, JSON.stringify(productos));
  } catch (e) {
    console.error("Error saving productos to localStorage", e);
  }
}
