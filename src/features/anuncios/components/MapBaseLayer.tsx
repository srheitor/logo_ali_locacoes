import { Map as MapIcon, Satellite } from 'lucide-react';
import { TileLayer } from 'react-leaflet';
import { cn } from '@/shared/utils';

export type TipoMapa = 'mapa' | 'satelite';

/** Camada de tiles do mapa: visualização padrão (OpenStreetMap) ou satélite (Esri World Imagery + rótulos). */
export function MapBaseLayer({ tipo }: { tipo: TipoMapa }) {
  if (tipo === 'satelite') {
    return (
      <>
        <TileLayer
          key="esri-satelite"
          attribution='Imagens &copy; <a href="https://www.esri.com/">Esri</a>'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          maxNativeZoom={18}
          maxZoom={19}
        />
        <TileLayer
          key="esri-rotulos"
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
          maxNativeZoom={18}
          maxZoom={19}
        />
      </>
    );
  }

  return (
    <TileLayer
      key="osm-padrao"
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    />
  );
}

/** Controle flutuante para alternar entre o mapa padrão e a visão por satélite. */
export function SeletorCamadaMapa({
  tipo,
  onChange,
}: {
  tipo: TipoMapa;
  onChange: (tipo: TipoMapa) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Tipo de visualização do mapa"
      className="absolute bottom-3 left-3 z-[1000] inline-flex rounded-lg border border-slate-200 bg-white/95 p-0.5 shadow-md backdrop-blur"
    >
      <button
        type="button"
        onClick={() => onChange('mapa')}
        aria-pressed={tipo === 'mapa'}
        className={cn(
          'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition',
          tipo === 'mapa' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100',
        )}
      >
        <MapIcon size={13} />
        Mapa
      </button>
      <button
        type="button"
        onClick={() => onChange('satelite')}
        aria-pressed={tipo === 'satelite'}
        className={cn(
          'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition',
          tipo === 'satelite' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100',
        )}
      >
        <Satellite size={13} />
        Satélite
      </button>
    </div>
  );
}
