import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

// Haversine formula (distance between 2 points on Earth)
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371; // km
  const toRad = (v) => (v * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function StatsPanel() {
  const [visits, setVisits] = useState([]);
  const [distance, setDistance] = useState(0);

  useEffect(() => {
    async function fetchVisits() {
      const { data, error } = await supabase
        .from("visits")
        .select("latitude, longitude, country_code")
        .order("visit_date", { ascending: true });

      if (!error && data) {
        setVisits(data);

        // calculate distance
        let total = 0;
        for (let i = 1; i < data.length; i++) {
          total += haversine(
            data[i - 1].latitude,
            data[i - 1].longitude,
            data[i].latitude,
            data[i].longitude
          );
        }
        setDistance(Math.round(total));
      }
    }

    fetchVisits();
  }, []);

  const countries = new Set(
    visits.map(v => v.country_code).filter(Boolean)
  );

  return (
    <div className="stats-panel">
      <div className="stat">
        <span className="stat-value">{countries.size}</span>
        <span className="stat-label">Countries</span>
      </div>

      <div className="stat">
        <span className="stat-value">{visits.length}</span>
        <span className="stat-label">Places</span>
      </div>

      <div className="stat">
        <span className="stat-value">{distance} km</span>
        <span className="stat-label">Traveled</span>
      </div>
    </div>
  );
}
