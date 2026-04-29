import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { FaEdit, FaTrash } from "react-icons/fa";
import "./AdminTable.css"; // We'll use this for extra styling

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterWing, setFilterWing] = useState("");
  const [filterResidency, setFilterResidency] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 10;
  const navigate = useNavigate();

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:5000/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const fetchedUsers = Array.isArray(res.data)
        ? res.data
        : res.data.users || [];
      setUsers(fetchedUsers);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDelete = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:5000/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("User deleted successfully!");
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete user");
    }
  };

  const handleClearFilters = () => {
    setSearchTerm("");
    setFilterWing("");
    setFilterResidency("");
    setCurrentPage(1);
  };

  // Pagination logic
  const filteredUsers = users.filter(u => 
    ((u.name || u.uname || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (u.email || u.uemail || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (u.building_name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (u.wing || "").toLowerCase().includes(searchTerm.toLowerCase())) &&
    (filterWing ? u.wing === filterWing : true) &&
    (filterResidency ? u.residency_type === filterResidency : true)
  );

  const indexOfLastUser = currentPage * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser);
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);

  if (loading) return <div className="text-center mt-4">Loading users...</div>;
  if (error) return <div className="text-danger text-center mt-4">{error}</div>;

  return (
    <div className="container mt-4">
      <ToastContainer position="top-right" autoClose={2000} hideProgressBar />
      
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>👥 Users Management</h2>
        <button className="btn btn-success" onClick={() => navigate("/admin/users/add")}>
          + Add New User
        </button>
      </div>

      <div className="card mb-3 shadow-sm">
        <div className="card-body">
          <div className="row g-2">
            <div className="col-md-4">
              <select className="form-select" value={filterWing} onChange={(e) => {setFilterWing(e.target.value); setCurrentPage(1);}}>
                <option value="">All Wings</option>
                {Array.from(new Set(users.map(u => u.wing).filter(Boolean))).map(w => (
                  <option key={w} value={w}>Wing {w}</option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <select className="form-select" value={filterResidency} onChange={(e) => {setFilterResidency(e.target.value); setCurrentPage(1);}}>
                <option value="">All Residencies</option>
                <option value="Owned">Owned</option>
                <option value="Rented">Rented</option>
              </select>
            </div>
            <div className="col-md-3">
              <input 
                className="form-control" 
                placeholder="🔍 Search name, email, wing..." 
                value={searchTerm} 
                onChange={(e) => {setSearchTerm(e.target.value); setCurrentPage(1);}} 
              />
            </div>
            <div className="col-md-1 d-grid">
              <button className="btn btn-outline-secondary" onClick={handleClearFilters} title="Clear Filters">
                🧹
              </button>
            </div>
          </div>
        </div>
      </div>

      {users.length === 0 ? (
        <p className="text-center">No users found.</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover table-bordered">
            <thead className="table-dark">
              <tr>
                <th>Sr. No</th>
                <th>Name</th>
                <th>Email</th>
                <th>Building</th>
                <th>Wing</th>
                <th>House No</th>
                <th>Contact No</th>
                <th>Residency</th>
                <th>Actions</th>
              </tr>
            </thead>
  <tbody>
    {currentUsers.map((user, index) => (
      <tr key={user.id || user.user_id}>
        <td>{indexOfFirstUser + index + 1}</td>
        <td>{user.name || user.uname || "-"}</td>    
        <td>{user.email || user.uemail || "-"}</td>
        <td>{user.building_name || "-"}</td>
        <td>{user.wing || "-"}</td>
        <td>{user.house_no || "-"}</td>
        <td>{user.contact_number || "-"}</td>
        <td>
          {user.residency_type ? <span className={`badge ${user.residency_type === 'Owned' ? 'bg-success' : 'bg-warning text-dark'}`}>{user.residency_type}</span> : "-"}
        </td>
        <td>
          <div className="d-flex justify-content-start align-items-center">
            <FaEdit
              className="text-warning me-3"
              style={{ cursor: "pointer", fontSize: "1.2rem" }}
              onClick={() =>
                navigate(`/admin/users/edit/${user.user_id || user.id}`)
              }
              title="Edit"
            />
            <FaTrash
              className="text-danger"
              style={{ cursor: "pointer", fontSize: "1.2rem" }}
              onClick={() => handleDelete(user.user_id || user.id)}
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
                    className={`page-item ${currentPage === i + 1 ? "active" : ""}`}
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
      )}
    </div>
  );
};

export default AdminUsers;