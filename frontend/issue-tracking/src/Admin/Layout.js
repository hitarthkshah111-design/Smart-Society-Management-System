import React, { useEffect, useState } from "react";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import {
  FaTachometerAlt,
  FaUsers,
  FaBug,
  FaComments,
  FaFileAlt,
  FaBell,
  FaUserCircle,
  FaSignOutAlt,
  FaCalendarAlt,
  FaMoneyBillWave,
} from "react-icons/fa";
import axios from "axios";
import "bootstrap/dist/css/bootstrap.min.css";

const AdminLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState({ name: "Admin" });
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (storedUser) {
      setUser({
        name: storedUser.name || "Admin",
        email: storedUser.email || "admin",
        building_name: storedUser.building_name || "Jolly Residency",
      });
    }
    fetchUnreadCount();
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        "http://localhost:5000/notifications/unread/count",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setUnreadCount(res.data.unreadCount);
    } catch (err) {
      console.error("Error fetching unread count:", err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path;

  const links = [
    { path: "/admin", label: "Dashboard", icon: <FaTachometerAlt /> },
    { path: "/admin/profile", label: "Profile", icon: <FaUserCircle /> },
    { path: "/admin/users", label: "Users", icon: <FaUsers /> },
    { path: "/admin/secretaries", label: "Secretaries", icon: <FaUserCircle /> },
    { path: "/admin/issues", label: "Issues", icon: <FaBug /> },
    { path: "/admin/issue-log", label: "Issue Log", icon: <FaFileAlt /> },
    { path: "/admin/events", label: "Events", icon: <FaCalendarAlt /> },
    { path: "/admin/maintenance", label: "Maintenance", icon: <FaMoneyBillWave /> },
    { path: "/admin/feedback", label: "Feedback", icon: <FaComments /> },
    { path: "/admin/notifications", label: "Notifications", icon: <FaBell /> },
    { path: "/admin/reports", label: "Reports", icon: <FaFileAlt /> },
    { path: "/admin/rules", label: "Rules & Regulations", icon: <FaFileAlt /> },
  ];

  return (
    <div className="d-flex vh-100">
      {/* Sidebar */}
      <aside
        className="bg-dark text-white d-flex flex-column p-0 shadow-lg"
        style={{
          width: "230px",
          position: "fixed",
          height: "100%",
          left: 0,
          top: 0,
          zIndex: 10,
        }}
      >
        {/* Sidebar Header with background image */}
        <div
          className="text-center p-4 border-bottom d-flex flex-column justify-content-center"
          style={{
            backgroundImage:
              "url('/background image.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            height: "160px",
            position: "relative",
            color: "white",
          }}
        >
          {/* Dark overlay for readability */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.55)",
              zIndex: 1,
            }}
          ></div>

          {/* Admin Name */}
          <div style={{ position: "relative", zIndex: 2 }}>
            <h5 className="fw-bold mb-0 text-white">{user.building_name || "Jolly Residency"}</h5>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="nav flex-column flex-nowrap mt-3 flex-grow-1 overflow-auto" style={{ paddingBottom: '20px' }}>
          {links.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link d-flex align-items-center py-3 px-4 transition-all ${isActive(item.path)
                  ? "bg-gradient text-white shadow-sm rounded-start"
                  : "text-light"
                }`}
              style={{
                textDecoration: "none",
                background:
                  isActive(item.path) &&
                  "linear-gradient(90deg, #4e54c8, #8f94fb)",
                fontWeight: isActive(item.path) ? "600" : "400",
                transition: "all 0.2s ease",
              }}
            >
              <span className="me-2">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div
        className="flex-grow-1 d-flex flex-column"
        style={{ marginLeft: "230px" }}
      >
        {/* Top Bar */}
        <header
          className="d-flex justify-content-between align-items-center px-4 py-2 shadow-sm sticky-top"
          style={{
            background:
              "linear-gradient(90deg, #667eea 0%, #764ba2 50%, #6B8DD6 100%)",
            color: "#fff",
            zIndex: 5,
          }}
        >
          {/* Left - Admin Panel Title */}
          <h5 className="fw-bold mb-0">🧑‍💼 Admin </h5>

          {/* Right - Notifications + User + Logout */}
          <div className="d-flex align-items-center">
            {/* User Info (Email) */}
            <div className="me-4 text-white fw-semibold" style={{ fontSize: "0.95rem" }}>
              {user.email}
            </div>

            {/* Logout */}
            <button
              className="btn btn-sm d-flex align-items-center shadow-sm px-3"
              onClick={handleLogout}
              style={{ 
                borderRadius: "20px", 
                backgroundColor: "rgba(255,255,255,0.2)",
                border: "1px solid rgba(255,255,255,0.4)",
                color: "#fff",
                transition: "all 0.3s ease",
                fontWeight: "600"
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.backgroundColor = "#fff";
                e.currentTarget.style.color = "#764ba2";
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.2)";
                e.currentTarget.style.color = "#fff";
              }}
            >
              <FaSignOutAlt className="me-2" /> Logout
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main
          className="flex-grow-1 bg-light p-4 overflow-auto"
          style={{
            minHeight: "calc(100vh - 56px)",
            backgroundColor: "#f8f9fa",
          }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;