import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { UserPlus, Check, X, Loader2 } from "lucide-react";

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
            <UserPlus className="h-5 w-5" />
            Follow Requests
          </CardTitle>
        </CardHeader>

        <CardContent>
          <Tabs defaultValue="incoming">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="incoming">
                Incoming ({incoming.length})
              </TabsTrigger>
              <TabsTrigger value="outgoing">
                Sent ({outgoing.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="incoming" className="space-y-3 mt-4">
              {incoming.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No incoming requests
                </div>
              )}

              {incoming.map((req) => (
                <Card key={req.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
                          {req.profiles.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="font-medium">@{req.profiles.username}</div>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => acceptRequest(req.id)}
                        >
                          <Check className="h-4 w-4" />
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => rejectRequest(req.id)}
                        >
                          <X className="h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="outgoing" className="space-y-3 mt-4">
              {outgoing.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No sent requests
                </div>
              )}

              {outgoing.map((req) => (
                <Card key={req.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white font-bold">
                          {req.profiles.username.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium">@{req.profiles.username}</div>
                          <div className="text-xs text-muted-foreground">Pending...</div>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => cancelRequest(req.id)}
                      >
                        Cancel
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
