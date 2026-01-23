import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { QRCodeCanvas } from "qrcode.react";

/*
  ManageProfile
  - Owner-only control panel
  - Relies entirely on RLS
*/

export default function ManageProfile({ myProfileId, onExit }) {
  const [tab, setTab] = useState("my_trips"); // my_trips | shared

  const [trips, setTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState(null);
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [sharedTrips, setSharedTrips] = useState([]);
  const [sharedLoading, setSharedLoading] = useState(false);

  const [inviteLink, setInviteLink] = useState(null);

  /* ---------------- HELPERS ---------------- */

  function generateToken() {
    return crypto.randomUUID();
  }

  /* ---------------- FETCH MY TRIPS ---------------- */

  useEffect(() => {
    if (!myProfileId || tab !== "my_trips") return;

    async function fetchTrips() {
      setLoading(true);

      const { data, error } = await supabase
        .from("trips")
        .select("id, title, visibility")
        .eq("profile_id", myProfileId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error);
        setTrips([]);
      } else {
        setTrips(data || []);
        setSelectedTripId(data?.[0]?.id ?? null);
      }

      setInviteLink(null);
      setLoading(false);
    }

    fetchTrips();
  }, [myProfileId, tab]);

  /* ---------------- FETCH VISITS ---------------- */

  useEffect(() => {
    if (!selectedTripId || tab !== "my_trips") {
      setVisits([]);
      return;
    }

    async function fetchVisits() {
      const { data, error } = await supabase
        .from("visits")
        .select("id, place_name, visit_date")
        .eq("trip_id", selectedTripId)
        .order("visit_date", { ascending: true });

      if (!error) setVisits(data || []);
    }

    fetchVisits();
  }, [selectedTripId, tab]);

  /* ---------------- FETCH SHARED TRIPS ---------------- */

  useEffect(() => {
    if (tab !== "shared") return;

    async function fetchSharedTrips() {
      setSharedLoading(true);

      const { data, error } = await supabase
        .from("trip_shares")
        .select(`
          id,
          trips (
            title,
            visibility,
            profiles ( username )
          )
        `);

      if (!error) setSharedTrips(data || []);
      setSharedLoading(false);
    }

    fetchSharedTrips();
  }, [tab]);

  /* ---------------- SHARE TRIP ---------------- */

  async function shareTrip(tripId) {
    const token = generateToken();

    const { error } = await supabase
      .from("trip_invites")
      .insert({ trip_id: tripId, token });

    if (error) {
      alert(error.message);
      return;
    }

    setInviteLink(`${window.location.origin}/invite/${token}`);
  }

  /* ---------------- UPDATE VISIBILITY ---------------- */

  async function updateVisibility(tripId, visibility) {
    setBusy(true);

    await supabase.from("trips").update({ visibility }).eq("id", tripId);

    setTrips((prev) =>
      prev.map((t) => (t.id === tripId ? { ...t, visibility } : t))
    );

    setBusy(false);
  }

  /* ---------------- DELETE VISIT ---------------- */

  async function deleteVisit(visitId) {
    if (!confirm("Delete this place?")) return;

    await supabase.from("visits").delete().eq("id", visitId);
    setVisits((v) => v.filter((x) => x.id !== visitId));
  }

  /* ---------------- DELETE TRIP ---------------- */

  async function deleteTrip(tripId) {
    if (prompt("Type DELETE to confirm") !== "DELETE") return;

    await supabase.from("photos").delete().in(
      "visit_id",
      supabase.from("visits").select("id").eq("trip_id", tripId)
    );
    await supabase.from("visit_shares").delete().in(
      "visit_id",
      supabase.from("visits").select("id").eq("trip_id", tripId)
    );
    await supabase.from("visits").delete().eq("trip_id", tripId);
    await supabase.from("trip_shares").delete().eq("trip_id", tripId);
    await supabase.from("trips").delete().eq("id", tripId);

    setTrips((t) => t.filter((x) => x.id !== tripId));
    setSelectedTripId(null);
    setVisits([]);
    setInviteLink(null);
  }

  /* ---------------- REMOVE SHARED TRIP ---------------- */

  async function removeSharedTrip(shareId) {
    if (!confirm("Remove shared trip?")) return;

    await supabase.from("trip_shares").delete().eq("id", shareId);
    setSharedTrips((s) => s.filter((x) => x.id !== shareId));
  }

  /* ---------------- UI ---------------- */

  if (loading && tab === "my_trips") return <p>Loading…</p>;

  return (
    <div style={{ maxWidth: 800, margin: "2rem auto" }}>
      <h2>⚙️ Manage Profile</h2>
      <button onClick={onExit}>← Back</button>

      {/* TABS */}
      <div style={{ margin: "1rem 0" }}>
        <button onClick={() => setTab("my_trips")} disabled={tab === "my_trips"}>
          🧳 My Trips
        </button>
        <button
          onClick={() => setTab("shared")}
          disabled={tab === "shared"}
          style={{ marginLeft: "0.5rem" }}
        >
          🔗 Shared With Me
        </button>
      </div>

      {/* ================= MY TRIPS ================= */}
      {tab === "my_trips" && (
        <>
          <select
            value={selectedTripId ?? ""}
            onChange={(e) => {
              setSelectedTripId(e.target.value);
              setInviteLink(null);
            }}
          >
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>

          {selectedTripId && (
            <>
              {/* VISIBILITY */}
              <div style={{ marginTop: "1rem" }}>
                <label>Visibility </label>
                <select
                  value={
                    trips.find((t) => t.id === selectedTripId)?.visibility
                  }
                  onChange={(e) =>
                    updateVisibility(selectedTripId, e.target.value)
                  }
                >
                  <option value="private">Private</option>
                  <option value="followers">Followers</option>
                  <option value="close_friends">Close Friends</option>
                  <option value="public">Public</option>
                </select>
              </div>

              {/* SHARE */}
              <h3 style={{ marginTop: "2rem" }}>Share this Trip</h3>
              <button onClick={() => shareTrip(selectedTripId)}>
                🔗 Generate Share Link
              </button>

              {inviteLink && (
                <div style={{ marginTop: "1rem" }}>
                  <input
                    readOnly
                    value={inviteLink}
                    style={{ width: "100%" }}
                  />
                  <button
                    onClick={() =>
                      navigator.clipboard.writeText(inviteLink)
                    }
                  >
                    📋 Copy
                  </button>

                  <div style={{ marginTop: "1rem" }}>
                    <QRCodeCanvas value={inviteLink} size={160} />
                  </div>
                </div>
              )}

              {/* VISITS */}
              <h3 style={{ marginTop: "2rem" }}>Places</h3>
              <ul>
                {visits.map((v) => (
                  <li key={v.id}>
                    {v.place_name} ({v.visit_date})
                    <button
                      style={{ marginLeft: "1rem" }}
                      onClick={() => deleteVisit(v.id)}
                    >
                      🗑️
                    </button>
                  </li>
                ))}
              </ul>

              <button
                style={{ color: "red", marginTop: "1rem" }}
                onClick={() => deleteTrip(selectedTripId)}
              >
                🗑️ Delete Trip
              </button>
            </>
          )}
        </>
      )}

      {/* ================= SHARED ================= */}
      {tab === "shared" && (
        <>
          <h3>Trips Shared With Me</h3>
          {sharedLoading && <p>Loading…</p>}

          <ul>
            {sharedTrips.map((s) => (
              <li key={s.id}>
                <strong>{s.trips.title}</strong>
                <br />
                <small>by @{s.trips.profiles.username}</small>
                <br />
                <button
                  style={{ color: "red" }}
                  onClick={() => removeSharedTrip(s.id)}
                >
                  ❌ Remove
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}