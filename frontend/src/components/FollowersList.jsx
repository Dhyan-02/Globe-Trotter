import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

export default function FollowersList() {
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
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
      fetchFollowers(profile.id),
      fetchFollowing(profile.id),
    ]);

    setLoading(false);
  }

  async function fetchFollowers(profileId) {
    const { data } = await supabase
      .from("followers")
      .select(`
  id,
  is_close_friend,
  profiles!followers_follower_profile_id_fkey (
    username
  )
`)

      .eq("following_profile_id", profileId)
      .eq("status", "accepted");

    setFollowers(data || []);
  }

  async function fetchFollowing(profileId) {
  const { data } = await supabase
    .from("followers")
    .select(`
      id,
      is_close_friend,
      profiles!followers_following_profile_id_fkey (
        username
      )
    `)
    .eq("follower_profile_id", profileId)
    .eq("status", "accepted");

  setFollowing(data || []);
}


  async function removeFollower(id) {
    await supabase.from("followers").delete().eq("id", id);
    init();
  }

  async function unfollow(id) {
    await supabase.from("followers").delete().eq("id", id);
    init();
  }

  if (loading) return <p>Loading followers…</p>;

  return (
    <div style={{ maxWidth: 600, margin: "2rem auto" }}>
      <h2>👥 Connections</h2>

      {/* Followers */}
      <h3 style={{ marginTop: "1.5rem" }}>👤 Followers</h3>

      {followers.length === 0 && (
        <p style={{ opacity: 0.7 }}>No followers yet</p>
      )}

      <ul>
        {followers.map((f) => (
          <li
            key={f.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "0.75rem",
            }}
          >
            <span>@{f.profiles.username}</span>
            <button
  onClick={async () => {
    await supabase
      .from("followers")
      .update({ is_close_friend: !f.is_close_friend })
      .eq("id", f.id);

    init();
  }}
  style={{ marginRight: "0.5rem" }}
>
  {f.is_close_friend ? "⭐ Close Friend" : "☆ Make Close Friend"}
</button>

<button onClick={() => removeFollower(f.id)}>
  Remove
</button>

          </li>
        ))}
      </ul>

      <hr style={{ margin: "2rem 0" }} />

      {/* Following */}
      <h3>➡️ Following</h3>

      {following.length === 0 && (
        <p style={{ opacity: 0.7 }}>You are not following anyone</p>
      )}

      <ul>
        {following.map((f) => (
          <li
            key={f.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "0.75rem",
            }}
          >
            <span>@{f.profiles.username}</span>
            <button onClick={() => unfollow(f.id)}>
              Unfollow
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
