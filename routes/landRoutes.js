import express from "express";
import multer from "multer";
import Land from "../models/land.js";
import authMiddleware from "../middleware/auth.js";

const router = express.Router();

// -----------------------------
// Multer setup
// -----------------------------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + "-" + file.originalname),
});
const upload = multer({ storage });

// -----------------------------
// Upload Land
// -----------------------------
router.post(
  "/upload",
  authMiddleware,
  upload.fields([
    { name: "images", maxCount: 10 },
    { name: "video", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const { owner, contact, price, area, address, latitude, longitude } = req.body;

      const newLand = new Land({
        owner,
        contact,
        price,
        area,
        address,
        latitude,
        longitude,
        images: req.files["images"] ? req.files["images"].map(f => f.filename) : [],
        video: req.files["video"] ? req.files["video"][0].filename : null,
        user: req.userId,
      });

      await newLand.save();
      res.json({ success: true, land: newLand });
    } catch (err) {
      console.error("Upload error:", err);
      res.status(500).json({ error: "Upload failed" });
    }
  }
);

// -----------------------------
// Search lands
// -----------------------------
router.get("/search", async (req, res) => {
  try {
    const query = req.query.query;
    if (!query) return res.json([]);

    const lands = await Land.find({
      $or: [
        { owner: { $regex: query, $options: "i" } },
        { address: { $regex: query, $options: "i" } },
      ],
    }).limit(10);

    res.json(lands);
  } catch (err) {
    console.error("Search error:", err);
    res.status(500).json({ error: "Server error" });
  }
});



// -----------------------------
// Get land by ID
// -----------------------------
// sahi code
router.get("/mine", authMiddleware, async (req, res) => {
  try {
    const lands = await Land.find({ user: req.userId });
    res.json(lands);
  } catch (err) {
    console.error("Fetch my uploads error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// -----------------------------
// Get all lands
// -----------------------------
router.get("/", async (req, res) => {
  try {
    const lands = await Land.find().sort({ createdAt: -1 });
    res.json(lands);
  } catch (err) {
    console.error("Fetch error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// -----------------------------
// Update land
// -----------------------------
router.put("/:id", authMiddleware, upload.fields([
  { name: "images", maxCount: 10 },
  { name: "video", maxCount: 1 },
]), async (req, res) => {
  try {
    const land = await Land.findById(req.params.id);
    if (!land) return res.status(404).json({ error: "Land not found" });

    // Sirf owner hi edit kar sake
    if (land.user.toString() !== req.userId.toString()) {
      return res.status(403).json({ error: "Not authorized" });
    }

    // ✅ Normal fields update
    land.owner = req.body.owner || land.owner;
    land.contact = req.body.contact || land.contact;
    land.price = req.body.price || land.price;
    land.area = req.body.area || land.area;
    land.address = req.body.address || land.address;
    land.latitude = req.body.latitude || land.latitude;
    land.longitude = req.body.longitude || land.longitude;

    // ✅ Existing images/video handle
    let existingImages = [];
    if (req.body.existingImages) {
      // Agar ek hi string aaye to array bana lo
      existingImages = Array.isArray(req.body.existingImages)
        ? req.body.existingImages
        : [req.body.existingImages];
    }

    let existingVideo = req.body.existingVideo || null;

    // ✅ Add newly uploaded images
    if (req.files["images"]) {
      existingImages = [
        ...existingImages,
        ...req.files["images"].map((f) => f.filename),
      ];
    }

    // ✅ Replace video if new uploaded
    if (req.files["video"] && req.files["video"][0]) {
      existingVideo = req.files["video"][0].filename;
    }

    // ✅ Final save
    land.images = existingImages;
    land.video = existingVideo;
    await land.save();

    res.json({ success: true, land });
  } catch (err) {
    console.error("Update land error:", err);
    res.status(500).json({ error: "Server error" });
  }
});


// -----------------------------
// Get land by ID
// -----------------------------
router.get("/:id", async (req, res) => {
  try {
    const land = await Land.findById(req.params.id);
    if (!land) return res.status(404).json({ error: "Land not found" });
    res.json(land);
  } catch (err) {
    console.error("Get land error:", err);
    res.status(500).json({ error: "Server error" });
  }
});


// -----------------------------
// Get comments of a land
// -----------------------------
router.get("/:id/comments", async (req, res) => {
  try {
    const land = await Land.findById(req.params.id);
    if (!land) return res.status(404).json({ error: "Land not found" });
    res.json(land.comments);
  } catch (err) {
    console.error("Get comments error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// -----------------------------
// Add comment
// -----------------------------
router.post("/:id/comments", authMiddleware, async (req, res) => {
  try {
    const land = await Land.findById(req.params.id);
    if (!land) return res.status(404).json({ error: "Land not found" });

    const newComment = {
      text: req.body.text,
      user: { _id: req.userId, name: req.user.username },
      date: new Date(),
    };

    land.comments.unshift(newComment);
    await land.save();

    res.json(land.comments); // return updated list
  } catch (err) {
    console.error("Add comment error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// -----------------------------
// Delete comment
// -----------------------------
router.delete("/:id/comments/:commentId", authMiddleware, async (req, res) => {
  try {
    const land = await Land.findById(req.params.id);
    if (!land) return res.status(404).json({ error: "Land not found" });

    const comment = land.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ error: "Comment not found" });

    if (comment.user._id.toString() !== req.userId.toString()) {
      return res.status(403).json({ error: "Not allowed" });
    }

    comment.deleteOne();
    await land.save();

    res.json(land.comments); // return updated list
  } catch (err) {
    console.error("Delete comment error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
