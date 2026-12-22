const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Verifies the JWT cookie and loads the user from the database,
// so a deleted user or changed role takes effect immediately.
async function requireAuth(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ error: "Not logged in" });
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(id);
    if (!user) return res.status(401).json({ error: "Not logged in" });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Session expired, please log in again" });
  }
}

const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: "You are not allowed to do this" });

module.exports = { requireAuth, requireRole };
