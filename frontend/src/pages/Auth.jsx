import { useState } from "react";
import { supabase } from "../supabaseClient";

export default function Auth() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) alert(error.message);
    setLoading(false);
  }

  async function handleSignup(e) {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) alert(error.message);
    else alert("Check your email for confirmation!");

    setLoading(false);
  }

  return (
    <div style={{ maxWidth: 400, margin: "4rem auto" }}>
      <h2>🌍 Globe Trotter</h2>

      <form>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <div style={{ marginTop: "1rem" }}>
          <button onClick={handleLogin} disabled={loading}>
            Login
          </button>

          <button onClick={handleSignup} disabled={loading}>
            Sign Up
          </button>
        </div>
      </form>
    </div>
  );
}
