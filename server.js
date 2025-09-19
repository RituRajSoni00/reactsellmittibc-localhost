import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import landRoutes from "./routes/landRoutes.js";
import userRoutes from "./routes/userRoutes.js";

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads")); // images serve karne ke liye

// DB connect
mongoose
  .connect(process.env.MONGO_URI, { dbName: "sellmitti" })
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("DB Error:", err));

// Routes
app.use("/api/lands", landRoutes);   // land upload, get, search
app.use("/api/users", userRoutes);   // signup, login

app.get("/", (req, res) => res.send("Backend running ✅"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
