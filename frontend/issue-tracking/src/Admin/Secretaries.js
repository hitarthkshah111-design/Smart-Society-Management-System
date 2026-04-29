import React, { useEffect, useState } from "react";
import axios from "axios";
import { FaEdit, FaTrash } from "react-icons/fa";

const AdminSecretaries = () => {
  const [secretaries, setSecretaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterBuilding, setFilterBuilding] = useState("");
  const [filterWing, setFilterWing] = useState("");
  const secretariesPerPage = 10;

  useEffect(() => {
    fetchSecretaries();
  }, []);

  const fetchSecretaries = async () => {
    setLoading(true);
    setError(null);

    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return setError("No authentication token found. Please login.");
    }

    try {
      const res = await axios.get("http://localhost:5000/secretaries", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSecretaries(
        Array.isArray(res.data) ? res.data : res.data.secretaries || []
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to fetch secretaries. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this secretary?")) return;

    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:5000/secretaries/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSecretaries(
        secretaries.filter((sec) => sec.secretary_id !== id && sec.id !== id)
      );
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete secretary");
    }
  };

  const handleEdit = (id) => {
    window.location.href = `/admin/secretaries/edit/${id}`;
  };

  const handleAdd = () => {
    window.location.href = "/admin/secretaries/add";
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setFilterBuilding("");
    setFilterWing("");
    setCurrentPage(1);
  };

  // Filtering
  const filteredSecretaries = secretaries.filter(sec => {
    const matchesSearch = 
      (sec.name || sec.uname || sec.sname || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (sec.email || sec.uemail || sec.semail || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesBuilding = filterBuilding ? sec.building_name === filterBuilding : true;
    const matchesWing = filterWing ? sec.wing === filterWing : true;
    return matchesSearch && matchesBuilding && matchesWing;
  });

  // Pagination
  const indexOfLastSecretary = currentPage * secretariesPerPage;
  const indexOfFirstSecretary = indexOfLastSecretary - secretariesPerPage;
  const currentSecretaries = filteredSecretaries.slice(
    indexOfFirstSecretary,
    indexOfLastSecretary
  );
  const totalPages = Math.ceil(filteredSecretaries.length / secretariesPerPage);

  if (loading) return <div className="text-center mt-4">Loading secretaries...</div>;
  if (error) return <div className="text-danger text-center mt-4">{error}</div>;

  return (
    <div className="container mt-4">
      <div className="card shadow-sm mb-4">
        <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
          <h2 className="mb-0 h4">🏘️ Secretary Management</h2>
          <button className="btn btn-success fw-bold" onClick={handleAdd}>
            + Add Secretary
          </button>
        </div>
        <div className="card-body">
          {/* Filters */}
          <div className="row g-2 mb-3">
            <div className="col-md-4">
              <input 
                className="form-control" 
                placeholder="🔍 Search name or email..." 
                value={searchQuery}
                onChange={e => {setSearchQuery(e.target.value); setCurrentPage(1);}}
              />
            </div>
            <div className="col-md-3">
              <select 
                className="form-select" 
                value={filterBuilding}
                onChange={e => {setFilterBuilding(e.target.value); setCurrentPage(1);}}
              >
                <option value="">All Buildings</option>
                {[...new Set(secretaries.map(s => s.building_name).filter(Boolean))].map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <select 
                className="form-select" 
                value={filterWing}
                onChange={e => {setFilterWing(e.target.value); setCurrentPage(1);}}
              >
                <option value="">All Wings</option>
                {[...new Set(secretaries.map(s => s.wing).filter(Boolean))].map(w => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2 d-grid">
              <button className="btn btn-outline-secondary fw-bold" onClick={handleClearFilters}>
                🧹 Clear
              </button>
            </div>
          </div>

          {filteredSecretaries.length === 0 ? (
            <p className="text-center text-muted py-4">No secretaries found.</p>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-hover table-bordered align-middle">
                  <thead className="table-dark">
                    <tr>
                      <th className="text-center" style={{ width: "80px" }}>Sr. No</th>
                      <th>Full Name</th>
                      <th>Email Address</th>
                      <th>Building</th>
                      <th className="text-center">Wing</th>
                      <th className="text-center">House No</th>
                      <th>Contact No</th>
                      <th className="text-center" style={{ width: "120px" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentSecretaries.map((sec, index) => (
                      <tr key={sec.id || sec.secretary_id}>
                        <td className="text-center fw-bold text-muted">
                          {indexOfFirstSecretary + index + 1}
                        </td>
                        <td>{sec.sname}</td>
                        <td>{sec.semail}</td>
                        <td>
                          <span className="badge bg-info text-dark">
                            {sec.building_name || "N/A"}
                          </span>
                        </td>
                        <td className="text-center">
                          <span className="badge bg-secondary">
                            {sec.wing || "N/A"}
                          </span>
                        </td>
                        <td className="text-center">{sec.house_no || "-"}</td>
                        <td>{sec.contact_number || "-"}</td>
                        <td className="text-center">
                          <div className="d-flex justify-content-center gap-2">
                            <button 
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => handleEdit(sec.id || sec.secretary_id)}
                              title="Edit Secretary"
                            >
                              <FaEdit />
                            </button>
                            <button 
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(sec.id || sec.secretary_id)}
                              title="Delete Secretary"
                            >
                              <FaTrash />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="d-flex justify-content-center mt-4">
                  <nav>
                    <ul className="pagination pagination-sm mb-0">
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
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSecretaries;