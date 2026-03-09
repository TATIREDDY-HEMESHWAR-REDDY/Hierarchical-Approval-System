# Approval System Application

## 🎯 Overview
The Approval System is a full-stack web application designed for processing, tracking, and managing hierarchical request approvals within an organization. Built using the MERN stack, it provides role-based authentication and structured workflows for submitting and approving requests.

## 🚀 Key Features
- **User Authentication**: Secure JWT-based login using cookies and role-based access control.
- **Request Management**: Users can submit formal requests and track their status (Pending, Approved, Rejected).
- **Approval Workflow**: Authorized administrators or managers can review and process incoming requests dynamically.
- **CORS Configured**: Secure integrations between the frontend and backend servers.

## 🛠️ Technology Stack
- **Frontend**: React.js
- **Backend**: Node.js, Express.js
- **Database**: MongoDB (Mongoose ORM)
- **Security**: JWT (JSON Web Tokens), `cookie-parser`, `cors`

## 💻 How to Run

### Backend Setup
1. Navigate to the `backend` directory.
2. Ensure you have Node dependencies installed.
   ```bash
   cd backend
   npm install
   ```
3. Configure your `.env` file with your `MONGO_URI` and connection details.
4. Start the server:
   ```bash
   npm run dev
   # Runs locally on http://localhost:5000
   ```

### Frontend Setup
1. Navigate to the `frontend` directory.
2. Install frontend dependencies.
   ```bash
   cd frontend
   npm install
   ```
3. Run the development server:
   ```bash
   npm start
   # Runs locally on http://localhost:3000
   ```
