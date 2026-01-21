import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

export default function SearchUsers({ onViewTrips }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [myProfileId, setMyProfileId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /* ---------------- FETCH MY PROFILE ID ---------------- */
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

  /* ---------------- SEARCH USERS ---------------- */
  async function handleSearch(e) {
    e.preventDefault();
    setError("");
    setResults([]);
    setLoading(true);

    if (!query.trim()) {
      setLoading(false);
      return;
    }

    // 1️⃣ Search profiles
    const { data: profiles, error: searchError } = await supabase
      .from("profiles")
      .select("id, username")
      .ilike("username", `%${query}%`)
      .limit(10);

    if (searchError) {
      console.error(searchError);
      setError("Search failed");
      setLoading(false);
      return;
    }

    if (!profiles || profiles.length === 0) {
      setResults([]);
      setLoading(false);
      return;
    }

    // 2️⃣ Fetch ONLY my relationships
    const { data: relations, error: relError } = await supabase
      .from("followers")
      .select("following_profile_id, status")
      .eq("follower_profile_id", myProfileId);

    if (relError) {
      console.error(relError);
    }

    // 3️⃣ Enrich profiles
    const enriched = profiles.map((p) => {
      if (p.id === myProfileId) {
        return { ...p, relation: "self" };
      }

      const rel = relations?.find(
        (r) => r.following_profile_id === p.id
      );

      if (!rel) return { ...p, relation: "none" };
      if (rel.status === "pending") return { ...p, relation: "pending" };
      if (rel.status === "accepted") return { ...p, relation: "following" };

      return { ...p, relation: "none" };
    });

    setResults(enriched);
    setLoading(false);
  }

  /* ---------------- FOLLOW REQUEST ---------------- */
  async function sendFollowRequest(profileId) {
    const { error } = await supabase.from("followers").insert({
      follower_profile_id: myProfileId,
      following_profile_id: profileId,
      status: "pending",
    });

    if (error) {
      console.error("Follow request error:", error);
      return;
    }

    // Re-run search to refresh UI
    handleSearch(new Event("submit"));
  }

  /* ---------------- UI ---------------- */
  return (
    <div style={{ maxWidth: 500, margin: "2rem auto" }}>
      <h2>🔍 Find People</h2>

      <form onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Search by username"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ width: "100%", padding: "0.5rem" }}
        />
      </form>

      {loading && <p>Searching…</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      <ul style={{ marginTop: "1rem" }}>
        {results.map((user) => (
          <li
            key={user.id}
            style={{
              marginBottom: "1rem",
              paddingBottom: "0.5rem",
              borderBottom: "1px solid #333",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>@{user.username}</span>

              {user.relation === "self" && <span>👤 You</span>}

              {user.relation === "none" && (
                <button onClick={() => sendFollowRequest(user.id)}>
                  Follow
                </button>
              )}

              {user.relation === "pending" && (
                <span style={{ opacity: 0.7 }}>Requested</span>
              )}

              {user.relation === "following" && (
                <span style={{ color: "lightgreen" }}>✔ Following</span>
              )}
            </div>

            {user.relation !== "self" && (
              <div style={{ marginTop: "0.5rem" }}>
                <button onClick={() => onViewTrips(user.id)}>
                  🌍 View on Map
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>

      {results.length === 0 && !loading && (
        <p style={{ opacity: 0.7 }}>No users found</p>
      )}
    </div>
  );
}
