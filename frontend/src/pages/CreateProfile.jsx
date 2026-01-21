import { useState } from "react";
import { supabase } from "../supabaseClient";

export default function CreateProfile({ onProfileCreated }) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  async function checkUsernameAvailability(name) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", name)
      .maybeSingle();

    if (error) return false;
    return !data;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Name is required");
      return;
    }

    if (!username) {
      setError("Username is required");
      return;
    }

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      setError("Username must be 3–20 characters (letters, numbers, _)");
      return;
    }

    setChecking(true);

    // Check username availability
    const available = await checkUsernameAvailability(username);
    if (!available) {
      setError("Username already taken");
      setChecking(false);
      return;
    }

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (!user || authError) {
      setError("Authentication error. Please refresh.");
      setChecking(false);
      return;
    }

    // Insert profile
    const { error: insertError } = await supabase
      .from("profiles")
      .insert({
        user_id: user.id,
        username: username.toLowerCase(),
        name: name.trim(),
      });

    setChecking(false);

    if (insertError) {
      console.error(insertError);

      if (insertError.code === "23505") {
        setError("Username already taken");
      } else {
        setError(insertError.message);
      }
      return;
    }

    onProfileCreated();
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ maxWidth: 400, margin: "3rem auto" }}
    >
      <h2>Create your profile</h2>

      <input
        type="text"
        placeholder="Your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />

      <input
        type="text"
        placeholder="Choose a username"
        value={username}
        onChange={(e) => setUsername(e.target.value.toLowerCase())}
        required
        style={{ marginTop: "1rem" }}
      />

      {error && <p style={{ color: "red" }}>{error}</p>}

      <button type="submit" disabled={checking} style={{ marginTop: "1rem" }}>
        {checking ? "Creating..." : "Create Profile"}
      </button>
    </form>
  );
}
