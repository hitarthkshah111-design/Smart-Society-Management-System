import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { FaEdit, FaTrash } from "react-icons/fa";
import "./SecretaryTable.css"; // Custom CSS for secretary table

const SecretaryUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterResidency, setFilterResidency] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 10;
  const navigate = useNavigate();

  const fetchUsers = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("You are not logged in. Please login first.");
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      const res = await axios.get("http://localhost:5000/secretary/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(res.data.users || []);
    } catch (err) {
      console.error("Error fetching users:", err);
      toast.error(err.response?.data?.message || "Error fetching users");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleDelete = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;

    const token = localStorage.getItem("token");
    try {
      await axios.delete(`http://localhost:5000/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("User deleted successfully");
      fetchUsers();
    } catch (err) {
      console.error("Delete error:", err);
      toast.error(err.response?.data?.message || "Failed to delete user");
    }
  };

  // Pagination
  const filteredUsers = users.filter(u => 
    ((u.uname || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (u.uemail || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (u.wing || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (u.house_no || "").toLowerCase().includes(searchTerm.toLowerCase())) &&
    (filterResidency ? u.residency_type === filterResidency : true)
  );

  const indexOfLastUser = currentPage * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser);
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);

  return (
    <div className="container mt-4">
      <ToastContainer position="top-right" autoClose={2000} hideProgressBar />
      
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>👥 Users in Your Building</h2>
        <button className="btn btn-success" onClick={() => navigate("/secretary/users/add")}>
          + Add User
        </button>
      </div>

      {loading ? (
        <p className="text-center">Loading users...</p>
      ) : users.length === 0 ? (
        <p className="text-center">No users found in your building.</p>
      ) : (
        <>
          <div className="card mb-3 shadow-sm">
            <div className="card-body">
              <div className="row g-2">
                <div className="col-md-6">
                  <select className="form-select" value={filterResidency} onChange={(e) => {setFilterResidency(e.target.value); setCurrentPage(1);}}>
                    <option value="">All Residencies</option>
                    <option value="Owned">Owned</option>
                    <option value="Rented">Rented</option>
                  </select>
                </div>
                <div className="col-md-5">
                  <input 
                    className="form-control" 
                    placeholder="🔍 Search name, email, house..." 
                    value={searchTerm} 
                    onChange={(e) => {setSearchTerm(e.target.value); setCurrentPage(1);}} 
                  />
                </div>
                <div className="col-md-1 d-grid">
                  <button className="btn btn-outline-secondary fw-bold" onClick={() => {setSearchTerm(""); setFilterResidency(""); setCurrentPage(1);}} title="Clear Filters">
                    🧹
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover table-bordered">
              <thead className="table-dark">
                <tr>
                  <th>Sr. No</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Wing</th>
                  <th>House No</th>
                  <th>Contact No</th>
                  <th>Residency</th>
                  <th>Actions</th>
                </tr>
              </thead>
            <tbody>
              {currentUsers.map((user, index) => (
                <tr key={user.user_id}>
                  <td>{indexOfFirstUser + index + 1}</td>
                  <td>{user.uname || "-"}</td>
                  <td>{user.uemail || "-"}</td>
                  <td>{user.wing || "-"}</td>
                  <td>{user.house_no || "-"}</td>
                  <td>{user.contact_number || "-"}</td>
                  <td>
                    {user.residency_type ? <span className={`badge ${user.residency_type === 'Owned' ? 'bg-success' : 'bg-warning text-dark'}`}>{user.residency_type}</span> : "-"}
                  </td>
                  <td>
                    <div className="d-flex align-items-center">
                      <FaEdit
                        className="text-warning me-3"
                        style={{ cursor: "pointer", fontSize: "1.2rem" }}
                        onClick={() =>
                          navigate(`/secretary/users/edit/${user.user_id}`)
                        }
                        title="Edit"
                      />
                      <FaTrash
                        className="text-danger"
                        style={{ cursor: "pointer", fontSize: "1.2rem" }}
                        onClick={() => handleDelete(user.user_id)}
                        title="Delete"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav className="mt-3">
              <ul className="pagination justify-content-center pagination-sm mb-0">
                {[...Array(totalPages)].map((_, i) => (
                  <li
                    key={i}
                    className={`page-item ${
                      currentPage === i + 1 ? "active" : ""
                    }`}
                  >
                    <button
                      className="page-link"
                      onClick={() => setCurrentPage(i + 1)}
                    >
                      {i + 1}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
        </>
      )}
    </div>
  );
};

export default SecretaryUsers;