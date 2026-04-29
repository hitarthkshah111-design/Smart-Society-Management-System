import React, { useEffect, useState } from "react";
import axios from "axios";
import { FaTrash } from "react-icons/fa";

const AdminIssueLog = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10; // 10 logs per page

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);

    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return setError("No authentication token found. Please login.");
    }

    try {
      const res = await axios.get("http://localhost:5000/issue-logs", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const fetchedLogs = Array.isArray(res.data) ? res.data : [];
      const sortedLogs = fetchedLogs.sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );
      setLogs(sortedLogs);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch logs. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (logId) => {
    if (!window.confirm("Are you sure you want to delete this log?")) return;

    const token = localStorage.getItem("token");
    if (!token) return setError("No authentication token found. Please login.");

    try {
      await axios.delete(`http://localhost:5000/issue-logs/${logId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setLogs((prev) => prev.filter((log) => log.log_id !== logId && log.id !== logId));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete log.");
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  if (loading) return <div className="text-center mt-4">Loading issue logs...</div>;
  if (error) return <div className="text-danger text-center mt-4">{error}</div>;

  // Pagination
  const totalPages = Math.ceil(logs.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentLogs = logs.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <div className="container mt-4">
      <div className="card shadow-sm mb-4">
        <div className="card-header bg-white py-3">
          <h2 className="mb-0 h4">📝 Issue Logs</h2>
        </div>
        <div className="card-body">
          {logs.length === 0 ? (
            <p className="text-center text-muted py-4">No issue logs found.</p>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-hover table-bordered align-middle">
                  <thead className="table-dark">
                    <tr>
                      <th className="text-center" style={{ width: "100px" }}>Issue ID</th>
                      <th>Issue & Status</th>
                      <th style={{ width: "220px" }}>Timestamp</th>
                      <th className="text-center" style={{ width: "100px" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentLogs.map((log) => (
                      <tr key={log.log_id || log.id}>
                        <td className="text-center">
                          <span className="badge bg-secondary">
                            #{log.issue_id}
                          </span>
                        </td>
                        <td className="text-break">
                          <div className="fw-bold text-dark mb-1">
                            {log.issue_name || `Issue #${log.issue_id}`}
                          </div>
                          <span className="text-muted d-flex align-items-center">
                            Status:
                            <span className={`badge ms-2 ${
                              log.new_value === "Resolved" ? "bg-success" : 
                              log.new_value === "In Progress" ? "bg-info" : 
                              log.new_value === "Pending" ? "bg-warning" : "bg-secondary"
                            }`}>
                              {log.new_value || log.action}
                            </span>
                          </span>
                        </td>
                        <td className="text-muted small">
                          {log.created_at ? new Date(log.created_at).toLocaleString() : "-"}
                        </td>
                        <td className="text-center">
                          <button 
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDelete(log.log_id || log.id)}
                            title="Delete Log"
                          >
                            <FaTrash />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="d-flex justify-content-center mt-3">
                  <nav>
                    <ul className="pagination pagination-sm mb-0">
                      <li className={`page-item ${currentPage === 1 ? "disabled" : ""}`}>
                        <button
                          className="page-link"
                          onClick={() => setCurrentPage(currentPage - 1)}
                        >
                          Previous
                        </button>
                      </li>

                      {[...Array(totalPages)].map((_, idx) => (
                        <li
                          key={idx}
                          className={`page-item ${currentPage === idx + 1 ? "active" : ""}`}
                        >
                          <button
                            className="page-link"
                            onClick={() => setCurrentPage(idx + 1)}
                          >
                            {idx + 1}
                          </button>
                        </li>
                      ))}

                      <li className={`page-item ${currentPage === totalPages ? "disabled" : ""}`}>
                        <button
                          className="page-link"
                          onClick={() => setCurrentPage(currentPage + 1)}
                        >
                          Next
                        </button>
                      </li>
                    </ul>
                  </nav>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminIssueLog;