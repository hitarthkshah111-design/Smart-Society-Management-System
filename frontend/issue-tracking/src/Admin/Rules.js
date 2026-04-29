import React, { useState, useEffect } from "react";
import axios from "axios";

const AdminRules = () => {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ title: "", content: "", category: "General" });
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });
  const token = localStorage.getItem("token");

  const CATEGORIES = ["General", "Building", "Security", "Maintenance", "Events", "Parking", "Other"];

  useEffect(() => {
    const fetchRules = async () => {
      try {
        const res = await axios.get("http://localhost:5000/rules", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setRules(res.data);
      } catch (err) {
        console.error("Error fetching rules:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchRules();
  }, [token]);

  const notify = (text, type = "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: "" }), 3000);
  };

  const reFetchRules = async () => {
    try {
      const response = await axios.get("http://localhost:5000/rules", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRules(response.data);
    } catch (err) {
      console.error("Error refetching rules:", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) return notify("Title and content are required.", "danger");
    try {
      if (editId) {
        await axios.put(`http://localhost:5000/rules/${editId}`, form, {
          headers: { Authorization: `Bearer ${token}` },
        });
        notify("✅ Rule updated successfully.");
      } else {
        await axios.post("http://localhost:5000/rules", form, {
          headers: { Authorization: `Bearer ${token}` },
        });
        notify("✅ Rule added successfully.");
      }
      setForm({ title: "", content: "", category: "General" });
      setEditId(null);
      setShowForm(false);
      reFetchRules();
    } catch (err) {
      notify(err.response?.data?.message || "Operation failed.", "danger");
    }
  };

  const handleEdit = (rule) => {
    setForm({ title: rule.title, content: rule.content, category: rule.category });
    setEditId(rule.rule_id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this rule?")) return;
    try {
      await axios.delete(`http://localhost:5000/rules/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      notify("🗑️ Rule deleted.");
      reFetchRules();
    } catch (err) {
      notify("Failed to delete rule.", "danger");
    }
  };

  const cancelEdit = () => {
    setForm({ title: "", content: "", category: "General" });
    setEditId(null);
    setShowForm(false);
  };

  const categoryColors = {
    General: "#6366f1", Building: "#0ea5e9", Security: "#ef4444",
    Maintenance: "#f59e0b", Events: "#10b981", Parking: "#8b5cf6", Other: "#6b7280",
  };

  return (
    <div className="container mt-4" style={{ maxWidth: 900 }}>
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="mb-0 fw-bold">📋 Rules & Regulations</h2>
          <p className="text-muted mb-0 mt-1" style={{ fontSize: "0.875rem" }}>
            Manage society rules visible to all residents and secretaries.
          </p>
        </div>
        <button
          className="btn btn-primary fw-semibold"
          onClick={() => { setShowForm(!showForm); setEditId(null); setForm({ title: "", content: "", category: "General" }); }}
        >
          {showForm ? "✕ Cancel" : "+ Add Rule"}
        </button>
      </div>

      {message.text && (
        <div className={`alert alert-${message.type} py-2`}>{message.text}</div>
      )}

      {/* Form */}
      {showForm && (
        <div className="card shadow-sm border-0 mb-4" style={{ borderRadius: 14 }}>
          <div className="card-body p-4">
            <h5 className="fw-bold mb-3">{editId ? "✏️ Edit Rule" : "➕ Add New Rule"}</h5>
            <form onSubmit={handleSubmit}>
              <div className="row g-3 mb-3">
                <div className="col-md-8">
                  <label className="form-label fw-semibold">Title <span className="text-danger">*</span></label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g., No Parking in Common Areas"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-semibold">Category</label>
                  <select className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold">Rule Content <span className="text-danger">*</span></label>
                <textarea
                  className="form-control"
                  rows={4}
                  placeholder="Describe the rule in detail..."
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  required
                />
              </div>
              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-success fw-semibold">
                  {editId ? "Update Rule" : "Save Rule"}
                </button>
                <button type="button" className="btn btn-secondary" onClick={cancelEdit}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rules List */}
      {loading ? (
        <p className="text-center text-muted py-5">Loading rules...</p>
      ) : rules.length === 0 ? (
        <div className="text-center py-5">
          <div style={{ fontSize: "3rem" }}>📜</div>
          <p className="text-muted mt-2">No rules added yet. Click "Add Rule" to create the first one.</p>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {rules.map((rule, idx) => (
            <div key={rule.rule_id} className="card border-0 shadow-sm" style={{ borderRadius: 12, borderLeft: `4px solid ${categoryColors[rule.category] || "#6b7280"}` }}>
              <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-start">
                  <div style={{ flex: 1 }}>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <span className="fw-bold text-dark" style={{ fontSize: "1.05rem" }}>
                        {idx + 1}. {rule.title}
                      </span>
                      <span className="badge" style={{ background: categoryColors[rule.category] || "#6b7280", color: "#fff", fontSize: "0.72rem" }}>
                        {rule.category}
                      </span>
                    </div>
                    <p className="text-muted mb-1" style={{ fontSize: "0.9rem", lineHeight: 1.6 }}>{rule.content}</p>
                    <small className="text-muted" style={{ fontSize: "0.75rem" }}>
                      Added: {new Date(rule.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </small>
                  </div>
                  <div className="d-flex gap-2 ms-3">
                    <button className="btn btn-sm btn-outline-primary" onClick={() => handleEdit(rule)}>✏️ Edit</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(rule.rule_id)}>🗑️ Delete</button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminRules;
