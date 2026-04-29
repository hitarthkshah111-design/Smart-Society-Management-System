// src/Admin/EditUser.js — Password field REMOVED (users change their own passwords via Profile)
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const EditUser = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [originalEmail, setOriginalEmail] = useState("");
  const [form, setForm] = useState({
    uname: "", uemail: "", wing: "", house_no: "",
    contact_number: "", building_name: "", secretary_id: "", residency_type: "Owned",
  });

  const [secretaries, setSecretaries] = useState([]);
  const [loading, setLoading] = useState(true);

  // OTP state
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [emailChanged, setEmailChanged] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    axios.get("http://localhost:5000/secretaries", { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setSecretaries(res.data))
      .catch(() => toast.error("Failed to load secretaries"));
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    axios.get(`http://localhost:5000/users/${id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        const data = res.data;
        const email = data.uemail || data.email || "";
        setOriginalEmail(email);
        setForm({
          uname: data.uname || data.name || "",
          uemail: email,
          wing: data.wing || "",
          house_no: data.house_no || "",
          contact_number: data.contact_number || "",
          building_name: data.building_name || "",
          secretary_id: data.secretary_id || "",
          residency_type: data.residency_type || "Owned",
        });
      })
      .catch(() => toast.error("Failed to load user"))
      .finally(() => setLoading(false));
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (name === "uemail") {
      setEmailChanged(value !== originalEmail);
      setOtpSent(false);
      setOtp("");
    }
  };

  const handleSendOtp = async () => {
    if (!form.uemail) return toast.error("Enter the new email first");
    setSendingOtp(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post("http://localhost:5000/auth/send-update-otp", { email: form.uemail }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOtpSent(true);
      toast.success(`OTP sent to ${form.uemail}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send OTP");
    } finally {
      setSendingOtp(false);
    }
  };

  const filteredSecretaries = secretaries.filter(
    s => form.building_name && s.building_name?.toLowerCase() === form.building_name.toLowerCase()
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (emailChanged && !otpSent) return toast.error("Please send OTP to the new email first");
    if (emailChanged && !otp) return toast.error("Please enter the OTP sent to the new email");

    try {
      const token = localStorage.getItem("token");
      const updateData = { ...form };
      if (emailChanged) updateData.otp = otp;

      await axios.put(`http://localhost:5000/users/${id}`, updateData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success("User updated successfully!");
      setTimeout(() => navigate("/admin/users"), 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update user");
    }
  };

  if (loading) return <div className="container mt-3">Loading...</div>;

  return (
    <div className="container mt-4" style={{ maxWidth: 700 }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3 className="mb-0">Edit User</h3>
        <span
          style={{ cursor: "pointer", color: "#0d6efd", fontSize: "0.9rem" }}
          onClick={() => navigate("/admin/users")}
        >
          ← Back to User Management
        </span>
      </div>

      <div className="card shadow-sm">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Name</label>
              <input type="text" name="uname" className="form-control" value={form.uname} onChange={handleChange} required />
            </div>

            {/* Email with OTP */}
            <div className="mb-3">
              <label className="form-label fw-semibold">Email</label>
              <div className="input-group">
                <input type="email" name="uemail" className="form-control" value={form.uemail} onChange={handleChange} required />
                {emailChanged && (
                  <button type="button" className="btn btn-outline-primary" onClick={handleSendOtp} disabled={sendingOtp}>
                    {sendingOtp ? "Sending..." : otpSent ? "Resend OTP" : "Send OTP"}
                  </button>
                )}
              </div>
              {emailChanged && <small className="text-warning fw-semibold">⚠️ Email changed — OTP verification required</small>}
            </div>

            {emailChanged && otpSent && (
              <div className="mb-3">
                <label className="form-label fw-semibold">OTP <span className="text-muted small">(sent to new email)</span></label>
                <input type="text" className="form-control" maxLength={6} placeholder="6-digit OTP" value={otp} onChange={e => setOtp(e.target.value)} />
              </div>
            )}

            <hr />

            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label fw-semibold">Wing</label>
                <input type="text" name="wing" className="form-control" value={form.wing} onChange={handleChange} />
              </div>
              <div className="col-md-4">
                <label className="form-label fw-semibold">House No</label>
                <input type="text" name="house_no" className="form-control" value={form.house_no} onChange={handleChange} />
              </div>
              <div className="col-md-4">
                <label className="form-label fw-semibold">Contact Number</label>
                <input type="text" name="contact_number" className="form-control" value={form.contact_number} onChange={handleChange} />
              </div>
            </div>

            <div className="mb-3 mt-3">
              <label className="form-label fw-semibold">Building Name</label>
              <input type="text" name="building_name" className="form-control" value={form.building_name} onChange={handleChange} required />
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">Residency Type</label>
              <select className="form-select" name="residency_type" value={form.residency_type} onChange={handleChange} required>
                <option value="Owned">Owned</option>
                <option value="Rented">Rented</option>
              </select>
            </div>

            {filteredSecretaries.length > 0 ? (
              <div className="mb-3">
                <label className="form-label fw-semibold">Secretary</label>
                <select name="secretary_id" className="form-select" value={form.secretary_id} onChange={handleChange}>
                  <option value="">-- Select Secretary --</option>
                  {filteredSecretaries.map(s => (
                    <option key={s.secretary_id} value={s.secretary_id}>{s.sname} ({s.semail})</option>
                  ))}
                </select>
              </div>
            ) : form.building_name && <p className="text-muted small">No secretary found for this building</p>}

            <div className="d-flex gap-2 mt-4">
              <button type="submit" className="btn btn-primary fw-bold">Update User</button>
              <button type="button" className="btn btn-secondary" onClick={() => navigate("/admin/users")}>Cancel</button>
            </div>
          </form>
        </div>
      </div>
      <ToastContainer position="top-right" autoClose={2500} hideProgressBar />
    </div>
  );
};

export default EditUser;