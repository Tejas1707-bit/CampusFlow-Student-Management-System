import { useEffect, useState } from "react";
import { request } from "../services/api";

export default function RegistrationRequestsPanel() {
  const [requests, setRequests] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [data, pendingData] = await Promise.all([
        request(`/auth/registration-requests${status === "all" ? "" : `?status=${status}`}`),
        request("/auth/registration-requests?status=pending")
      ]);
      setRequests(data.requests || []);
      setPendingCount((pendingData.requests || []).length);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [status]);

  async function decide(registrationRequest, action) {
    setError("");
    setSuccess("");
    try {
      const data = await request(`/auth/registration-requests/${registrationRequest._id}/${action}`, { method: "POST" });
      setSuccess(data.message);
      await load();
    } catch (decisionError) {
      setError(decisionError.message);
    }
  }

  return (
    <section className="registration-requests-page">
      <div className="registration-requests-heading">
        <div><div className="section-kicker">ADMINISTRATION</div><h2>Registration Requests</h2><p>Review public account requests before creating login accounts.</p></div>
        <span className="registration-pending-count">{pendingCount} pending</span>
      </div>
      {error && <div className="inline-error">{error}</div>}
      {success && <div className="attendance-success">{success}</div>}
      <article className="panel">
        <div className="registration-request-controls">
          <label>Status
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All requests</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
        </div>
        {loading ? <div className="registration-request-loading">Loading registration requests...</div> : requests.length === 0 ? (
          <div className="professional-empty-state"><strong>No registration requests</strong><span>No requests match the selected status.</span></div>
        ) : (
          <div className="attendance-table-wrapper registration-request-table">
            <table>
              <thead><tr><th>Full Name</th><th>Username</th><th>Email</th><th>Requested Role</th><th>Student ID</th><th>Request Date</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {requests.map((item) => (
                  <tr key={item._id}>
                    <td>{item.name}</td><td>{item.username}</td><td>{item.email}</td><td>{item.role}</td>
                    <td>{item.studentId || "-"}</td><td>{new Date(item.createdAt).toLocaleDateString()}</td>
                    <td><span className={`registration-status ${item.status}`}>{item.status}</span></td>
                    <td>{item.status === "pending" ? (
                      <div className="registration-actions"><button className="approve" onClick={() => decide(item, "approve")}>Approve</button><button className="reject" onClick={() => decide(item, "reject")}>Reject</button></div>
                    ) : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  );
}
