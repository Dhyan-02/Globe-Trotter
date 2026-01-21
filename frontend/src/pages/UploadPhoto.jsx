import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

export default function UploadPhoto({ visitId }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  async function handleUpload(e) {
    e.preventDefault();
    if (!file) return alert("Select a file first");

    setUploading(true);

    const fileExt = file.name.split(".").pop();
    const fileName = `${crypto.randomUUID()}.${fileExt}`;
    const filePath = `${visitId}/${fileName}`;

    // 1️⃣ Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from("photos")
      .upload(filePath, file);

    if (uploadError) {
      setUploading(false);
      return alert(uploadError.message);
    }

    // 2️⃣ Save reference in DB
    const { error: dbError } = await supabase.from("photos").insert({
      visit_id: visitId,
      file_path: filePath,
      taken_at: new Date().toISOString(),
    });

    setUploading(false);

    if (dbError) {
      alert(dbError.message);
    } else {
      alert("Photo uploaded!");
      setFile(null);
    }
  }

  return (
    <form onSubmit={handleUpload} style={{ marginTop: "1rem" }}>
      <input
        type="file"
        accept="image/*"
        onChange={(e) => setFile(e.target.files[0])}
      />

      <button type="submit" disabled={uploading}>
        {uploading ? "Uploading..." : "Upload Photo"}
      </button>
    </form>
  );
}
