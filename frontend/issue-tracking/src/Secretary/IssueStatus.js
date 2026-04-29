import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";

const SecretaryIssueStatus = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [issue, setIssue] = useState(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const ALLOWED_STATUSES = ["Pending", "In Progress", "Resolved"];
  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchIssue = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/issues/${id}`, { headers: { Authorization: `Bearer ${token}` } });
        setIssue(res.data);
        setStatus(res.data.status);
      } catch (err) {
        setMessage(err.response?.data?.message || "Failed to fetch issue details");
      } finally { setLoading(false); }
    };
    fetchIssue();
  }, [id, token]);

  const handleUpdate = async () => {
    if (status === issue.status) return;
    try {
      setSubmitting(true);
      const res = await axios.put(`http://localhost:5000/issues/${id}/status`, { status }, { headers: { Authorization: `Bearer ${token}` } });
      setMessage(`✅ ${res.data.message} Notifications sent to user and admins.`);
      setIssue((prev) => ({ ...prev, status }));
      setTimeout(() => navigate("/secretary/issues"), 1500);
    } catch (err) {
      setMessage(`❌ ${err.response?.data?.message || "Failed to update issue"}`);
    } finally { setSubmitting(false); }
  };

  if (loading) return <p className="text-center mt-5">⏳ Loading issue details...</p>;
  if (!issue) return <p className="text-center mt-5 text-danger">{message || "Issue not found"}</p>;

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card shadow-lg border-0">
            <div className="card-header bg-primary text-white py-3">
              <h3 className="mb-0 h5">Update Issue Status</h3>
              <p className="mb-0 small opacity-75">
                Issue ID: #{issue.issue_code || issue.issue_id}
              </p>
            </div>
            <div className="card-body p-4">
              <div className="mb-4">
                <label className="form-label fw-bold text-muted small text-uppercase">Title</label>
                <div className="h6 mb-0">{issue.title}</div>
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold text-muted small text-uppercase">Reporter</label>
                <div className="d-flex align-items-center">
                  <div className="bg-light rounded-circle px-3 py-2 me-2">👤</div>
                  <div>
                    <span className="fw-bold">{issue.reporter_name || "Resident"}</span>
                    <br />
                    <span className="text-muted small">Wing {issue.wing || "-"} - Flat {issue.house_no || "-"}</span>
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold text-muted small text-uppercase">Current Status</label>
                <div>
                  <span className={`badge ${issue.status === "Resolved" ? "bg-success" : issue.status === "In Progress" ? "bg-primary" : "bg-warning text-dark"}`}>
                    {issue.status}
                  </span>
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold">Update Status To:</label>
                <select 
                  className="form-select" 
                  value={status} 
                  onChange={(e) => setStatus(e.target.value)} 
                  disabled={submitting}
                >
                  {ALLOWED_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <small className="text-muted d-block mt-2">
                  * Changing status will notify the resident and administrators.
                </small>
              </div>

              <div className="d-flex gap-2 pt-2">
                <button 
                  className="btn btn-primary px-4 fw-bold" 
                  onClick={handleUpdate} 
                  disabled={submitting || status === issue.status}
                >
                  {submitting ? (
                    <><span className="spinner-border spinner-border-sm me-2"></span>Updating...</>
                  ) : "Save Changes"}
                </button>
                <button 
                  className="btn btn-outline-secondary px-4" 
                  onClick={() => navigate("/secretary/issues")} 
                  disabled={submitting}
                >
                  Cancel
                </button>
              </div>

              {message && (
                <div className={`alert mt-4 shadow-sm ${message.startsWith("✅") ? "alert-success border-success" : "alert-danger border-danger"}`}>
                  {message}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SecretaryIssueStatus;