import React, { useEffect, useRef, useState } from "react";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import useRobotoContext from "../hooks/useRobotoContext";
import { CoordinatesI, UCAB_GUAYANA_LOCATION } from "../hooks/useRobotoLocation";

// Fix for default marker icons in React-Leaflet
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })
  ._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

interface MarkerType {
  position: L.LatLngExpression;
  id: number;
}

const MAX_TRAIL_POINTS = 200;

const MapClickHandler: React.FC<{
  onMapClick: (event: L.LeafletMouseEvent) => void;
}> = ({ onMapClick }) => {
  const map = useMap();

  useEffect(() => {
    map.on("click", onMapClick);
    return () => {
      map.off("click", onMapClick);
    };
  }, [map, onMapClick]);

  return null;
};

const MapFollower: React.FC<{
  coordinates: CoordinatesI | null;
  followRobot: boolean;
  onUserDrag: () => void;
}> = ({ coordinates, followRobot, onUserDrag }) => {
  const map = useMap();
  const hasCenteredOnceRef = useRef(false);

  useEffect(() => {
    map.on("dragstart", onUserDrag);
    return () => {
      map.off("dragstart", onUserDrag);
    };
  }, [map, onUserDrag]);

  useEffect(() => {
    if (!coordinates || !followRobot) return;

    const target: [number, number] = [
      coordinates.latitude,
      coordinates.longitude,
    ];

    if (!hasCenteredOnceRef.current) {
      hasCenteredOnceRef.current = true;
      map.setView(target, Math.max(map.getZoom(), 16), { animate: true });
    } else {
      map.panTo(target, { animate: true });
    }
  }, [coordinates, followRobot, map]);

  return null;
};

export const MapComponent: React.FC = () => {
  const { coordinates, robotoLocation, socket, enabledModules } =
    useRobotoContext();
  const [markers, setMarkers] = useState<MarkerType[]>([]);
  const [followRobot, setFollowRobot] = useState(true);
  const [trail, setTrail] = useState<[number, number][]>([]);

  useEffect(() => {
    if (!coordinates) return;

    setTrail((prev) => {
      const nextPoint: [number, number] = [
        coordinates.latitude,
        coordinates.longitude,
      ];
      const last = prev[prev.length - 1];
      if (
        last &&
        last[0] === nextPoint[0] &&
        last[1] === nextPoint[1]
      ) {
        return prev;
      }
      const updated = [...prev, nextPoint];
      return updated.length > MAX_TRAIL_POINTS
        ? updated.slice(updated.length - MAX_TRAIL_POINTS)
        : updated;
    });
  }, [coordinates]);

  const handleMapClick = (event: L.LeafletMouseEvent) => {
    if (!enabledModules.gps) return;
    const newMarker: MarkerType = {
      position: event.latlng,
      id: Date.now(),
    };
    setMarkers((prev) => [...prev, newMarker]);
    if (!socket) return;
    socket.emit("change-target", newMarker);
  };

  const removeMarker = (id: number) => {
    setMarkers((prev) => prev.filter((marker) => marker.id !== id));
  };

  return (
    <div className="relative h-[200px] sm:h-[300px] rounded-lg overflow-hidden">
      <MapContainer
        center={[
          UCAB_GUAYANA_LOCATION.latitude,
          UCAB_GUAYANA_LOCATION.longitude,
        ]}
        zoom={13}
        style={{ height: "100%", width: "100%" }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapFollower
          coordinates={coordinates}
          followRobot={followRobot}
          onUserDrag={() => setFollowRobot(false)}
        />
        {trail.length > 1 && (
          <Polyline
            positions={trail}
            pathOptions={{ color: "#3b82f6", weight: 3, opacity: 0.75 }}
          />
        )}
        {coordinates && (
          <>
            <CircleMarker
              center={[coordinates.latitude, coordinates.longitude]}
              radius={14}
              pathOptions={{
                color: "#3b82f6",
                fillColor: "#3b82f6",
                fillOpacity: 0.2,
                weight: 1,
              }}
            />
            <CircleMarker
              center={[coordinates.latitude, coordinates.longitude]}
              radius={7}
              pathOptions={{
                color: "#ffffff",
                fillColor: "#2563eb",
                fillOpacity: 1,
                weight: 2,
              }}
            >
              <Popup>
                <strong>Ubicación del Robot</strong>
                <br />
                Lat: {coordinates.latitude.toFixed(5)}°
                <br />
                Lng: {coordinates.longitude.toFixed(5)}°
                {robotoLocation.orientation !== null && (
                  <>
                    <br />
                    Orientación: {robotoLocation.orientation.toFixed(2)}°
                  </>
                )}
                {robotoLocation.speed !== null && (
                  <>
                    <br />
                    Velocidad: {robotoLocation.speed.toFixed(2)}
                  </>
                )}
              </Popup>
            </CircleMarker>
          </>
        )}
        {markers.map((marker) => (
          <Marker key={marker.id} position={marker.position}>
            <Popup>
              Marker {marker.id}
              <br />
              {L.latLng(marker.position).lat.toFixed(4)}°,{" "}
              {L.latLng(marker.position).lng.toFixed(4)}°
              <br />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeMarker(marker.id);
                }}
              >
                Eliminar
              </button>
            </Popup>
          </Marker>
        ))}
        <MapClickHandler onMapClick={handleMapClick} />
      </MapContainer>

      {coordinates && !followRobot && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setFollowRobot(true);
          }}
          className="absolute top-2 right-2 z-[1000] bg-gray-900/85 hover:bg-gray-800 text-white text-xs font-medium px-2.5 py-1.5 rounded-md border border-gray-700 shadow"
        >
          Centrar en robot
        </button>
      )}
    </div>
  );
};