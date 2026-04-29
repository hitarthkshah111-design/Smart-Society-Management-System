import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const API = "http://localhost:5000";

const UserEvents = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [filterDate, setFilterDate] = useState("");
  // attendance state: { [event_id]: { guest_type, attendees, ... } }
  const [attendance, setAttendance] = useState({});

  const token = localStorage.getItem("token");
  const config = { headers: { Authorization: `Bearer ${token}` } };

  const fetchEvents = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/events`, config);
      setEvents(res.data);
      
      const attMap = {};
      await Promise.all(
        res.data.map(async (ev) => {
          try {
            const r = await axios.get(`${API}/events/${ev.event_id}/attendance`, config);
            if (r.data) attMap[ev.event_id] = r.data;
          } catch (_) {}
        })
      );
      setAttendance(attMap);
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load events.");
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const handleClear = () => { setSearch(""); setFilterDate(""); };

  const filteredEvents = events.filter(ev => {
    const matchesSearch = ev.title.toLowerCase().includes(search.toLowerCase()) ||
      (ev.location || "").toLowerCase().includes(search.toLowerCase());
    const matchesDate = filterDate ? ev.event_date?.split("T")[0] === filterDate : true;
    return matchesSearch && matchesDate;
  });

  if (loading) return <div className="text-center mt-5"><div className="spinner-border text-success" /><p className="mt-2">Loading events...</p></div>;
  if (error) return <div className="alert alert-warning mt-4" style={{ borderRadius: 10 }}>{error}</div>;

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">🗓️ Society Events</h2>
        <button 
          className="btn btn-outline-primary fw-bold"
          onClick={() => navigate("/user/reports")}
        >
          📊 Export
        </button>
      </div>

      {/* Filters */}
      <div className="card mb-4 shadow-sm border-0 bg-light">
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
              <button className="btn btn-outline-secondary fw-bold w-100" onClick={handleClear}>Clear Filter</button>
            </div>
          </div>
        </div>
      </div>

      {filteredEvents.length === 0 ? (
        <div className="alert alert-info">No events found matching your search.</div>
      ) : (
        <div className="row">
          {filteredEvents.map((ev) => {
            const isPast = new Date(ev.event_date) < new Date(new Date().toDateString());
            const myRsp = attendance[ev.event_id];

            return (
              <div key={ev.event_id} className="col-md-6 mb-4">
                <div className={`card shadow-sm h-100 ${isPast ? "" : "border-success"}`}>
                  <div className={`card-header ${isPast ? "bg-secondary text-white" : "bg-success text-white"}`}>
                    <h5 className="mb-0 d-flex align-items-center gap-2">
                      <span>📅 {ev.title}</span>
                      {ev.wing
                        ? <span className="badge bg-info text-dark ms-auto">Wing {ev.wing}</span>
                        : <span className="badge bg-primary ms-auto">Society-Wide</span>}
                    </h5>
                  </div>
                  <div className="card-body">
                    <p className="mb-1">
                      <strong>Date:</strong> {new Date(ev.event_date).toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                      {isPast && <span className="badge bg-secondary ms-2">Past</span>}
                    </p>
                    {ev.event_time && <p className="mb-1"><strong>⏰ Time:</strong> {ev.event_time}</p>}
                    {ev.location && <p className="mb-1"><strong>📍 Location:</strong> {ev.location}</p>}
                    {ev.description && <p className="card-text text-muted mt-2">{ev.description}</p>}

                    {/* New Attendance Flow */}
                    {!isPast && (
                      <div className="mt-3 pt-3 border-top d-flex justify-content-between align-items-center">
                        <div>
                          {myRsp ? (
                             <span className="badge bg-success-subtle text-success border border-success px-3 py-2">
                               ✅ Response Recorded
                             </span>
                          ) : (
                             <span className="text-muted small">No response yet</span>
                          )}
                        </div>
                        <button 
                          className={`btn ${myRsp ? 'btn-outline-primary' : 'btn-primary'} px-4 fw-bold`}
                          onClick={() => navigate(`/user/events/${ev.event_id}/attend`)}
                        >
                          {myRsp ? "🔄 Update Response" : "✅ Attend"}
                        </button>
                      </div>
                    )}

                    {isPast && (
                      <div className="mt-3 pt-2 border-top">
                        <small className="text-muted">
                          {myRsp 
                            ? <span>Your response: <strong>{myRsp.guest_type} ({myRsp.attendees} people)</strong></span>
                            : <span>No response was recorded for this event.</span>
                          }
                        </small>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default UserEvents;
