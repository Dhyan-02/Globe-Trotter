import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

export default function FollowRequests() {
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [myProfileId, setMyProfileId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    init();
  }, []);

  async function init() {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (!profile) {
      setLoading(false);
      return;
    }

    setMyProfileId(profile.id);

    await Promise.all([
      fetchIncoming(profile.id),
      fetchOutgoing(profile.id),
    ]);

    setLoading(false);
  }

  async function fetchIncoming(profileId) {
    const { data } = await supabase
      .from("followers")
      .select(`
        id,
        profiles!followers_follower_profile_id_fkey (
          username
        )
      `)
      .eq("following_profile_id", profileId)
      .eq("status", "pending");

    setIncoming(data || []);
  }

  async function fetchOutgoing(profileId) {
    const { data } = await supabase
      .from("followers")
      .select(`
        id,
        status,
        profiles!followers_following_profile_id_fkey (
          username
        )
      `)
      .eq("follower_profile_id", profileId)
      .eq("status", "pending");

    setOutgoing(data || []);
  }

  async function acceptRequest(id) {
    await supabase
      .from("followers")
      .update({ status: "accepted" })
      .eq("id", id);

    init();
  }

  async function rejectRequest(id) {
    await supabase
      .from("followers")
      .delete()
      .eq("id", id);

    init();
  }

  async function cancelRequest(id) {
    await supabase
      .from("followers")
      .delete()
      .eq("id", id);

    init();
  }

  if (loading) return <p>Loading requests…</p>;

  return (
    <div style={{ maxWidth: 600, margin: "2rem auto" }}>
      <h2>👥 Follow Requests</h2>

      {/* Incoming */}
      <h3 style={{ marginTop: "1.5rem" }}>📥 Incoming</h3>

      {incoming.length === 0 && (
        <p style={{ opacity: 0.7 }}>No incoming requests</p>
      )}

      <ul>
        {incoming.map((req) => (
          <li
            key={req.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "0.75rem",
            }}
          >
            <span>@{req.profiles.username}</span>
            <div>
              <button
                onClick={() => acceptRequest(req.id)}
                style={{ marginRight: "0.5rem" }}
              >
                ✅ Accept
              </button>
              <button onClick={() => rejectRequest(req.id)}>
                ❌ Reject
              </button>
            </div>
          </li>
        ))}
      </ul>

      <hr style={{ margin: "2rem 0" }} />

      {/* Outgoing */}
      <h3>📤 Sent Requests</h3>

      {outgoing.length === 0 && (
        <p style={{ opacity: 0.7 }}>No sent requests</p>
      )}

      <ul>
        {outgoing.map((req) => (
          <li
            key={req.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "0.75rem",
            }}
          >
            <span>@{req.profiles.username}</span>
            <button onClick={() => cancelRequest(req.id)}>
              Cancel
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
