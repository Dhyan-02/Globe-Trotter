import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { COUNTRIES } from "../data/countries";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Button } from "../components/ui/button";
import { MapPin, Loader2, AlertCircle } from "lucide-react";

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

      // First get my profile
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (profileError || !profile) {
        console.error("Failed to fetch profile:", profileError);
        return;
      }

      // Then get my trips
      const { data, error } = await supabase
        .from("trips")
        .select("id, title")
        .eq("profile_id", profile.id)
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
      <Card className="max-w-2xl mx-auto">
        <CardContent className="py-12 text-center">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-lg text-muted-foreground">You don't have any trips yet.</p>
          <p className="text-sm text-muted-foreground mt-2">Create a trip first to add places.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-lg">
              <MapPin className="h-6 w-6 text-white" />
            </div>
            <div>
              <CardTitle>Add a Place</CardTitle>
              <CardDescription>
                Add a new destination to your trip
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Select Trip</label>
              <select
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                required
                className="w-full px-3 py-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {trips.map((trip) => (
                  <option key={trip.id} value={trip.id}>
                    {trip.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Country</label>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                required
                className="w-full px-3 py-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select country</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Place Name</label>
              <Input
                type="text"
                placeholder="e.g. Eiffel Tower, Paris"
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Visit Date</label>
              <Input
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Description (Optional)</label>
              <Textarea
                placeholder="Share your experience..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full" size="lg">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Adding Place..." : "Add Place"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}