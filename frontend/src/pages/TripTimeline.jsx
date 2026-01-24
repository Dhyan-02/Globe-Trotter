import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import UploadPhoto from "./UploadPhoto";
import VisitPhotos from "../components/VisitPhotos";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Calendar, MapPin, FileText } from "lucide-react";

export default function TripTimeline({ profileId, initialTripId }) {
  const [myProfileId, setMyProfileId] = useState(null);
  const [trips, setTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState("");
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);

  // Check if viewing own profile by comparing IDs
  const effectiveProfileId = profileId || myProfileId;
  const isOwnProfile = myProfileId && effectiveProfileId === myProfileId;

  /* -------- FETCH MY PROFILE ID (MANDATORY) -------- */
  useEffect(() => {
    async function fetchMyProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (error) {
        console.error("Profile fetch error:", error);
        return;
      }

      setMyProfileId(data.id);
    }

    fetchMyProfile();
  }, []);

  /* ---------------- FETCH TRIPS ---------------- */
  useEffect(() => {
    if (!myProfileId) return;

    async function fetchTrips() {
      setLoading(true);

      // 🔑 ALWAYS EXPLICITLY CHOOSE PROFILE
      const effectiveProfileId = profileId ?? myProfileId;

      const { data, error } = await supabase
        .from("trips")
        .select("id, title")
        .eq("profile_id", effectiveProfileId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Trip fetch error:", error);
        setLoading(false);
        return;
      }

      setTrips(data || []);
      setSelectedTripId(initialTripId ?? data?.[0]?.id ?? "");
      setLoading(false);
    }

    fetchTrips();
  }, [profileId, myProfileId, initialTripId]);

  /* ---------------- FETCH VISITS ---------------- */
  useEffect(() => {
    if (!selectedTripId) {
      setVisits([]);
      return;
    }

    async function fetchVisits() {
      const { data, error } = await supabase
        .from("visits")
        .select("id, place_name, visit_date, description")
        .eq("trip_id", selectedTripId)
        .order("visit_date", { ascending: true });

      if (error) {
        console.error("Visit fetch error:", error);
        return;
      }

      setVisits(data || []);
    }

    fetchVisits();
  }, [selectedTripId]);

  /* ---------------- UI ---------------- */

  if (loading) return (
    <div className="flex justify-center py-12">
      <div className="text-lg text-muted-foreground">Loading...</div>
    </div>
  );

  if (trips.length === 0)
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <MapPin className="h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-lg text-muted-foreground">No trips found.</p>
        <p className="text-sm text-muted-foreground mt-2">Create your first trip to get started!</p>
      </div>
    );

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold mb-4">Trip Timeline</h2>

        <select
          value={selectedTripId}
          onChange={(e) => setSelectedTripId(e.target.value)}
          className="w-full md:w-auto px-4 py-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {trips.map((trip) => (
            <option key={trip.id} value={trip.id}>
              {trip.title}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-6">
        {visits.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No places added yet.</p>
            </CardContent>
          </Card>
        )}

        {visits.map((visit, index) => (
          <Card key={visit.id} className="overflow-hidden hover:shadow-lg transition-shadow">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950 dark:to-cyan-950">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-xl flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-primary" />
                    {visit.place_name}
                  </CardTitle>
                  <CardDescription className="flex items-center gap-2 mt-2">
                    <Calendar className="h-4 w-4" />
                    {new Date(visit.visit_date).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </CardDescription>
                </div>
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold">
                  {index + 1}
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-6">
              {visit.description && (
                <div className="mb-4">
                  <div className="text-sm text-muted-foreground flex items-center gap-1">
                    <FileText className="h-3 w-3" />
                    {visit.description || "No description"}
                  </div>
                </div>
              )}
            </CardContent>

            <CardContent className="pt-0">
              <VisitPhotos visitId={visit.id} />

              {/* Show upload only for own profile */}
              {isOwnProfile && (
                <UploadPhoto
                  visitId={visit.id}
                  onUploadComplete={() => {
                    // Trigger a re-render of photos by updating a key or refetching
                    setVisits(prev => [...prev]);
                  }}
                />
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
