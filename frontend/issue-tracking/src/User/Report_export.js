import React, { useState } from "react";
import axios from "axios";

const UserReports = () => {
  const [format, setFormat] = useState("xlsx");
  const [status, setStatus] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleExport = async () => {
    setLoading(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      if (format === "pdf") {
        const res = await axios.get("http://localhost:5000/user/export-issues", {
          headers: { Authorization: `Bearer ${token}` },
          params: { format: "json", status: status || undefined, from: fromDate || undefined, to: toDate || undefined },
        });

        const issues = res.data;
        if (!issues || issues.length === 0) {
          alert("No issues found for the selected filters.");
          setLoading(false);
          return;
        }

        const printWindow = window.open("", "_blank");
        if (!printWindow) {
          alert("Popup blocked! Please allow popups for this site to view the PDF.");
          setLoading(false);
          return;
        }

        printWindow.document.write(`
          <html>
            <head>
              <title>My Issues Report</title>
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
              <h1>My Reported Issues</h1>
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
              <div class="footer">Society Management System - User Report</div>
            </body>
          </html>
        `);
        printWindow.document.close();
        setMessage("✅ Report ready for printing!");
        setLoading(false);
        return;
      }

      // Build query params
      const params = { format };
      if (status) params.status = status;
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;

      const res = await axios.get("http://localhost:5000/user/export-issues", {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
        params,
      });

      const fileName = `user_issues_report.${format === "pdf" ? "pdf" : "xlsx"}`;

      // Download the file
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();

      setMessage("✅ Report exported successfully!");
    } catch (err) {
      console.error("Export error:", err);
      setMessage("❌ Failed to export report");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-5">
      <div className="card shadow-lg p-4">
        <h2 className="text-center mb-4">📊 Export My Issues (User)</h2>

        {/* Success / error message */}
        {message && (
          <div
            className={`alert ${
              message.startsWith("✅") ? "alert-success" : "alert-danger"
            } text-center`}
          >
            {message}
          </div>
        )}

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
          <button
            className="btn btn-primary px-4 py-2"
            onClick={handleExport}
            disabled={loading}
          >
            {loading ? "⏳ Exporting..." : "⬇️ Export Report"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserReports;