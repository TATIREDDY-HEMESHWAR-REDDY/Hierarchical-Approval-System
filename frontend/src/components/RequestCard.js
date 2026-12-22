import { useState } from "react";
import { api, errorMessage } from "../services/api";

const label = (role) => role.toUpperCase();
const when = (d) => new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

function Steps({ request }) {
  return (
    <ol className="steps">
      {request.chain.map((role, i) => {
        let state = "upcoming";
        if (request.status === "approved" || i < request.currentStep) state = "done";
        else if (i === request.currentStep) state = request.status === "rejected" ? "rejected" : "current";
        return (
          <li key={role} className={`step ${state}`}>
            <span className="dot">{state === "done" ? "✓" : state === "rejected" ? "✕" : i + 1}</span>
            {label(role)}
          </li>
        );
      })}
    </ol>
  );
}

function RequestCard({ request, user, onChange }) {
  const [comment, setComment] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const myTurn = request.awaiting === user.role;

  const act = async (path, body) => {
    setError("");
    setBusy(true);
    try {
      const res = await api.post(`/requests/${request._id}/${path}`, body);
      onChange(res.data);
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (await act("comments", { text: comment })) setComment("");
  };

  const submitReject = async (e) => {
    e.preventDefault();
    if (await act("reject", { reason })) {
      setRejecting(false);
      setReason("");
    }
  };

  return (
    <article className={`card request ${myTurn ? "highlight" : ""}`}>
      <header className="request-head">
        <div>
          <h3>{request.title}</h3>
          <p className="muted small">
            <span className="tag">{request.category}</span> by {request.student?.name} · {when(request.createdAt)}
          </p>
        </div>
        <span className={`status ${request.status}`}>{request.status}</span>
      </header>

      <Steps request={request} />
      <p className="desc">{request.description}</p>

      {myTurn && !rejecting && (
        <div className="actions">
          <button className="btn primary" disabled={busy} onClick={() => act("approve")}>Approve</button>
          <button className="btn danger" disabled={busy} onClick={() => setRejecting(true)}>Reject</button>
        </div>
      )}
      {rejecting && (
        <form className="reject" onSubmit={submitReject}>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for rejecting (the student will see this)" required />
          <div className="actions">
            <button className="btn danger" disabled={busy}>Confirm reject</button>
            <button type="button" className="btn" onClick={() => setRejecting(false)}>Cancel</button>
          </div>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      <details>
        <summary>History & comments ({request.history.length + request.comments.length})</summary>
        <ul className="timeline">
          {request.history.map((h, i) => (
            <li key={`h${i}`}>
              <strong>{h.name}</strong> ({label(h.role)}) {h.action} · <span className="muted small">{when(h.at)}</span>
              {h.note && <div className="note">{h.note}</div>}
            </li>
          ))}
          {request.comments.map((c) => (
            <li key={c._id}>
              <strong>{c.name}</strong> ({label(c.role)}) commented · <span className="muted small">{when(c.createdAt)}</span>
              <div className="note">{c.text}</div>
            </li>
          ))}
        </ul>
        <form className="comment" onSubmit={submitComment}>
          <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a comment" maxLength={1000} required />
          <button className="btn" disabled={busy}>Post</button>
        </form>
      </details>
    </article>
  );
}

export default RequestCard;
