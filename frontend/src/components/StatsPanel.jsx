import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

// Haversine formula
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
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

export default function StatsPanel({ profileId }) {
  const [visits, setVisits] = useState([]);
  const [distance, setDistance] = useState(0);

  useEffect(() => {
    async function fetchVisits() {
      let query = supabase
        .from("visits")
        .select(`
          latitude,
          longitude,
          country_code,
          trips!inner(profile_id)
        `)
        .order("visit_date", { ascending: true });

      // 🔒 If viewing someone else, scope it
      if (profileId) {
        query = query.eq("trips.profile_id", profileId);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Stats fetch error:", error);
        return;
      }

      setVisits(data || []);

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

    fetchVisits();
  }, [profileId]);

  const countries = new Set(
    visits.map((v) => v.country_code).filter(Boolean)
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
