// Cálculo de la maleta: cuántas prendas de cada tipo llevar según los días y el clima, y cuáles.
// Supuestos: arriba de ~5 días se repite ropa (o se lava), así que las camisas crecen más lento que los días;
// los bottoms aguantan 2–3 usos; el clima decide shorts vs pantalones y cuántas capas de abrigo.
import type { Prenda } from "@/lib/types";
import { categoria } from "./catalogo";

export type Clima = "frio" | "templado" | "calor";

export const CLIMAS: { clave: Clima; nombre: string }[] = [
  { clave: "frio", nombre: "Frío" },
  { clave: "templado", nombre: "Templado" },
  { clave: "calor", nombre: "Calor" },
];

export const DIAS_MIN = 1;
export const DIAS_MAX = 60;

/** Tipos de prenda que cuenta la maleta, en el orden en que se muestran. */
export type TipoMaleta = "camisas" | "sueteres" | "chamarras" | "pantalones" | "shorts" | "calzado" | "gorras" | "accesorios";

export const NOMBRE_TIPO: Record<TipoMaleta, string> = {
  camisas: "Camisas",
  sueteres: "Suéteres",
  chamarras: "Chamarras",
  pantalones: "Pantalones",
  shorts: "Shorts",
  calzado: "Calzado",
  gorras: "Gorras",
  accesorios: "Accesorios",
};

const SINGULAR: Record<TipoMaleta, string> = {
  camisas: "camisa",
  sueteres: "suéter",
  chamarras: "chamarra",
  pantalones: "pantalón",
  shorts: "short",
  calzado: "par de calzado",
  gorras: "gorra",
  accesorios: "accesorio",
};

/** "3 camisas", "1 suéter"… */
export function etiquetaCantidad(tipo: TipoMaleta, n: number): string {
  return `${n} ${n === 1 ? SINGULAR[tipo] : tipo === "calzado" ? "pares de calzado" : NOMBRE_TIPO[tipo].toLowerCase()}`;
}

const TIPOS = Object.keys(NOMBRE_TIPO) as TipoMaleta[];

export type Cantidades = Record<TipoMaleta, number>;

const lim = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** Cuántas prendas de cada tipo convienen, sin mirar qué hay en el closet. */
export function cantidadesIdeales(dias: number, clima: Clima): Cantidades {
  const d = lim(Math.round(dias), DIAS_MIN, DIAS_MAX);
  const camisas = lim(d <= 5 ? d : Math.ceil(5 + (d - 5) * 0.45), 1, 10);
  const bottoms = lim(Math.ceil(d / 2.5), 1, 5);
  const shorts = clima === "calor" ? Math.ceil(bottoms * 0.6) : clima === "templado" && d >= 4 ? 1 : 0;
  return {
    camisas,
    sueteres: clima === "calor" ? 0 : clima === "templado" ? lim(Math.ceil(d / 5), 1, 2) : lim(Math.ceil(d / 3), 2, 4),
    chamarras: clima === "calor" ? 0 : clima === "templado" ? 1 : lim(Math.ceil(d / 7), 1, 2),
    pantalones: Math.max(clima === "calor" ? 0 : 1, bottoms - shorts),
    shorts,
    calzado: d <= 3 ? 1 : d < 10 ? 2 : 3,
    gorras: 1,
    accesorios: d <= 3 ? 1 : 2,
  };
}

function tipoDe(p: Prenda): TipoMaleta | undefined {
  const c = categoria(p.categoria);
  if (!c) return undefined;
  return (TIPOS as string[]).includes(c.clave) ? (c.clave as TipoMaleta) : undefined;
}

/**
 * Elige las prendas para la maleta. Primero las que aparecen en más outfits favoritos (ya sabes que te gustan),
 * luego al azar. Si falta un tipo de bottom (p. ej. no tienes shorts) lo cubre con el otro, y lo mismo entre
 * suéteres y chamarras, para que siempre se puedan armar outfits.
 */
export function armarMaleta(
  prendas: Prenda[],
  dias: number,
  clima: Clima,
  { usosFavoritos = new Map<string, number>(), azar = Math.random }: { usosFavoritos?: Map<string, number>; azar?: () => number } = {},
): Prenda[] {
  const quiero = cantidadesIdeales(dias, clima);
  const pools = Object.fromEntries(TIPOS.map((t) => [t, [] as Prenda[]])) as Record<TipoMaleta, Prenda[]>;
  for (const p of prendas) {
    const t = tipoDe(p);
    if (t) pools[t].push(p);
  }
  // Orden de preferencia: favoritos primero, empates al azar
  const peso = new Map(prendas.map((p) => [p.id, (usosFavoritos.get(p.id) ?? 0) + azar() * 0.9]));
  for (const t of TIPOS) pools[t].sort((a, b) => peso.get(b.id)! - peso.get(a.id)!);

  const cubrir = (a: TipoMaleta, b: TipoMaleta) => {
    const faltaA = Math.max(0, quiero[a] - pools[a].length);
    const faltaB = Math.max(0, quiero[b] - pools[b].length);
    quiero[b] += faltaA;
    quiero[a] += faltaB;
  };
  cubrir("pantalones", "shorts");
  cubrir("sueteres", "chamarras");

  return TIPOS.flatMap((t) => pools[t].slice(0, quiero[t]));
}

/** Cuántas prendas de cada tipo hay en una lista (para el resumen de la maleta). */
export function contarPorTipo(prendas: Prenda[]): Partial<Cantidades> {
  const c: Partial<Cantidades> = {};
  for (const p of prendas) {
    const t = tipoDe(p);
    if (t) c[t] = (c[t] ?? 0) + 1;
  }
  return c;
}

export { TIPOS as TIPOS_MALETA };
