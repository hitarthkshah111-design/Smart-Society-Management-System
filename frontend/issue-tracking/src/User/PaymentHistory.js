import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import API_BASE_URL from "../apiConfig";

const PaymentHistory = () => {
  const [data, setData] = useState({ totalPaid: 0, history: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [yearFilter, setYearFilter] = useState("All");
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };

    axios.get(`${API_BASE_URL}/maintenance/payment-history`, { headers })
      .then((res) => {
        setData(res.data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Failed to load payment history.");
        setLoading(false);
      });
  }, []);

  const formatMonthRange = (months) => {
    if (!months || months.length === 0) return "-";
    if (months.length === 1) return months[0];

    // Helper to parse "Month Year" to Date-like objects for sorting
    const monthsOrder = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    
    const parsed = months.map(m => {
      const [name, year] = m.split(" ");
      return { name, year: parseInt(year), idx: monthsOrder.indexOf(name) };
    }).sort((a, b) => a.year !== b.year ? a.year - b.year : a.idx - b.idx);

    const groups = [];
    let currentGroup = [parsed[0]];

    for (let i = 1; i < parsed.length; i++) {
      const prev = parsed[i - 1];
      const curr = parsed[i];
      
      const isConsecutive = (curr.year === prev.year && curr.idx === prev.idx + 1) ||
                            (curr.year === prev.year + 1 && prev.idx === 11 && curr.idx === 0);

      if (isConsecutive) {
        currentGroup.push(curr);
      } else {
        groups.push(currentGroup);
        currentGroup = [curr];
      }
    }
    groups.push(currentGroup);

    return groups.map(group => {
      if (group.length === 1) return `${group[0].name.substring(0, 3)} ${group[0].year}`;
      const start = group[0];
      const end = group[group.length - 1];
      if (start.year === end.year) {
        return `${start.name.substring(0, 3)} - ${end.name.substring(0, 3)} ${start.year}`;
      }
      return `${start.name.substring(0, 3)} ${start.year} - ${end.name.substring(0, 3)} ${end.year}`;
    }).join(", ");
  };

  const years = useMemo(() => {
    const set = new Set();
    data.history.forEach(p => {
      const year = new Date(p.payment_date).getFullYear();
      set.add(year.toString());
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [data.history]);

  const filteredHistory = useMemo(() => {
    return data.history.filter(p => {
      const date = new Date(p.payment_date);
      const year = date.getFullYear().toString();
      const monthStr = formatMonthRange(p.months_list).toLowerCase();
      const search = searchTerm.toLowerCase();

      const matchesSearch = monthStr.includes(search) || 
                            year.includes(search) || 
                            p.razorpay_payment_id.toLowerCase().includes(search);
      
      const matchesStatus = statusFilter === "All" || p.status === statusFilter;
      const matchesYear = yearFilter === "All" || year === yearFilter;

      return matchesSearch && matchesStatus && matchesYear;
    });
  }, [data.history, searchTerm, statusFilter, yearFilter]);

  if (loading) return <div className="text-center mt-5"><div className="spinner-border text-primary"></div><p className="mt-2">Loading history...</p></div>;

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="mb-0">📜 Payment History</h2>
          <p className="text-muted small mb-0">Track your maintenance transactions</p>
        </div>
        <button className="btn btn-outline-primary shadow-sm" onClick={() => navigate("/user/maintenance")}>
          ⬅ Back to Maintenance
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="row mb-4">
        <div className="col-md-4">
          <div className="card border-0 shadow-sm bg-primary text-white">
            <div className="card-body">
              <h6 className="opacity-75">Total Maintenance Paid</h6>
              <h2 className="mb-0">₹{data.totalPaid.toLocaleString()}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-8">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <div className="row g-2">
                <div className="col-md-6">
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Search by month, year, or TXN ID..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="col-md-3">
                  <select className="form-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                    <option value="All">All Status</option>
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
                <div className="col-md-3">
                  <select className="form-select" value={yearFilter} onChange={e => setYearFilter(e.target.value)}>
                    <option value="All">All Years</option>
                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {filteredHistory.length === 0 ? (
        <div className="card shadow-sm border-0">
          <div className="card-body text-center py-5">
            <h4 className="text-muted">No records matching filters.</h4>
            <p className="mb-0">Try adjusting your search criteria.</p>
          </div>
        </div>
      ) : (
        <div className="card border-0 shadow-sm">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-dark">
                <tr>
                  <th className="px-4">Date</th>
                  <th>Months Covered</th>
                  <th>Amount</th>
                  <th className="text-center">Status</th>
                  <th>Transaction ID</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((p) => (
                  <tr key={p.payment_record_id}>
                    <td className="px-4">
                      {new Date(p.payment_date).toLocaleDateString("en-IN", { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td>
                      <span className="fw-bold text-dark">{formatMonthRange(p.months_list)}</span>
                      <div className="text-muted x-small">{p.months_paid} Month(s)</div>
                    </td>
                    <td className="fw-bold text-primary">₹{Number(p.amount).toLocaleString()}</td>
                    <td className="text-center">
                      <span className="badge bg-success-subtle text-success border border-success px-3">
                        {p.status}
                      </span>
                    </td>
                    <td>
                      <code className="text-muted small">{p.razorpay_payment_id}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentHistory;
