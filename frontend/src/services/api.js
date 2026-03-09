import axios from "axios";

export const api = axios.create({
  baseURL: "http://localhost:5000/api",
  withCredentials: true, // Ensures cookies are sent
});

export const getUser = async () => {
  try {
    const res = await api.get("/auth/user");
    return res.data;
  } catch (error) {
    console.error("Error fetching user:", error.response?.data?.error || error.message);
    return null; // Return null if user is not authenticated
  }
};
