import jwt from "jsonwebtoken";
import User from "../models/user.js";

async function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1]; // "Bearer TOKEN"
  if (!token) return res.status(401).json({ message: "Login required" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ✅ sirf id leke user nikal lo
    const user = await User.findById(decoded.id).select("username");
    if (!user) return res.status(401).json({ message: "User not found" });

    req.userId = user._id;   // user id request me daal diya
    req.user = user;         // username bhi available
    next();
  } catch (err) {
    console.error("Auth error:", err);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

export default authMiddleware;
