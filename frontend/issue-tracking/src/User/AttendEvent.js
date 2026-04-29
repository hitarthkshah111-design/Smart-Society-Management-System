import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { FaCalendarAlt, FaChevronLeft, FaUtensils, FaUsers, FaPhoneAlt } from "react-icons/fa";

const API = "http://localhost:5000";

const AttendEvent = () => {
    const { eventId } = useParams();
    const navigate = useNavigate();
    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [restrictionMessage, setRestrictionMessage] = useState("");

    const [formData, setFormData] = useState({
        guestType: "Resident",
        attendees: 1,
        contactNumber: "",
        foodPreference: "Regular"
    });

    useEffect(() => {
        const fetchData = async () => {
            const token = localStorage.getItem("token");
            const config = { headers: { Authorization: `Bearer ${token}` } };
            try {
                // Fetch event details
                const evRes = await axios.get(`${API}/events`, config);
                const foundEvent = evRes.data.find(e => e.event_id === parseInt(eventId));
                if (!foundEvent) {
                    setError("Event not found");
                    setLoading(false);
                    return;
                }
                setEvent(foundEvent);

                // Check 24-hour restriction
                const eventDate = foundEvent.event_date.split('T')[0];
                const eventTime = foundEvent.event_time || '00:00:00';
                const eventDateTime = new Date(`${eventDate} ${eventTime}`);
                const now = new Date();
                const diffInHours = (eventDateTime - now) / (1000 * 60 * 60);

                if (diffInHours <= 24) {
                    setRestrictionMessage("You can no longer update your response. Changes are allowed only up to 24 hours before the event.");
                }

                // Fetch existing attendance
                const attRes = await axios.get(`${API}/events/${eventId}/attendance`, config);
                if (attRes.data) {
                    setFormData({
                        guestType: attRes.data.guest_type || "Resident",
                        attendees: attRes.data.attendees || 1,
                        contactNumber: attRes.data.contact_number || "",
                        foodPreference: attRes.data.food_preference || "Regular"
                    });
                } else {
                    // Try to pre-fill phone from profile
                    const profRes = await axios.get(`${API}/user/profile`, config);
                    if (profRes.data && profRes.data.uphone) {
                        setFormData(prev => ({ ...prev, contactNumber: profRes.data.uphone || "" }));
                    }
                }
            } catch (err) {
                setError("Failed to load data.");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [eventId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (restrictionMessage) return;

        setSubmitting(true);
        const token = localStorage.getItem("token");
        try {
            await axios.post(`${API}/events/${eventId}/attend`, formData, {
                headers: { Authorization: `Bearer ${token}` }
            });
            alert("Attendance response saved successfully!");
            navigate("/user/events");
        } catch (err) {
            alert(err.response?.data?.message || "Failed to save response.");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="text-center mt-5"><div className="spinner-border text-primary" /></div>;
    if (error) return <div className="container mt-4"><div className="alert alert-danger">{error}</div><button className="btn btn-outline-secondary" onClick={() => navigate("/user/events")}><FaChevronLeft/> Back</button></div>;

    return (
        <div className="container mt-4 pb-5">
            <div className="row justify-content-center">
                <div className="col-md-7">
                    <button className="btn btn-link text-decoration-none p-0 mb-3 text-secondary" onClick={() => navigate("/user/events")}>
                        <FaChevronLeft /> Back to Events
                    </button>

                    <div className="card shadow-sm border-0 overflow-hidden" style={{ borderRadius: "15px" }}>
                        <div className="card-header bg-primary text-white py-3 px-4">
                            <h4 className="mb-0 d-flex align-items-center gap-2">
                                <FaCalendarAlt /> Attendance for: {event.title}
                            </h4>
                        </div>
                        <div className="card-body p-4">
                            {restrictionMessage && (
                                <div className="alert alert-warning border-0 shadow-sm mb-4 py-3">
                                    <h6 className="fw-bold mb-1 text-dark">⚠️ Restriction Applied</h6>
                                    <p className="small mb-0 text-muted">{restrictionMessage}</p>
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>
                                <div className="mb-4">
                                    <label className="form-label fw-bold text-dark mb-2">Guest Type</label>
                                    <div className="d-flex gap-3">
                                        {['Resident', 'Guest'].map(type => (
                                            <div key={type} className="flex-fill">
                                                <input
                                                    type="radio"
                                                    className="btn-check"
                                                    name="guestType"
                                                    id={`type-${type}`}
                                                    value={type}
                                                    checked={formData.guestType === type}
                                                    onChange={e => setFormData({ ...formData, guestType: e.target.value })}
                                                    disabled={!!restrictionMessage}
                                                />
                                                <label className={`btn w-100 py-2 border-2 ${formData.guestType === type ? 'btn-primary' : 'btn-outline-primary'}`} htmlFor={`type-${type}`}>
                                                    {type}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <label className="form-label fw-bold text-dark mb-1">
                                        <FaUsers className="me-2 text-primary" /> How many people will attend?
                                    </label>
                                    <input
                                        type="number"
                                        className="form-control form-control-lg border-2"
                                        min="1"
                                        max="50"
                                        value={formData.attendees}
                                        onChange={e => setFormData({ ...formData, attendees: parseInt(e.target.value) || 1 })}
                                        disabled={!!restrictionMessage}
                                        required
                                    />
                                </div>

                                <div className="mb-4">
                                    <label className="form-label fw-bold text-dark mb-1">
                                        <FaPhoneAlt className="me-2 text-primary" /> Contact Number
                                    </label>
                                    <input
                                        type="tel"
                                        className="form-control form-control-lg border-2"
                                        placeholder="Enter contact number"
                                        value={formData.contactNumber}
                                        onChange={e => setFormData({ ...formData, contactNumber: e.target.value })}
                                        disabled={!!restrictionMessage}
                                        required
                                    />
                                </div>

                                <div className="mb-4">
                                    <label className="form-label fw-bold text-dark mb-1">
                                        <FaUtensils className="me-2 text-primary" /> Food Preference (Veg Only)
                                    </label>
                                    <select
                                        className="form-select form-select-lg border-2"
                                        value={formData.foodPreference}
                                        onChange={e => setFormData({ ...formData, foodPreference: e.target.value })}
                                        disabled={!!restrictionMessage}
                                    >
                                        <option value="Regular">Regular (Veg)</option>
                                        <option value="Jain">Jain (Veg)</option>
                                    </select>
                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-primary btn-lg w-100 fw-bold py-3 mt-2 shadow-sm"
                                    style={{ borderRadius: "10px" }}
                                    disabled={submitting || !!restrictionMessage}
                                >
                                    {submitting ? "Saving..." : "Submit Response"}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AttendEvent;
