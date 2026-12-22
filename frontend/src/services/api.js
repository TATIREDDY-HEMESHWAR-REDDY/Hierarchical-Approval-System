import axios from "axios";

export const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000/api",
  withCredentials: true, // send the httpOnly auth cookie
});

export const errorMessage = (err) => err.response?.data?.error || "Could not reach the server";

export async function getMe() {
  try {
    const res = await api.get("/auth/me");
    return res.data.user;
  } catch {
    return null;
  }
}
