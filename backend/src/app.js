import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config(); // 👈 THIS IS THE FIX

const app = express();

app.use(cors());
app.use(express.json());

console.log("Backend Supabase URL:", process.env.SUPABASE_URL);

app.get("/", (req, res) => {
  res.send("🌍 Globe Trotter API is running");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`)
);