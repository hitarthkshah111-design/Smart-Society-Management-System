import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { FaFilePdf, FaFileExcel, FaUsers, FaArrowLeft } from "react-icons/fa";

const API = "http://localhost:5000";

const EventParticipants = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchParticipants = async () => {
      const token = localStorage.getItem("token");
      try {
        const res = await axios.get(`${API}/admin/events/${eventId}/participants`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setData(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load participants.");
      } finally {
        setLoading(false);
      }
    };
    fetchParticipants();
  }, [eventId]);


  const exportPDF = () => {
    if (!data) return;
    const { eventName, participants, summary } = data;
    
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Popup blocked! Please allow popups to export PDF.");
      return;
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>${eventName} - Attendance Report</title>
          <style>
            body { font-family: sans-serif; padding: 20px; }
            .report-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
            .download-info { text-align: right; font-size: 12px; color: #555; }
            h1 { text-align: center; color: #1a3c5e; margin-top: 0; }
            .summary-box { display: flex; justify-content: space-around; background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 20px; border: 1px solid #eee; }
            .summary-item { text-align: center; }
            .summary-item p { margin: 0; font-size: 10px; color: #666; text-transform: uppercase; }
            .summary-item h4 { margin: 5px 0 0 0; color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 11px; }
            th { background-color: #f2f2f2; color: #333; }
            .footer { margin-top: 30px; text-align: center; font-size: 10px; color: #888; }
            @media print { .no-print { display: none; } @page { size: landscape; } }
          </style>
        </head>
        <body>
          <div class="no-print" style="margin-bottom: 20px; text-align: center;">
            <button onclick="window.print();" style="padding: 10px 20px; background: #28a745; color: #fff; border: none; border-radius: 4px; cursor: pointer;">Print to PDF</button>
          </div>
          <div class="report-header">
            <div style="flex-grow: 1;">&nbsp;</div>
            <div class="download-info">
              <strong>Download Date & Time:</strong><br>
              ${new Date().toLocaleString()}
            </div>
          </div>
          <h1>${eventName} - Attendance Report</h1>
          
          <div class="summary-box">
            <div class="summary-item">
              <p>Total Participants</p>
              <h4>${summary.totalParticipants}</h4>
            </div>
            <div class="summary-item">
              <p>Total Attendees</p>
              <h4>${summary.totalAttendees}</h4>
            </div>
            <div class="summary-item">
              <p>Jain Preference</p>
              <h4>${summary.jainCount}</h4>
            </div>
            <div class="summary-item">
              <p>Regular Preference</p>
              <h4>${summary.regularCount}</h4>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Sr No.</th>
                <th>Owner Name</th>
                <th>House No</th>
                <th>Flat Type</th>
                <th>Guest Type</th>
                <th>Attendees</th>
                <th>Contact</th>
                <th>Food Pref.</th>
              </tr>
            </thead>
            <tbody>
              ${participants.map((p, idx) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td>${p.owner_name}</td>
                  <td>${p.house_no}</td>
                  <td>${p.flat_type}</td>
                  <td>${p.guest_type}</td>
                  <td>${p.attendees}</td>
                  <td>${p.contact_number}</td>
                  <td>${p.food_preference}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="footer">Society Management System - Event Attendance Report</div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const exportExcel = () => {
    if (!data || !data.participants) return;
    const { eventName, participants, summary } = data;

    const headers = ["Sr No.", "Owner Name", "House No", "Flat Type", "Guest Type", "Attendees", "Contact", "Food Pref.", "Updated At"];
    const rows = participants.map((p, idx) => [
      idx + 1,
      p.owner_name,
      p.house_no,
      p.flat_type,
      p.guest_type,
      p.attendees,
      p.contact_number,
      p.food_preference,
      new Date(p.updated_at).toLocaleString()
    ]);

    // Build CSV string
    const csvContent = [
      [`Event: ${eventName}`],
      [`Total Participants: ${summary.totalParticipants}`, `Total Attendees: ${summary.totalAttendees}`],
      [`Jain Preference: ${summary.jainCount}`, `Regular Preference: ${summary.regularCount}`],
      [],
      headers,
      ...rows
    ]
      .map(row => row.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${eventName}_Participation_List.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (loading) return <div className="text-center mt-5"><div className="spinner-border text-primary" /></div>;
  if (error) return <div className="container mt-4"><div className="alert alert-danger">{error}</div></div>;

  const { eventName, participants, summary } = data;

  return (
    <div className="container mt-4 pb-5">
      <div className="d-print-none mb-3 d-flex justify-content-between align-items-center">
        <button className="btn btn-outline-secondary border-0 d-flex align-items-center gap-2" onClick={() => navigate(-1)}>
          <FaArrowLeft /> Back
        </button>
        <div className="d-flex gap-2">
          <button className="btn btn-success d-flex align-items-center gap-2 shadow-sm" onClick={exportExcel}>
            <FaFileExcel /> Export Excel
          </button>
          <button className="btn btn-danger d-flex align-items-center gap-2 shadow-sm" onClick={exportPDF}>
            <FaFilePdf /> Export PDF / Print
          </button>
        </div>
      </div>

      <div className="card shadow-sm border-0 mb-4 bg-light">
        <div className="card-body">
          <div className="row text-center">
            <div className="col-md-3 border-end">
              <p className="text-muted small mb-1">Total Participants</p>
              <h4 className="fw-bold text-dark">{summary.totalParticipants}</h4>
            </div>
            <div className="col-md-3 border-end">
              <p className="text-muted small mb-1">Total Attendees</p>
              <h4 className="fw-bold text-primary">{summary.totalAttendees}</h4>
            </div>
            <div className="col-md-3 border-end">
              <p className="text-muted small mb-1">Jain Preference</p>
              <h4 className="fw-bold text-success">{summary.jainCount}</h4>
            </div>
            <div className="col-md-3">
              <p className="text-muted small mb-1">Regular Preference</p>
              <h4 className="fw-bold text-info">{summary.regularCount}</h4>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 shadow-sm" style={{ borderRadius: "10px" }}>
        <h3 className="mb-4 text-dark d-flex align-items-center gap-2">
          <FaUsers className="text-primary" /> {eventName} - Participation List
        </h3>
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead className="table-dark sticky-top">
              <tr>
                <th className="py-3">Sr No.</th>
                <th className="py-3">Owner Name</th>
                <th className="py-3">House No</th>
                <th className="py-3">Flat Type</th>
                <th className="py-3">Guest Type</th>
                <th className="py-3">Attendees</th>
                <th className="py-3">Contact</th>
                <th className="py-3">Food Pref.</th>
                <th className="py-3">Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {participants.length === 0 ? (
                <tr><td colSpan="9" className="text-center py-4 text-muted">No responses yet.</td></tr>
              ) : (
                participants.map((p, idx) => (
                  <tr key={p.attendance_id}>
                    <td>{idx + 1}</td>
                    <td className="fw-bold">{p.owner_name}</td>
                    <td>{p.house_no}</td>
                    <td>
                      <span className={`badge ${p.flat_type === 'Owned' ? 'bg-primary-subtle text-primary border border-primary' : 'bg-info-subtle text-info border border-info'}`}>
                        {p.flat_type}
                      </span>
                    </td>
                    <td>{p.guest_type}</td>
                    <td className="text-center fw-bold">{p.attendees}</td>
                    <td>{p.contact_number}</td>
                    <td>
                      <span className={`badge ${p.food_preference === 'Jain' ? 'bg-success text-white' : 'bg-light text-dark border'}`}>
                        {p.food_preference}
                      </span>
                    </td>
                    <td className="small text-muted">{new Date(p.updated_at).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        @media print {
          /* Force landscape and hide non-essential UI */
          @page { size: landscape; margin: 1cm; }
          
          /* Hide Sidebar, Header, Buttons, and Dashboard Summary */
          aside, 
          header, 
          .d-print-none, 
          .card.bg-light,
          .bg-light.p-4.shadow-sm > button { 
            display: none !important; 
          }
          
          /* Reset Layout for full width */
          main, .flex-grow-1, .container {
            margin: 0 !important;
            padding: 0 !important;
            max-width: 100% !important;
            width: 100% !important;
          }

          body { 
            background: white !important; 
            color: black !important;
          }

          /* Remove card styling to look like a clean spreadsheet */
          .bg-white.p-4.shadow-sm {
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          h3 { 
            margin-bottom: 20px !important;
            font-size: 1.5rem !important;
            text-align: center;
          }

          /* Spreadsheet style table */
          .table {
            border: 1px solid #000 !important;
            width: 100% !important;
            border-collapse: collapse !important;
          }

          .table th, .table td {
            border: 1px solid #000 !important;
            padding: 8px !important;
            font-size: 12px !important;
            background: transparent !important;
            color: black !important;
          }

          .table thead th {
            background-color: #f2f2f2 !important;
            font-weight: bold !important;
            text-transform: none !important;
          }

          /* Remove badges for clean text look like CSV */
          .badge {
            background: transparent !important;
            color: black !important;
            border: none !important;
            padding: 0 !important;
            font-weight: normal !important;
            font-size: 12px !important;
          }

          /* Ensure images/icons are hidden */
          svg { display: none !important; }
        }
      `}</style>
    </div>
  );
};

export default EventParticipants;
