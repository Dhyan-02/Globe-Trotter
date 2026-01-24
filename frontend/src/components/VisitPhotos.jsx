import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { Loader2 } from "lucide-react";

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

  if (loading) return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
      <Loader2 className="h-4 w-4 animate-spin" />
      Loading photos...
    </div>
  );

  if (photos.length === 0) return null;

  return (
    <div className="flex gap-2 flex-wrap mt-3">
      {photos.map((url, idx) => (
        <img
          key={idx}
          src={url}
          alt="Trip memory"
          className="w-28 h-28 object-cover rounded-lg border-2 border-white shadow-md hover:scale-105 transition-transform"
        />
      ))}
    </div>
  );
}
