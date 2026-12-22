// Approval chain for each request category.
// A request moves through these roles in order; every step must approve.
const WORKFLOWS = {
  event: ["staff", "hod"],
  budget: ["staff", "hod", "admin"],
  sponsorship: ["staff", "admin"],
};

const CATEGORIES = Object.keys(WORKFLOWS);
const APPROVER_ROLES = ["staff", "hod", "admin"];
const ROLES = ["student", ...APPROVER_ROLES];

module.exports = { WORKFLOWS, CATEGORIES, APPROVER_ROLES, ROLES };
