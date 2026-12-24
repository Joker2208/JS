import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { selectActiveSite, selectActiveSiteId } from "../../store/siteSlice";
import styles from "../../styles/portal.module.scss";

// Interactive free OpenStreetMap view for the currently selected project site
export default function SiteMapCard() {
  const activeSite = useSelector(selectActiveSite);
  const activeSiteId = useSelector(selectActiveSiteId);
  const mapBoxRef = useRef<HTMLDivElement | null> (null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [mapNote, setMapNote] = useState("");

  useEffect(() => {
    let active = true;

    async function resolveCoordinates() {
      if (!activeSite) {
        setCoords(null);
        setMapNote("");
        return;
      }

      const latNum = Number(activeSite.lat);
      const lngNum = Number(activeSite.lng);
      if (Number.isFinite(latNum) && Number.isFinite(lngNum) && (latNum !== 0 || lngNum !== 0)) {
        setCoords({ lat: latNum, lng: lngNum });
        setMapNote("");
        return;
      }

      if (!activeSite.location?.trim()) {
        setCoords(null);
        setMapNote("No coordinates or address set for this site yet.");
        return;
      }

      try {
        setMapNote("Locating site on OpenStreetMap...");
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(activeSite.location.trim())}`
        );
        const results = await res.json();
        if (!active) return;
        if (Array.isArray(results) && results.length > 0) {
          setCoords({ lat: Number(results[0].lat), lng: Number(results[0].lon) });
          setMapNote("");
        } else {
          setCoords(null);
          setMapNote("Could not auto-locate address. Add Latitude/Longitude in Superadmin.");
        }
      } catch {
        if (active) {
          setCoords(null);
          setMapNote("Map lookup unavailable right now.");
        }
      }
    }

    resolveCoordinates();
    return () => {
      active = false;
    };
  }, [activeSite]);

  useEffect(() => {
    if (!mapBoxRef.current || !coords) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapBoxRef.current).setView([coords.lat, coords.lng], 15);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: "",
      html: `<div style="width:18px;height:18px;border-radius:50%;background:#c2410c;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.45);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    L.marker([coords.lat, coords.lng], { icon: pinIcon })
      .addTo(map)
      .bindPopup(`<strong>${activeSite?.name || "Project Site"}</strong>`)
      .openPopup();

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [coords, activeSite]);

  if (!activeSiteId) {
    return null;
  }

  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <h3 className={styles.sectionTitle}>Site Location Map — {activeSite?.name}</h3>
          <p className={styles.cardHint}>
            {activeSite?.location || "OpenStreetMap live view"}
          </p>
        </div>
        {coords && (
          <a
            href={`https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lng}#map=16/${coords.lat}/${coords.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.sourcePill}
          >
            Open in Map
          </a>
        )}
      </div>

      {mapNote && <p className={styles.emptyState}>{mapNote}</p>}

      {coords && (
        <div
          ref={mapBoxRef}
          style={{
            width: "100%",
            height: "280px",
            borderRadius: "8px",
            border: "1px solid var(--color-border)",
            overflow: "hidden",
          }}
        />
      )}
    </section>
  );
}
