import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { Button } from "./ui/button";
import { ArrowLeft, Users, Globe } from "lucide-react";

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
    <div className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-xl font-bold">
              {profile.username.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="text-2xl font-bold">@{profile.username}</h3>
              <div className="flex items-center gap-2 text-sm text-white/80">
                {relation === "following" ? (
                  <>
                    <Users className="h-4 w-4" />
                    Following
                  </>
                ) : (
                  <>
                    <Globe className="h-4 w-4" />
                    Public profile
                  </>
                )}
              </div>
            </div>
          </div>

          <Button variant="secondary" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
            Back to My Map
          </Button>
        </div>
      </div>
    </div>
  );
}
