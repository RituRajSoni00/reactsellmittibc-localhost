import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/user.js";
import authMiddleware from "../middleware/auth.js";
import Land from "../models/land.js";

const router = express.Router();

// 🔑 Signup
router.post("/signup", async (req, res) => {
  try {
    const { username, password } = req.body;

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: "Username already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ username, password: hashedPassword });
    await newUser.save();

    res.status(201).json({ message: "Signup successful" });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 🔑 Login
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ message: "User not found" });

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid)
      return res.status(400).json({ message: "Invalid password" });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d"
    });

    res.json({
      message: "Login successful",
      token,
      user: { id: user._id, username: user.username }
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ❤️ Toggle favorite
router.post("/favorite/:landId", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const landId = req.params.landId;

    if (user.favorites.includes(landId)) {
      user.favorites = user.favorites.filter(id => id.toString() !== landId);
    } else {
      user.favorites.push(landId);
    }

    await user.save();
    res.json({ favorites: user.favorites });
  } catch (err) {
    console.error("Favorite error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ❤️ Get all favorites
router.get("/favorites", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).populate("favorites");
    res.json(user.favorites);
  } catch (err) {
    console.error("Get favorites error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 📤 Get user's own uploads
router.get("/mine", authMiddleware, async (req, res) => {
  try {
    const lands = await Land.find({ user: req.userId });
    res.json(lands);
  } catch (err) {
    console.error("Mine error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
