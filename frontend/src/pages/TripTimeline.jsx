import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import UploadPhoto from "./UploadPhoto";
import VisitPhotos from "../components/VisitPhotos";

export default function TripTimeline({ profileId, initialTripId }) {
  const [myProfileId, setMyProfileId] = useState(null);
  const [trips, setTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState("");
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);

  const isOwnProfile = !profileId;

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

  if (loading) return <p style={{ padding: "2rem" }}>Loading...</p>;
  if (trips.length === 0)
    return <p style={{ padding: "2rem" }}>No trips found.</p>;

  return (
    <div style={{ maxWidth: 600, margin: "3rem auto" }}>
      <h2>Trip Timeline</h2>

      <select
        value={selectedTripId}
        onChange={(e) => setSelectedTripId(e.target.value)}
      >
        {trips.map((trip) => (
          <option key={trip.id} value={trip.id}>
            {trip.title}
          </option>
        ))}
      </select>

      <ul style={{ marginTop: "2rem" }}>
        {visits.length === 0 && <li>No places added yet.</li>}

        {visits.map((visit) => (
          <li key={visit.id} style={{ marginBottom: "2rem" }}>
            <strong>{visit.place_name}</strong>
            <br />
            <small>{visit.visit_date}</small>

            {visit.description && <p>{visit.description}</p>}

            <VisitPhotos visitId={visit.id} />

            {isOwnProfile && <UploadPhoto visitId={visit.id} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
