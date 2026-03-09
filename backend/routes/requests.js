const express = require("express");
const Request = require("../models/Request");
const router = express.Router();

router.post("/create", async (req, res) => {
  const { category, title, description, student } = req.body;
  const request = new Request({ category, title, description, student });
  await request.save();
  res.json({ message: "Request created successfully" });
});

router.get("/", async (req, res) => {
  const requests = await Request.find().populate("student", "name email");
  res.json(requests);
});

router.put("/approve/:id", async (req, res) => {
  const request = await Request.findById(req.params.id);
  request.staffApproved = true;
  request.status = "approved";
  await request.save();
  res.json({ message: "Request approved" });
});

module.exports = router;
router.post("/comment/:id", async (req, res) => {
    const { text, user } = req.body;
    const request = await Request.findById(req.params.id);
    
    request.comments.push({ user, text, createdAt: new Date() });
    await request.save();
  
    res.json({ message: "Comment added successfully" });
  });
  const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

router.post("/comment/:id", async (req, res) => {
  const { text, user } = req.body;
  const request = await Request.findById(req.params.id).populate("student", "email");

  request.comments.push({ user, text, createdAt: new Date() });
  await request.save();

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: request.student.email,
    subject: "New Comment on Your Request",
    text: `${user} commented on your request: "${text}"`
  };

  transporter.sendMail(mailOptions, (error, info) => {
    if (error) return res.status(500).json({ error });
    res.json({ message: "Comment added and email sent" });
  });
});
