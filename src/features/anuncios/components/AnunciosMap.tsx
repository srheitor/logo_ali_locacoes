import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { AttributionControl, MapContainer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { Anuncio, Campus } from '@/shared/types/domain';
import { cn, formatCurrency } from '@/shared/utils';
import { MapBaseLayer, SeletorCamadaMapa, type TipoMapa } from './MapBaseLayer';

/** Marcador em formato de "etiqueta de preço" (evita problemas com os ícones PNG padrão do Leaflet). */
const priceIcon = (valor: number, active: boolean) =>
  L.divIcon({
    className: '',
    html: `<div class="price-pin ${active ? 'active' : ''}">${formatCurrency(valor).replace(',00', '')}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });

const campusIcon = L.divIcon({
  className: '',
  html: '<div class="campus-pin">🎓</div>',
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

/** Recalcula o tamanho do mapa quando o contêiner é criado ou redimensionado (evita tiles cortados). */
function MapResizeHandler() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const invalidate = () => map.invalidateSize();
    const raf = requestAnimationFrame(invalidate);
    const observer = new ResizeObserver(invalidate);
    observer.observe(container);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [map]);
  return null;
}

const SMOOTH_FLY_OPTIONS = {
  duration: 0.85,
  easeLinearity: 0.25,
} as const;

const BOUNDS_PADDING: [number, number] = [48, 48];

/**
 * Enquadra o mapa de forma suave.
 * Ao trocar de card no hover, mantém o enquadramento atual enquanto a nova rota carrega,
 * evitando o efeito brusco de zoom out para todos os imóveis seguido de zoom in.
 */
function FitBounds({
  anuncios,
  campus,
  selectedId,
  rota,
}: {
  anuncios: Anuncio[];
  campus?: Campus;
  selectedId?: string;
  rota?: Array<[number, number]>;
}) {
  const map = useMap();
  const initializedRef = useRef(false);
  const lastDatasetKeyRef = useRef('');
  const lastTargetKeyRef = useRef('');

  const datasetPoints = useMemo(() => {
    const pts: Array<[number, number]> = anuncios.map((a) => [a.latitude, a.longitude]);
    if (campus) pts.push([campus.latitude, campus.longitude]);
    return pts;
  }, [anuncios, campus]);

  const datasetKey = useMemo(() => datasetPoints.map((p) => p.join(',')).join('|'), [datasetPoints]);

  const routePoints = useMemo(() => {
    if (!rota || rota.length === 0 || !selectedId) return null;
    const selecionado = anuncios.find((a) => a.id === selectedId);
    if (!selecionado) return null;
    const pts: Array<[number, number]> = [[selecionado.latitude, selecionado.longitude]];
    if (campus) pts.push([campus.latitude, campus.longitude]);
    pts.push(...rota);
    return pts;
  }, [anuncios, campus, rota, selectedId]);

  const routeKey = useMemo(() => {
    if (!routePoints || !selectedId) return '';
    const campusPart = campus ? `${campus.latitude},${campus.longitude}` : '';
    const last = routePoints[routePoints.length - 1];
    return `${selectedId}:${campusPart}:${routePoints.length}:${last.join(',')}`;
  }, [campus, routePoints, selectedId]);

  useEffect(() => {
    const datasetChanged = datasetKey !== lastDatasetKeyRef.current;

    let targetPoints: Array<[number, number]> | null = null;
    let targetKey = '';

    if (routePoints) {
      targetPoints = routePoints;
      targetKey = `route:${routeKey}`;
    } else if (!initializedRef.current || datasetChanged || !selectedId) {
      targetPoints = datasetPoints;
      targetKey = `dataset:${datasetKey}`;
    }

    lastDatasetKeyRef.current = datasetKey;

    if (!targetPoints || targetPoints.length === 0) return;
    if (targetKey === lastTargetKeyRef.current) return;
    lastTargetKeyRef.current = targetKey;

    const animate = initializedRef.current;
    initializedRef.current = true;

    if (targetPoints.length === 1) {
      if (animate) {
        map.flyTo(targetPoints[0], 15, SMOOTH_FLY_OPTIONS);
      } else {
        map.setView(targetPoints[0], 15, { animate: false });
      }
      return;
    }

    const bounds = L.latLngBounds(targetPoints);
    if (animate) {
      map.flyToBounds(bounds, {
        padding: BOUNDS_PADDING,
        maxZoom: 15,
        ...SMOOTH_FLY_OPTIONS,
      });
    } else {
      map.fitBounds(bounds, { padding: BOUNDS_PADDING, maxZoom: 15, animate: false });
    }
  }, [datasetKey, datasetPoints, map, routeKey, routePoints, selectedId]);

  return null;
}

interface AnunciosMapProps {
  anuncios: Anuncio[];
  campus?: Campus;
  campusLabel?: string;
  selectedId?: string;
  onSelect?: (id: string) => void;
  linkTo?: (id: string) => string;
  /** Rota pelas ruas até o campus ([lat, lng]), desenhada como linha. */
  rota?: Array<[number, number]>;
  className?: string;
}

/** RF06 — mapa interativo com marcadores dos imóveis e do campus do estudante. */
export function AnunciosMap({ anuncios, campus, campusLabel, selectedId, onSelect, linkTo, rota, className }: AnunciosMapProps) {
  const [tipoMapa, setTipoMapa] = useState<TipoMapa>('mapa');

  return (
    <div className={cn('relative', className ?? 'h-full w-full')}>
      <MapContainer
        center={[-21.7642, -43.3496]}
        zoom={14}
        zoomSnap={0.25}
        zoomDelta={0.5}
        scrollWheelZoom
        attributionControl={false}
        className="h-full w-full"
      >
        <MapBaseLayer tipo={tipoMapa} />
        {/* prefix={false} remove a bandeira/logotipo do Leaflet, mantendo a atribuição da camada ativa */}
        <AttributionControl position="bottomright" prefix={false} />
        <MapResizeHandler />
        <FitBounds anuncios={anuncios} campus={campus} selectedId={selectedId} rota={rota} />
        {rota && (
          <>
            {/* contorno branco por baixo para a linha se destacar sobre o mapa */}
            <Polyline positions={rota} pathOptions={{ color: '#ffffff', weight: 8, opacity: 0.9 }} />
            <Polyline positions={rota} pathOptions={{ color: '#0d9488', weight: 5, opacity: 0.95 }} />
          </>
        )}
        {campus && (
          <Marker position={[campus.latitude, campus.longitude]} icon={campusIcon} zIndexOffset={1000}>
            <Popup>
              <strong>{campusLabel ?? campus.nome}</strong>
              <br />
              {campus.endereco}
            </Popup>
          </Marker>
        )}
        {anuncios.map((a) => (
          <Marker
            key={a.id}
            position={[a.latitude, a.longitude]}
            icon={priceIcon(a.valor_aluguel, a.id === selectedId)}
            zIndexOffset={a.id === selectedId ? 500 : 0}
            eventHandlers={{ click: () => onSelect?.(a.id) }}
          >
            <Popup>
              <strong>{a.titulo}</strong>
              <br />
              {formatCurrency(a.valor_aluguel)} · {a.bairro}
              {linkTo && (
                <>
                  <br />
                  <Link to={linkTo(a.id)}>Ver anúncio →</Link>
                </>
              )}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      <SeletorCamadaMapa tipo={tipoMapa} onChange={setTipoMapa} />
    </div>
  );
}
