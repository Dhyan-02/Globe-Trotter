import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { Map, Plus, Search, Users, UserPlus, Settings, LogOut } from "lucide-react";

import Auth from "./pages/Auth";
import CreateProfile from "./pages/CreateProfile";
import CreateTrip from "./pages/CreateTrip";
import AddVisit from "./pages/AddVisit";
import TripTimeline from "./pages/TripTimeline";
import MapView from "./pages/MapView";
import CloudReveal from "./components/CloudReveal";
import StatsPanel from "./components/StatsPanel";
import SearchUsers from "./components/SearchUsers";
import FollowRequests from "./components/FollowRequests";
import FollowersList from "./components/FollowersList";
import ProfileHeader from "./components/ProfileHeader";
import ManageProfile from "./pages/ManageProfile";
import { Button } from "./components/ui/button";

function App() {
  const [session, setSession] = useState(null);
  const [hasProfile, setHasProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("map");
  const [showIntro, setShowIntro] = useState(true);

  // 🔑 PROFILE CONTEXT (IMPORTANT)
  const [myProfileId, setMyProfileId] = useState(null);
  const [viewingProfileId, setViewingProfileId] = useState(null);
  const [viewingTripId, setViewingTripId] = useState(null);

  /* ---------------- AUTH ---------------- */

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  /* ---------------- PROFILE LOAD ---------------- */

  useEffect(() => {
    if (!session) return;

    async function loadProfile() {
      const { data, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", session.user.id)
        .single();

      if (error) {
        console.error(error);
        setLoading(false);
        return;
      }

      setHasProfile(true);
      setMyProfileId(data.id);

      // 🔑 HOME VIEW IS ALWAYS YOUR PROFILE
      setViewingProfileId(data.id);

      setLoading(false);
    }

    loadProfile();
  }, [session]);

  /* ---------------- GUARDS ---------------- */

  if (!session) return <Auth />;
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50">
      <div className="text-lg text-muted-foreground">Loading...</div>
    </div>
  );
  if (!hasProfile)
    return <CreateProfile onProfileCreated={() => setHasProfile(true)} />;

  /* ---------------- UI ---------------- */

  return (
    <div className={`min-h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-teal-50 ${showIntro ? "zoomed-out" : "zoomed-in"}`}>
      {showIntro && <CloudReveal onFinish={() => setShowIntro(false)} />}

      {!showIntro && (
        <div className="flex flex-col min-h-screen">
          {/* HEADER */}
          <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-lg shadow-sm">
            <div className="container mx-auto px-4 py-4">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent flex items-center gap-2">
                  🌍 Globe Trotter
                </h1>

                <nav className="flex items-center gap-2 flex-wrap">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setViewingProfileId(myProfileId);
                      setViewingTripId(null);
                      setView("map");
                    }}
                  >
                    <Map className="h-4 w-4" />
                    Map
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setView("add")}
                  >
                    <Plus className="h-4 w-4" />
                    Add Place
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setView("create-trip")}
                  >
                    <Plus className="h-4 w-4" />
                    Add Trip
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setView("search")}
                  >
                    <Search className="h-4 w-4" />
                    Search
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setView("requests")}
                  >
                    <UserPlus className="h-4 w-4" />
                    Requests
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setView("followers")}
                  >
                    <Users className="h-4 w-4" />
                    Connections
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setView("manage")}
                  >
                    <Settings className="h-4 w-4" />
                    Manage
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => supabase.auth.signOut()}
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </Button>
                </nav>
              </div>
            </div>
          </header>

          {/* MAIN CONTENT */}
          <main className="flex-1">
            {/* MAP VIEW */}
            {view === "map" && (
              <>
                {viewingProfileId !== myProfileId && (
                  <ProfileHeader
                    profileId={viewingProfileId}
                    onBack={() => {
                      setViewingProfileId(myProfileId);
                      setViewingTripId(null);
                    }}
                  />
                )}

                <section className="w-full flex justify-center py-4">
                  <div className="w-[65%] max-w-6xl h-[60vh] overflow-hidden rounded-xl shadow-lg">
                    <MapView profileId={viewingProfileId} />
                  </div>
                </section>

                <div className="bg-gradient-to-br from-blue-50 via-cyan-50 to-teal-50 py-8">
                  <StatsPanel profileId={viewingProfileId} />
                </div>

                <section className="container mx-auto px-4 py-8">
                  <TripTimeline
                    profileId={viewingProfileId}
                    initialTripId={viewingTripId}
                  />
                </section>
              </>
            )}

            {/* ADD VISIT */}
            {view === "add" && (
              <section className="container mx-auto px-4 py-8">
                <AddVisit />
              </section>
            )}

            {/* CREATE TRIP */}
            {view === "create-trip" && (
              <section className="container mx-auto px-4 py-8">
                <CreateTrip onTripCreated={() => setView("map")} />
              </section>
            )}

            {/* SEARCH */}
            {view === "search" && (
              <section className="container mx-auto px-4 py-8">
                <SearchUsers
                  onViewTrips={(profileId, tripId) => {
                    setViewingProfileId(profileId);
                    setViewingTripId(tripId);
                    setView("map");
                  }}
                />
              </section>
            )}

            {/* REQUESTS */}
            {view === "requests" && (
              <section className="container mx-auto px-4 py-8">
                <FollowRequests />
              </section>
            )}

            {/* FOLLOWERS */}
            {view === "followers" && (
              <section className="container mx-auto px-4 py-8">
                <FollowersList />
              </section>
            )}

            {/* MANAGE PROFILE */}
            {view === "manage" && (
              <section className="container mx-auto px-4 py-8">
                <ManageProfile
                  myProfileId={myProfileId}
                  onExit={() => setView("map")}
                />
              </section>
            )}
          </main>
        </div>
      )}
    </div>
  );
}

export default App;

