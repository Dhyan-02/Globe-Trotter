import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import jsQR from "jsqr";

export default function CreateTrip({ onTripCreated }) {
  const [profileId, setProfileId] = useState(null);

  // Create trip state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [visibility, setVisibility] = useState("private");

  // Copy via link state
  const [inviteLink, setInviteLink] = useState("");
  const [busy, setBusy] = useState(false);

  const [loading, setLoading] = useState(true);

  /* ---------------- FETCH MY PROFILE ---------------- */

  useEffect(() => {
    async function fetchProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!error) setProfileId(data.id);
      setLoading(false);
    }

    fetchProfile();
  }, []);

  /* ---------------- CREATE TRIP ---------------- */

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);

    const { error } = await supabase.from("trips").insert({
      profile_id: profileId,
      title,
      description,
      start_date: startDate || null,
      end_date: endDate || null,
      visibility,
    });

    setBusy(false);

    if (error) {
      alert(error.message);
    } else {
      alert("Trip created successfully!");
      onTripCreated();
    }
  }

  /* ---------------- COPY TRIP VIA LINK ---------------- */

  async function addTripViaLink(linkOverride) {
  const linkToUse = linkOverride || inviteLink;

  if (!linkToUse) {
    alert("Paste a valid invite link.");
    return;
  }

  const token = linkToUse.split("/invite/")[1];
    if (!token) {
      alert("Invalid invite link.");
      return;
    }

    setBusy(true);

    // 1. Fetch invite
    const { data: invite, error: inviteError } = await supabase
      .from("trip_invites")
      .select("trip_id")
      .eq("token", token)
      .single();

    if (inviteError || !invite) {
      setBusy(false);
      alert("Invite not found or expired.");
      return;
    }

    // 2. COPY the trip (new trip + visits)
    const { data: newTripId, error: copyError } = await supabase.rpc(
      "copy_trip",
      {
        source_trip_id: invite.trip_id,
      }
    );

    setBusy(false);

    if (copyError) {
      alert(copyError.message);
      return;
    }

    alert("Trip copied successfully!");
    setInviteLink("");
    onTripCreated();
  }

  async function handleQrUpload(file) {
  if (!file) return;

  const reader = new FileReader();

  reader.onload = async () => {
    const img = new Image();
    img.src = reader.result;

    img.onload = async () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(
        0,
        0,
        canvas.width,
        canvas.height
      );

      const code = jsQR(
        imageData.data,
        imageData.width,
        imageData.height
      );

      if (!code?.data) {
        alert("Could not read QR code.");
        return;
      }

      // QR contains the invite link
      setInviteLink(code.data);

      // auto-add (same behavior as paste + click)
      await addTripViaLink(code.data);
    };
  };

  reader.readAsDataURL(file);
}


  /* ---------------- UI ---------------- */

  if (loading) return <p style={{ padding: "2rem" }}>Loading...</p>;

  return (
    <div style={{ maxWidth: 500, margin: "3rem auto" }}>
      <h2>Create Trip</h2>
      <p>A trip represents a journey with multiple places.</p>

      {/* ========== CREATE NEW TRIP ========== */}
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Trip title (e.g. Europe Trip 2018)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <textarea
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <label>Start date</label>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />

        <label>End date</label>
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />

        <label>Who can see this trip?</label>
        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value)}
        >
          <option value="private">Private</option>
          <option value="followers">Followers</option>
          <option value="close_friends">Close Friends</option>
          <option value="public">Public</option>
        </select>

        <button type="submit" disabled={busy}>
          {busy ? "Creating..." : "Create Trip"}
        </button>
      </form>

      {/* ========== DIVIDER ========== */}
      <hr style={{ margin: "2.5rem 0" }} />

      {/* ========== COPY VIA LINK ========== */}
      <h3>Copy Trip via Share Link</h3>
      <p style={{ fontSize: "0.9rem", opacity: 0.8 }}>
        Paste a link shared by a travel companion to create your own copy of
        their trip.
      </p>

      <input
        type="text"
        placeholder="Paste invite link here"
        value={inviteLink}
        onChange={(e) => setInviteLink(e.target.value)}
      />

      <button onClick={addTripViaLink} disabled={busy}>
        {busy ? "Copying..." : "📋 Copy Trip"}
      </button>

      {/* ========== ADD VIA QR ========== */}
<div style={{ marginTop: "1.5rem" }}>
  <h4>Or upload QR code</h4>

  <input
    type="file"
    accept="image/*"
    onChange={(e) => handleQrUpload(e.target.files[0])}
  />

  <p style={{ fontSize: "0.8rem", opacity: 0.7 }}>
    Upload the QR code image shared by your travel companion.
  </p>
</div>

    </div>
  );
}
