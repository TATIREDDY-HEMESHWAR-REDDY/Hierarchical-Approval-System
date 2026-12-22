const mongoose = require("mongoose");
const { CATEGORIES, ROLES } = require("../config/workflow");

const historySchema = new mongoose.Schema(
  {
    action: { type: String, enum: ["submitted", "approved", "rejected"], required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: String,
    role: { type: String, enum: ROLES },
    note: { type: String, maxlength: 500 },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const commentSchema = new mongoose.Schema({
  by: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: String,
  role: { type: String, enum: ROLES },
  text: { type: String, required: true, maxlength: 1000 },
  createdAt: { type: Date, default: Date.now },
});

const requestSchema = new mongoose.Schema(
  {
    category: { type: String, enum: CATEGORIES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    chain: { type: [String], required: true },
    currentStep: { type: Number, default: 0 },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
    history: [historySchema],
    comments: [commentSchema],
  },
  { timestamps: true }
);

// Role that must act next, or null once the request is closed.
requestSchema.virtual("awaiting").get(function () {
  return this.status === "pending" ? this.chain[this.currentStep] : null;
});
requestSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Request", requestSchema);
