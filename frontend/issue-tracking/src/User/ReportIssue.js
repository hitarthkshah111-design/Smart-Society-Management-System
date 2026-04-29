import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const CATEGORIES = ["Personal", "General", "Electrical", "Plumbing", "Security", "Cleaning"];
const PRIORITIES = ["Low", "Medium", "High"];

const parseJwt = (token) => {
  try { return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); }
  catch (e) { return null; }
};

const ReportIssue = () => {
  const navigate = useNavigate();
  const fileInputRef = React.useRef(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [building, setBuilding] = useState("");
  const [wing, setWing] = useState("");
  const [files, setFiles] = useState([]);
  const [filePreviews, setFilePreviews] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const decoded = parseJwt(token);
    if (decoded?.building_name) setBuilding(decoded.building_name);
    if (decoded?.wing) setWing(decoded.wing);
  }, []);

  useEffect(() => {
    if (!files.length) { setFilePreviews([]); return; }
    const previews = Array.from(files).map((f) => URL.createObjectURL(f));
    setFilePreviews(previews);
    return () => previews.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !description || !category) return setMessage("⚠️ Please fill all required fields.");
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("category", category);
    formData.append("priority", priority);
    Array.from(files).forEach((file) => formData.append("images", file));
    try {
      setLoading(true);
      const res = await axios.post("http://localhost:5000/issues", formData, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" },
      });
      setMessage(`✅ ${res.data.message}. Issue ID: ${res.data.issue_code}`);
      setTitle(""); setDescription(""); setCategory(""); setPriority("Medium"); setFiles([]); setFilePreviews([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setTimeout(() => navigate("/user/issues"), 1500);
    } catch (err) {
      setMessage(`❌ ${err.response?.data?.message || "Failed to report issue"}`);
    } finally {
      setLoading(false);
    }
  };

  const priorityColors = { High: "#dc3545", Medium: "#ffc107", Low: "#28a745" };

  return (
    <div className="container mt-4" style={{ maxWidth: 680 }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="mb-0">Report New Issue</h2>
        <span 
          style={{ cursor: "pointer", color: "#007bff", fontWeight: "500" }} 
          onClick={() => navigate("/user/issues")}
        >
          ← Back to Issues
        </span>
      </div>
      {message && <div className={`alert ${message.startsWith("✅") ? "alert-success" : "alert-danger"}`}>{message}</div>}
      <div className="card shadow-sm">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Title <span className="text-danger">*</span></label>
              <input type="text" className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Brief issue title" />
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold">Description <span className="text-danger">*</span></label>
              <textarea className="form-control" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} required placeholder="Describe the issue in detail" />
            </div>
            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label className="form-label fw-semibold">Category <span className="text-danger">*</span></label>
                <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)} required>
                  <option value="">-- Select Category --</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Priority</label>
                <select className="form-select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                  {PRIORITIES.map(p => (
                    <option key={p} value={p} style={{ color: priorityColors[p] }}>{p}</option>
                  ))}
                </select>
                {priority && (
                  <small style={{ color: priorityColors[priority], fontWeight: 600 }}>
                    ● {priority} priority selected
                  </small>
                )}
              </div>
            </div>
            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label className="form-label fw-semibold">Building</label>
                <input type="text" className="form-control" value={building} readOnly />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Wing</label>
                <input type="text" className="form-control" value={wing} readOnly />
              </div>
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold">Upload Images (Optional)</label>
              <input type="file" className="form-control" multiple ref={fileInputRef} onChange={(e) => setFiles(e.target.files)} />
            </div>
            {filePreviews.length > 0 && (
              <div className="mb-3 d-flex gap-2 flex-wrap">
                {filePreviews.map((src, idx) => (
                  <img key={idx} src={src} alt="preview" style={{ width: 100, height: 100, objectFit: "cover", borderRadius: 6, border: "2px solid #dee2e6" }} />
                ))}
              </div>
            )}
            <button type="submit" className="btn btn-primary w-100" disabled={loading}>
              {loading ? "⏳ Submitting..." : "Submit Issue"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ReportIssue;