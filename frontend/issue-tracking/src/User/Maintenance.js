import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import API_BASE_URL from "../apiConfig";

const UserMaintenance = () => {
  const [records, setRecords] = useState([]);
  const [profile, setProfile] = useState(null);
  const [totalPaid, setTotalPaid] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMonthsList, setSelectedMonthsList] = useState([]);
  const [filterYear, setFilterYear] = useState(2026);
  const [fromMonth, setFromMonth] = useState("");
  const [toMonth, setToMonth] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [sendingReminder, setSendingReminder] = useState(false);
  const [reminderMsg, setReminderMsg] = useState(null); // { type: 'success'|'error', text: '' }

  const [paying, setPaying] = useState(false);
  const navigate = useNavigate();
  const { id } = useParams();

  const fetchRecords = useCallback(async () => {
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };

    const maintenanceUrl = id
      ? `${API_BASE_URL}/maintenance/user/${id}`
      : `${API_BASE_URL}/maintenance`;

    const profileUrl = id
      ? `${API_BASE_URL}/user/profile/${id}`
      : `${API_BASE_URL}/user/profile`;

    try {
      const [mRes, pRes] = await Promise.all([
        axios.get(maintenanceUrl, { headers }),
        axios.get(profileUrl, { headers })
      ]);

      if (mRes.data.records) {
        setRecords(mRes.data.records);
        setTotalPaid(mRes.data.totalPaid || 0);
      } else {
        setRecords(mRes.data);
      }

      setProfile(pRes.data);
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load data.");
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleSendReminder = async () => {
    if (!id) return;
    if (!window.confirm(`Send a maintenance payment reminder email to ${profile?.uname || 'this user'}?`)) return;

    setSendingReminder(true);
    setReminderMsg(null);
    const token = localStorage.getItem("token");
    try {
      const { data } = await axios.post(
        `${API_BASE_URL}/maintenance/send-reminder/${id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReminderMsg({ type: 'success', text: `✅ ${data.message}` });
    } catch (err) {
      setReminderMsg({ type: 'error', text: `❌ ${err.response?.data?.message || 'Failed to send reminder.'}` });
    } finally {
      setSendingReminder(false);
      // auto-clear after 6 seconds
      setTimeout(() => setReminderMsg(null), 6000);
    }
  };

  // Dynamically load Razorpay script
  const loadRazorpay = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const toggleMonthSelection = (monthStr) => {
    setSelectedMonthsList(prev =>
      prev.includes(monthStr)
        ? prev.filter(m => m !== monthStr)
        : [...prev, monthStr]
    );
  };

  const handleManualPayment = async () => {
    if (selectedMonthsList.length === 0) {
      alert("Please select at least one month to pay.");
      return;
    }

    const rate = profile?.flat_type === "rented" ? 2500 : 2000;
    const amount = selectedMonthsList.length * rate;

    const res = await loadRazorpay();
    if (!res) { alert("Razorpay SDK failed to load. Are you connected to internet?"); return; }

    setPaying(true);
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };

    try {
      // 1. Create Order
      const { data: orderData } = await axios.post(
        `${API_BASE_URL}/maintenance/create-order`,
        {
          amount,
          month: selectedMonthsList.join(", "),
          selectedMonths: selectedMonthsList
        },
        { headers }
      );

      const options = {
        key: "rzp_test_SJrzOIAKUajcX4",
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Society Management System",
        description: `Payment for: ${selectedMonthsList.join(", ")}`,
        order_id: orderData.order_id,
        handler: async (response) => {
          try {
            await axios.post(
              `${API_BASE_URL}/maintenance/verify-payment`,
              {
                ...response,
                selectedMonths: selectedMonthsList,
                month: selectedMonthsList.join(", "), // Ensure month is sent for verification logic
                amount
              },
              { headers }
            );
            alert("✅ Payment successful! Selected months are cleared.");
            setSelectedMonthsList([]);
            fetchRecords();
          } catch (err) {
            alert("Verification failed! " + (err.response?.data?.message || "Internal verification error"));
          } finally { setPaying(false); }
        },
        prefill: { name: profile?.uname, email: profile?.uemail },
        theme: { color: "#1a3c5e" },
        modal: { ondismiss: () => setPaying(false) }
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.open();

    } catch (err) {
      alert("Error starting payment process. Please try again.");
      setPaying(false);
    }
  };

  if (loading) return <div className="text-center mt-5"><div className="spinner-border text-primary"></div><p className="mt-2">Loading records...</p></div>;
  if (error) return <div className="alert alert-warning mt-4">{error}</div>;

  const monthlyRate = profile?.flat_type === "rented" ? 2500 : 2000;

  // Generate expected months starting from 2026
  const allMonthsArr = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const startYear = 2026;
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const expectedMonths = [];
  const yearsRange = [];
  for (let y = 2026; y <= currentYear + 10; y++) yearsRange.push(y);

  const displayUntilYear = Math.max(currentYear + 1, filterYear);

  for (let y = startYear; y <= displayUntilYear; y++) {
    for (let m = 0; m <= 11; m++) {
      expectedMonths.push(`${allMonthsArr[m]} ${y}`);
    }
  }

  // Unique list of months from records + expected
  const uniqueMonths = Array.from(new Set([...expectedMonths, ...records.map(r => r.month)]));

  const rawList = uniqueMonths.map(monthStr => {
    const record = records.find(r => r.month === monthStr);
    const [mName, mYear] = monthStr.split(" ");
    const mIdx = allMonthsArr.indexOf(mName);
    const yInt = parseInt(mYear);

    const isFuture = (yInt > currentYear) || (yInt === currentYear && mIdx > currentMonth);
    const isPaid = record?.status === "Paid";

    let status = "Pending";
    if (isPaid) {
      status = isFuture ? "Advance" : "Paid";
    } else {
      status = isFuture ? "Upcoming" : "Pending";
    }

    return {
      maintenance_id: record?.maintenance_id || `v-${monthStr}`,
      month: monthStr,
      monthName: mName,
      monthIndex: mIdx,
      year: yInt,
      amount: record?.amount || monthlyRate,
      status,
      isVirtual: !record
    };
  });

  // Calculate stats based on ALL data
  const pendingCount = rawList.filter(r => r.status === "Pending").length;
  const pendingAmount = pendingCount * monthlyRate;

  // Apply Filters to maintenanceList
  const maintenanceList = rawList.filter(r => {
    const matchesYear = r.year === filterYear;
    const matchesFrom = !fromMonth || r.monthIndex >= parseInt(fromMonth);
    const matchesTo = !toMonth || r.monthIndex <= parseInt(toMonth);
    const matchesStatus = filterStatus === "All" || r.status === filterStatus;

    return matchesYear && matchesFrom && matchesTo && matchesStatus;
  }).sort((a, b) => b.year !== a.year ? b.year - a.year : b.monthIndex - a.monthIndex);

  const clearFilters = () => {
    setFilterYear(2026);
    setFromMonth("");
    setToMonth("");
    setFilterStatus("All");
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">
          💰 Maintenance Dashboard {id && profile?.uname && <span className="text-muted fs-5">| {profile.uname}</span>}
        </h2>
        <div className="d-flex align-items-center gap-3">
          {!id && <button className="btn btn-outline-primary" onClick={() => navigate("/user/maintenance/history")}>📜 Payment History</button>}
          {id && (
            <>
              <button
                className={`btn fw-bold ${sendingReminder ? 'btn-secondary' : 'btn-outline-warning'}`}
                onClick={handleSendReminder}
                disabled={sendingReminder}
                title={`Send a maintenance payment reminder email to ${profile?.uname || 'this user'}`}
              >
                {sendingReminder ? (
                  <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Sending...</>
                ) : (
                  '📧 Send Reminder'
                )}
              </button>
              <span
                onClick={() => navigate(-1)}
                style={{ cursor: 'pointer', color: '#6c757d', fontSize: '0.9rem', textDecoration: 'underline' }}
              >
                ← Back to Maintenance Management
              </span>
            </>
          )}
        </div>
      </div>

      {reminderMsg && (
        <div className={`alert ${reminderMsg.type === 'success' ? 'alert-success' : 'alert-danger'} alert-dismissible d-flex align-items-center mb-3`} role="alert">
          <span>{reminderMsg.text}</span>
          <button type="button" className="btn-close ms-auto" onClick={() => setReminderMsg(null)} aria-label="Close"></button>
        </div>
      )}

      <div className="row mb-4">
        <div className={id ? "col-md-12" : "col-md-9"}>
          <div className="row g-3">
            <div className={id ? "col-md-4" : "col-md-4"}>
              <div className="card text-white bg-danger border-0 shadow-sm h-100">
                <div className="card-body d-flex flex-column justify-content-center py-4">
                  <h6 className="opacity-75 mb-1">Pending Due</h6>
                  <h2 className="mb-1">₹{pendingAmount.toLocaleString()}</h2>
                  <small>{pendingCount} Month(s) Pending</small>
                </div>
              </div>
            </div>
            <div className={id ? "col-md-4" : "col-md-4"}>
              <div className="card text-white bg-info border-0 shadow-sm h-100">
                <div className="card-body d-flex flex-column justify-content-center py-4">
                  <h6 className="opacity-75 mb-1">Total Paid</h6>
                  <h2 className="mb-1">₹{totalPaid.toLocaleString()}</h2>
                  <small>Life-time total recorded</small>
                </div>
              </div>
            </div>
            <div className={id ? "col-md-4" : "col-md-4"}>
              <div className="card text-white bg-primary border-0 shadow-sm h-100">
                <div className="card-body d-flex flex-column justify-content-center py-4">
                  <h6 className="opacity-75 mb-1">Flat Type</h6>
                  <h2 className="mb-1">{profile?.flat_type === 'rented' ? '🏢 Rented' : '🏠 Owned'}</h2>
                  <small>Maintenance Rate: ₹{monthlyRate}/mo</small>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Manual Payment Section */}
        {!id && (
          <div className="col-md-3">
            <div className="card shadow-sm border-0 bg-light h-100">
              <div className="card-body d-flex flex-column justify-content-center text-center p-2">
                <h6 className="fw-bold mb-1">Pay Selected</h6>
                <h4 className="text-primary mb-0">₹{(selectedMonthsList.length * monthlyRate).toLocaleString()}</h4>
                <p className="small text-muted mb-2">{selectedMonthsList.length} Selected</p>
                <button
                  className="btn btn-primary w-100 fw-bold"
                  onClick={handleManualPayment}
                  disabled={paying || selectedMonthsList.length === 0}
                >
                  {paying ? "..." : "💳 Checkout"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filter Section */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body p-3">
          <div className="row g-2 align-items-end">
            <div className="col-md-2">
              <label className="form-label x-small fw-bold">Year</label>
              <select className="form-select form-select-sm" value={filterYear} onChange={e => setFilterYear(parseInt(e.target.value))}>
                {yearsRange.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label x-small fw-bold">From Month</label>
              <select className="form-select form-select-sm" value={fromMonth} onChange={e => setFromMonth(e.target.value)}>
                <option value="">Jan</option>
                {allMonthsArr.map((m, i) => <option key={m} value={i}>{m}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label x-small fw-bold">To Month</label>
              <select className="form-select form-select-sm" value={toMonth} onChange={e => setToMonth(e.target.value)}>
                <option value="">Dec</option>
                {allMonthsArr.map((m, i) => <option key={m} value={i}>{m}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label x-small fw-bold">Status</label>
              <select className="form-select form-select-sm" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                <option value="All">All Status</option>
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="Advance">Advance</option>
                <option value="Upcoming">Upcoming</option>
              </select>
            </div>
            <div className="col-md-3">
              <button className="btn btn-outline-secondary btn-sm w-100" onClick={clearFilters}>🔄 Clear Filters</button>
            </div>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="bg-dark text-white">
                <tr>
                  <th className="px-4 py-3 border-0" style={{ width: "50px" }}>
                    {!id && "#"}
                  </th>
                  <th className="py-3 border-0">Month</th>
                  <th className="py-3 border-0">Amount</th>
                  <th className="py-3 border-0 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {maintenanceList.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center py-5 text-muted">No records found for the selected filters.</td>
                  </tr>
                ) : (
                  maintenanceList.map(r => (
                    <tr key={r.maintenance_id} className={selectedMonthsList.includes(r.month) ? "table-primary" : ""}>
                      <td className="px-4">
                        {!id && (r.status === "Pending" || r.status === "Upcoming") && (
                          <div className="form-check">
                            <input
                              className="form-check-input custom-checkbox"
                              type="checkbox"
                              checked={selectedMonthsList.includes(r.month)}
                              onChange={() => toggleMonthSelection(r.month)}
                              style={{ cursor: "pointer", width: "1.2rem", height: "1.2rem" }}
                            />
                          </div>
                        )}
                        {!id && (r.status === "Paid" || r.status === "Advance") && <span className="text-success">✔</span>}
                      </td>
                      <td className="py-3 fw-semibold">{r.month}</td>
                      <td className="py-3 text-secondary">₹{Number(r.amount).toLocaleString()}</td>
                      <td className="py-3 text-center">
                        <span className={`badge rounded-pill px-3 py-2 ${r.status === "Paid" ? "bg-success-subtle text-success border border-success" :
                            r.status === "Advance" ? "bg-purple-subtle text-purple border border-purple" :
                              r.status === "Upcoming" ? "bg-light text-secondary border" :
                                "bg-warning-subtle text-warning-emphasis border border-warning"
                          }`}>
                          {r.status === "Paid" ? "✅ Paid" :
                            r.status === "Advance" ? "🚀 Advance" :
                              r.status === "Upcoming" ? "🗓️ Upcoming" :
                                "⏳ Pending"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <style>{`
        .bg-purple-subtle { background-color: #f3e5f5; }
        .text-purple { color: #8e24aa; }
        .border-purple { border-color: #ce93d8 !important; }
        .x-small { font-size: 0.75rem; }
      `}</style>
    </div>
  );
};

export default UserMaintenance;
