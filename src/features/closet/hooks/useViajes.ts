"use client";
import { useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/context/AuthContext";
import { useCachedList, ok } from "@/lib/cache/useCachedList";

export const CLAVE_VIAJES = "closet_viajes";

/** Un viaje y las prendas (ids del closet) que van en su maleta. */
export interface Viaje {
  id: string;
  nombre: string;
  dias: number;
  prendaIds: string[];
}

type FilaDB = { id: string; nombre: string; dias: number; closet_viaje_prendas: { prenda_id: string }[] };

const fetchViajes = async (): Promise<Viaje[]> =>
  ok(
    await supabase
      .from(CLAVE_VIAJES)
      .select("id, nombre, dias, closet_viaje_prendas(prenda_id)")
      .order("created_at", { ascending: false }),
  ).map((r) => {
    const f = r as FilaDB;
    return { id: f.id, nombre: f.nombre, dias: f.dias, prendaIds: f.closet_viaje_prendas.map((x) => x.prenda_id) };
  });

/**
 * Viajes del closet. La maleta solo guarda referencias a prendas: borrar un viaje no toca el closet, y una prenda
 * borrada del closet sale sola de las maletas (cascada en la BD).
 */
export function useViajes() {
  const user = useUser();
  const [viajes, setViajes, cargando] = useCachedList<Viaje>(CLAVE_VIAJES, fetchViajes);

  const actualizar = useCallback(
    (id: string, cambio: (v: Viaje) => Viaje) => setViajes((prev) => prev.map((v) => (v.id === id ? cambio(v) : v))),
    [setViajes],
  );

  /** Crea el viaje con su maleta inicial. Devuelve el id o null si falló. */
  const crearViaje = useCallback(
    async (nombre: string, dias: number, prendaIds: string[]): Promise<string | null> => {
      if (!user) return null;
      const id = crypto.randomUUID();
      const padre = await supabase.from(CLAVE_VIAJES).insert({ id, user_id: user.id, nombre: nombre.trim(), dias });
      if (padre.error) return null;
      if (prendaIds.length) {
        const hijas = await supabase
          .from("closet_viaje_prendas")
          .insert(prendaIds.map((prenda_id) => ({ viaje_id: id, user_id: user.id, prenda_id })));
        if (hijas.error) {
          await supabase.from(CLAVE_VIAJES).delete().eq("id", id);
          return null;
        }
      }
      setViajes((prev) => [{ id, nombre: nombre.trim(), dias, prendaIds }, ...prev]);
      return id;
    },
    [user, setViajes],
  );

  const renombrarViaje = useCallback(
    async (viaje: Viaje, nombre: string): Promise<boolean> => {
      const limpio = nombre.trim();
      if (!limpio || limpio === viaje.nombre) return true;
      actualizar(viaje.id, (v) => ({ ...v, nombre: limpio }));
      const { error } = await supabase.from(CLAVE_VIAJES).update({ nombre: limpio }).eq("id", viaje.id);
      if (error) actualizar(viaje.id, (v) => ({ ...v, nombre: viaje.nombre }));
      return !error;
    },
    [actualizar],
  );

  /** Mete la prenda a la maleta o la saca (solo de la maleta: sigue en el closet). */
  const alternarEnMaleta = useCallback(
    async (viaje: Viaje, prendaId: string): Promise<boolean> => {
      if (!user) return false;
      const estaba = viaje.prendaIds.includes(prendaId);
      const aplicar = (meter: boolean) =>
        actualizar(viaje.id, (v) => ({
          ...v,
          prendaIds: meter ? [...v.prendaIds.filter((x) => x !== prendaId), prendaId] : v.prendaIds.filter((x) => x !== prendaId),
        }));
      aplicar(!estaba);
      const { error } = estaba
        ? await supabase.from("closet_viaje_prendas").delete().eq("viaje_id", viaje.id).eq("prenda_id", prendaId)
        : await supabase.from("closet_viaje_prendas").insert({ viaje_id: viaje.id, user_id: user.id, prenda_id: prendaId });
      if (error) aplicar(estaba);
      return !error;
    },
    [user, actualizar],
  );

  /** Borra el viaje y su maleta. Las prendas siguen en el closet. */
  const eliminarViaje = useCallback(
    async (viaje: Viaje): Promise<boolean> => {
      setViajes((prev) => prev.filter((v) => v.id !== viaje.id));
      const { error } = await supabase.from(CLAVE_VIAJES).delete().eq("id", viaje.id);
      if (error) setViajes((prev) => (prev.some((v) => v.id === viaje.id) ? prev : [viaje, ...prev]));
      return !error;
    },
    [setViajes],
  );

  return { viajes, cargando, crearViaje, renombrarViaje, alternarEnMaleta, eliminarViaje };
}

export type EstadoViajes = ReturnType<typeof useViajes>;
