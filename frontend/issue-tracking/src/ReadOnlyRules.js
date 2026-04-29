import React, { useState, useEffect } from "react";
import axios from "axios";

const ReadOnlyRules = ({ role }) => {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const token = localStorage.getItem("token");

  const CATEGORIES = ["All", "General", "Building", "Security", "Maintenance", "Events", "Parking", "Other"];

  const categoryColors = {
    General: "#6366f1", Building: "#0ea5e9", Security: "#ef4444",
    Maintenance: "#f59e0b", Events: "#10b981", Parking: "#8b5cf6", Other: "#6b7280",
  };

  useEffect(() => {
    axios.get("http://localhost:5000/rules", {
      headers: { Authorization: `Bearer ${token}` },
    })
    .then(res => setRules(res.data))
    .catch(err => console.error("Error fetching rules:", err))
    .finally(() => setLoading(false));
  }, [token]);

  const filtered = filter === "All" ? rules : rules.filter(r => r.category === filter);

  return (
    <div className="container mt-4" style={{ maxWidth: 900 }}>
      {/* Header */}
      <div className="mb-4">
        <h2 className="fw-bold mb-1">📋 Rules & Regulations</h2>
        <p className="text-muted" style={{ fontSize: "0.875rem" }}>
          Read the society's official rules and regulations below.
        </p>
      </div>

      {/* Category Filter */}
      <ul className="nav nav-tabs mb-4 px-2 border-0" style={{ gap: "5px" }}>
        {CATEGORIES.map(cat => (
          <li className="nav-item" key={cat}>
            <button
              className={`nav-link fw-semibold border-0 ${filter === cat ? "active" : "text-muted"}`}
              style={{
                backgroundColor: "transparent",
                borderBottom: filter === cat ? "3px solid #4f46e5" : "3px solid transparent",
                borderRadius: 0,
                padding: "0.75rem 1.25rem",
                color: filter === cat ? "#4f46e5" : "#6c757d",
                transition: "all 0.2s"
              }}
              onClick={() => setFilter(cat)}
            >
              {cat}
            </button>
          </li>
        ))}
      </ul>

      {loading ? (
        <p className="text-center text-muted py-5">Loading rules...</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-5">
          <div style={{ fontSize: "3rem" }}>📜</div>
          <p className="text-muted mt-2">No rules found{filter !== "All" ? ` for category "${filter}"` : ""}.</p>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {filtered.map((rule, idx) => (
            <div
              key={rule.rule_id}
              className="card border-0 shadow-sm"
              style={{ borderRadius: 12, borderLeft: `4px solid ${categoryColors[rule.category] || "#6b7280"}` }}
            >
              <div className="card-body p-4">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <span className="fw-bold text-dark" style={{ fontSize: "1.05rem" }}>
                    {idx + 1}. {rule.title}
                  </span>
                  <span className="badge" style={{ background: categoryColors[rule.category] || "#6b7280", color: "#fff", fontSize: "0.72rem" }}>
                    {rule.category}
                  </span>
                </div>
                <p className="text-secondary mb-1" style={{ fontSize: "0.9rem", lineHeight: 1.7 }}>
                  {rule.content}
                </p>
                <small className="text-muted" style={{ fontSize: "0.75rem" }}>
                  Effective from: {new Date(rule.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                </small>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Read-only notice */}
      <div className="mt-4 p-3 rounded text-center" style={{ background: "#f0f4ff", color: "#4f46e5", fontSize: "0.8rem" }}>
        🔒 These rules are set by the administration. Contact your admin for queries.
      </div>
    </div>
  );
};

export default ReadOnlyRules;
