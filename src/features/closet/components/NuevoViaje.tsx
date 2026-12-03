"use client";
import { useMemo, useState } from "react";
import Modal from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import type { Prenda } from "@/lib/types";
import { CLIMAS, DIAS_MAX, DIAS_MIN, TIPOS_MALETA, etiquetaCantidad, armarMaleta, contarPorTipo, type Clima } from "../lib/maleta";
import ImagenPrenda from "./ImagenPrenda";
import IconoMaleta from "./IconoMaleta";

interface Props {
  open: boolean;
  onClose: () => void;
  prendas: Prenda[];
  /** En cuántos outfits favoritos aparece cada prenda: se prefieren al armar la maleta */
  usosFavoritos: Map<string, number>;
  onCrear: (nombre: string, dias: number, prendaIds: string[]) => Promise<string | null>;
  /** Se llama con el id del viaje recién creado */
  onCreado: (id: string) => void;
}

export default function NuevoViaje(props: Props) {
  return (
    <Modal open={props.open} onClose={props.onClose} title="Nuevo viaje">
      {props.open && <Form {...props} />}
    </Modal>
  );
}

function Form({ onClose, prendas, usosFavoritos, onCrear, onCreado }: Props) {
  const [nombre, setNombre] = useState("");
  const [dias, setDias] = useState(5);
  const [clima, setClima] = useState<Clima>("templado");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maleta = useMemo(
    () => armarMaleta(prendas, dias, clima, { usosFavoritos }),
    [prendas, dias, clima, usosFavoritos],
  );
  const conteo = contarPorTipo(maleta);

  const cambiarDias = (n: number) => setDias(Math.max(DIAS_MIN, Math.min(DIAS_MAX, Math.round(n) || DIAS_MIN)));

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setError(null);
    const id = await onCrear(nombre.trim() || "Mi viaje", dias, maleta.map((p) => p.id));
    setOcupado(false);
    if (id) onCreado(id);
    else setError("No se pudo crear el viaje. Intenta de nuevo.");
  }

  return (
    <form onSubmit={crear} className="space-y-5">
      <label className="block">
        <span className="text-xs font-medium text-gray-500">¿A dónde vas?</span>
        <input
          autoFocus
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          maxLength={60}
          placeholder="Europa"
          className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-900/30 focus:border-blue-900"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <span className="text-xs font-medium text-gray-500">Días</span>
          <div className="mt-1 flex items-center rounded-lg border border-gray-200">
            <BotonPaso etiqueta="Menos días" onClick={() => cambiarDias(dias - 1)} disabled={dias <= DIAS_MIN}>−</BotonPaso>
            <input
              type="number"
              inputMode="numeric"
              min={DIAS_MIN}
              max={DIAS_MAX}
              value={dias}
              onChange={(e) => cambiarDias(Number(e.target.value))}
              aria-label="Días de viaje"
              className="w-full min-w-0 text-center text-sm font-semibold text-gray-900 py-2 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
            <BotonPaso etiqueta="Más días" onClick={() => cambiarDias(dias + 1)} disabled={dias >= DIAS_MAX}>+</BotonPaso>
          </div>
        </div>
        <div>
          <span className="text-xs font-medium text-gray-500">Clima</span>
          <div className="mt-1 grid grid-cols-3 gap-0.5 p-0.5 rounded-lg bg-gray-100">
            {CLIMAS.map((c) => (
              <button
                key={c.clave}
                type="button"
                onClick={() => setClima(c.clave)}
                aria-pressed={clima === c.clave}
                className={cn(
                  "py-1.5 rounded-md text-xs font-medium transition-colors",
                  clima === c.clave ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700",
                )}
              >
                {c.nombre}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Vista previa de la maleta */}
      <div className="rounded-2xl bg-stone-100 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm font-semibold text-gray-800">
            <IconoMaleta className="w-4 h-4 text-blue-900" />
            Tu maleta: {maleta.length} {maleta.length === 1 ? "prenda" : "prendas"}
          </p>
          <span className="text-[11px] text-gray-400">Luego la ajustas</span>
        </div>
        {maleta.length > 0 ? (
          <>
            <div className="flex flex-wrap gap-1.5">
              {TIPOS_MALETA.filter((t) => conteo[t]).map((t) => (
                <span key={t} className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-gray-600">
                  {etiquetaCantidad(t, conteo[t]!)}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-1">
              {maleta.slice(0, 16).map((p) => (
                <div key={p.id} className="w-10 h-10 rounded-lg bg-white p-1">
                  <ImagenPrenda prenda={p} className="w-full h-full drop-shadow-none" />
                </div>
              ))}
              {maleta.length > 16 && (
                <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center text-[11px] font-semibold text-gray-500">
                  +{maleta.length - 16}
                </div>
              )}
            </div>
          </>
        ) : (
          <p className="text-xs text-gray-500">Tu closet está vacío: crea el viaje y agrega prendas después.</p>
        )}
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={ocupado}
          className="flex-1 py-2.5 rounded-lg bg-blue-900 text-white text-sm font-medium hover:bg-blue-800 disabled:opacity-40 transition-colors"
        >
          {ocupado ? "Armando…" : "Armar maleta"}
        </button>
      </div>
    </form>
  );
}

function BotonPaso({
  children,
  etiqueta,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  etiqueta: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={etiqueta}
      className="w-10 shrink-0 py-2 text-lg leading-none text-gray-500 hover:text-gray-900 disabled:opacity-30 transition-colors"
    >
      {children}
    </button>
  );
}
