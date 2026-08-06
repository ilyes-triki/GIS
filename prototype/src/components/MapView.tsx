"use client";

/**
 * Leaflet map — must run only in the browser (no SSR).
 * Shows current or historic GeoJSON layer from the survey store.
 */

import { useEffect } from "react";
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import type { Layer, PathOptions } from "leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useSurvey } from "@/context/SurveyContext";
import type {
  SurveyFeature,
  SurveyFeatureCollection,
  SurveyStatus,
} from "@/types/survey";

const STATUS_STYLE: Record<SurveyStatus, PathOptions> = {
  ready: { color: "#2f6f4e", fillColor: "#2f6f4e", fillOpacity: 0.25, weight: 2 },
  processing: {
    color: "#c48a1a",
    fillColor: "#c48a1a",
    fillOpacity: 0.25,
    weight: 2,
  },
  review: { color: "#2b5c8a", fillColor: "#2b5c8a", fillOpacity: 0.25, weight: 2 },
  issue: { color: "#a33b2c", fillColor: "#a33b2c", fillOpacity: 0.3, weight: 2 },
};

function FitBounds({ features }: { features: GeoJSON.FeatureCollection }) {
  const map = useMap();
  useEffect(() => {
    if (!features.features.length) return;
    const layer = L.geoJSON(features as GeoJSON.GeoJsonObject);
    const bounds = layer.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds.pad(0.2));
    }
  }, [features, map]);
  return null;
}

function onEachFeature(feature: GeoJSON.Feature, layer: Layer) {
  const props = (feature as SurveyFeature).properties;
  layer.bindPopup(
    `<strong>${props.name}</strong><br/>
     Kind: ${props.kind}<br/>
     Status: ${props.status}<br/>
     Laser: ${props.laserLayer}<br/>
     Resolution: ${props.resolutionCm} cm<br/>
     Operator: ${props.operator}<br/>
     Captured: ${props.captureDate}`
  );
}

function styleFeature(feature?: GeoJSON.Feature): PathOptions {
  if (!feature) return {};
  const status = (feature as SurveyFeature).properties.status;
  return STATUS_STYLE[status] ?? STATUS_STYLE.ready;
}

export function MapView() {
  const { displayFeatures, viewingHistoric } = useSurvey();

  const polygons: SurveyFeatureCollection = {
    type: "FeatureCollection",
    features: displayFeatures.features.filter(
      (f) => f.geometry.type === "Polygon"
    ),
  };

  const points = displayFeatures.features.filter(
    (f) => f.geometry.type === "Point"
  );

  return (
    <article className="relative border border-[var(--border)] bg-[var(--panel)]">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--ink)]">
            Spatial view
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Drone footprints (polygons) + laser scan points — OpenStreetMap
            basemap
          </p>
        </div>
        <span
          className={`text-xs font-medium ${
            viewingHistoric ? "text-[var(--accent)]" : "text-[var(--ok)]"
          }`}
        >
          {viewingHistoric ? "Historic snapshot" : "Live store"}
        </span>
      </div>
      <div className="h-[340px] w-full">
        <MapContainer
          center={[34.72, 10.78]}
          zoom={12}
          scrollWheelZoom
          className="h-full w-full"
        >
          {/* OSM tile layer = basemap imagery/streets under our GeoJSON */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitBounds features={displayFeatures} />
          <GeoJSON
            key={`poly-${viewingHistoric}-${polygons.features
              .map((f) => f.properties.id + f.properties.status)
              .join(",")}`}
            data={polygons as GeoJSON.GeoJsonObject}
            style={styleFeature}
            onEachFeature={onEachFeature}
          />
          {points.map((pt) => {
            const [lon, lat] = pt.geometry.coordinates as [number, number];
            const style = STATUS_STYLE[pt.properties.status];
            return (
              <CircleMarker
                key={`${pt.properties.id}-${pt.properties.status}-${pt.properties.laserLayer}`}
                center={[lat, lon]}
                radius={7}
                pathOptions={{
                  color: style.color,
                  fillColor: style.fillColor,
                  fillOpacity: 0.85,
                  weight: 1,
                }}
              >
                <Popup>
                  <strong>{pt.properties.name}</strong>
                  <br />
                  Status: {pt.properties.status}
                  <br />
                  Laser: {pt.properties.laserLayer}
                  <br />
                  Operator: {pt.properties.operator}
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>
    </article>
  );
}
