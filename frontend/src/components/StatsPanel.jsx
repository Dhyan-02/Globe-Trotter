import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { Card, CardContent } from "./ui/card";
import { Globe, MapPin, Route } from "lucide-react";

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
    <div className="w-full px-4">
      <div className="max-w-6xl mx-auto">
        <Card className="shadow-xl overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="p-2 sm:p-3 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex-shrink-0">
                  <Globe className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-2xl sm:text-3xl font-bold text-foreground">
                    {countries.size}
                  </div>
                  <div className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">
                    Countries Visited
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:gap-4">
                <div className="p-2 sm:p-3 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-full flex-shrink-0">
                  <MapPin className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-2xl sm:text-3xl font-bold text-foreground">
                    {visits.length}
                  </div>
                  <div className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">
                    Places Explored
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:gap-4">
                <div className="p-2 sm:p-3 bg-gradient-to-br from-orange-500 to-amber-500 rounded-full flex-shrink-0">
                  <Route className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-2xl sm:text-3xl font-bold text-foreground">
                    {distance.toLocaleString()} km
                  </div>
                  <div className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">
                    Distance Traveled
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

