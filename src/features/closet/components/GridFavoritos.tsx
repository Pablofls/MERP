"use client";
import EmptyState from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import type { Outfit } from "../lib/generarOutfit";
import type { OutfitFavorito } from "../hooks/useFavoritos";
import LienzoOutfit from "./LienzoOutfit";
import { BotonFavorito } from "./GeneradorOutfit";

interface Props {
  favoritos: OutfitFavorito[];
  /** Firma del outfit en pantalla, para marcar su tarjeta */
  firmaActual: string;
  onCargar: (o: Outfit) => void;
  onQuitar: (o: Outfit) => void;
}

/** Outfits guardados como mini collages; clic para ponerlo en el estudio. */
export default function GridFavoritos({ favoritos, firmaActual, onCargar, onQuitar }: Props) {
  if (!favoritos.length) {
    return (
      <EmptyState
        title="Aún no tienes outfits favoritos"
        description="Toca el corazón en un outfit para guardarlo aquí."
      />
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3">
      {favoritos.map((f) => (
        <div key={f.id} className="relative group">
          <button
            type="button"
            onClick={() => onCargar(f.outfit)}
            aria-label="Usar este outfit"
            className={cn(
              "block w-full rounded-2xl transition-shadow ring-offset-2 hover:ring-2 hover:ring-gray-200",
              f.firma === firmaActual && "ring-2 ring-blue-900 hover:ring-blue-900",
            )}
          >
            <LienzoOutfit outfit={f.outfit} />
          </button>
          <BotonFavorito activo onClick={() => onQuitar(f.outfit)} className="absolute top-2 right-2 z-30 w-8 h-8" />
        </div>
      ))}
    </div>
  );
}
