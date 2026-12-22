const express = require("express");
const mongoose = require("mongoose");
const Request = require("../models/Request");
const { WORKFLOWS, CATEGORIES } = require("../config/workflow");
const { requireAuth, requireRole } = require("../middleware/auth");
const { notify } = require("../utils/notify");

const router = express.Router();
router.use(requireAuth);

// Who may see a request:
//  - the student who submitted it
//  - any approver whose role is part of its chain
//  - admins (oversight on everything)
function canView(user, request) {
  if (user.role === "admin") return true;
  if (user.role === "student") return request.student._id.equals(user._id);
  return request.chain.includes(user.role);
}

async function loadRequest(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Request not found" });
    const request = await Request.findById(req.params.id).populate("student", "name email");
    if (!request || !canView(req.user, request)) return res.status(404).json({ error: "Request not found" });
    req.request = request;
    next();
  } catch (err) {
    next(err);
  }
}

// Only the role at the current step may approve or reject.
function ensureMyTurn(req, res, next) {
  const r = req.request;
  if (r.status !== "pending") return res.status(409).json({ error: `Request is already ${r.status}` });
  if (r.awaiting !== req.user.role) return res.status(403).json({ error: `Waiting on ${r.awaiting.toUpperCase()} approval` });
  next();
}

const entry = (user, action, note) => ({ action, by: user._id, name: user.name, role: user.role, note });

// Create a request (students only)
router.post("/", requireRole("student"), async (req, res, next) => {
  try {
    const category = String(req.body.category || "");
    const title = String(req.body.title || "").trim();
    const description = String(req.body.description || "").trim();
    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: `Category must be one of: ${CATEGORIES.join(", ")}` });
    if (!title || title.length > 120) return res.status(400).json({ error: "Title is required (max 120 characters)" });
    if (!description || description.length > 2000) return res.status(400).json({ error: "Description is required (max 2000 characters)" });

    const request = await Request.create({
      category,
      title,
      description,
      student: req.user._id,
      chain: WORKFLOWS[category],
      history: [entry(req.user, "submitted")],
    });
    await request.populate("student", "name email");
    res.status(201).json(request);
  } catch (err) {
    next(err);
  }
});

// List requests visible to the current user. ?inbox=1 returns only those waiting on my role.
router.get("/", async (req, res, next) => {
  try {
    const { role, _id } = req.user;
    let filter;
    if (role === "student") filter = { student: _id };
    else if (role === "admin") filter = {};
    else filter = { chain: role };

    let requests = await Request.find(filter).sort({ createdAt: -1 }).populate("student", "name email");
    if (req.query.inbox && role !== "student") requests = requests.filter((r) => r.awaiting === role);
    res.json(requests);
  } catch (err) {
    next(err);
  }
});

router.get("/:id", loadRequest, (req, res) => res.json(req.request));

router.post("/:id/approve", loadRequest, ensureMyTurn, async (req, res, next) => {
  try {
    const r = req.request;
    const note = String(req.body.note || "").trim().slice(0, 500) || undefined;
    r.history.push(entry(req.user, "approved", note));
    if (r.currentStep + 1 >= r.chain.length) r.status = "approved";
    else r.currentStep += 1;
    await r.save();

    const msg = r.status === "approved"
      ? `Your request "${r.title}" has been fully approved.`
      : `Your request "${r.title}" was approved by ${req.user.role.toUpperCase()} and is now with ${r.awaiting.toUpperCase()}.`;
    notify(r.student.email, `Request update: ${r.title}`, msg);
    res.json(r);
  } catch (err) {
    next(err);
  }
});

router.post("/:id/reject", loadRequest, ensureMyTurn, async (req, res, next) => {
  try {
    const reason = String(req.body.reason || "").trim();
    if (!reason) return res.status(400).json({ error: "A reason is required to reject a request" });
    const r = req.request;
    r.history.push(entry(req.user, "rejected", reason.slice(0, 500)));
    r.status = "rejected";
    await r.save();
    notify(r.student.email, `Request rejected: ${r.title}`, `${req.user.role.toUpperCase()} rejected "${r.title}": ${reason}`);
    res.json(r);
  } catch (err) {
    next(err);
  }
});

router.post("/:id/comments", loadRequest, async (req, res, next) => {
  try {
    const text = String(req.body.text || "").trim();
    if (!text || text.length > 1000) return res.status(400).json({ error: "Comment must be 1 to 1000 characters" });
    const r = req.request;
    r.comments.push({ by: req.user._id, name: req.user.name, role: req.user.role, text });
    await r.save();
    if (!r.student._id.equals(req.user._id)) {
      notify(r.student.email, `New comment on: ${r.title}`, `${req.user.name} (${req.user.role}) commented: ${text}`);
    }
    res.status(201).json(r);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
