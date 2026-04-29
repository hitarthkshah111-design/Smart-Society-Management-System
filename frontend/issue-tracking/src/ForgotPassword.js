import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import axios from "axios";
import "bootstrap/dist/css/bootstrap.min.css";
import "./AuthPages.css";

const roleConfig = {
  admin:     { label: "🛡️ Administrator", theme: "admin-theme",     badge: "Administrator" },
  secretary: { label: "📋 Secretary",      theme: "secretary-theme", badge: "Secretary" },
  user:      { label: "👤 Resident",       theme: "user-theme",      badge: "Resident" },
};

const ForgotPassword = () => {
  const [params] = useSearchParams();
  const role = params.get("role") || "user";
  const config = roleConfig[role] || roleConfig.user;

  const [step, setStep] = useState(1); // 1: email, 2: OTP+new password
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setInterval(() => setResendTimer(prev => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  const backLink = role === "admin"
    ? "/admin/login"
    : role === "secretary"
    ? "/secretary/login"
    : "/user/login";

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (!email) return setMessage({ text: "Please enter your email address.", type: "danger" });
    setLoading(true);
    setMessage({ text: "", type: "" });
    try {
      await axios.post("http://localhost:5000/auth/forgot-password/send-otp", { email, role });
      setStep(2);
      setResendTimer(60);
      setMessage({ text: "✅ OTP sent to your email. It expires in 10 minutes.", type: "success" });
    } catch (err) {
      setMessage({ text: err.response?.data?.message || "Failed to send OTP.", type: "danger" });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (!otp || !newPassword || !confirmPassword)
      return setMessage({ text: "Please fill all fields.", type: "danger" });
    if (newPassword !== confirmPassword)
      return setMessage({ text: "Passwords do not match.", type: "danger" });
    if (newPassword.length < 6)
      return setMessage({ text: "Password must be at least 6 characters.", type: "danger" });

    setLoading(true);
    setMessage({ text: "", type: "" });
    try {
      await axios.post("http://localhost:5000/auth/forgot-password/reset", {
        email, otp, newPassword, role
      });
      setMessage({ text: "✅ Password reset successfully! You can now log in with your new password.", type: "success" });
      setStep(3);
    } catch (err) {
      setMessage({ text: err.response?.data?.message || "Failed to reset password.", type: "danger" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`auth-page ${config.theme}`}>
      <div style={{ width: "100%", maxWidth: "480px" }}>
        <Link to={backLink} className="back-link">← Back to Login</Link>
        <div className="auth-card">
          <div className="auth-header">
            <span className="role-badge">{config.label}</span>
            <h2>Reset Password</h2>
            <p>
              {step === 1 && "Enter your registered email to receive an OTP."}
              {step === 2 && "Enter the OTP and set a new password."}
              {step === 3 && "Your password has been reset."}
            </p>
          </div>

          {message.text && (
            <div className={`alert alert-${message.type} py-2`} style={{ fontSize: "0.875rem" }}>
              {message.text}
            </div>
          )}

          {/* Step 1: Email */}
          {step === 1 && (
            <form onSubmit={handleSendOtp}>
              <div className="mb-3">
                <label className="form-label">Registered Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="auth-btn" disabled={loading}>
                {loading ? "Sending OTP..." : "Send OTP"}
              </button>
            </form>
          )}

          {/* Step 2: OTP + New Password */}
          {step === 2 && (
            <form onSubmit={handleReset}>
              <div className="mb-3">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="mb-3">
                <label className="form-label">Enter OTP</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label">New Password</label>
                <div className="password-wrapper">
                  <input
                    type={showNew ? "text" : "password"}
                    className="form-control"
                    placeholder="Enter new password (min 6 chars)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                  <button type="button" className="password-toggle-btn" onClick={() => setShowNew(!showNew)}>
                    {showNew ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>
              <div className="mb-4">
                <label className="form-label">Confirm New Password</label>
                <div className="password-wrapper">
                  <input
                    type={showConfirm ? "text" : "password"}
                    className="form-control"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                  <button type="button" className="password-toggle-btn" onClick={() => setShowConfirm(!showConfirm)}>
                    {showConfirm ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>
              <button type="submit" className="auth-btn" disabled={loading}>
                {loading ? "Resetting Password..." : "Reset Password"}
              </button>
              <div className="text-center mt-3">
                {resendTimer > 0 ? (
                  <p className="text-muted" style={{ fontSize: "0.85rem" }}>
                    Resend OTP in <strong>{resendTimer}s</strong>
                  </p>
                ) : (
                  <button
                    type="button"
                    className="btn btn-link p-0 text-decoration-none fw-semibold"
                    style={{ fontSize: "0.85rem" }}
                    onClick={handleSendOtp}
                    disabled={loading}
                  >
                    Didn't receive the OTP? Resend
                  </button>
                )}
              </div>
            </form>
          )}

          {/* Step 3: Success */}
          {step === 3 && (
            <div className="text-center">
              <div style={{ fontSize: "3rem", marginBottom: "16px" }}>🔒</div>
              <p className="mb-4 text-muted" style={{ fontSize: "0.9rem" }}>
                Your password has been successfully updated. Please log in with your new credentials.
              </p>
              <Link to={backLink} className="auth-btn" style={{ display: "block", textDecoration: "none", textAlign: "center" }}>
                Go to Login
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
