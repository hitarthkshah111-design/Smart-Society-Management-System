import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const allMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const SecretaryMaintenance = () => {
  const [records, setRecords] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sendingReminders, setSendingReminders] = useState(false);
  const navigate = useNavigate();
  const [dbError, setDbError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ user_id: "", month: "", amount: "", status: "Pending" });
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filterYear, setFilterYear] = useState(new Date().getFullYear().toString());
  const [filterFromMonth, setFilterFromMonth] = useState("");
  const [filterToMonth, setFilterToMonth] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 10;

  const token = localStorage.getItem("token");
  const config = { headers: { Authorization: `Bearer ${token}` } };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [recRes, userRes] = await Promise.all([
        axios.get("http://localhost:5000/maintenance", config),
        axios.get("http://localhost:5000/users", config)
      ]);
      setRecords(recRes.data);
      setUsers(userRes.data);
      setDbError(null);
    } catch (err) {
      if (err.response?.status === 500) {
        setDbError("⚠️ Maintenance table not found. Please run upgrade_schema.sql in phpMyAdmin first.");
      } else {
        setDbError(err.response?.data?.message || "Failed to load records.");
      }
    } finally { setLoading(false); }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Scroll the main content area to top (sidebar layout uses overflow:auto on <main>)
  const scrollToTop = () => {
    setTimeout(() => {
      const mainEl = document.querySelector('main') || document.documentElement;
      mainEl.scrollTo({ top: 0, behavior: 'smooth' });
    }, 50);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await axios.put(`http://localhost:5000/maintenance/${editId}`, form, config);
        setMessage("✅ Record updated!");
      } else {
        await axios.post("http://localhost:5000/maintenance", form, config);
        setMessage("✅ Maintenance record added!");
      }
      setForm({ user_id: "", month: "", amount: "", status: "Pending" });
      setShowForm(false); setEditId(null); fetchData();
      scrollToTop();
    } catch (err) { setMessage(`❌ ${err.response?.data?.message || "Error"}`); }
  };

  const handleSendReminders = async () => {
    if (!window.confirm("Send email reminders to building residents with 'Pending' maintenance for the previous month?")) return;

    setSendingReminders(true);
    try {
      const response = await fetch("http://localhost:5000/maintenance/send-reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      alert(data.message);
    } catch (err) {
      alert("Failed to send reminders.");
    } finally {
      setSendingReminders(false);
    }
  };

  const handleUserChange = (uId) => {
    const selectedUser = users.find(u => String(u.user_id) === String(uId));
    if (selectedUser) {
      const price = selectedUser.residency_type === "Rented" ? 2500 : 2000;
      setForm(prev => ({ ...prev, user_id: uId, amount: price }));
    } else {
      setForm(prev => ({ ...prev, user_id: uId, amount: "" }));
    }
  };

  const handleEdit = (rec) => {
    setForm({ user_id: rec.user_id, month: rec.month, amount: rec.amount, status: rec.status });
    setEditId(rec.maintenance_id); setShowForm(true);
    scrollToTop();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this record?")) return;
    try { await axios.delete(`http://localhost:5000/maintenance/${id}`, config); fetchData(); }
    catch (err) { alert("Failed to delete."); }
  };

  const handleClearFilters = () => {
    setFilterYear(new Date().getFullYear().toString());
    setFilterFromMonth("");
    setFilterToMonth("");
    setFilterStatus("");
    setSearch("");
    setCurrentPage(1);
  };

  // Compute effective display status
  const getEffectiveStatus = (rec) => {
    const [mName, mYear] = (rec.month || "").split(" ");
    const mIdx = allMonths.indexOf(mName);
    const yInt = parseInt(mYear);
    const now = new Date();
    const isFuture = (yInt > now.getFullYear()) || (yInt === now.getFullYear() && mIdx > now.getMonth());
    if (rec.status === "Paid" && isFuture) return "Advance Paid";
    if (rec.status === "Pending" && isFuture) return "Upcoming";
    return rec.status;
  };

  const filtered = (() => {
    let baseRecords = [];

    if (filterYear) {
      // Show all records for this year + virtual records for users with none
      users.forEach(u => {
        const userRecords = records.filter(r => r.user_id === u.user_id && (r.month || "").endsWith(filterYear));
        if (userRecords.length > 0) {
          baseRecords.push(...userRecords);
        } else {
          const now = new Date();
          const mName = allMonths[now.getMonth()];
          const targetMonth = `${mName} ${filterYear}`;
          const mIdx = allMonths.indexOf(mName);
          const yInt = parseInt(filterYear);
          const isFuture = (yInt > now.getFullYear()) || (yInt === now.getFullYear() && mIdx > now.getMonth());
          baseRecords.push({
            maintenance_id: `v-${u.user_id}-none`,
            user_id: u.user_id,
            uname: u.uname,
            building_name: u.building_name,
            wing: u.wing,
            house_no: u.house_no,
            residency_type: u.residency_type,
            month: targetMonth,
            amount: u.residency_type === "Rented" ? 2500 : 2000,
            status: isFuture ? "Upcoming" : "Pending",
            isVirtual: true
          });
        }
      });
    } else {
      users.forEach(u => {
        const userRecords = records.filter(r => r.user_id === u.user_id);
        if (userRecords.length > 0) {
          baseRecords.push(...userRecords);
        } else {
          baseRecords.push({
            maintenance_id: `v-${u.user_id}-none`,
            user_id: u.user_id,
            uname: u.uname,
            building_name: u.building_name,
            wing: u.wing,
            house_no: u.house_no,
            residency_type: u.residency_type,
            month: "-",
            amount: u.residency_type === "Rented" ? 2500 : 2000,
            status: "Pending",
            isVirtual: true
          });
        }
      });
    }

    return baseRecords.filter(r => {
      const matchesSearch = (r.uname?.toLowerCase().includes(search.toLowerCase())) ||
        (r.month?.toLowerCase().includes(search.toLowerCase()));

      const [mName, mYear] = (r.month || "").split(" ");
      const mIdx = allMonths.indexOf(mName);
      const matchesYear = filterYear ? mYear === filterYear : true;

      const effectiveStatus = getEffectiveStatus(r);
      const matchesStatus = filterStatus ? effectiveStatus === filterStatus : true;

      // From/To month range filter
      const fromIdx = filterFromMonth !== "" ? allMonths.indexOf(filterFromMonth) : -1;
      const toIdx = filterToMonth !== "" ? allMonths.indexOf(filterToMonth) : 12;
      const matchesFromTo = (fromIdx === -1 || mIdx >= fromIdx) && (toIdx === 12 || mIdx <= toIdx);

      if (r.month === "-") {
        if (filterYear) return false;
        return matchesSearch && matchesStatus;
      }

      return matchesSearch && matchesYear && matchesStatus && matchesFromTo;
    });
  })();

  const totalPages = Math.ceil(filtered.length / recordsPerPage);
  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = filtered.slice(indexOfFirstRecord, indexOfLastRecord);

  // Year dropdown 2024–2036
  const uniqueYears = [];
  for (let y = 2024; y <= 2036; y++) uniqueYears.push(y.toString());

  // Month dropdown for form: all months for the selected year or current year
  const formYear = filterYear || new Date().getFullYear().toString();
  const formMonthOptions = allMonths.map(m => `${m} ${formYear}`);

  const statusBadge = (effectiveStatus) => {
    const map = {
      "Paid": "bg-success",
      "Advance Paid": "bg-primary",
      "Upcoming": "bg-info text-dark",
      "Pending": "bg-warning text-dark"
    };
    return map[effectiveStatus] || "bg-secondary";
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0 h4">💰 Maintenance Management</h2>
        <div className="d-flex gap-2">
          <button
            className={`btn ${sendingReminders ? 'btn-secondary' : 'btn-outline-danger'} fw-bold`}
            onClick={handleSendReminders}
            disabled={sendingReminders}
          >
            {sendingReminders ? 'Sending...' : '📧 Send Reminders'}
          </button>
          <button className="btn btn-primary fw-bold" onClick={() => { setShowForm(!showForm); setEditId(null); setForm({ user_id: "", month: "", amount: "", status: "Pending" }); scrollToTop(); }}>
            {showForm && !editId ? "Cancel" : "+ Add Record"}
          </button>
        </div>
      </div>

      {message && <div className={`alert ${message.startsWith("✅") ? "alert-success" : "alert-danger"}`}>{message}</div>}
      {dbError && <div className="alert alert-warning">{dbError}</div>}

      {showForm && (
        <div className="card mb-4 shadow-sm">
          <div className="card-header fw-bold">{editId ? "Edit Record" : "Add Maintenance Record"}</div>
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label">Resident *</label>
                  <select
                    className="form-select"
                    name="user_id"
                    value={form.user_id}
                    onChange={(e) => handleUserChange(e.target.value)}
                    required
                    disabled={!!editId}
                  >
                    <option value="">-- Select Resident --</option>
                    {users.map(u => <option key={u.user_id} value={u.user_id}>{u.uname} ({u.building_name}, {u.wing}-{u.house_no}) | {u.residency_type}</option>)}
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label">Month *</label>
                  <select className="form-select" name="month" value={form.month} onChange={handleChange} required>
                    <option value="">-- Select Month --</option>
                    {formMonthOptions.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div className="col-md-2">
                  <label className="form-label">Amount (₹) *</label>
                  <input type="number" className="form-control" name="amount" value={form.amount} onChange={handleChange} required min={0} />
                  <small className="text-muted">* Auto-set (Owned: ₹2000, Rented: ₹2500)</small>
                </div>
                <div className="col-md-3">
                  <label className="form-label">Status</label>
                  <select className="form-select" name="status" value={form.status} onChange={handleChange}>
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-primary mt-3">{editId ? "Update" : "Add Record"}</button>
            </form>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="card mb-3 shadow-sm">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-2">
              <select className="form-select" value={filterYear} onChange={e => { setFilterYear(e.target.value); setCurrentPage(1); }}>
                <option value="">All Years</option>
                {uniqueYears.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-bold text-muted mb-1">From Month</label>
              <select className="form-select" value={filterFromMonth} onChange={e => { setFilterFromMonth(e.target.value); setCurrentPage(1); }}>
                <option value="">Jan (Start)</option>
                {allMonths.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-bold text-muted mb-1">To Month</label>
              <select className="form-select" value={filterToMonth} onChange={e => { setFilterToMonth(e.target.value); setCurrentPage(1); }}>
                <option value="">Dec (End)</option>
                {allMonths.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <select className="form-select" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setCurrentPage(1); }}>
                <option value="">All Statuses</option>
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Advance Paid">Advance Paid</option>
              </select>
            </div>
            <div className="col-md-2">
              <input className="form-control" placeholder="🔍 Search name..." value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} />
            </div>
            <div className="col-md-2 d-grid">
              <button className="btn btn-outline-secondary fw-bold" onClick={handleClearFilters}>
                🧹 Clear
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading ? <div className="text-center mt-5">Loading...</div> : (
        <div className="table-responsive">
          <table className="table table-hover table-bordered">
            <thead className="table-dark">
              <tr><th>Resident</th><th>Flat Type</th><th>Building</th><th>Month</th><th>Amount</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {currentRecords.length === 0 ? <tr><td colSpan={7} className="text-center py-4 text-muted">No records found</td></tr> :
                currentRecords.map(r => {
                  const effectiveStatus = getEffectiveStatus(r);
                  return (
                    <tr key={r.maintenance_id} onClick={() => navigate(`user/${r.user_id}`)} style={{ cursor: 'pointer' }}>
                      <td>{r.uname}</td>
                      <td>
                        <div className="fw-bold">{r.flat_type || r.residency_type || "-"}</div>
                        <small className="text-muted">₹{r.residency_type === 'Rented' || r.flat_type === 'rented' ? '2500' : '2000'}</small>
                      </td>
                      <td>{r.building_name} ({r.wing}-{r.house_no})</td>
                      <td>{r.month}</td>
                      <td>₹{Number(r.amount).toLocaleString()}</td>
                      <td>
                        <span className={`badge ${statusBadge(effectiveStatus)}`}>{effectiveStatus}</span>
                        {r.isVirtual && <small className="d-block text-muted" style={{ fontSize: '10px' }}>Auto-generated</small>}
                      </td>
                      <td>
                        {r.isVirtual ? (
                          <button className="btn btn-sm btn-outline-primary me-1" onClick={(e) => {
                            e.stopPropagation();
                            setForm({ user_id: r.user_id, month: r.month, amount: r.amount, status: "Pending" });
                            setShowForm(true);
                            setEditId(null);
                            scrollToTop();
                          }}>Add Record</button>
                        ) : (
                          <>
                            <button className="btn btn-sm btn-warning me-1" onClick={(e) => { e.stopPropagation(); handleEdit(r); }}>Edit</button>
                            <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(r.maintenance_id); }}>Delete</button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })
              }
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="d-flex justify-content-center mt-4">
          <nav>
            <ul className="pagination pagination-sm mb-0">
              {[...Array(totalPages)].map((_, i) => (
                <li key={i} className={`page-item ${currentPage === i + 1 ? "active" : ""}`}>
                  <button className="page-link shadow-none" onClick={() => setCurrentPage(i + 1)}>
                    {i + 1}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
};

export default SecretaryMaintenance;
