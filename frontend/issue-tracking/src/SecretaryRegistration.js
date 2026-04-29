import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import axios from "axios";
import "bootstrap/dist/css/bootstrap.min.css";
import "./AuthPages.css";

const SecretaryRegistration = () => {
  const [formData, setFormData] = useState({
    sname: "",
    semail: "",
    spassword: "",
    sconfirmPassword: "",
    wing: "",
    house_no: "",
    building_name: "",
    residency_type: "Owned",
    contact_number: "",
  });
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [resendTimer, setResendTimer] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();

  React.useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setInterval(() => setResendTimer(prev => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (!formData.sname || !formData.semail || !formData.spassword || !formData.sconfirmPassword || !formData.wing || !formData.house_no || !formData.contact_number || !formData.building_name) {
      alert("Please fill all details before sending OTP.");
      return;
    }
    if (formData.spassword !== formData.sconfirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    setLoading(true);
    try {
      await axios.post("http://localhost:5000/public/send-otp", {
        email: formData.semail,
        role: "secretary"
      });
      setOtpSent(true);
      setResendTimer(60);
      alert("OTP sent to your email!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to send OTP!");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!otpSent) return;
    if (!otp) {
      alert("Please enter the OTP.");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post("http://localhost:5000/public/secretaries", {
        sname: formData.sname,
        semail: formData.semail,
        spassword: formData.spassword,
        wing: formData.wing,
        house_no: formData.house_no,
        building_name: formData.building_name,
        residency_type: formData.residency_type,
        contact_number: formData.contact_number,
        otp: otp
      });
      const { token } = res.data;
      localStorage.setItem("token", token);
      localStorage.setItem("role", "secretary");
      navigate("/secretary");
    } catch (err) {
      alert(err.response?.data?.message || "Registration failed!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page secretary-theme">
      <div style={{ width: "100%", maxWidth: "680px" }}>
        <Link to="/secretary/login" className="back-link">← Back to secretary login</Link>
        <div className="auth-card wide">
          <div className="auth-header">
            <span className="role-badge">📋 Secretary</span>
            <h2>Secretary Registration</h2>
            <p>Create your secretary account to manage your building</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="row">
              <div className="col-md-6">
                <div className="mb-3">
                  <label className="form-label">Full Name</label>
                  <input type="text" name="sname" className="form-control"
                    value={formData.sname} onChange={handleChange} required />
                </div>
                <div className="mb-3">
                  <label className="form-label">Email</label>
                  <input type="email" name="semail" className="form-control"
                    value={formData.semail} onChange={handleChange} required />
                </div>
                <div className="mb-3">
                  <label className="form-label">Password</label>
                  <div className="password-wrapper">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="spassword"
                      className="form-control"
                      value={formData.spassword}
                      onChange={handleChange}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label">Confirm Password</label>
                  <div className="password-wrapper">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      name="sconfirmPassword"
                      className="form-control"
                      value={formData.sconfirmPassword}
                      onChange={handleChange}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="mb-3">
                  <label className="form-label">Wing</label>
                  <input type="text" name="wing" className="form-control"
                    value={formData.wing} onChange={handleChange} required />
                </div>
                <div className="mb-3">
                  <label className="form-label">House No</label>
                  <input type="text" name="house_no" className="form-control"
                    value={formData.house_no} onChange={handleChange} required />
                </div>
                <div className="mb-3">
                  <label className="form-label">Building Name</label>
                  <input type="text" name="building_name" className="form-control"
                    value={formData.building_name} onChange={handleChange} required disabled={otpSent} />
                </div>
                <div className="mb-3">
                  <label className="form-label">Residency Type</label>
                  <select name="residency_type" className="form-control" value={formData.residency_type} onChange={handleChange} disabled={otpSent}>
                    <option value="Owned">Owned</option>
                    <option value="Rented">Rented</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label className="form-label">Contact Number</label>
                  <input type="text" name="contact_number" className="form-control"
                    value={formData.contact_number} onChange={handleChange} required placeholder="10-digit mobile number" />
                </div>
              </div>
            </div>

            {!otpSent ? (
              <button type="button" className="auth-btn" onClick={handleSendOtp} disabled={loading}>
                {loading ? "Sending OTP..." : "Send Verification OTP"}
              </button>
            ) : (
              <>
                <div className="mb-3">
                  <label className="form-label text-success fw-bold">Enter OTP sent to your email</label>
                  <input type="text" className="form-control" value={otp} onChange={(e) => setOtp(e.target.value)} required placeholder="6-digit OTP" />
                </div>
                <button type="submit" className="auth-btn btn-success" disabled={loading}>
                  {loading ? "Verifying..." : "Verify & Create Account"}
                </button>
                <div className="text-center mt-3">
                  {resendTimer > 0 ? (
                    <p className="text-muted small">Resend OTP in <span className="fw-bold">{resendTimer}s</span></p>
                  ) : (
                    <button type="button" className="btn btn-link link-primary p-0 text-decoration-none small fw-bold" onClick={handleSendOtp} disabled={loading}>
                      Didn't receive code? Resend OTP
                    </button>
                  )}
                </div>
              </>
            )}
          </form>

          <p className="auth-footer">
            Already have an account?
            <Link to="/secretary/login"> Sign in here</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SecretaryRegistration;
