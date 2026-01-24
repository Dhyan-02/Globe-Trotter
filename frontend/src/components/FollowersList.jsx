import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Users, UserMinus, Star, Loader2 } from "lucide-react";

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

  async function toggleCloseFriend(id, currentStatus) {
    await supabase
      .from("followers")
      .update({ is_close_friend: !currentStatus })
      .eq("id", id);
    init();
  }

  if (loading) return (
    <div className="flex justify-center py-12">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Connections
          </CardTitle>
        </CardHeader>

        <CardContent>
          <Tabs defaultValue="followers">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="followers">
                Followers ({followers.length})
              </TabsTrigger>
              <TabsTrigger value="following">
                Following ({following.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="followers" className="space-y-3 mt-4">
              {followers.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No followers yet
                </div>
              )}

              {followers.map((f) => (
                <Card key={f.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white font-bold">
                          {f.profiles.username.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium">@{f.profiles.username}</div>
                          {f.is_close_friend && (
                            <div className="text-xs text-amber-600 flex items-center gap-1">
                              <Star className="h-3 w-3 fill-current" />
                              Close Friend
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant={f.is_close_friend ? "default" : "outline"}
                          onClick={() => toggleCloseFriend(f.id, f.is_close_friend)}
                        >
                          <Star className={`h-4 w-4 ${f.is_close_friend ? 'fill-current' : ''}`} />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => removeFollower(f.id)}
                        >
                          <UserMinus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="following" className="space-y-3 mt-4">
              {following.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  You are not following anyone
                </div>
              )}

              {following.map((f) => (
                <Card key={f.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-bold">
                          {f.profiles.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="font-medium">@{f.profiles.username}</div>
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => unfollow(f.id)}
                      >
                        Unfollow
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
