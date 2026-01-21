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

function App() {
  const [session, setSession] = useState(null);
  const [hasProfile, setHasProfile] = useState(false);
  const [hasTrip, setHasTrip] = useState(false);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("map");
  const [showIntro, setShowIntro] = useState(true);

  const [viewingProfileId, setViewingProfileId] = useState(null);
  const [viewingTripId, setViewingTripId] = useState(null);

  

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

useEffect(() => {
  if (!session) return;

  async function checkProfile() {
    const { data, error } = await supabase
      .from("profiles")
      .select("id")
      .eq("user_id", session.user.id)
      .single();

    if (error && error.code !== "PGRST116") {
      console.error(error);
    }

    setHasProfile(!!data);
    setLoading(false);
  }

  checkProfile();
}, [session]);


  if (!session) return <Auth />;
  if (loading) return <p style={{ padding: "2rem" }}>Loading...</p>;
  if (!hasProfile)
    return <CreateProfile onProfileCreated={() => setHasProfile(true)} />;

  return (
    <div className={`app-shell ${showIntro ? "zoomed-out" : "zoomed-in"}`}>
      {/* 🌫️ Cloud Reveal Overlay */}
      {showIntro && (
        <CloudReveal onFinish={() => setShowIntro(false)} />
      )}

      {!showIntro && (
        <div className="app-layout">
          {/* Header */}
          <header className="app-header">
            <h1>🌍 Globe Trotter</h1>

            <div className="nav-actions">
              {/* "map" | "add" | "create-trip"*/}
              <button onClick={() => setView("map")}>🗺️ Map View</button>
              <button onClick={() => setView("add")}>➕ Add Place</button>
              <button onClick={() => setView("create-trip")}>➕ Add Trip</button>
              <button onClick={() => setView("search")}>🔍 Search People</button>
              <button onClick={() => setView("requests")}>👥 Requests</button>
              <button onClick={() => setView("followers")}>👥 Connections</button>

            </div>
          </header>

          {view === "map" && (
            <>
              {viewingProfileId && (
                <ProfileHeader
                  profileId={viewingProfileId}
                  onBack={() => {
                    setViewingProfileId(null);
                    setViewingTripId(null);
                  }}
                />
              )}
              <section className="map-section">
                <MapView profileId={viewingProfileId} />
              </section>

              <StatsPanel />

              <section className="timeline-section">
                <TripTimeline
                  profileId={viewingProfileId}
                  initialTripId={viewingTripId}
                />
              </section>
            </>
          )}


          {view === "add" && (
            <section className="form-section">
              <AddVisit />
            </section>
          )}

          {view === "create-trip" && (
            <section className="form-section">
              <CreateTrip
                onTripCreated={() => {
                  setHasTrip(true);
                  setView("map");
                }}
              />
            </section>
          )}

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

          {view === "requests" && (
            <section className="form-section">
              <FollowRequests />
            </section>
          )}

          {view === "followers" && (
            <section className="form-section">
              <FollowersList />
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