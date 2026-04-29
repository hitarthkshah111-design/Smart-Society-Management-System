import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const API = "http://localhost:5000";

const AdminEvents = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ title: "", description: "", event_date: "", event_time: "", location: "" });
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filterDate, setFilterDate] = useState("");

  const token = localStorage.getItem("token");
  const config = { headers: { Authorization: `Bearer ${token}` } };

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/events`, config);
      setEvents(res.data);
      setDbError(null);
    } catch (err) {
      if (err.response?.status === 500) {
        setDbError("⚠️ Events table not found. Please run upgrade_schema.sql in phpMyAdmin first.");
      } else {
        setDbError(err.response?.data?.message || "Failed to load events.");
      }
    } finally { setLoading(false); }
  };

  useEffect(() => {
    fetchEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await axios.put(`${API}/events/${editId}`, form, config);
        setMessage("✅ Event updated!");
      } else {
        await axios.post(`${API}/events`, form, config);
        setMessage("✅ Event created and announcements sent!");
      }
      setForm({ title: "", description: "", event_date: "", event_time: "", location: "" });
      setShowForm(false); setEditId(null); fetchEvents();
    } catch (err) { setMessage(`❌ ${err.response?.data?.message || "Error"}`); }
  };

  const handleEdit = (ev) => {
    setForm({ title: ev.title, description: ev.description || "", event_date: ev.event_date?.split("T")[0] || "", event_time: ev.event_time || "", location: ev.location || "" });
    setEditId(ev.event_id); setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this event?")) return;
    try { await axios.delete(`${API}/events/${id}`, config); fetchEvents(); }
    catch (err) { alert("Failed to delete."); }
  };

  const handleClearFilters = () => { setSearch(""); setFilterDate(""); };

  const filteredEvents = events.filter(ev => {
    const matchesSearch = ev.title.toLowerCase().includes(search.toLowerCase()) ||
      (ev.location || "").toLowerCase().includes(search.toLowerCase());
    const matchesDate = filterDate ? ev.event_date?.split("T")[0] === filterDate : true;
    return matchesSearch && matchesDate;
  });

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>🗓️ Events Management</h2>
        <button className="btn btn-success" onClick={() => { setShowForm(!showForm); setEditId(null); setForm({ title: "", description: "", event_date: "", event_time: "", location: "" }); }}>
          {showForm ? "Cancel" : "+ Create Event"}
        </button>
      </div>
      {message && <div className={`alert ${message.startsWith("✅") ? "alert-success" : "alert-danger"}`}>{message}</div>}
      {dbError && <div className="alert alert-warning">{dbError}</div>}

      {/* Filter Bar */}
      <div className="card mb-3 shadow-sm">
        <div className="card-body">
          <div className="row g-2">
            <div className="col-md-6">
              <input className="form-control" placeholder="🔍 Search title or location..."
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className="col-md-4">
              <input type="date" className="form-control" value={filterDate}
                onChange={e => setFilterDate(e.target.value)} />
            </div>
            <div className="col-md-2 d-grid">
              <button className="btn btn-outline-secondary fw-bold" onClick={handleClearFilters}>🧹 Clear</button>
            </div>
          </div>
        </div>
      </div>

      {/* Create / Edit Form */}
      {showForm && (
        <div className="card mb-4 shadow-sm">
          <div className="card-header fw-bold">{editId ? "Edit Event" : "Create New Event"}</div>
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-md-6"><label className="form-label">Title *</label><input className="form-control" name="title" value={form.title} onChange={handleChange} required /></div>
                <div className="col-md-3"><label className="form-label">Date *</label><input type="date" className="form-control" name="event_date" value={form.event_date} onChange={handleChange} required /></div>
                <div className="col-md-3"><label className="form-label">Time</label><input type="time" className="form-control" name="event_time" value={form.event_time} onChange={handleChange} /></div>
                <div className="col-md-6"><label className="form-label">Location</label><input className="form-control" name="location" value={form.location} onChange={handleChange} /></div>
                <div className="col-md-6"><label className="form-label">Description</label><textarea className="form-control" name="description" rows={2} value={form.description} onChange={handleChange} /></div>
              </div>
              <button type="submit" className="btn btn-primary mt-3">{editId ? "Update" : "Create Event"}</button>
            </form>
          </div>
        </div>
      )}

      {/* Events Table */}
      {loading ? <div className="text-center mt-5">Loading...</div> : (
        <div className="table-responsive">
          <table className="table table-hover table-bordered">
            <thead className="table-dark">
              <tr>
                <th>Title</th><th>Date</th><th>Time</th><th>Location</th><th>Description</th><th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredEvents.length === 0
                ? <tr><td colSpan={6} className="text-center text-muted py-4">No events found matching filters</td></tr>
                : filteredEvents.map(ev => {
                  const isPast = new Date(ev.event_date) < new Date(new Date().toDateString());
                  return (
                    <tr key={ev.event_id}>
                      <td>
                        <strong>{ev.title}</strong>
                        {ev.wing
                          ? <span className="badge bg-info ms-2 text-dark">Wing {ev.wing}</span>
                          : <span className="badge bg-primary ms-2">Society-Wide</span>}
                        {isPast && <span className="badge bg-secondary ms-1">Past</span>}
                      </td>
                      <td>{new Date(ev.event_date).toLocaleDateString()}</td>
                      <td>{ev.event_time || "-"}</td>
                      <td>{ev.location || "-"}</td>
                      <td className="text-muted" style={{ maxWidth: 180 }}>{ev.description || "-"}</td>
                      <td className="text-center" style={{ whiteSpace: "nowrap" }}>
                        <button
                          className="btn btn-sm btn-info me-1"
                          onClick={() => navigate(`/admin/events/${ev.event_id}/participants`)}
                        >
                          👥 Participation List
                        </button>
                        <button
                          className="btn btn-sm btn-warning me-1"
                          disabled={isPast}
                          title={isPast ? "Cannot edit past events" : ""}
                          onClick={() => handleEdit(ev)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          disabled={isPast}
                          title={isPast ? "Cannot delete past events" : ""}
                          onClick={() => handleDelete(ev.event_id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              }
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminEvents;
