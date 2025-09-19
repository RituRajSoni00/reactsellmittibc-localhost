import mongoose from "mongoose";

// ---------- Comment Schema ----------
const commentSchema = new mongoose.Schema({
  text: { type: String, required: true },
  user: {
    _id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name: { type: String },
  },
  date: { type: Date, default: Date.now },
});

// ---------- Land Schema ----------
const landSchema = new mongoose.Schema(
  {
    owner: { type: String, required: true },
    contact: { type: String, required: true },
    price: { type: Number, required: true },
    area: { type: String, required: true },
    address: { type: String },
    latitude: { type: String },
    longitude: { type: String },
    images: [{ type: String }],
    video: { type: String },

    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    comments: [commentSchema],
  },
  { timestamps: true }
);

const Land = mongoose.model("Land", landSchema);
export default Land;
