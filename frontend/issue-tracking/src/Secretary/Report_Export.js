import React, { useState } from "react";
import axios from "axios";

const SecretaryReports = () => {
  const [format, setFormat] = useState("xlsx"); // default to xlsx
  const [status, setStatus] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const handleExport = async () => {
    try {
      const token = localStorage.getItem("token");

      if (format === "pdf") {
        const res = await axios.get("http://localhost:5000/secretary/export-issues", {
          headers: { Authorization: `Bearer ${token}` },
          params: { format: "json", status: status || undefined, from: fromDate || undefined, to: toDate || undefined },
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
              <title>Issues Report - Secretary</title>
              <style>
                body { font-family: sans-serif; padding: 20px; }
                h1 { text-align: center; color: #1a3c5e; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 12px; }
                th { background-color: #f2f2f2; color: #333; }
                .footer { margin-top: 30px; text-align: center; font-size: 10px; color: #888; }
                @media print { .no-print { display: none; } }
              </style>
            </head>
            <body>
              <div class="no-print" style="margin-bottom: 20px; text-align: center;">
                <button onclick="window.print();" style="padding: 10px 20px; background: #007bff; color: #fff; border: none; border-radius: 4px; cursor: pointer;">Print to PDF</button>
              </div>
              <h1>Secretary Issues Report</h1>
              <p><strong>Filters:</strong> Status: ${status || 'All'}, Date: ${fromDate || 'Any'} to ${toDate || 'Any'}</p>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Created At</th>
                  </tr>
                </thead>
                <tbody>
                  ${issues.map(i => `
                    <tr>
                      <td>${i.issue_id}</td>
                      <td>${i.title}</td>
                      <td>${i.description}</td>
                      <td>${i.status}</td>
                      <td>${new Date(i.created_at).toLocaleString()}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
              <div class="footer">Society Management System - Internal Secretary Report</div>
            </body>
          </html>
        `);
        printWindow.document.close();
        return;
      }

      const res = await axios.get("http://localhost:5000/secretary/export-issues", {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
        params: {
          format,
          status: status || undefined,
          from: fromDate || undefined,
          to: toDate || undefined,
        },
      });

      const fileName = `secretary_issues_report.${format === "pdf" ? "pdf" : "xlsx"}`;

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("Export failed:", err);
      alert("❌ Failed to export report");
    }
  };

  return (
    <div className="container mt-5">
      <div className="card shadow-lg p-4">
        <h2 className="text-center mb-4">📊 Export Issues Report (Secretary)</h2>

        <div className="row g-3">
          {/* Status filter */}
          <div className="col-md-6">
            <label className="form-label fw-bold">⚡ Status</label>
            <select
              className="form-select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">-- All --</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          {/* From date */}
          <div className="col-md-6">
            <label className="form-label fw-bold">📅 From Date</label>
            <input
              type="date"
              className="form-control"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          {/* To date */}
          <div className="col-md-6">
            <label className="form-label fw-bold">📅 To Date</label>
            <input
              type="date"
              className="form-control"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          {/* Format selector */}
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
          <button className="btn btn-primary px-4 py-2" onClick={handleExport}>
            ⬇️ Export Report
          </button>
        </div>
      </div>
    </div>
  );
};

export default SecretaryReports;