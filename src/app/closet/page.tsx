"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { usePrendas } from "@/features/closet/hooks/usePrendas";
import { useOutfit } from "@/features/closet/hooks/useOutfit";
import { useFavoritos, usosEnFavoritos } from "@/features/closet/hooks/useFavoritos";
import { useViajes } from "@/features/closet/hooks/useViajes";
import { RANURAS, firmaOutfit, type Outfit } from "@/features/closet/lib/generarOutfit";
import { GRUPOS, grupoDe, type ClaveGrupo } from "@/features/closet/lib/catalogo";
import GridPrendas from "@/features/closet/components/GridPrendas";
import GeneradorOutfit from "@/features/closet/components/GeneradorOutfit";
import GridFavoritos from "@/features/closet/components/GridFavoritos";
import AgregarPrenda from "@/features/closet/components/AgregarPrenda";
import DetallePrenda from "@/features/closet/components/DetallePrenda";
import NuevoViaje from "@/features/closet/components/NuevoViaje";
import TarjetasViajes from "@/features/closet/components/TarjetasViajes";
import IconoMaleta from "@/features/closet/components/IconoMaleta";
import FiltroChips from "@/components/ui/FiltroChips";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import { useHotkey } from "@/lib/hooks/useHotkey";
import type { Prenda } from "@/lib/types";

type Vista = "prendas" | "outfit";

const FAVORITOS = "favoritos";

export default function ClosetPage() {
  const { prendas, cargando, agregarPrenda, editarPrenda, eliminarPrenda } = usePrendas();
  const [agregando, setAgregando] = useState(false);
  const [seleccionada, setSeleccionada] = useState<Prenda | null>(null);
  const [grupo, setGrupo] = useState<ClaveGrupo | typeof FAVORITOS | null>(null);
  const [vista, setVista] = useState<Vista>("prendas");
  const estadoOutfit = useOutfit(prendas);
  const estadoFavoritos = useFavoritos(prendas);
  const agregarHotkeyRef = useHotkey<HTMLButtonElement>("Agregar");
  const viajeHotkeyRef = useHotkey<HTMLButtonElement>("Viaje");
  const router = useRouter();
  const { viajes, crearViaje } = useViajes();
  const [creandoViaje, setCreandoViaje] = useState(false);
  const usosFavoritos = useMemo(() => usosEnFavoritos(estadoFavoritos.favoritos), [estadoFavoritos.favoritos]);
  const enOutfit = useMemo(
    () => new Set(RANURAS.map((r) => estadoOutfit.outfit[r]?.id).filter((id): id is string => !!id)),
    [estadoOutfit.outfit],
  );

  const opcionesFiltro = [
    { id: null, label: "Todo" },
    { id: FAVORITOS, label: "Favoritos" },
    ...GRUPOS.filter((g) => prendas.some((p) => grupoDe(p.categoria) === g.clave)).map((g) => ({ id: g.clave, label: g.nombre })),
  ];

  const cargarFavorito = (o: Outfit) => {
    estadoOutfit.cargar(o);
    setVista("outfit"); // en móvil muestra el outfit; en escritorio ambos están a la vista
  };

  return (
    <div className="max-w-[1640px] mx-auto px-4 lg:px-8 pt-6 pb-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Closet</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            {prendas.length} {prendas.length === 1 ? "prenda" : "prendas"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            ref={viajeHotkeyRef}
            onClick={() => setCreandoViaje(true)}
            title="Arma una maleta y genera outfits solo con lo que llevas"
            className="flex items-center gap-1.5 border border-gray-200 bg-white text-gray-700 text-xs font-medium px-3 py-1.5 rounded-md hover:border-gray-300 hover:text-gray-900 transition-colors"
          >
            <IconoMaleta className="w-3.5 h-3.5" />
            Viaje
          </button>
          <button
            ref={agregarHotkeyRef}
            onClick={() => setAgregando(true)}
            data-tutorial-id="btn-agregar-prenda"
            className="flex items-center gap-1.5 bg-blue-900 text-white text-xs font-medium px-3 py-1.5 rounded-md hover:bg-blue-800 transition-colors"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Agregar
          </button>
        </div>
      </div>

      <TarjetasViajes viajes={viajes} prendas={prendas} onNuevo={() => setCreandoViaje(true)} />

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
            {v === "prendas" ? "Prendas" : "Outfit"}
          </button>
        ))}
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-cols-[minmax(0,1fr)_minmax(640px,44%)] lg:gap-8 2xl:gap-10 lg:items-start">
        <section className={cn("min-w-0", vista !== "prendas" && "hidden lg:block")}>
          {cargando && prendas.length === 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3 pt-2">
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="aspect-square rounded-xl" />
              ))}
            </div>
          ) : prendas.length === 0 ? (
            <div className="text-center">
              <EmptyState title="Tu closet está vacío" description="Sube una foto de una prenda y recorta su contorno para empezar." />
              <button
                onClick={() => setAgregando(true)}
                className="bg-blue-900 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-800 transition-colors"
              >
                Agregar prenda
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <FiltroChips
                opciones={opcionesFiltro}
                valor={grupo}
                onChange={(id) => setGrupo(id as ClaveGrupo | typeof FAVORITOS | null)}
                atajos
              />
              {grupo === FAVORITOS ? (
                <GridFavoritos
                  favoritos={estadoFavoritos.favoritos}
                  firmaActual={firmaOutfit(estadoOutfit.outfit)}
                  onCargar={cargarFavorito}
                  onQuitar={estadoFavoritos.alternarFavorito}
                />
              ) : (
                <GridPrendas
                  prendas={prendas}
                  grupo={grupo}
                  onSeleccionar={setSeleccionada}
                  enOutfit={enOutfit}
                  onAlternarOutfit={estadoOutfit.puede ? estadoOutfit.alternarPrenda : undefined}
                />
              )}
            </div>
          )}
        </section>

        <aside className={cn("lg:sticky lg:top-6 space-y-3", vista !== "outfit" && "hidden lg:block")}>
          <h2 className="hidden lg:block text-xs font-semibold text-gray-500 uppercase tracking-wide">Outfit</h2>
          <GeneradorOutfit prendas={prendas} estado={estadoOutfit} favoritos={estadoFavoritos} />
        </aside>
      </div>

      <AgregarPrenda open={agregando} onClose={() => setAgregando(false)} onGuardar={agregarPrenda} />
      <NuevoViaje
        open={creandoViaje}
        onClose={() => setCreandoViaje(false)}
        prendas={prendas}
        usosFavoritos={usosFavoritos}
        onCrear={crearViaje}
        onCreado={(id) => {
          setCreandoViaje(false);
          router.push(`/closet/viaje/${id}`);
        }}
      />
      <DetallePrenda
        prenda={seleccionada}
        onClose={() => setSeleccionada(null)}
        onGuardar={editarPrenda}
        onEliminar={eliminarPrenda}
      />
    </div>
  );
}
