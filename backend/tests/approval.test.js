process.env.JWT_SECRET = "test-secret";
process.env.AUTH_RATE_LIMIT = "1000";

const request = require("supertest");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");
const User = require("../models/User");

let mongo;
const PASSWORD = "Password123";

async function makeUser(role, email = `${role}@test.dev`) {
  await User.create({ name: `Test ${role}`, email, role, password: await bcrypt.hash(PASSWORD, 4) });
  const agent = request.agent(app);
  const res = await agent.post("/api/auth/login").send({ email, password: PASSWORD });
  expect(res.status).toBe(200);
  return agent;
}

let student, otherStudent, staff, hod, admin;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

beforeEach(async () => {
  await mongoose.connection.db.dropDatabase();
  student = await makeUser("student");
  otherStudent = await makeUser("student", "other@test.dev");
  staff = await makeUser("staff");
  hod = await makeUser("hod");
  admin = await makeUser("admin");
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const submit = (agent, category = "budget") =>
  agent.post("/api/requests").send({ category, title: "Club budget", description: "Funds for the annual tech fest" });

describe("auth", () => {
  test("public sign-up always creates a student, even if another role is sent", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "Eve", email: "eve@test.dev", password: "longpassword", role: "admin" });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("student");
  });

  test("login gives the same error for unknown email and wrong password", async () => {
    const a = await request(app).post("/api/auth/login").send({ email: "nobody@test.dev", password: "x" });
    const b = await request(app).post("/api/auth/login").send({ email: "staff@test.dev", password: "wrong" });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.error).toBe(b.body.error);
  });

  test("password hash is never returned", async () => {
    const res = await staff.get("/api/auth/me");
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  test("request endpoints require login", async () => {
    expect((await request(app).get("/api/requests")).status).toBe(401);
    expect((await request(app).post("/api/requests").send({})).status).toBe(401);
  });
});

describe("approval chain", () => {
  test("budget request goes staff -> hod -> admin and ends approved", async () => {
    const { body: r } = await submit(student, "budget");
    expect(r.chain).toEqual(["staff", "hod", "admin"]);
    expect(r.awaiting).toBe("staff");

    expect((await staff.post(`/api/requests/${r._id}/approve`)).body.awaiting).toBe("hod");
    expect((await hod.post(`/api/requests/${r._id}/approve`)).body.awaiting).toBe("admin");
    const done = await admin.post(`/api/requests/${r._id}/approve`).send({ note: "Approved for fest" });
    expect(done.body.status).toBe("approved");
    expect(done.body.history.map((h) => h.action)).toEqual(["submitted", "approved", "approved", "approved"]);
  });

  test("event request needs only staff and hod", async () => {
    const { body: r } = await submit(student, "event");
    await staff.post(`/api/requests/${r._id}/approve`);
    const res = await hod.post(`/api/requests/${r._id}/approve`);
    expect(res.body.status).toBe("approved");
  });

  test("a later approver cannot skip the queue", async () => {
    const { body: r } = await submit(student, "budget");
    const res = await hod.post(`/api/requests/${r._id}/approve`);
    expect(res.status).toBe(403);
  });

  test("admin cannot approve on behalf of staff", async () => {
    const { body: r } = await submit(student, "budget");
    expect((await admin.post(`/api/requests/${r._id}/approve`)).status).toBe(403);
  });

  test("students cannot approve their own request", async () => {
    const { body: r } = await submit(student);
    expect((await student.post(`/api/requests/${r._id}/approve`)).status).toBe(403);
  });

  test("only students can create requests", async () => {
    expect((await submit(staff)).status).toBe(403);
  });

  test("reject needs a reason and closes the request", async () => {
    const { body: r } = await submit(student);
    expect((await staff.post(`/api/requests/${r._id}/reject`).send({})).status).toBe(400);
    const res = await staff.post(`/api/requests/${r._id}/reject`).send({ reason: "Budget not itemised" });
    expect(res.body.status).toBe("rejected");
    expect((await hod.post(`/api/requests/${r._id}/approve`)).status).toBe(409);
  });

  test("invalid category is rejected", async () => {
    const res = await student.post("/api/requests").send({ category: "party", title: "x", description: "y" });
    expect(res.status).toBe(400);
  });
});

describe("access control", () => {
  test("a student cannot see another student's request (no IDOR)", async () => {
    const { body: r } = await submit(student);
    expect((await otherStudent.get(`/api/requests/${r._id}`)).status).toBe(404);
    expect((await otherStudent.get("/api/requests")).body).toHaveLength(0);
  });

  test("hod does not see sponsorship requests (not in its chain)", async () => {
    await submit(student, "sponsorship");
    expect((await hod.get("/api/requests")).body).toHaveLength(0);
    expect((await staff.get("/api/requests")).body).toHaveLength(1);
  });

  test("inbox only shows requests waiting on my role", async () => {
    const { body: r } = await submit(student, "budget");
    expect((await hod.get("/api/requests?inbox=1")).body).toHaveLength(0);
    await staff.post(`/api/requests/${r._id}/approve`);
    expect((await hod.get("/api/requests?inbox=1")).body).toHaveLength(1);
    expect((await staff.get("/api/requests?inbox=1")).body).toHaveLength(0);
  });

  test("malformed and unknown ids return 404 instead of crashing", async () => {
    expect((await staff.get("/api/requests/not-an-id")).status).toBe(404);
    expect((await staff.post(`/api/requests/${new mongoose.Types.ObjectId()}/approve`)).status).toBe(404);
  });

  test("comments are stored with the real author, not a client-supplied name", async () => {
    const { body: r } = await submit(student);
    const res = await staff.post(`/api/requests/${r._id}/comments`).send({ text: "Please attach quotes", name: "Admin" });
    expect(res.status).toBe(201);
    expect(res.body.comments[0]).toMatchObject({ name: "Test staff", role: "staff", text: "Please attach quotes" });
  });
});
