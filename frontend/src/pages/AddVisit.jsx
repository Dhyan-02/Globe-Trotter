import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { COUNTRIES } from "../data/countries";

export default function AddVisit() {
  const [tripId, setTripId] = useState("");
  const [placeName, setPlaceName] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [description, setDescription] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(false);

  /* ---------------------------
     Fetch ONLY MY trips
  ----------------------------*/
  useEffect(() => {
    async function fetchTrips() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      // 🔒 Only trips owned by me
      const { data, error } = await supabase
        .from("trips")
        .select("id, title")
        .eq(
          "profile_id",
          (
            await supabase
              .from("profiles")
              .select("id")
              .eq("user_id", user.id)
              .single()
          ).data.id
        )
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Failed to fetch own trips:", error);
        return;
      }

      setTrips(data || []);
      setTripId(data?.[0]?.id ?? "");
    }

    fetchTrips();
  }, []);

  /* ---------------------------
     Fetch coordinates
  ----------------------------*/
  async function fetchCoordinates(place, country) {
    const query = `${place}, ${country}`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      query
    )}`;

    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "GlobeTrotter/1.0",
        },
      });

      const data = await res.json();

      if (!Array.isArray(data) || data.length === 0) return null;

      return {
        lat: parseFloat(data[0].lat),
        lon: parseFloat(data[0].lon),
      };
    } catch (err) {
      console.error("Geocoding error:", err);
      return null;
    }
  }

  /* ---------------------------
     Submit visit (SAFE)
  ----------------------------*/
  async function handleSubmit(e) {
    e.preventDefault();

    if (!tripId || !placeName || !visitDate || !countryCode) {
      alert("Please fill all required fields.");
      return;
    }

    setLoading(true);

    const coords = await fetchCoordinates(placeName, countryCode);

    if (!coords) {
      alert("Place not found.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("visits").insert({
      trip_id: tripId,
      place_name: placeName,
      visit_date: visitDate,
      description: description || null,
      latitude: coords.lat,
      longitude: coords.lon,
      country_code: countryCode,
    });

    setLoading(false);

    if (error) {
      console.error("Insert visit error:", error);
      alert("You can only add places to your own trips.");
      return;
    }

    alert("Place added successfully!");
    setPlaceName("");
    setDescription("");
  }

  /* ---------------------------
     UI
  ----------------------------*/
  if (trips.length === 0) {
    return (
      <p style={{ padding: "2rem", textAlign: "center" }}>
        You don’t have any trips yet.
      </p>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ maxWidth: 500, margin: "2rem auto" }}
    >
      <h2>Add a Place</h2>

      <select
        value={tripId}
        onChange={(e) => setTripId(e.target.value)}
        required
      >
        {trips.map((trip) => (
          <option key={trip.id} value={trip.id}>
            {trip.title}
          </option>
        ))}
      </select>

      <select
        value={countryCode}
        onChange={(e) => setCountryCode(e.target.value)}
        required
      >
        <option value="">Select country</option>
        {COUNTRIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name} ({c.code})
          </option>
        ))}
      </select>

      <input
        type="text"
        placeholder="Place name"
        value={placeName}
        onChange={(e) => setPlaceName(e.target.value)}
        required
      />

      <input
        type="date"
        value={visitDate}
        onChange={(e) => setVisitDate(e.target.value)}
        required
      />

      <textarea
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      <button type="submit" disabled={loading}>
        {loading ? "Adding..." : "Add Place"}
      </button>
    </form>
  );
}