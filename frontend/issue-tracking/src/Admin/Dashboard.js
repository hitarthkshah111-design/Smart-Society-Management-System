import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusStats, setStatusStats] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
  const [categoryStats, setCategoryStats] = useState({});
  const [priorityStats, setPriorityStats] = useState({ high: 0, medium: 0, low: 0 });

  const fetchDashboardData = async () => {
    setLoading(true); setError(null);
    const token = localStorage.getItem("token");
    if (!token) { setError("No token found."); setLoading(false); return; }
    try {
      const res = await axios.get("http://localhost:5000/issues", { headers: { Authorization: `Bearer ${token}` } });
      const data = res.data;
      setCategoryStats(data.categoryStats || {});
      setStatusStats(data.statusStats || { total: 0, pending: 0, inProgress: 0, resolved: 0 });
      setPriorityStats(data.priorityStats || { high: 0, medium: 0, low: 0 });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard data.");
    } finally { setLoading(false); }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 1500000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="text-center mt-5">Loading dashboard...</div>;
  if (error) return <div className="text-danger text-center mt-5">{error}</div>;

  const statusData = [
    { name: "Pending", value: statusStats.pending || 0 },
    { name: "In Progress", value: statusStats.inProgress || 0 },
    { name: "Resolved", value: statusStats.resolved || 0 },
  ];
  const statusColors = ["#FF8042", "#0088FE", "#00C49F"];

  const priorityData = [
    { name: "High", value: priorityStats.high || 0 },
    { name: "Medium", value: priorityStats.medium || 0 },
    { name: "Low", value: priorityStats.low || 0 },
  ];
  const priorityColors = ["#dc3545", "#ffc107", "#28a745"];

  const categoryData = Object.entries(categoryStats)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ name: k.charAt(0).toUpperCase() + k.slice(1), value: v }));
  const catColors = ["#6f42c1", "#20c997", "#fd7e14", "#0dcaf0", "#6610f2", "#d63384"];

  return (
    <div className="container mt-4">
      <h2 className="mb-3">📊 Dashboard</h2>

      {/* Status Cards */}
      <div className="row mb-4">
        {[
          { label: "Total Issues", val: statusStats.total, color: "bg-primary" },
          { label: "⏳ Pending", val: statusStats.pending, color: "bg-warning" },
          { label: "🔄 In Progress", val: statusStats.inProgress, color: "bg-info" },
          { label: "✅ Resolved", val: statusStats.resolved, color: "bg-success" },
        ].map(({ label, val, color }) => (
          <div key={label} className="col-md-3 mb-3">
            <div className={`card text-white ${color} h-100`}>
              <div className="card-body">
                <h6 className="card-title">{label}</h6>
                <p className="card-text fs-3 fw-bold">{val}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row 1 - Status + Priority */}
      <div className="row mb-4">
        <div className="col-md-6 mb-4">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <h5 className="card-title text-center mb-3">Issues by Status</h5>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={statusData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" /><YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {statusData.map((_, i) => <Cell key={i} fill={statusColors[i]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-md-6 mb-4">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <h5 className="card-title text-center mb-3">🎯 Priority Breakdown</h5>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={priorityData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                    {priorityData.map((_, i) => <Cell key={i} fill={priorityColors[i]} />)}
                  </Pie>
                  <Tooltip /><Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 2 - Categories */}
      {categoryData.length > 0 && (
        <div className="row mb-4">
          <div className="col-12">
            <div className="card shadow-sm">
              <div className="card-body">
                <h5 className="card-title text-center mb-3">Issues by Category</h5>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={categoryData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" /><YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {categoryData.map((_, i) => <Cell key={i} fill={catColors[i % catColors.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;