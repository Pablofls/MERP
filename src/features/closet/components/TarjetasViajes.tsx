"use client";
import Link from "next/link";
import type { Prenda } from "@/lib/types";
import type { Viaje } from "../hooks/useViajes";
import ImagenPrenda from "./ImagenPrenda";
import IconoMaleta from "./IconoMaleta";

interface Props {
  viajes: Viaje[];
  prendas: Prenda[];
  onNuevo: () => void;
}

/** Fila de viajes en el Closet: cada tarjeta abre su maleta; la última crea uno nuevo. */
export default function TarjetasViajes({ viajes, prendas, onNuevo }: Props) {
  if (!viajes.length) return null;
  const porId = new Map(prendas.map((p) => [p.id, p]));

  return (
    <section aria-label="Viajes" className="space-y-2">
      <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Viajes</h2>
      <div className="flex gap-3 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
        {viajes.map((v) => {
          const muestra = v.prendaIds.map((id) => porId.get(id)).filter((p): p is Prenda => !!p);
          return (
            <Link
              key={v.id}
              href={`/closet/viaje/${v.id}`}
              className="group shrink-0 w-64 flex items-center gap-3 rounded-2xl bg-blue-900 p-3 pr-4 text-white shadow-sm hover:bg-blue-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-900"
            >
              <div className="relative w-14 h-14 shrink-0 rounded-xl bg-white/10 flex items-center justify-center">
                {muestra.length ? (
                  <div className="grid grid-cols-2 gap-0.5 w-12 h-12">
                    {muestra.slice(0, 4).map((p) => (
                      <div key={p.id} className="rounded-md bg-white/90 p-0.5">
                        <ImagenPrenda prenda={p} className="w-full h-full drop-shadow-none" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <IconoMaleta className="w-6 h-6 text-white/70" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{v.nombre}</p>
                <p className="text-[11px] text-white/60">
                  {v.dias} {v.dias === 1 ? "día" : "días"} · {muestra.length} {muestra.length === 1 ? "prenda" : "prendas"}
                </p>
              </div>
              <svg className="w-4 h-4 shrink-0 text-white/50 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
              </svg>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onNuevo}
          className="shrink-0 w-40 flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-200 text-sm font-medium text-gray-500 hover:border-blue-900/40 hover:text-blue-900 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Nuevo viaje
        </button>
      </div>
    </section>
  );
}
