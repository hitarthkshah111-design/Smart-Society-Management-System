// src/Admin/EditSecretary.js — Password field REMOVED (secretaries change their own passwords via Profile)
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const EditSecretary = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [originalEmail, setOriginalEmail] = useState("");
  const [form, setForm] = useState({
    sname: "", semail: "", wing: "", house_no: "", contact_number: "", building_name: "",
  });

  const [loading, setLoading] = useState(true);

  // OTP state
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [emailChanged, setEmailChanged] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    axios.get(`http://localhost:5000/secretaries/${id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        const data = res.data;
        const email = data.semail || "";
        setOriginalEmail(email);
        setForm({
          sname: data.sname || "",
          semail: email,
          wing: data.wing || "",
          house_no: data.house_no || "",
          contact_number: data.contact_number || "",
          building_name: data.building_name || "",
        });
      })
      .catch(() => toast.error("Failed to load secretary"))
      .finally(() => setLoading(false));
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (name === "semail") {
      setEmailChanged(value !== originalEmail);
      setOtpSent(false);
      setOtp("");
    }
  };

  const handleSendOtp = async () => {
    if (!form.semail) return toast.error("Enter the new email first");
    setSendingOtp(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post("http://localhost:5000/auth/send-update-otp", { email: form.semail }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOtpSent(true);
      toast.success(`OTP sent to ${form.semail}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send OTP");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (emailChanged && !otpSent) return toast.error("Please send OTP to the new email first");
    if (emailChanged && !otp) return toast.error("Please enter the OTP sent to the new email");

    try {
      const token = localStorage.getItem("token");
      const updateData = { ...form };
      if (emailChanged) updateData.otp = otp;

      await axios.put(`http://localhost:5000/secretaries/${id}`, updateData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success("Secretary updated successfully!");
      setTimeout(() => navigate("/admin/secretaries"), 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update secretary");
    }
  };

  if (loading) return <div className="container mt-3">Loading...</div>;

  return (
    <div className="container mt-4" style={{ maxWidth: 700 }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3 className="mb-0">Edit Secretary</h3>
        <span
          style={{ cursor: "pointer", color: "#0d6efd", fontSize: "0.9rem" }}
          onClick={() => navigate("/admin/secretaries")}
        >
          ← Back to Secretary Management
        </span>
      </div>

      <div className="card shadow-sm">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Name</label>
              <input type="text" name="sname" className="form-control" value={form.sname} onChange={handleChange} required />
            </div>

            {/* Email with OTP */}
            <div className="mb-3">
              <label className="form-label fw-semibold">Email</label>
              <div className="input-group">
                <input type="email" name="semail" className="form-control" value={form.semail} onChange={handleChange} required />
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

            <div className="d-flex gap-2 mt-4">
              <button type="submit" className="btn btn-primary fw-bold">Update Secretary</button>
              <button type="button" className="btn btn-secondary" onClick={() => navigate("/admin/secretaries")}>Cancel</button>
            </div>
          </form>
        </div>
      </div>
      <ToastContainer position="top-right" autoClose={2500} hideProgressBar />
    </div>
  );
};

export default EditSecretary;