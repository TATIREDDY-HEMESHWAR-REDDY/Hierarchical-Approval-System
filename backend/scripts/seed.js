// Creates one demo account per role. Safe to run more than once.
// Usage: npm run seed   (uses MONGO_URI and SEED_PASSWORD from .env)
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const DEMO_USERS = [
  { name: "Demo Student", email: "student@demo.test", role: "student" },
  { name: "Demo Staff", email: "staff@demo.test", role: "staff" },
  { name: "Demo HOD", email: "hod@demo.test", role: "hod" },
  { name: "Demo Admin", email: "admin@demo.test", role: "admin" },
];

async function seed() {
  const password = await bcrypt.hash(process.env.SEED_PASSWORD || "Demo@12345", 12);
  for (const u of DEMO_USERS) {
    await User.updateOne({ email: u.email }, { $setOnInsert: { ...u, password } }, { upsert: true });
  }
  console.log(`Demo users ready: ${DEMO_USERS.map((u) => u.email).join(", ")}`);
}

module.exports = { seed, DEMO_USERS };

if (require.main === module) {
  mongoose
    .connect(process.env.MONGO_URI)
    .then(seed)
    .then(() => mongoose.disconnect())
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
