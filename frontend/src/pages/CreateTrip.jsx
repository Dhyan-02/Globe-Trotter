import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

export default function CreateTrip({ onTripCreated }) {
    const [profileId, setProfileId] = useState(null);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [visibility, setVisibility] = useState("private");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchProfile() {
            const { data, error } = await supabase
                .from("profiles")
                .select("id")
                .limit(1)
                .single();

            if (!error) setProfileId(data.id);
            setLoading(false);
        }

        fetchProfile();
    }, []);

    async function handleSubmit(e) {
        e.preventDefault();

        const { error } = await supabase.from("trips").insert({
            profile_id: profileId,
            title,
            description,
            start_date: startDate || null,
            end_date: endDate || null,
            visibility,
        });

        if (error) {
            alert(error.message);
        } else {
            alert("Trip created successfully!");
            onTripCreated();
        }
    }

    if (loading) return <p style={{ padding: "2rem" }}>Loading...</p>;

    return (
        <div style={{ maxWidth: 500, margin: "3rem auto" }}>
            <h2>Create Trip</h2>
            <p>A trip represents a journey with multiple places.</p>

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
                <select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
  <option value="private">Private</option>
  <option value="followers">Followers</option>
  <option value="close_friends">Close Friends</option>
  <option value="custom">Custom</option>
</select>


                <button type="submit">Create Trip</button>
            </form>
        </div>
    );
}
