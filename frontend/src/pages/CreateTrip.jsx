import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import jsQR from "jsqr";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Button } from "../components/ui/button";
import { Plane, Link2, QrCode, Loader2 } from "lucide-react";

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
    // ✅ SAFETY: ignore React events / objects
    const linkToUse =
      typeof linkOverride === "string" ? linkOverride : inviteLink;

    if (!linkToUse) {
      alert("Paste a valid invite link.");
      return;
    }

    const linkString = linkToUse.trim();

    let token;
    if (linkString.includes("/invite/")) {
      token = linkString.split("/invite/")[1];
    } else {
      token = linkString;
    }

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
      .gt("expires_at", new Date().toISOString())
      .single();

    if (inviteError || !invite) {
      setBusy(false);
      alert("Invite not found or expired.");
      return;
    }

    // 2. Copy trip
    const { error: copyError } = await supabase.rpc("copy_trip", {
      source_trip_id: invite.trip_id,
    });

    setBusy(false);

    if (copyError) {
      alert(copyError.message);
      return;
    }

    alert("Trip copied successfully!");
    setInviteLink("");
    onTripCreated();
  }

  /* ---------------- QR UPLOAD ---------------- */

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

        setInviteLink(code.data);
        await addTripViaLink(code.data);
      };
    };

    reader.readAsDataURL(file);
  }

  /* ---------------- UI ---------------- */

  if (loading)
    return (
      <div className="flex justify-center py-12">
        <div className="text-lg text-muted-foreground">Loading...</div>
      </div>
    );

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* CREATE NEW TRIP */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg">
              <Plane className="h-6 w-6 text-white" />
            </div>
            <div>
              <CardTitle>Create New Trip</CardTitle>
              <CardDescription>
                A trip represents a journey with multiple places
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Trip Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">
                Description (Optional)
              </label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              className="w-full px-3 py-2 border rounded-md"
            >
              <option value="private">Private</option>
              <option value="followers">Followers</option>
              <option value="close_friends">Close Friends</option>
              <option value="public">Public</option>
            </select>

            <Button type="submit" disabled={busy} className="w-full">
              {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Create Trip
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* COPY VIA LINK */}
      <Card>
        <CardHeader>
          <CardTitle>Copy Trip via Share Link</CardTitle>
          <CardDescription>
            Paste a link shared by a travel companion
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Input
            placeholder="Paste invite link here"
            value={inviteLink}
            onChange={(e) => setInviteLink(e.target.value)}
          />

          <Button
            onClick={() => addTripViaLink()}
            disabled={busy}
            className="w-full"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Copy Trip
          </Button>

          <Input
            type="file"
            accept="image/*"
            onChange={(e) => handleQrUpload(e.target.files[0])}
          />
        </CardContent>
      </Card>
    </div>
  );
}
