// src/Secretary/EditUser.js — Password field REMOVED (users change their own passwords via Profile)
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const EditUserSecretary = () => {
  const { id } = useParams();
  const [formData, setFormData] = useState({
    uname: "", uemail: "", wing: "", house_no: "",
    building_name: "", contact_number: "", residency_type: "Owned", otp: ""
  });
  const [originalEmail, setOriginalEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`http://localhost:5000/users/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setFormData({
          uname: res.data.uname || "",
          uemail: res.data.uemail || "",
          wing: res.data.wing || "",
          house_no: res.data.house_no || "",
          building_name: res.data.building_name || "",
          contact_number: res.data.contact_number || "",
          residency_type: res.data.residency_type || "Owned",
          otp: ""
        });
        setOriginalEmail(res.data.uemail || "");
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to fetch user");
      }
    };
    fetchUser();
  }, [id]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (e.target.name === "uemail" && e.target.value !== originalEmail) {
      setOtpSent(false);
    }
  };

  const isEmailChanged = formData.uemail !== originalEmail;

  const handleSendOTP = async () => {
    if (!formData.uemail) return toast.error("Please enter an email first.");
    setSendingOtp(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post("http://localhost:5000/auth/send-update-otp", { email: formData.uemail }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOtpSent(true);
      toast.success("✅ OTP sent to the new email address.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send OTP.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isEmailChanged && !formData.otp) {
      toast.error("Please enter the OTP sent to the new email.");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await axios.put(`http://localhost:5000/users/${id}`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success("User updated successfully");
      setTimeout(() => navigate("/secretary/users"), 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update user");
    }
  };

  return (
    <div className="container mt-4 mb-5">
      <ToastContainer />
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">Edit User Profile</h2>
        <span
          style={{ cursor: "pointer", color: "#0d6efd", fontSize: "0.9rem" }}
          onClick={() => navigate("/secretary/users")}
        >
          ← Back to User Management
        </span>
      </div>

      <div className="card shadow-sm p-4">
        <form onSubmit={handleSubmit} className="row g-3">
          <div className="col-md-6">
            <label className="form-label">Name</label>
            <input type="text" className="form-control" name="uname" value={formData.uname} onChange={handleChange} required />
          </div>
          <div className="col-md-6">
            <label className="form-label">Email</label>
            <div className="input-group">
              <input type="email" className="form-control" name="uemail" value={formData.uemail} onChange={handleChange} required />
              {isEmailChanged && (
                <button type="button" className="btn btn-outline-primary" onClick={handleSendOTP} disabled={sendingOtp}>
                  {sendingOtp ? "Sending..." : (otpSent ? "Resend OTP" : "Send OTP")}
                </button>
              )}
            </div>
            {isEmailChanged && <small className="text-danger">* OTP Verification Required</small>}
          </div>

          {isEmailChanged && otpSent && (
            <div className="col-md-6 offset-md-6">
              <label className="text-primary fw-bold">Enter OTP *</label>
              <input
                type="text" name="otp" className="form-control border-primary"
                value={formData.otp} onChange={handleChange}
                required placeholder="6-digit OTP" maxLength={6}
              />
            </div>
          )}

          <div className="col-md-6">
            <label className="form-label">Contact Number</label>
            <input type="text" className="form-control" name="contact_number" value={formData.contact_number} onChange={handleChange} placeholder="10-digit number" />
          </div>

          <div className="col-md-4">
            <label className="form-label">Wing</label>
            <input type="text" className="form-control" name="wing" value={formData.wing} onChange={handleChange} required />
          </div>
          <div className="col-md-4">
            <label className="form-label">House No</label>
            <input type="text" className="form-control" name="house_no" value={formData.house_no} onChange={handleChange} required />
          </div>
          <div className="col-md-4">
            <label className="form-label">Building Name</label>
            <input type="text" className="form-control" name="building_name" value={formData.building_name} onChange={handleChange} required />
          </div>

          <div className="col-md-6">
            <label className="form-label">Residency Type</label>
            <select className="form-select" name="residency_type" value={formData.residency_type} onChange={handleChange} required>
              <option value="Owned">Owned</option>
              <option value="Rented">Rented</option>
            </select>
          </div>

          <div className="col-12 mt-4">
            <button type="submit" className="btn btn-primary px-4 fw-bold">Update User</button>
            <button type="button" className="btn btn-secondary px-4 ms-2" onClick={() => navigate("/secretary/users")}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditUserSecretary;