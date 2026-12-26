"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { resolveCityCoords, type MapStop } from "@/lib/geo";

export default function TripMap({
  stops,
  focusedIdx,
}: {
  stops: MapStop[];
  focusedIdx?: number | null;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [25.2048, 55.2708],
      zoom: 6,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // Sync markers and dashed route polyline when stops change
  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const safeStops = Array.isArray(stops) ? stops : [];
    if (safeStops.length === 0) return;

    const coords: [number, number][] = safeStops.map((s, i) => resolveCityCoords(s, i));

    if (coords.length > 1) {
      L.polyline(coords, {
        color: "#2563eb",
        weight: 4,
        opacity: 0.85,
        dashArray: "10, 8",
      }).addTo(layer);
    }

    safeStops.forEach((stop, i) => {
      const point = coords[i];
      const icon = L.divIcon({
        className: "vt-map-pin",
        html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:#eb662b;color:#fff;font-weight:800;font-size:13px;border:3px solid #fff;box-shadow:0 4px 12px rgba(11,16,38,0.35);">${i + 1}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker(point, { icon }).addTo(layer);
      marker.bindPopup(
        `<div style="font-family:sans-serif;min-width:120px;">
          <strong style="color:#0b1026;font-size:13px;">${stop?.cityName ?? "Stop"}</strong>
          <div style="color:#6b7280;font-size:11px;margin-top:2px;">Stop #${i + 1} • ${Number(stop?.nights) || 1} Night(s)</div>
        </div>`
      );
      if (focusedIdx === i) {
        marker.openPopup();
      }
    });

    if (typeof focusedIdx === "number" && coords[focusedIdx]) {
      map.flyTo(coords[focusedIdx], 8, { duration: 0.7 });
    } else if (coords.length === 1) {
      map.setView(coords[0], 8);
    } else {
      const bounds = L.latLngBounds(coords);
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 10 });
    }
  }, [stops, focusedIdx]);

  return <div ref={containerRef} className="h-full min-h-[380px] w-full z-0" />;
}
