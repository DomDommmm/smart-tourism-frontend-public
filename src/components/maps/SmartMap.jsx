import { useEffect } from 'react';
import L from 'leaflet';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow
});

const DEFAULT_CENTER = [10.762622, 106.660172];

const hasCoordinates = (point) => (
  point &&
  Number.isFinite(Number(point.lat)) &&
  Number.isFinite(Number(point.lng))
);

const RecenterMap = ({ center }) => {
  const map = useMap();

  useEffect(() => {
    if (!center) return;
    map.setView(center, map.getZoom(), { animate: true });
  }, [center, map]);

  return null;
};

const SmartMap = ({
  center,
  markers = [],
  radiusKm,
  heightClass = 'h-[400px]',
  zoom = 13,
  showCenterMarker = true
}) => {
  const hasValidCenter = hasCoordinates(center);
  const mapCenter = hasValidCenter ? [Number(center.lat), Number(center.lng)] : DEFAULT_CENTER;
  const visibleMarkers = markers.filter(hasCoordinates);

  return (
    <div className={`relative z-0 overflow-hidden rounded-xl border border-slate-100 ${heightClass}`}>
      <MapContainer center={mapCenter} zoom={zoom} scrollWheelZoom className="h-full w-full z-0">
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterMap center={mapCenter} />
        {hasValidCenter && radiusKm && (
          <Circle
            center={mapCenter}
            radius={radiusKm * 1000}
            pathOptions={{
              color: '#2563EB',
              fillColor: '#2563EB',
              fillOpacity: 0.08,
              weight: 1
            }}
          />
        )}
        {hasValidCenter && showCenterMarker && (
          <Marker position={mapCenter}>
            <Popup>Your current location</Popup>
          </Marker>
        )}
        {visibleMarkers.map((marker) => (
          <Marker key={marker.id} position={[Number(marker.lat), Number(marker.lng)]}>
            <Popup>
              <div className="space-y-1">
                <div className="font-bold">{marker.title}</div>
                {marker.description && <div>{marker.description}</div>}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

export default SmartMap;
