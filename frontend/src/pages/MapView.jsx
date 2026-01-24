import { MapContainer, TileLayer, Marker, Popup, GeoJSON } from "react-leaflet";
import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import VisitPhotos from "../components/VisitPhotos";
import { Fragment } from "react";

export default function MapView({ profileId }) {
  const WORLD_BOUNDS = [
    [-85, -180],
    [85, 170],
  ];

  const [myProfileId, setMyProfileId] = useState(null);
  const [visits, setVisits] = useState([]);
  const [countries, setCountries] = useState([]);

  /* -------- FETCH MY PROFILE ID -------- */
  useEffect(() => {
    async function fetchMyProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!error) setMyProfileId(data.id);
    }

    fetchMyProfile();
  }, []);

  /* -------- FETCH VISITS (CONTEXT AWARE) -------- */
  useEffect(() => {
    if (!myProfileId) return;

    async function fetchVisits() {
      const effectiveProfileId = profileId ?? myProfileId;

      // 🔑 Fetch visits via trips (CRITICAL)
      const { data, error } = await supabase
        .from("visits")
        .select(
          `
          id,
          place_name,
          latitude,
          longitude,
          visit_date,
          country_code,
          trips!inner(profile_id)
        `
        )
        .eq("trips.profile_id", effectiveProfileId);

      if (error) {
        console.error("Visit fetch error:", error);
        setVisits([]);
        return;
      }

      setVisits(data || []);
    }

    fetchVisits();
  }, [profileId, myProfileId]);

  /* -------- FETCH COUNTRY BOUNDARIES -------- */
  useEffect(() => {
    fetch("/countries.geojson")
      .then((res) => res.json())
      .then((data) => setCountries(data.features));
  }, []);

  /* -------- MAP LOGIC -------- */

  const visitedCountries = new Set(
    visits
      .map((v) => v.country_code)
      .filter(Boolean)
      .map((c) => c.trim().toUpperCase())
  );

  const isReady = countries.length > 0;

  return (
    <div className="w-full h-full">
      <MapContainer
        center={[20, 0]}
        zoom={2}
        minZoom={2}
        maxBounds={WORLD_BOUNDS}
        maxBoundsViscosity={1.0}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution="© OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          noWrap
        />

        {/* 🌫️ Fog */}
        {isReady &&
          countries.map((country, index) => {
            const iso2 = country.properties["ISO3166-1-Alpha-2"]?.toUpperCase();
            const iso3 = country.properties["ISO3166-1-Alpha-3"]?.toUpperCase();
            const name = country.properties.name?.toUpperCase();

            const isVisited =
              (iso2 && visitedCountries.has(iso2)) ||
              (iso3 && visitedCountries.has(iso3)) ||
              (name && visitedCountries.has(name));

            if (isVisited) return null;

            return (
              <Fragment key={index}>
                <GeoJSON
                  data={country}
                  style={{
                    fillColor: "#000",
                    fillOpacity: 0.8,
                    stroke: false,
                  }}
                />
              </Fragment>
            );
          })}

        {/* 📍 Markers */}
        {visits.map((visit) => (
          <Marker
            key={visit.id}
            position={[visit.latitude, visit.longitude]}
          >
            <Popup>
              <strong>{visit.place_name}</strong>
              <br />
              <small>{visit.visit_date}</small>
              <VisitPhotos visitId={visit.id} />
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}