"use client";
import { useState } from "react";
import Modal from "@/components/ui/Modal";
import EmptyState from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import type { Prenda } from "@/lib/types";
import { CATEGORIAS, GRUPOS, etiquetaCategoria, grupoDe, type ClaveGrupo } from "../lib/catalogo";
import ImagenPrenda from "./ImagenPrenda";

type Filtro = "todo" | "dentro" | "fuera";

interface Props {
  open: boolean;
  onClose: () => void;
  nombreViaje: string;
  /** Todo el closet */
  prendas: Prenda[];
  enMaleta: Set<string>;
  onAlternar: (p: Prenda) => void;
}

/**
 * Explorar el closet para armar la maleta: un toque mete o saca la prenda (solo de la maleta, nunca del closet).
 * Se guarda al momento.
 */
export default function EditorMaleta({ open, onClose, nombreViaje, prendas, enMaleta, onAlternar }: Props) {
  const [filtro, setFiltro] = useState<Filtro>("todo");
  const [grupo, setGrupo] = useState<ClaveGrupo | null>(null);

  const dentro = prendas.filter((p) => enMaleta.has(p.id)).length;
  const visibles = prendas.filter(
    (p) =>
      (filtro === "todo" || (filtro === "dentro") === enMaleta.has(p.id)) && (!grupo || grupoDe(p.categoria) === grupo),
  );
  const secciones = CATEGORIAS.map((c) => ({ c, items: visibles.filter((p) => p.categoria === c.clave) })).filter(
    (s) => s.items.length,
  );
  const gruposConPrendas = GRUPOS.filter((g) => prendas.some((p) => grupoDe(p.categoria) === g.clave));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Maleta · ${nombreViaje}`}
      className="sm:max-w-3xl sm:h-[85dvh] sm:flex sm:flex-col"
      bodyClassName="sm:flex-1 sm:min-h-0 sm:flex sm:flex-col !px-0 !py-0"
    >
      <div className="px-5 pt-4 pb-3 space-y-3 border-b border-gray-100">
        <div className="grid grid-cols-3 gap-1 p-1 bg-gray-100 rounded-lg">
          {(
            [
              ["todo", `Todo el closet · ${prendas.length}`],
              ["dentro", `En la maleta · ${dentro}`],
              ["fuera", `Fuera · ${prendas.length - dentro}`],
            ] as [Filtro, string][]
          ).map(([f, texto]) => (
            <button
              key={f}
              type="button"
              onClick={() => setFiltro(f)}
              className={cn(
                "py-1.5 rounded-md text-xs font-medium transition-colors truncate px-1",
                filtro === f ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700",
              )}
            >
              {texto}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
          {[{ clave: null, nombre: "Todas" }, ...gruposConPrendas].map((g) => (
            <button
              key={g.clave ?? "todas"}
              type="button"
              onClick={() => setGrupo(g.clave)}
              className={cn(
                "shrink-0 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors",
                grupo === g.clave ? "bg-blue-900 border-blue-900 text-white" : "bg-white border-gray-200 text-gray-600 hover:border-gray-300",
              )}
            >
              {g.nombre}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 py-4 space-y-5 sm:flex-1 sm:overflow-y-auto">
        {secciones.length === 0 ? (
          <EmptyState
            title={filtro === "dentro" ? "Nada de esto en la maleta" : filtro === "fuera" ? "Ya llevas todo" : "Nada por aquí"}
            description={filtro === "dentro" ? "Toca prendas en “Todo el closet” para meterlas." : undefined}
          />
        ) : (
          secciones.map(({ c, items }) => (
            <section key={c.clave}>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{etiquetaCategoria(c)}</h3>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {items.map((p) => {
                  const va = enMaleta.has(p.id);
                  const nombre = p.nombre || "la prenda";
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onAlternar(p)}
                      aria-pressed={va}
                      title={va ? `Sacar ${nombre} de la maleta` : `Meter ${nombre} a la maleta`}
                      className={cn(
                        "relative aspect-square rounded-xl p-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-900",
                        va ? "bg-blue-50 ring-2 ring-inset ring-blue-900" : "bg-stone-100 hover:bg-stone-200/70",
                      )}
                    >
                      <ImagenPrenda prenda={p} className={cn("w-full h-full transition-opacity", !va && "opacity-50")} />
                      <span
                        aria-hidden
                        className={cn(
                          "absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full shadow-sm transition-colors",
                          va ? "bg-blue-900 text-white" : "bg-white text-gray-400",
                        )}
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d={va ? "m4.5 12.75 6 6 9-13.5" : "M12 4.5v15m7.5-7.5h-15"} />
                        </svg>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>

      <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between gap-3 bg-white sticky bottom-0">
        <p className="text-xs text-gray-500">
          <span className="font-semibold text-gray-900">{dentro}</span> {dentro === 1 ? "prenda" : "prendas"} en la maleta ·
          sacar una no la borra de tu closet
        </p>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 px-5 py-2 rounded-lg bg-blue-900 text-white text-sm font-medium hover:bg-blue-800 transition-colors"
        >
          Listo
        </button>
      </div>
    </Modal>
  );
}
