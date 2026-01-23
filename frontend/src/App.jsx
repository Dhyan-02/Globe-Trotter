import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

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
  if (loading) return <p style={{ padding: "2rem" }}>Loading...</p>;
  if (!hasProfile)
    return <CreateProfile onProfileCreated={() => setHasProfile(true)} />;

  /* ---------------- UI ---------------- */

  return (
    <div className={`app-shell ${showIntro ? "zoomed-out" : "zoomed-in"}`}>
      {showIntro && <CloudReveal onFinish={() => setShowIntro(false)} />}

      {!showIntro && (
        <div className="app-layout">
          {/* HEADER */}
          <header className="app-header">
            <h1>🌍 Globe Trotter</h1>

            <div className="nav-actions">
              <button
                onClick={() => {
                  setViewingProfileId(myProfileId);
                  setViewingTripId(null);
                  setView("map");
                }}
              >
                🗺️ Map View
              </button>

              <button onClick={() => setView("add")}>➕ Add Place</button>
              <button onClick={() => setView("create-trip")}>➕ Add Trip</button>
              <button onClick={() => setView("search")}>🔍 Search People</button>
              <button onClick={() => setView("requests")}>👥 Requests</button>
              <button onClick={() => setView("followers")}>👥 Connections</button>
              <button onClick={() => setView("manage")}>⚙️ Manage Profile</button>

            </div>
          </header>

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

              <section className="map-section">
                <MapView profileId={viewingProfileId} />
              </section>

              <StatsPanel profileId={viewingProfileId} />

              <section className="timeline-section">
                <TripTimeline
                  profileId={viewingProfileId}
                  initialTripId={viewingTripId}
                />
              </section>
            </>
          )}

          {/* ADD VISIT */}
          {view === "add" && (
            <section className="form-section">
              <AddVisit />
            </section>
          )}

          {/* CREATE TRIP */}
          {view === "create-trip" && (
            <section className="form-section">
              <CreateTrip onTripCreated={() => setView("map")} />
            </section>
          )}

          {/* SEARCH */}
          {view === "search" && (
            <section className="form-section">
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
            <section className="form-section">
              <FollowRequests />
            </section>
          )}

          {/* FOLLOWERS */}
          {view === "followers" && (
            <section className="form-section">
              <FollowersList />
            </section>
          )}

          {view === "manage" && (
            <section className="form-section">
              <ManageProfile
                myProfileId={myProfileId}
                onExit={() => setView("map")}
              />
            </section>
          )}

          <footer className="app-footer">
            <button onClick={() => supabase.auth.signOut()}>Logout</button>
          </footer>
        </div>
      )}
    </div>
  );
}

export default App;
