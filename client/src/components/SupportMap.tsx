import React, { useEffect, useRef } from "react";
import L from "leaflet";

export interface MapLocation {
  id: string;
  name: string;
  location_type: string;
  district: string;
  address: string;
  latitude: number;
  longitude: number;
  phone: string | null;
  operating_hours: string | null;
  is_synthetic_demo?: boolean;
}

export const SupportMap: React.FC<{ locations: MapLocation[] }> = ({ locations }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (!mapRef.current) {
      mapRef.current = L.map(containerRef.current, {
        center: [12.9716, 77.5946],
        zoom: 11,
        scrollWheelZoom: false,
      });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 18,
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;
    const layerGroup = L.layerGroup().addTo(map);

    if (locations.length > 0) {
      const bounds: L.LatLngExpression[] = [];
      for (const loc of locations) {
        const marker = L.circleMarker([loc.latitude, loc.longitude], {
          radius: 9,
          fillColor: loc.location_type === "one_stop_centre" || loc.location_type === "shelter" ? "#9E3E33" : "#8B5E3C",
          color: "#3E2D23",
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9,
        });
        marker.bindPopup(
          `<div style="font-size:12px;line-height:1.4">
            <strong>${loc.name}</strong><br/>
            <span style="color:#786355;text-transform:capitalize">${loc.location_type.replace(/_/g, " ")} • ${loc.district}</span><br/>
            ${loc.address}<br/>
            ${loc.phone ? `<strong>Phone:</strong> <a href="tel:${loc.phone}">${loc.phone}</a><br/>` : ""}
            ${loc.operating_hours ? `<span>Hours: ${loc.operating_hours}</span>` : ""}
          </div>`
        );
        marker.addTo(layerGroup);
        bounds.push([loc.latitude, loc.longitude]);
      }
      if (bounds.length === 1) {
        map.setView(bounds[0], 13);
      } else {
        map.fitBounds(L.latLngBounds(bounds), { padding: [32, 32], maxZoom: 12 });
      }
    }

    return () => {
      map.removeLayer(layerGroup);
    };
  }, [locations]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full h-[360px] rounded-2xl border border-[#E5DACB] shadow-sm overflow-hidden"
      aria-label="Interactive OpenStreetMap of verified support centres"
    />
  );
};
