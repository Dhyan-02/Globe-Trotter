import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

export default function ProfileHeader({ profileId, onBack }) {
  const [profile, setProfile] = useState(null);
  const [relation, setRelation] = useState(null);

  useEffect(() => {
    async function fetchProfileAndRelation() {
      // fetch viewed profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("id, username")
        .eq("id", profileId)
        .single();

      setProfile(profileData);

      // fetch my profile
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data: myProfile } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      // fetch relationship
      const { data: follow } = await supabase
        .from("followers")
        .select("status")
        .eq("follower_profile_id", myProfile.id)
        .eq("following_profile_id", profileId)
        .single();

      if (follow?.status === "accepted") setRelation("following");
      else setRelation("public");
    }

    fetchProfileAndRelation();
  }, [profileId]);

  if (!profile) return null;

  return (
    <div
      style={{
        padding: "1rem 1.5rem",
        background: "#111",
        borderBottom: "1px solid #333",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <div>
        <h3 style={{ margin: 0 }}>@{profile.username}</h3>
        <small style={{ opacity: 0.7 }}>
          {relation === "following" ? "👥 Following" : "🌍 Public profile"}
        </small>
      </div>

      <button onClick={onBack}>← Back to My Map</button>
    </div>
  );
}
