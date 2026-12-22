const nodemailer = require("nodemailer");

let transporter = null;
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
}

// Fire-and-forget email. Never blocks or fails the API response;
// if email is not configured it is simply skipped.
function notify(to, subject, text) {
  if (!transporter || !to) return;
  transporter
    .sendMail({ from: process.env.EMAIL_USER, to, subject, text })
    .catch((err) => console.error("Email failed:", err.message));
}

module.exports = { notify };
