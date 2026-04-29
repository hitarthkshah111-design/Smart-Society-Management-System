import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const PRIORITY_COLORS = { High: "#dc3545", Medium: "#ffc107", Low: "#28a745" };
const CATEGORIES = ["Personal", "General", "Electrical", "Plumbing", "Security", "Cleaning"];
const PRIORITIES = ["Low", "Medium", "High"];
const STATUSES = ["Pending", "In Progress", "Resolved"];

const AdminIssues = () => {
  const navigate = useNavigate();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ status: "", priority: "", category: "", from_date: "", to_date: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const issuesPerPage = 10;

  const fetchIssues = async (f = filters) => {
    setLoading(true);
    const token = localStorage.getItem("token");
    try {
      const params = {};
      if (f.status) params.status = f.status;
      if (f.priority) params.priority = f.priority;
      if (f.category) params.category = f.category;
      if (f.from_date) params.from_date = f.from_date;
      if (f.to_date) params.to_date = f.to_date;
      const res = await axios.get("http://localhost:5000/issues", {
        headers: { Authorization: `Bearer ${token}` }, params
      });
      setIssues(res.data.issues || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load issues");
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchIssues(); }, []);

  const handleFilterChange = (e) => {
    const updated = { ...filters, [e.target.name]: e.target.value };
    setFilters(updated); fetchIssues(updated); setCurrentPage(1);
  };

  const clearFilters = () => {
    const reset = { status: "", priority: "", category: "", from_date: "", to_date: "" };
    setFilters(reset); fetchIssues(reset);
    setCurrentPage(1);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this issue?")) return;
    const token = localStorage.getItem("token");
    try {
      await axios.delete(`http://localhost:5000/issues/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      fetchIssues();
    } catch (err) { alert("Failed to delete issue."); }
  };

  const PriorityBadge = ({ priority }) => (
    <span style={{
      background: PRIORITY_COLORS[priority] || "#6c757d",
      color: priority === "Medium" ? "#212529" : "#fff",
      padding: "2px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600"
    }}>{priority || "Medium"}</span>
  );

  const indexOfLastIssue = currentPage * issuesPerPage;
  const indexOfFirstIssue = indexOfLastIssue - issuesPerPage;
  const currentIssues = issues.slice(indexOfFirstIssue, indexOfLastIssue);
  const totalPages = Math.ceil(issues.length / issuesPerPage);

  if (loading) return <div className="text-center mt-5">Loading...</div>;
  if (error) return <div className="alert alert-danger mt-4">{error}</div>;

  return (
    <div className="container mt-4">
      <div className="card shadow-sm mb-4">
        <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
          <h2 className="mb-0 h4">📋 All Society Issues</h2>
          <button
            className="btn btn-outline-secondary btn-sm fw-bold"
            onClick={() => navigate("/admin/issue-log")}
          >
            📝 View Issue Log
          </button>
        </div>
        <div className="card-body">
          <div className="row g-2 align-items-end mb-4 border-bottom pb-4">
            <div className="col-md-2">
              <label className="form-label fw-bold small text-uppercase text-muted">Status</label>
              <select className="form-select form-select-sm" name="status" value={filters.status} onChange={handleFilterChange}>
                <option value="">All Statuses</option>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label fw-bold small text-uppercase text-muted">Priority</label>
              <select className="form-select form-select-sm" name="priority" value={filters.priority} onChange={handleFilterChange}>
                <option value="">All Priorities</option>
                {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label fw-bold small text-uppercase text-muted">Category</label>
              <select className="form-select form-select-sm" name="category" value={filters.category} onChange={handleFilterChange}>
                <option value="">All Categories</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label fw-bold small text-uppercase text-muted">From</label>
              <input type="date" className="form-control form-control-sm" name="from_date" value={filters.from_date} onChange={handleFilterChange} />
            </div>
            <div className="col-md-2">
              <label className="form-label fw-bold small text-uppercase text-muted">To</label>
              <input type="date" className="form-control form-control-sm" name="to_date" value={filters.to_date} onChange={handleFilterChange} />
            </div>
            <div className="col-md-2">
              <button className="btn btn-outline-secondary btn-sm w-100 fw-bold" onClick={clearFilters}>🧹 Clear</button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover table-bordered align-middle">
              <thead className="table-dark">
                <tr>
                  <th style={{ width: "120px" }}>Issue ID</th>
                  <th>Reporter</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th className="text-center">Priority</th>
                  <th className="text-center">Status</th>
                  <th>Wing</th>
                  <th>Date</th>
                  <th className="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {currentIssues.length === 0 ? (
                  <tr><td colSpan="9" className="text-center py-4 text-muted">No issues found matching filters.</td></tr>
                ) : currentIssues.map((issue) => (
                  <tr key={issue.issue_id}>
                    <td>
                      <span className="badge bg-secondary">
                        {issue.issue_code || `ISSUE-${String(issue.issue_id).padStart(3, "0")}`}
                      </span>
                    </td>
                    <td>{issue.reporter_name}</td>
                    <td className="fw-semibold">{issue.title}</td>
                    <td>{issue.category}</td>
                    <td className="text-center"><PriorityBadge priority={issue.priority} /></td>
                    <td className="text-center">
                      <span className={`badge ${issue.status === "Resolved" ? "bg-success" : issue.status === "In Progress" ? "bg-primary" : "bg-warning text-dark"}`}>
                        {issue.status}
                      </span>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border">{issue.wing}</span>
                    </td>
                    <td className="text-muted small">{new Date(issue.created_at).toLocaleDateString()}</td>
                    <td className="text-center">
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleDelete(issue.issue_id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="d-flex justify-content-center mt-4">
              <nav>
                <ul className="pagination pagination-sm mb-0">
                  {[...Array(totalPages)].map((_, i) => (
                    <li key={i} className={`page-item ${currentPage === i + 1 ? "active" : ""}`}>
                      <button className="page-link" onClick={() => setCurrentPage(i + 1)}>
                        {i + 1}
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminIssues;