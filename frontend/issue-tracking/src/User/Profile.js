import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { FaEye, FaEyeSlash } from "react-icons/fa";

const UserProfile = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    user_id: "",
    name: "",
    email: "",
    building: "",
    wing: "",
    houseNo: "",
    contactNumber: "",
    secretaryId: "",
    secretaryName: "",
    residency_type: "",
    password: "",
    otp: ""
  });
  const [originalProfile, setOriginalProfile] = useState({});
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [secretaries, setSecretaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  // Fetch user profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get("http://localhost:5000/user/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = res.data;

        const mappedProfile = {
          user_id: data.user_id || "",
          name: data.uname || "",
          email: data.uemail || "",
          building: data.building_name || "",
          wing: data.wing || "",
          houseNo: data.house_no || "",
          contactNumber: data.contact_number || "",
          secretaryId: data.secretary_id || "",
          secretaryName: data.secretary_name || "",
          residency_type: data.residency_type || "Owned",
          password: "",
          otp: ""
        };

        setProfile(mappedProfile);
        setOriginalProfile(mappedProfile);

        if (data.building_name) {
          fetchSecretaries(data.building_name, data.secretary_id);
        }
      } catch (err) {
        console.error("Error fetching profile:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // Fetch secretaries for the building
  const fetchSecretaries = async (buildingName, selectedSecretaryId = "") => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `http://localhost:5000/public/secretaries/building?name=${buildingName}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSecretaries(res.data || []);

      if (selectedSecretaryId) {
        setProfile((prev) => ({ ...prev, secretaryId: selectedSecretaryId }));
      } else {
        setProfile((prev) => ({ ...prev, secretaryId: "" }));
      }
    } catch (err) {
      console.error("Error fetching secretaries:", err);
      setSecretaries([]);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProfile({ ...profile, [name]: value });

    if (name === "building") {
      fetchSecretaries(value);
    }
  };

  const isEmailChanged = profile.email !== originalProfile.email;

  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setInterval(() => setResendTimer((prev) => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  const handleSendOTP = async () => {
    if (!profile.email) return alert("Please enter an email first.");
    if (resendTimer > 0) return;
    
    setSendingOtp(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post("http://localhost:5000/auth/send-update-otp", { email: profile.email }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOtpSent(true);
      setResendTimer(60); // 60 seconds cooldown
      alert("✅ OTP sent to your new email address.");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to send OTP.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (profile.password && profile.password !== passwordConfirm) {
      alert("Passwords do not match!");
      return;
    }

    if (isEmailChanged && !profile.otp) {
      alert("Please enter the OTP sent to your new email.");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await axios.put(
        "http://localhost:5000/user/profile",
        {
          uname: profile.name,
          uemail: profile.email,
          building_name: profile.building,
          wing: profile.wing,
          house_no: profile.houseNo,
          contact_number: profile.contactNumber,
          secretary_id: profile.secretaryId,
          residency_type: profile.residency_type,
          upassword: profile.password || undefined,
          otp: profile.otp,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMessage("Profile updated successfully!");
      const mappedProfile = { ...profile, password: "", otp: "" };
      setProfile(mappedProfile);
      setOriginalProfile({ ...mappedProfile });
      setPasswordConfirm("");
      setOtpSent(false);

      // Redirect after 1.5s
      setTimeout(() => {
        navigate("/user");
      }, 1500);
    } catch (err) {
      alert(err.response?.data?.message || "Update failed!");
    }
  };

  const handleCancel = () => {
    setProfile({ ...originalProfile, password: "", otp: "" });
    setPasswordConfirm("");
    setMessage("");
    setOtpSent(false);
    navigate("/user");
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="container mt-5 mb-5">
      <div className="card shadow-lg p-4">
        <h2 className="text-center mb-4">User Profile</h2>

        {message && <div className="alert alert-success">{message}</div>}

        <form onSubmit={handleSubmit}>
          <div className="row">
            {/* Left Column */}
            <div className="col-md-6">
              <div className="mb-3">
                <label>Name</label>
                <input
                  type="text"
                  name="name"
                  className="form-control"
                  value={profile.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-3">
                <label>Building</label>
                <input
                  type="text"
                  name="building"
                  className="form-control"
                  value={profile.building}
                  onChange={handleChange}
                  required
                />
              </div>

              {secretaries.length > 0 && (
                <div className="mb-3">
                  <label>Secretary</label>
                  <select
                    name="secretaryId"
                    className="form-control"
                    value={profile.secretaryId}
                    onChange={handleChange}
                  >
                    <option value="">-- Select Secretary --</option>
                    {secretaries.map((sec) => (
                      <option key={sec.secretary_id} value={sec.secretary_id}>
                        {sec.sname}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="mb-3">
                <label>House No</label>
                <input
                  type="text"
                  name="houseNo"
                  className="form-control"
                  value={profile.houseNo}
                  onChange={handleChange}
                />
              </div>

              <div className="mb-3">
                <label>New Password</label>
                <div className="input-group">
                  <input
                    type={showPass ? "text" : "password"}
                    name="password"
                    className="form-control"
                    value={profile.password}
                    onChange={handleChange}
                    placeholder="Leave blank to keep current password"
                  />
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowPass(v => !v)} tabIndex={-1}>
                    {showPass ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                  </button>
                </div>
              </div>

              <div className="mb-3">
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
            </div>

            {/* Right Column */}
            <div className="col-md-6">
              <div className="mb-3">
                <label>Email</label>
                <div className="input-group">
                  <input
                    type="email"
                    name="email"
                    className="form-control"
                    value={profile.email}
                    onChange={handleChange}
                    required
                  />
                  {isEmailChanged && (
                    <button 
                      type="button" 
                      className="btn btn-outline-primary" 
                      onClick={handleSendOTP} 
                      disabled={sendingOtp || resendTimer > 0}
                    >
                      {sendingOtp ? "Sending..." : (resendTimer > 0 ? `Resend in ${resendTimer}s` : (otpSent ? "Resend OTP" : "Send OTP"))}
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
                  name="contactNumber"
                  className="form-control"
                  value={profile.contactNumber}
                  onChange={handleChange}
                  placeholder="10-digit number"
                />
              </div>

              <div className="mb-3">
                <label>Wing</label>
                <input
                  type="text"
                  name="wing"
                  className="form-control"
                  value={profile.wing}
                  onChange={handleChange}
                />
              </div>

              <div className="mb-3 mt-4">
                <label className="fw-bold">Residency Type</label>
                <input
                  type="text"
                  className="form-control bg-light"
                  value={profile.residency_type}
                  readOnly
                  style={{ cursor: "not-allowed" }}
                />
                <small className="text-muted">
                  * Locked. Please contact the Secretary to update residency status.
                </small>
              </div>
            </div>
          </div>

          <div className="d-flex gap-2 justify-content-start mt-4">
            <button type="submit" className="btn btn-primary px-4 fw-bold">
              Update Profile
            </button>
            <button
              type="button"
              className="btn btn-secondary px-4"
              onClick={handleCancel}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserProfile;