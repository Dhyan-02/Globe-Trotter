import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { QRCodeCanvas } from "qrcode.react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Input } from "../components/ui/input";
import { Settings, ArrowLeft, Share2, Copy, Trash2, Eye, Users, Globe, Lock, UserCheck, Loader2 } from "lucide-react";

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

  setBusy(true);

  // 1. Get visit IDs
  const { data: visitRows, error: visitError } = await supabase
    .from("visits")
    .select("id")
    .eq("trip_id", tripId);

  if (visitError) {
    alert(visitError.message);
    setBusy(false);
    return;
  }

  const visitIds = visitRows.map((v) => v.id);

  // 2. Delete dependent tables (only if visits exist)
  if (visitIds.length > 0) {
    await supabase.from("photos").delete().in("visit_id", visitIds);
    await supabase.from("visit_shares").delete().in("visit_id", visitIds);
  }

  // 3. Delete visits
  await supabase.from("visits").delete().eq("trip_id", tripId);

  // 4. Delete trip-level relations
  await supabase.from("trip_shares").delete().eq("trip_id", tripId);
  await supabase.from("trip_invites").delete().eq("trip_id", tripId);

  // 5. Delete trip
  const { error: tripError } = await supabase
    .from("trips")
    .delete()
    .eq("id", tripId);

  setBusy(false);

  if (tripError) {
    alert(tripError.message);
    return;
  }

  // 6. Update UI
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

  const getVisibilityIcon = (visibility) => {
    switch (visibility) {
      case "public": return <Globe className="h-4 w-4" />;
      case "followers": return <Users className="h-4 w-4" />;
      case "close_friends": return <UserCheck className="h-4 w-4" />;
      default: return <Lock className="h-4 w-4" />;
    }
  };

  if (loading && tab === "my_trips") return (
    <div className="flex justify-center py-12">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg">
                <Settings className="h-6 w-6 text-white" />
              </div>
              <div>
                <CardTitle>Manage Profile</CardTitle>
                <CardDescription>Manage your trips and settings</CardDescription>
              </div>
            </div>
            <Button variant="outline" onClick={onExit}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="my_trips">My Trips</TabsTrigger>
              <TabsTrigger value="shared">Shared With Me</TabsTrigger>
            </TabsList>

            {/* ================= MY TRIPS ================= */}
            <TabsContent value="my_trips" className="space-y-4 mt-4">
              {trips.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No trips yet. Create one to get started!
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Select Trip</label>
                    <select
                      value={selectedTripId ?? ""}
                      onChange={(e) => {
                        setSelectedTripId(e.target.value);
                        setInviteLink(null);
                      }}
                      className="w-full px-3 py-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      {trips.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedTripId && (
                    <div className="space-y-6">
                      {/* VISIBILITY */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <Eye className="h-5 w-5" />
                            Visibility
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <select
                            value={trips.find((t) => t.id === selectedTripId)?.visibility}
                            onChange={(e) => updateVisibility(selectedTripId, e.target.value)}
                            disabled={busy}
                            className="w-full px-3 py-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                          >
                            <option value="private">🔒 Private</option>
                            <option value="followers">👥 Followers</option>
                            <option value="close_friends">⭐ Close Friends</option>
                            <option value="public">🌍 Public</option>
                          </select>
                        </CardContent>
                      </Card>

                      {/* SHARE */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <Share2 className="h-5 w-5" />
                            Share This Trip
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <Button onClick={() => shareTrip(selectedTripId)} className="w-full">
                            <Share2 className="h-4 w-4" />
                            Generate Share Link
                          </Button>

                          {inviteLink && (
                            <div className="space-y-4">
                              <div className="flex gap-2">
                                <Input readOnly value={inviteLink} />
                                <Button
                                  variant="outline"
                                  onClick={() => navigator.clipboard.writeText(inviteLink)}
                                >
                                  <Copy className="h-4 w-4" />
                                </Button>
                              </div>

                              <div className="flex justify-center p-4 bg-white rounded-lg border">
                                <QRCodeCanvas value={inviteLink} size={200} />
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* VISITS */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">Places ({visits.length})</CardTitle>
                        </CardHeader>
                        <CardContent>
                          {visits.length === 0 ? (
                            <div className="text-center py-4 text-muted-foreground">
                              No places added yet
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {visits.map((v) => (
                                <div key={v.id} className="flex items-center justify-between p-3 border rounded-lg">
                                  <div>
                                    <div className="font-medium">{v.place_name}</div>
                                    <div className="text-sm text-muted-foreground">{v.visit_date}</div>
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => deleteVisit(v.id)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* DELETE TRIP */}
                      <Card className="border-destructive">
                        <CardHeader>
                          <CardTitle className="text-lg text-destructive">Danger Zone</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <Button
                            variant="destructive"
                            onClick={() => deleteTrip(selectedTripId)}
                            className="w-full"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete Trip
                          </Button>
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </>
              )}
            </TabsContent>

            {/* ================= SHARED ================= */}
            <TabsContent value="shared" className="space-y-3 mt-4">
              {sharedLoading && (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              )}

              {!sharedLoading && sharedTrips.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No trips shared with you
                </div>
              )}

              {sharedTrips.map((s) => (
                <Card key={s.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">{s.trips.title}</div>
                        <div className="text-sm text-muted-foreground">
                          by @{s.trips.profiles.username}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => removeSharedTrip(s.id)}
                      >
                        Remove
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