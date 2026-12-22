# Hierarchical Approval System

A MERN application for routing college requests (events, budgets, sponsorships) through a multi-level approval chain. Students submit a request, and it moves step by step through Staff, HOD and Admin. Only the role at the current step can approve or reject it.

![Student view: two requests with their approval chains](docs/dashboard.jpg)

## Approval routes

| Category | Route |
|---|---|
| Event | Staff → HOD |
| Budget | Staff → HOD → Admin |
| Sponsorship | Staff → Admin |

The routes live in `backend/config/workflow.js`, so adding a category or changing an order is a one-line change.

## Features

- Students submit requests and track progress on a step tracker
- Each approver has a "Waiting on me" inbox containing only the requests at their step
- Approve, or reject with a required reason the student can see
- Full history of who did what and when, plus comments on each request
- Optional email to the student on every decision or comment (Nodemailer)

## Security

Access control is enforced on the server, not just hidden in the UI:

- Every request endpoint requires a valid JWT in an `httpOnly` cookie
- Students can only read their own requests. Another student's ID returns 404 (no IDOR)
- Approvers only see requests whose chain includes their role
- Nobody can skip a step: HOD can't approve before Staff, and Admin can't act for Staff
- Public sign-up always creates a `student`. A `role` sent by the client is ignored, and staff, HOD and admin accounts are created by an admin
- Login returns the same error for an unknown email and a wrong password, and auth routes are rate-limited
- Comment authors come from the session, not from the request body
- Invalid IDs and bad input return 400/404 instead of crashing the server

These rules are covered by the test suite.

## Tech stack

- **Frontend:** React, React Router, Axios
- **Backend:** Node.js, Express, Mongoose (MongoDB)
- **Auth:** JWT in `httpOnly` cookies, bcrypt, express-rate-limit
- **Tests:** Jest, Supertest, mongodb-memory-server

## Running it

### Quick demo (no MongoDB needed)

```bash
cd backend
npm install
npm run demo        # API on http://localhost:5000 with an in-memory database
```

```bash
cd frontend
npm install
npm start           # http://localhost:3000
```

Demo accounts (password `Demo@12345`): `student@demo.test`, `staff@demo.test`, `hod@demo.test`, `admin@demo.test`. Demo data is wiped when the API stops.

### With your own MongoDB

```bash
cd backend
cp .env.example .env   # set MONGO_URI and JWT_SECRET
npm install
npm run seed           # creates the four demo accounts
npm run dev
```

The frontend reads the API address from `REACT_APP_API_URL` (default `http://localhost:5000/api`).

## Tests

```bash
cd backend
npm test
```

17 tests cover the approval chains, rejection, inbox filtering and the access-control rules listed above.

## API

| Method | Endpoint | Who |
|---|---|---|
| POST | `/api/auth/register` | Public (creates a student) |
| POST | `/api/auth/login` · `/api/auth/logout` | Public |
| GET | `/api/auth/me` | Logged in |
| GET | `/api/requests` (`?inbox=1` for "waiting on me") | Logged in |
| POST | `/api/requests` | Student |
| GET | `/api/requests/:id` | Owner, or an approver in its chain |
| POST | `/api/requests/:id/approve` | Role at the current step |
| POST | `/api/requests/:id/reject` (`reason` required) | Role at the current step |
| POST | `/api/requests/:id/comments` | Anyone who can view it |
