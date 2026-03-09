import { useEffect, useState } from "react";
import { api, getUser } from "../services/api";
import { useNavigate } from "react-router-dom";

function Dashboard() {
  const [user, setUser] = useState(null);
  const [requests, setRequests] = useState([]);
  const [commentText, setCommentText] = useState("");
  const navigate = useNavigate(); // Redirect hook

  useEffect(() => {
    const fetchUserAndRequests = async () => {
      const userData = await getUser();
      if (!userData) {
        navigate("/login"); // Redirect if not logged in
        return;
      }
      setUser(userData);
      const res = await api.get("/requests");
      setRequests(res.data);
    };

    fetchUserAndRequests();
  }, [navigate]);

  const addComment = async (id) => {
    if (!user) return;
    await api.post(`/requests/comment/${id}`, { text: commentText, user: user.name });
    setCommentText("");
    window.location.reload();
  };

  if (!user) return <h1>Loading...</h1>; // Show loading until user is fetched

  return (
    <div className="p-5">
      <h1 className="text-2xl font-bold">Welcome, {user.name} ({user.role})</h1>

      <h2 className="text-xl font-bold mt-5">Requests</h2>
      <ul>
        {requests.map((req) => (
          <li key={req._id} className="border p-2 mt-2">
            <strong>{req.title}</strong> - {req.category}
            <p>{req.description}</p>
            <p>Status: {req.status}</p>

            {/* Comments Section */}
            <h3>Comments:</h3>
            <ul>
              {req.comments.map((comment, index) => (
                <li key={index}><strong>{comment.user}:</strong> {comment.text}</li>
              ))}
            </ul>

            {/* Staff Can Add Comments */}
            {user.role === "staff" && (
              <div>
                <input type="text" value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Add comment" />
                <button onClick={() => addComment(req._id)}>Comment</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Dashboard;
