"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { usePrendas } from "@/features/closet/hooks/usePrendas";
import { useOutfit } from "@/features/closet/hooks/useOutfit";
import { useFavoritos } from "@/features/closet/hooks/useFavoritos";
import { useViajes, type Viaje } from "@/features/closet/hooks/useViajes";
import { RANURAS } from "@/features/closet/lib/generarOutfit";
import { GRUPOS, grupoDe, type ClaveGrupo } from "@/features/closet/lib/catalogo";
import GridPrendas from "@/features/closet/components/GridPrendas";
import GeneradorOutfit from "@/features/closet/components/GeneradorOutfit";
import EditorMaleta from "@/features/closet/components/EditorMaleta";
import IconoMaleta from "@/features/closet/components/IconoMaleta";
import FiltroChips from "@/components/ui/FiltroChips";
import Modal from "@/components/ui/Modal";
import Skeleton from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import { useHotkey } from "@/lib/hooks/useHotkey";
import type { Prenda } from "@/lib/types";

type Vista = "prendas" | "outfit";

export default function ViajePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { prendas, cargando: cargandoPrendas } = usePrendas();
  const { viajes, cargando: cargandoViajes, renombrarViaje, alternarEnMaleta, eliminarViaje } = useViajes();
  const viaje = viajes.find((v) => v.id === id);

  if (!viaje) {
    if (cargandoViajes || cargandoPrendas) {
      return (
        <div className="max-w-[1640px] mx-auto px-4 lg:px-8 pt-6 space-y-4">
          <Skeleton className="h-28 rounded-2xl" />
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="aspect-square rounded-xl" />
            ))}
          </div>
        </div>
      );
    }
    return (
      <div className="max-w-md mx-auto px-4 pt-20 text-center">
        <IconoMaleta className="w-10 h-10 mx-auto text-gray-300" />
        <p className="mt-3 text-sm font-medium text-gray-700">Este viaje ya no existe</p>
        <Link href="/closet" className="mt-4 inline-block text-sm font-medium text-blue-900 hover:underline">
          Volver al closet
        </Link>
      </div>
    );
  }

  return (
    <Contenido
      key={viaje.id}
      viaje={viaje}
      closet={prendas}
      onRenombrar={(n) => renombrarViaje(viaje, n)}
      onAlternar={(p) => alternarEnMaleta(viaje, p.id)}
      onEliminar={async () => {
        router.replace("/closet");
        return eliminarViaje(viaje);
      }}
    />
  );
}

interface PropsContenido {
  viaje: Viaje;
  closet: Prenda[];
  onRenombrar: (nombre: string) => Promise<boolean>;
  onAlternar: (p: Prenda) => void;
  onEliminar: () => Promise<boolean>;
}

