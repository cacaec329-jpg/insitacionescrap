export type StockLevel = "ok" | "low" | "critical";

export function stockLevel(stock: number, minimo: number, critico: number): StockLevel {
  if (stock <= critico) return "critical";
  if (stock <= minimo) return "low";
  return "ok";
}

export const levelStyles: Record<StockLevel, string> = {
  ok: "bg-secondary text-secondary-foreground",
  low: "bg-warning/30 text-foreground",
  critical: "bg-destructive/20 text-destructive",
};

export const levelLabel: Record<StockLevel, string> = {
  ok: "Verde",
  low: "Amarillo",
  critical: "Rojo",
};

export const CATEGORIAS = [
  "cartulina",
  "papel",
  "vinilo",
  "cinta",
  "flor",
  "chocolate",
  "peluche",
  "globo",
  "decoracion",
  "accesorio",
  "otro",
] as const;

export type Categoria = (typeof CATEGORIAS)[number];