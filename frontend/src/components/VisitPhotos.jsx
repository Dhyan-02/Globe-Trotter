import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

export default function VisitPhotos({ visitId }) {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPhotos() {
      setLoading(true);

      // 1️⃣ Fetch photo records for this visit
      const { data, error } = await supabase
        .from("photos")
        .select("file_path")
        .eq("visit_id", visitId);

      if (error) {
        console.error("Photo DB error:", error.message);
        setLoading(false);
        return;
      }

      // 2️⃣ Create signed URLs (photo variable is scoped correctly here)
      const signedUrls = await Promise.all(
        data.map(async (photo) => {
          const { data: signed, error: signError } =
            await supabase.storage
              .from("photos")
              .createSignedUrl(photo.file_path, 60 * 60);

          if (signError) {
            console.error("Signed URL error:", signError.message);
            return null;
          }

          return signed.signedUrl;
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
