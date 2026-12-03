"use client";
import { useCallback, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/context/AuthContext";
import { useCachedList, ok } from "@/lib/cache/useCachedList";
import type { Prenda } from "@/lib/types";
import { RANURAS, firmaOutfit, normalizarOutfit, type Outfit, type Ranura } from "../lib/generarOutfit";

export const CLAVE_FAVORITOS = "closet_outfits";

/** Outfit guardado tal como viene de la BD: id de prenda por ranura. */
interface FavoritoDB {
  id: string;
  prendas: Partial<Record<Ranura, string>>;
}

/** Favorito listo para mostrar: sus prendas ya resueltas. */
export interface OutfitFavorito {
  id: string;
  outfit: Outfit;
  firma: string;
}

type FilaDB = { id: string; closet_outfit_prendas: { ranura: string; prenda_id: string }[] };

const fetchFavoritos = async (): Promise<FavoritoDB[]> =>
  ok(
    await supabase
      .from(CLAVE_FAVORITOS)
      .select("id, closet_outfit_prendas(ranura, prenda_id)")
      .order("created_at", { ascending: false }),
  ).map((r) => {
    const f = r as FilaDB;
    const prendas: FavoritoDB["prendas"] = {};
    for (const x of f.closet_outfit_prendas) prendas[x.ranura as Ranura] = x.prenda_id;
    return { id: f.id, prendas };
  });

/**
 * Outfits favoritos. Un outfit es favorito si su firma (prenda por ranura) coincide con uno guardado, así que el
 * corazón aparece lleno aunque el generador al azar lo vuelva a sacar o se arme igual a mano.
 */
export function useFavoritos(prendas: Prenda[]) {
  const user = useUser();
  const [filas, setFilas, cargando] = useCachedList<FavoritoDB>(CLAVE_FAVORITOS, fetchFavoritos);

  const favoritos = useMemo<OutfitFavorito[]>(() => {
    const porId = new Map(prendas.map((p) => [p.id, p]));
    const res: OutfitFavorito[] = [];
    for (const f of filas) {
      const o: Outfit = {};
      let completo = true;
      for (const [r, id] of Object.entries(f.prendas)) {
        const p = porId.get(id!);
        if (!p) completo = false;
        else o[r as Ranura] = p;
      }
      if (completo && Object.keys(o).length) {
        const n = normalizarOutfit(o);
        res.push({ id: f.id, outfit: n, firma: firmaOutfit(n) });
      }
    }
    return res;
  }, [filas, prendas]);

  const porFirma = useMemo(() => new Map(favoritos.map((f) => [f.firma, f.id])), [favoritos]);
  const esFavorito = useCallback((o: Outfit) => porFirma.has(firmaOutfit(o)), [porFirma]);

  /** Guarda el outfit o lo quita si ya estaba. Devuelve false si falló. */
  const alternarFavorito = useCallback(
    async (o: Outfit): Promise<boolean> => {
      if (!user) return false;
      const existente = porFirma.get(firmaOutfit(o));

      if (existente) {
        const previo = filas.find((f) => f.id === existente);
        setFilas((prev) => prev.filter((f) => f.id !== existente));
        const { error } = await supabase.from(CLAVE_FAVORITOS).delete().eq("id", existente);
        if (error && previo) setFilas((prev) => (prev.some((f) => f.id === existente) ? prev : [previo, ...prev]));
        return !error;
      }

      const id = crypto.randomUUID();
      const ranuras = RANURAS.filter((r) => o[r]);
      if (!ranuras.length) return false;
      const nuevo: FavoritoDB = { id, prendas: Object.fromEntries(ranuras.map((r) => [r, o[r]!.id])) };
      setFilas((prev) => [nuevo, ...prev]);
      const revertir = () => setFilas((prev) => prev.filter((f) => f.id !== id));

      const padre = await supabase.from(CLAVE_FAVORITOS).insert({ id, user_id: user.id });
      if (padre.error) {
        revertir();
        return false;
      }
      const hijas = await supabase
        .from("closet_outfit_prendas")
        .insert(ranuras.map((r) => ({ outfit_id: id, user_id: user.id, ranura: r, prenda_id: o[r]!.id })));
      if (hijas.error) {
        await supabase.from(CLAVE_FAVORITOS).delete().eq("id", id);
        revertir();
        return false;
      }
      return true;
    },
    [user, porFirma, filas, setFilas],
  );

  return { favoritos, cargando, esFavorito, alternarFavorito };
}

/** En cuántos favoritos aparece cada prenda (id → veces). */
export function usosEnFavoritos(favoritos: OutfitFavorito[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const f of favoritos) for (const r of RANURAS) {
    const id = f.outfit[r]?.id;
    if (id) m.set(id, (m.get(id) ?? 0) + 1);
  }
  return m;
}

export type EstadoFavoritos = ReturnType<typeof useFavoritos>;
