import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

export default function VisitPhotos({ visitId }) {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPhotos() {
      setLoading(true);

      // 1️⃣ Get visit (to know original_visit_id)
      const { data: visit, error: visitError } = await supabase
        .from("visits")
        .select("id, original_visit_id")
        .eq("id", visitId)
        .single();

      if (visitError || !visit) {
        setLoading(false);
        return;
      }

      const visitIdsToCheck = [
        visit.id,
        visit.original_visit_id,
      ].filter(Boolean);

      // 2️⃣ Fetch photos for either id
      const { data: photoRows, error } = await supabase
        .from("photos")
        .select("id, file_path")
        .in("visit_id", visitIdsToCheck);

      if (error) {
        console.error("Photo fetch error:", error.message);
        setLoading(false);
        return;
      }

      // 3️⃣ Signed URLs
      const signedUrls = await Promise.all(
        (photoRows || []).map(async (photo) => {
          const { data: signed } =
            await supabase.storage
              .from("photos")
              .createSignedUrl(photo.file_path, 60 * 60);

          return signed?.signedUrl ?? null;
        })
      );

      setPhotos(signedUrls.filter(Boolean));
      setLoading(false);
    }

    fetchPhotos();
  }, [visitId]);

  if (loading) return <p>Loading photos...</p>;
  if (photos.length === 0) return null;

  return (
    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
      {photos.map((url, idx) => (
        <img
          key={idx}
          src={url}
          alt="Trip memory"
          style={{
            width: 120,
            height: 120,
            objectFit: "cover",
            borderRadius: 8,
          }}
        />
      ))}
    </div>
  );
}
