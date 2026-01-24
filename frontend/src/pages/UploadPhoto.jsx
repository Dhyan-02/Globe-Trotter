import { useState } from "react";
import { supabase } from "../supabaseClient";
import { Button } from "../components/ui/button";
import { Upload, Loader2 } from "lucide-react";

export default function UploadPhoto({ visitId, onUploadComplete }) {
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
      if (onUploadComplete) onUploadComplete();
    }
  }

  return (
    <form onSubmit={handleUpload} className="flex gap-2 items-center mt-3">
      <input
        type="file"
        accept="image/*"
        onChange={(e) => setFile(e.target.files[0])}
        className="text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
      />

      <Button type="submit" disabled={uploading} size="sm">
        {uploading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Uploading...
          </>
        ) : (
          <>
            <Upload className="h-4 w-4" />
            Upload
          </>
        )}
      </Button>
    </form>
  );
}
