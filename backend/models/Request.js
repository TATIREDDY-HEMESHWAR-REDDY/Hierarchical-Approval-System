const mongoose = require("mongoose");

const requestSchema = new mongoose.Schema({
  category: { type: String, enum: ["event", "budget", "sponsorship"] },
  title: String,
  description: String,
  status: { type: String, default: "pending" },
  comments: [{ user: String, text: String, createdAt: Date }],  // Fixed comments array
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  staffApproved: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Request", requestSchema);
