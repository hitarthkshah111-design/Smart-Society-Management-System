import React, { useState, useEffect } from "react";
import axios from "axios";

const AdminReports = () => {
  const [format, setFormat] = useState("xlsx");
  const [status, setStatus] = useState("");
  const [building, setBuilding] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [buildings, setBuildings] = useState([]);

  useEffect(() => {
    const fetchBuildings = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get("http://localhost:5000/buildings", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setBuildings(res.data);
      } catch (err) {
        console.error("Error fetching buildings:", err);
      }
    };

    fetchBuildings();
  }, []);

  const handleExport = async () => {
    if (!building && !status && !fromDate && !toDate) {
      alert("Please select at least one filter to export");
      return;
    }

    try {
      const token = localStorage.getItem("token");

      if (format === "pdf") {
        // Handle PDF via window.print() of a new window
        const res = await axios.get("http://localhost:5000/admin/export-issues", {
          headers: { Authorization: `Bearer ${token}` },
          params: { format: "json", status, building_name: building, from: fromDate, to: toDate },
        });

        const issues = res.data;
        if (!issues || issues.length === 0) {
          alert("No issues found for the selected filters.");
          return;
        }

        const printWindow = window.open("", "_blank");
        if (!printWindow) {
          alert("Popup blocked! Please allow popups for this site to view the PDF.");
          return;
        }

        printWindow.document.write(`
          <html>
            <head>
              <title>Issues Report - Admin</title>
              <style>
                body { font-family: sans-serif; padding: 20px; }
                .report-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
                .download-info { text-align: right; font-size: 12px; color: #555; }
                h1 { text-align: center; color: #1a3c5e; margin-top: 0; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 12px; }
                th { background-color: #f2f2f2; color: #333; }
                .footer { margin-top: 30px; text-align: center; font-size: 10px; color: #888; }
                @media print { .no-print { display: none; } }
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
              <h1>Issues Report</h1>
              <p><strong>Filters:</strong> Building: ${building || 'All'}, Status: ${status || 'All'}, Date: ${fromDate || 'Any'} to ${toDate || 'Any'}</p>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Building</th>
                  </tr>
                </thead>
                <tbody>
                  ${issues.map(i => `
                    <tr>
                      <td>${i.issue_id}</td>
                      <td>${i.title}</td>
                      <td>${i.description}</td>
                      <td>${i.status}</td>
                      <td>${i.building_name}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
              <div class="footer">Society Management System - Internal Report</div>
            </body>
          </html>
        `);
        printWindow.document.close();
        return;
      }

      const res = await axios.get("http://localhost:5000/admin/export-issues", {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
        params: {
          format,
          status,
          building_name: building,
          from: fromDate,
          to: toDate,
        },
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `admin_issues_report.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("Export error:", err);
      alert("Failed to export report. Please check your selections.");
    }
  };

  return (
    <div className="container mt-5">
      <div className="card shadow-lg p-4">
        <h2 className="text-center mb-4">📊 Export Issues Report</h2>

        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-bold">🏢 Building Name</label>
            <select
              className="form-select"
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
            >
              <option value="">-- All Buildings --</option>
              {buildings.map((b, index) => (
                <option key={index} value={b.building_name}>
                  {b.building_name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-md-6">
            <label className="form-label fw-bold">⚡ Status</label>
            <select
              className="form-select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">-- All --</option>
              <option value="in process">In Process</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <div className="col-md-6">
            <label className="form-label fw-bold">📅 From Date</label>
            <input
              type="date"
              className="form-control"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-bold">📅 To Date</label>
            <input
              type="date"
              className="form-control"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="col-md-6">
            <label className="form-label fw-bold">📂 Export Format</label>
            <select
              className="form-select"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
            >
              <option value="xlsx">Excel (.xlsx)</option>
              <option value="pdf">PDF (.pdf)</option>
            </select>
          </div>
        </div>
        <div className="text-center mt-4">
          <button className="btn btn-success px-4 py-2" onClick={handleExport}>
            ⬇️ Export Report
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminReports;