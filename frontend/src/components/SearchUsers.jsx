import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Search, UserPlus, Check, MapPin, Loader2 } from "lucide-react";

export default function SearchUsers({ onViewTrips }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [myProfileId, setMyProfileId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /* ---------------- FETCH MY PROFILE ID ---------------- */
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

      if (error) {
        console.error("Profile fetch error:", error);
        return;
      }

      setMyProfileId(data.id);
    }

    fetchMyProfile();
  }, []);

  /* ---------------- SEARCH USERS ---------------- */
  async function handleSearch(e) {
    e.preventDefault();
    setError("");
    setResults([]);
    setLoading(true);

    if (!query.trim()) {
      setLoading(false);
      return;
    }

    // 1️⃣ Search profiles
    const { data: profiles, error: searchError } = await supabase
      .from("profiles")
      .select("id, username")
      .ilike("username", `%${query}%`)
      .limit(10);

    if (searchError) {
      console.error(searchError);
      setError("Search failed");
      setLoading(false);
      return;
    }

    if (!profiles || profiles.length === 0) {
      setResults([]);
      setLoading(false);
      return;
    }

    // 2️⃣ Fetch ONLY my relationships
    const { data: relations, error: relError } = await supabase
      .from("followers")
      .select("following_profile_id, status")
      .eq("follower_profile_id", myProfileId);

    if (relError) {
      console.error(relError);
    }

    // 3️⃣ Enrich profiles
    const enriched = profiles.map((p) => {
      if (p.id === myProfileId) {
        return { ...p, relation: "self" };
      }

      const rel = relations?.find(
        (r) => r.following_profile_id === p.id
      );

      if (!rel) return { ...p, relation: "none" };
      if (rel.status === "pending") return { ...p, relation: "pending" };
      if (rel.status === "accepted") return { ...p, relation: "following" };

      return { ...p, relation: "none" };
    });

    setResults(enriched);
    setLoading(false);
  }

  /* ---------------- FOLLOW REQUEST ---------------- */
  async function sendFollowRequest(profileId) {
    const { error } = await supabase.from("followers").insert({
      follower_profile_id: myProfileId,
      following_profile_id: profileId,
      status: "pending",
    });

    if (error) {
      console.error("Follow request error:", error);
      return;
    }

    // Re-run search to refresh UI
    handleSearch(new Event("submit"));
  }

  /* ---------------- UI ---------------- */
  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Find People
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <Input
              type="text"
              placeholder="Search by username..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1"
            />
            <Button type="submit" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Search
            </Button>
          </form>

          {error && (
            <div className="text-sm text-destructive">{error}</div>
          )}

          <div className="space-y-2">
            {results.map((user) => (
              <Card key={user.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-bold">
                        {user.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">@{user.username}</div>
                        {user.relation === "self" && (
                          <div className="text-xs text-muted-foreground">You</div>
                        )}
                        {user.relation === "following" && (
                          <div className="text-xs text-green-600 flex items-center gap-1">
                            <Check className="h-3 w-3" />
                            Following
                          </div>
                        )}
                        {user.relation === "pending" && (
                          <div className="text-xs text-muted-foreground">Request sent</div>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {user.relation === "none" && (
                        <Button
                          size="sm"
                          onClick={() => sendFollowRequest(user.id)}
                        >
                          <UserPlus className="h-4 w-4" />
                          Follow
                        </Button>
                      )}

                      {user.relation !== "self" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onViewTrips(user.id)}
                        >
                          <MapPin className="h-4 w-4" />
                          View Map
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {results.length === 0 && !loading && query && (
            <div className="text-center py-8 text-muted-foreground">
              No users found
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