function Contenido({ viaje, closet, onRenombrar, onAlternar, onEliminar }: PropsContenido) {
  const enMaleta = useMemo(() => new Set(viaje.prendaIds), [viaje.prendaIds]);
  // Solo lo que va en la maleta, en el orden del closet
  const prendas = useMemo(() => closet.filter((p) => enMaleta.has(p.id)), [closet, enMaleta]);
  const [grupo, setGrupo] = useState<ClaveGrupo | null>(null);
  const [vista, setVista] = useState<Vista>("prendas");
  const [editando, setEditando] = useState(false);
  const [terminando, setTerminando] = useState(false);
  const estadoOutfit = useOutfit(prendas);
  const estadoFavoritos = useFavoritos(prendas);
  const editarHotkeyRef = useHotkey<HTMLButtonElement>("Editar maleta");
  const enOutfit = useMemo(
    () => new Set(RANURAS.map((r) => estadoOutfit.outfit[r]?.id).filter((id): id is string => !!id)),
    [estadoOutfit.outfit],
  );

  const opcionesFiltro = [
    { id: null, label: "Todo" },
    ...GRUPOS.filter((g) => prendas.some((p) => grupoDe(p.categoria) === g.clave)).map((g) => ({ id: g.clave, label: g.nombre })),
  ];

  return (
    <div className="max-w-[1640px] mx-auto px-4 lg:px-8 pt-6 pb-6 space-y-4">
      <Link
        href="/closet"
        className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-900 transition-colors"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
        </svg>
        Closet
      </Link>

      {/* Encabezado del viaje: azul para que siempre se note que estás dentro de una maleta */}
      <header className="rounded-2xl bg-blue-900 text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-11 h-11 shrink-0 rounded-xl bg-white/10 flex items-center justify-center">
            <IconoMaleta className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <NombreEditable nombre={viaje.nombre} onGuardar={onRenombrar} />
            <p className="text-xs text-white/60 mt-0.5">
              {viaje.dias} {viaje.dias === 1 ? "día" : "días"} · {prendas.length} {prendas.length === 1 ? "prenda" : "prendas"} en la maleta · los outfits solo usan lo que llevas
            </p>
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            ref={editarHotkeyRef}
            type="button"
            onClick={() => setEditando(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-white text-blue-900 text-xs font-semibold px-3.5 py-2 rounded-lg hover:bg-blue-50 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Agregar o sacar prendas
          </button>
          <button
            type="button"
            onClick={() => setTerminando(true)}
            title="Eliminar este viaje (tu ropa se queda en el closet)"
            className="flex items-center justify-center gap-1.5 text-white/80 text-xs font-medium px-3 py-2 rounded-lg border border-white/20 hover:bg-white/10 hover:text-white transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
            </svg>
            Terminar viaje
          </button>
        </div>
      </header>

      {prendas.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 py-14 px-6 text-center">
          <IconoMaleta className="w-9 h-9 mx-auto text-gray-300" />
          <p className="mt-3 text-sm font-medium text-gray-700">La maleta está vacía</p>
          <p className="mt-1 text-xs text-gray-400">Elige de tu closet lo que te vas a llevar.</p>
          <button
            type="button"
            onClick={() => setEditando(true)}
            className="mt-4 bg-blue-900 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-800 transition-colors"
          >
            Agregar prendas
          </button>
        </div>
      ) : (
        <>
          {/* Móvil: prendas u outfit */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-gray-100 rounded-lg lg:hidden">
            {(["prendas", "outfit"] as Vista[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVista(v)}
                className={cn(
                  "py-1.5 rounded-md text-sm font-medium transition-colors",
                  vista === v ? "bg-white text-gray-900 shadow-sm" : "text-gray-500",
                )}
              >
                {v === "prendas" ? "Maleta" : "Outfit"}
              </button>
            ))}
          </div>

          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-cols-[minmax(0,1fr)_minmax(640px,44%)] lg:gap-8 2xl:gap-10 lg:items-start">
            <section className={cn("min-w-0 space-y-4", vista !== "prendas" && "hidden lg:block")}>
              <FiltroChips opciones={opcionesFiltro} valor={grupo} onChange={(g) => setGrupo(g as ClaveGrupo | null)} atajos />
              <GridPrendas
                prendas={prendas}
                grupo={grupo}
                onSeleccionar={onAlternar}
                accion="sacar"
                enOutfit={enOutfit}
                onAlternarOutfit={estadoOutfit.puede ? estadoOutfit.alternarPrenda : undefined}
              />
            </section>

            <aside className={cn("lg:sticky lg:top-6 space-y-3", vista !== "outfit" && "hidden lg:block")}>
              <h2 className="hidden lg:block text-xs font-semibold text-gray-500 uppercase tracking-wide">Outfit del viaje</h2>
              <GeneradorOutfit prendas={prendas} estado={estadoOutfit} favoritos={estadoFavoritos} />
            </aside>
          </div>
        </>
      )}

      <EditorMaleta
        open={editando}
        onClose={() => setEditando(false)}
        nombreViaje={viaje.nombre}
        prendas={closet}
        enMaleta={enMaleta}
        onAlternar={onAlternar}
      />
      <ConfirmarTerminar
        open={terminando}
        viaje={viaje}
        prendas={prendas.length}
        onClose={() => setTerminando(false)}
        onConfirmar={onEliminar}
      />
    </div>
  );
}

/** Nombre del viaje; un toque lo vuelve editable. */
function NombreEditable({ nombre, onGuardar }: { nombre: string; onGuardar: (n: string) => Promise<boolean> }) {
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState(nombre);

  const guardar = () => {
    setEditando(false);
    if (valor.trim()) onGuardar(valor);
    else setValor(nombre);
  };

  if (editando) {
    return (
      <input
        autoFocus
        value={valor}
        maxLength={60}
        onChange={(e) => setValor(e.target.value)}
        onBlur={guardar}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setValor(nombre);
            setEditando(false);
          }
        }}
        aria-label="Nombre del viaje"
        className="w-full max-w-sm bg-white/10 rounded-md px-2 -mx-2 py-0.5 text-lg font-bold text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/40"
      />
    );
  }
  return (
    <button
      type="button"
      onClick={() => {
        setValor(nombre);
        setEditando(true);
      }}
      title="Cambiar nombre"
      className="group flex items-center gap-1.5 max-w-full text-left"
    >
      <h1 className="text-lg font-bold truncate">{nombre}</h1>
      <svg className="w-3.5 h-3.5 shrink-0 text-white/40 group-hover:text-white/80 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Z" />
      </svg>
    </button>
  );
}

function ConfirmarTerminar({
  open,
  viaje,
  prendas,
  onClose,
  onConfirmar,
}: {
  open: boolean;
  viaje: Viaje;
  prendas: number;
  onClose: () => void;
  onConfirmar: () => Promise<boolean>;
}) {
  const [ocupado, setOcupado] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title="¿Ya regresaste?" className="sm:max-w-sm">
      <p className="text-sm text-gray-600">
        Se elimina el viaje <span className="font-semibold text-gray-900">{viaje.nombre}</span> y su maleta.
      </p>
      <p className="mt-2 flex items-start gap-2 rounded-lg bg-stone-100 px-3 py-2 text-xs text-gray-600">
        <svg className="w-4 h-4 shrink-0 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
        </svg>
        {prendas > 0
          ? `Tus ${prendas} ${prendas === 1 ? "prenda se queda" : "prendas se quedan"} en tu closet, no se borra ninguna.`
          : "Tu closet no cambia."}
      </p>
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            await onConfirmar();
          }}
          className="flex-1 py-2.5 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-40 transition-colors"
        >
          Eliminar viaje
        </button>
      </div>
    </Modal>
  );
}
