import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { FaEye, FaEyeSlash } from "react-icons/fa";

const SecretaryProfile = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    sname: "",
    semail: "",
    building_name: "",
    wing: "",
    house_no: "",
    contact_number: "",
    spassword: "",
    otp: ""
  });
  const [originalProfile, setOriginalProfile] = useState({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  // Fetch profile from backend
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get("http://localhost:5000/secretary/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const mappedProfile = {
          sname: res.data.sname || "",
          semail: res.data.semail || "",
          building_name: res.data.building_name || "",
          wing: res.data.wing || "",
          house_no: res.data.house_no || "",
          contact_number: res.data.contact_number || "",
          spassword: "",
          otp: ""
        };
        setProfile(mappedProfile);
        setOriginalProfile(mappedProfile);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProfile({ ...profile, [name]: value });
  };

  const isEmailChanged = profile.semail !== originalProfile.semail;

  const handleSendOTP = async () => {
    if (!profile.semail) return alert("Please enter an email first.");
    setSendingOtp(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post("http://localhost:5000/auth/send-update-otp", { email: profile.semail }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOtpSent(true);
      alert("✅ OTP sent to your new email address.");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to send OTP.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (profile.spassword && profile.spassword !== passwordConfirm) {
      alert("Passwords do not match");
      return;
    }
    if (isEmailChanged && !profile.otp) {
      alert("Please enter the OTP sent to your new email.");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await axios.put(
        "http://localhost:5000/secretary/profile",
        { ...profile, spassword: profile.spassword || undefined },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMessage("Profile updated successfully");
      const mappedProfile = { ...profile, spassword: "", otp: "" };
      setProfile(mappedProfile);
      setOriginalProfile({ ...mappedProfile });
      setPasswordConfirm("");
      setOtpSent(false);
      setTimeout(() => navigate("/secretary"), 1500); // redirect to dashboard
    } catch (err) {
      alert(err.response?.data?.message || "Update failed");
    }
  };

  const handleCancel = () => {
    setProfile({ ...originalProfile, spassword: "", otp: "" });
    setPasswordConfirm("");
    setMessage("");
    setOtpSent(false);
    navigate("/secretary"); // redirect to dashboard
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="container mt-5">
      <div className="card shadow-lg p-4">
        <h2 className="text-center mb-4">Secretary Profile</h2>
        {message && <div className="alert alert-success">{message}</div>}
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label>Name</label>
            <input
              type="text"
              name="sname"
              className="form-control"
              value={profile.sname}
              onChange={handleChange}
              required
            />
          </div>
          <div className="mb-3">
            <label>Email</label>
            <div className="input-group">
              <input
                type="email"
                name="semail"
                className="form-control"
                value={profile.semail}
                onChange={handleChange}
                required
              />
              {isEmailChanged && (
                <button type="button" className="btn btn-outline-primary" onClick={handleSendOTP} disabled={sendingOtp}>
                  {sendingOtp ? "Sending..." : (otpSent ? "Resend OTP" : "Send OTP")}
                </button>
              )}
            </div>
            {isEmailChanged && <small className="text-danger">* OTP Verification Required</small>}
          </div>
          {isEmailChanged && otpSent && (
            <div className="mb-3">
              <label className="text-primary fw-bold">Enter OTP *</label>
              <input
                type="text"
                name="otp"
                className="form-control border-primary"
                value={profile.otp}
                onChange={handleChange}
                required
                placeholder="6-digit OTP"
                maxLength={6}
              />
            </div>
          )}
          <div className="mb-3">
            <label>Contact Number</label>
            <input
              type="text"
              name="contact_number"
              className="form-control"
              value={profile.contact_number}
              onChange={handleChange}
              placeholder="10-digit number"
            />
          </div>
          <div className="mb-3">
            <label>Building Name</label>
            <input
              type="text"
              name="building_name"
              className="form-control"
              value={profile.building_name}
              onChange={handleChange}
              required
            />
          </div>
          <div className="row mb-3">
            <div className="col-md-6">
              <label>Wing</label>
              <input
                type="text"
                name="wing"
                className="form-control"
                value={profile.wing}
                onChange={handleChange}
                required
              />
            </div>
            <div className="col-md-6">
              <label>House No</label>
              <input
                type="text"
                name="house_no"
                className="form-control"
                value={profile.house_no}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          <div className="mb-3">
            <label>New Password</label>
            <div className="input-group">
              <input
                type={showPass ? "text" : "password"}
                name="spassword"
                className="form-control"
                value={profile.spassword}
                onChange={handleChange}
                placeholder="Leave blank to keep current password"
              />
              <button type="button" className="btn btn-outline-secondary" onClick={() => setShowPass(v => !v)} tabIndex={-1}>
                {showPass ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
              </button>
            </div>
          </div>
          <div className="mb-4">
            <label>Confirm Password</label>
            <div className="input-group">
              <input
                type={showConfirmPass ? "text" : "password"}
                className="form-control"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                placeholder="Confirm new password"
              />
              <button type="button" className="btn btn-outline-secondary" onClick={() => setShowConfirmPass(v => !v)} tabIndex={-1}>
                {showConfirmPass ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
              </button>
            </div>
          </div>
          <div className="d-flex gap-2 justify-content-start">
            <button type="submit" className="btn btn-primary px-4 fw-bold">
              Update Profile
            </button>
            <button type="button" className="btn btn-secondary px-4" onClick={handleCancel}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SecretaryProfile;