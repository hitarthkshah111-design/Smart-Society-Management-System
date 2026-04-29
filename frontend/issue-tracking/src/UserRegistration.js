import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import axios from "axios";
import "bootstrap/dist/css/bootstrap.min.css";
import "./AuthPages.css";

const UserRegistration = () => {
  const [formData, setFormData] = useState({
    uname: "",
    uemail: "",
    upassword: "",
    uconfirmPassword: "",
    wing: "",
    house_no: "",
    building_name: "",
    residency_type: "Owned",
    contact_number: "",
  });
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [resendTimer, setResendTimer] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setInterval(() => setResendTimer(prev => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  useEffect(() => {
    axios
      .get("http://localhost:5000/buildings")
      .then((res) => setBuildings(res.data))
      .catch(() => {});
  }, []);

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (!formData.uname || !formData.uemail || !formData.upassword || !formData.uconfirmPassword || !formData.wing || !formData.house_no || !formData.contact_number || !formData.building_name) {
      alert("Please fill all details before sending OTP.");
      return;
    }
    if (formData.upassword !== formData.uconfirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    setLoading(true);
    try {
      await axios.post("http://localhost:5000/public/send-otp", {
        email: formData.uemail,
        role: "user"
      });
      setOtpSent(true);
      setResendTimer(60); // 1 minute cooldown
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
      const res = await axios.post("http://localhost:5000/public/users", {
        uname: formData.uname,
        uemail: formData.uemail,
        upassword: formData.upassword,
        wing: formData.wing,
        house_no: formData.house_no,
        building_name: formData.building_name,
        residency_type: formData.residency_type,
        contact_number: formData.contact_number,
        otp: otp
      });
      const { token, user } = res.data;
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
      navigate("/user");
    } catch (err) {
      alert(err.response?.data?.message || "Registration failed!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page user-theme">
      <div style={{ width: "100%", maxWidth: "680px" }}>
        <Link to="/user/login" className="back-link">← Back to user login</Link>
        <div className="auth-card wide">
          <div className="auth-header">
            <span className="role-badge">👤 Resident</span>
            <h2>Create Your Account</h2>
            <p>Register as a resident to report and track society issues</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="row">
              <div className="col-md-6">
                <div className="mb-3">
                  <label className="form-label">Full Name</label>
                  <input type="text" name="uname" className="form-control"
                    value={formData.uname} onChange={handleChange} required />
                </div>
                <div className="mb-3">
                  <label className="form-label">Email</label>
                  <input type="email" name="uemail" className="form-control"
                    value={formData.uemail} onChange={handleChange} required />
                </div>
                <div className="mb-3">
                  <label className="form-label">Password</label>
                  <div className="password-wrapper">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="upassword"
                      className="form-control"
                      value={formData.upassword}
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
                      name="uconfirmPassword"
                      className="form-control"
                      value={formData.uconfirmPassword}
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
                  <label className="form-label">Building Name</label>
                  {buildings.length > 0 ? (
                    <select name="building_name" className="form-control"
                      value={formData.building_name} onChange={handleChange} required>
                      <option value="">-- Select Building --</option>
                      {buildings.map((b) => (
                        <option key={b.building_name} value={b.building_name}>
                          {b.building_name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input type="text" name="building_name" className="form-control"
                      placeholder="Enter building name"
                      value={formData.building_name} onChange={handleChange} required />
                  )}
                </div>
                <div className="mb-3">
                  <label className="form-label">Wing</label>
                  <input type="text" name="wing" className="form-control"
                    value={formData.wing} onChange={handleChange} required disabled={otpSent} />
                </div>
                <div className="mb-3">
                  <label className="form-label">House No</label>
                  <input type="text" name="house_no" className="form-control"
                    value={formData.house_no} onChange={handleChange} required disabled={otpSent} />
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
            <Link to="/user/login"> Sign in here</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default UserRegistration;
