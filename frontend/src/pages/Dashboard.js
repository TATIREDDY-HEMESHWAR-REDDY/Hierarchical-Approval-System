import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, getMe, errorMessage } from "../services/api";
import RequestCard from "../components/RequestCard";

const CHAINS = {
  event: "Staff → HOD",
  budget: "Staff → HOD → Admin",
  sponsorship: "Staff → Admin",
};

function NewRequest({ onCreated }) {
  const [form, setForm] = useState({ category: "event", title: "", description: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api.post("/requests", form);
      onCreated(res.data);
      setForm({ ...form, title: "", description: "" });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card new-request" onSubmit={submit}>
      <h2>New request</h2>
      <label>
        Category
        <select value={form.category} onChange={set("category")}>
          {Object.keys(CHAINS).map((c) => (
            <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>
          ))}
        </select>
      </label>
      <p className="muted small">Approval route: {CHAINS[form.category]}</p>
      <label>
        Title
        <input value={form.title} onChange={set("title")} maxLength={120} required />
      </label>
      <label>
        Details
        <textarea value={form.description} onChange={set("description")} maxLength={2000} rows={4} required />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn primary" disabled={busy}>{busy ? "Submitting..." : "Submit request"}</button>
    </form>
  );
}

function Dashboard() {
  const [user, setUser] = useState(null);
  const [requests, setRequests] = useState([]);
  const [tab, setTab] = useState("inbox");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const isStudent = user?.role === "student";

  const load = useCallback(async (me, which) => {
    try {
      const res = await api.get("/requests", { params: me.role !== "student" && which === "inbox" ? { inbox: 1 } : {} });
      setRequests(res.data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    getMe().then((me) => {
      if (!me) return navigate("/login");
      setUser(me);
    });
  }, [navigate]);

  useEffect(() => {
    if (user) load(user, tab);
  }, [user, tab, load]);

  const replace = (updated) => {
    // An approved/rejected request leaves my inbox; elsewhere just update it in place.
    if (!isStudent && tab === "inbox" && updated.awaiting !== user.role) {
      setRequests((list) => list.filter((r) => r._id !== updated._id));
    } else {
      setRequests((list) => list.map((r) => (r._id === updated._id ? updated : r)));
    }
  };

  const logout = async () => {
    await api.post("/auth/logout");
    navigate("/login");
  };

  if (!user) return <p className="loading">Loading...</p>;

  return (
    <div className="layout">
      <header className="topbar">
        <strong>Approval System</strong>
        <div className="who">
          <span>{user.name}</span>
          <span className="tag">{user.role}</span>
          <button className="btn small" onClick={logout}>Log out</button>
        </div>
      </header>

      <main className={isStudent ? "content two-col" : "content"}>
        {isStudent && <NewRequest onCreated={(r) => setRequests((list) => [r, ...list])} />}

        <section>
          {isStudent ? (
            <h2>My requests</h2>
          ) : (
            <div className="tabs" role="tablist">
              <button role="tab" aria-selected={tab === "inbox"} className={tab === "inbox" ? "active" : ""} onClick={() => setTab("inbox")}>
                Waiting on me
              </button>
              <button role="tab" aria-selected={tab === "all"} className={tab === "all" ? "active" : ""} onClick={() => setTab("all")}>
                {user.role === "admin" ? "All requests" : "All in my chain"}
              </button>
            </div>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          {requests.length === 0 ? (
            <p className="empty">{isStudent ? "You haven't submitted any requests yet." : "Nothing here right now."}</p>
          ) : (
            requests.map((r) => <RequestCard key={r._id} request={r} user={user} onChange={replace} />)
          )}
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
