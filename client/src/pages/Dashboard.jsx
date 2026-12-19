
import { useEffect, useState } from "react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

import {
  Package,
  IndianRupee,
  AlertTriangle,
  ArrowLeftRight,
  Plus,
  ArrowUpRight,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import dashboardService from "../services/dashboardService";

function StatCard({ item }) {
  const Icon = item.icon;

  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{item.title}</span>
        <Icon size={19} className={`stat-icon ${item.color}`} />
      </div>

      <h2>{item.value}</h2>

      <p className={item.color}>{item.description}</p>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await dashboardService.getDashboardStats(token);
        setDashboardData(response);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load dashboard data."
        );
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchDashboard();
    }
  }, [token]);

  const statsData = dashboardData?.stats;

  const stats = [
    {
      title: "Total products",
      value: statsData?.totalProducts ?? 0,
      description: "Active inventory products",
      icon: Package,
      color: "green",
    },
    {
      title: "Stock value",
      value: `₹${(statsData?.totalStockValue ?? 0).toLocaleString("en-IN", {
        maximumFractionDigits: 0,
      })}`,
      description: "Quantity × unit price",
      icon: IndianRupee,
      color: "blue",
    },
    {
      title: "Low-stock items",
      value: statsData?.lowStockCount ?? 0,
      description: "Need reordering",
      icon: AlertTriangle,
      color: "orange",
    },
    {
      title: "Movements (30 days)",
      value: statsData?.totalMovements ?? 0,
      description: "Stock in and out",
      icon: ArrowLeftRight,
      color: "purple",
    },
  ];

  const chartData = (dashboardData?.movementSummary ?? []).map((item) => ({
    day: new Date(`${item.date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    }),
    stockIn: item.IN ?? 0,
    stockOut: item.OUT ?? 0,
  }));

  const lowStock = dashboardData?.lowStockProducts ?? [];

  const movements = (dashboardData?.recentMovements ?? []).map((item) => {
    let quantity = item.quantity;

    if (
      item.type === "ADJUST" &&
      item.adjustmentDirection === "DECREASE"
    ) {
      quantity = -quantity;
    } else if (
      item.type === "ADJUST" &&
      item.adjustmentDirection === "INCREASE"
    ) {
      quantity = `+${quantity}`;
    }

    return {
      time: item.createdAt
        ? new Date(item.createdAt).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "—",
      product: item.product?.name || "Deleted product",
      type: item.type,
      qty: quantity,
      user: item.performedBy
        ? `${item.performedBy.name} (${item.performedBy.role})`
        : "Unknown user",
    };
  });

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">
            Inventory overview for the last 30 days
          </p>
        </div>

        <div className="dashboard-header-actions">
          <span className="user-badge">
            {user?.name || "User"} · {user?.role || "Staff"}
          </span>

          <button
            className="primary-btn movement-btn"
            onClick={() => navigate("/movements")}
          >
            <Plus size={16} />
            Record movement
          </button>
        </div>
      </div>

      {error && (
        <div className="login-error">
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="stats-grid">
        {stats.map((item) => (
          <StatCard key={item.title} item={item} />
        ))}
      </div>

      {/* Chart and Low Stock */}
      <div className="dashboard-middle">
        <section className="card chart-card">
          <div className="section-heading">
            <h3>Stock in vs out, last 30 days</h3>
          </div>

          <div className="chart-container">
            {loading ? (
              <p>Loading stock movements...</p>
            ) : chartData.length === 0 ? (
              <p>No stock movement data available.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 15, right: 5, left: -20, bottom: 0 }}
                  barGap={3}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#edf0f2"
                  />

                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fill: "#778091" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tick={{ fontSize: 10, fill: "#778091" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip />

                  <Legend wrapperStyle={{ fontSize: "11px" }} />

                  <Bar
                    dataKey="stockIn"
                    name="Stock in"
                    fill="#117d72"
                    radius={[2, 2, 0, 0]}
                  />

                  <Bar
                    dataKey="stockOut"
                    name="Stock out"
                    fill="#f2a51a"
                    radius={[2, 2, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="card low-stock-card">
          <div className="section-heading">
            <h3>Low stock alerts</h3>

            <button
              className="text-btn"
              onClick={() => navigate("/products")}
            >
              View all <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="low-stock-list">
            {loading ? (
              <p>Loading low-stock products...</p>
            ) : lowStock.length === 0 ? (
              <p>No low-stock products found.</p>
            ) : (
              lowStock.map((item) => (
                <div className="low-stock-item" key={item._id || item.name}>
                  <div className="low-stock-info">
                    <strong>{item.name}</strong>
                    <span>{item.quantity} left</span>
                  </div>

                  <div className="stock-progress">
                    <div
                      className="stock-progress-fill"
                      style={{
                        width: `${
                          item.reorderLevel > 0
                            ? Math.min(
                                (item.quantity / item.reorderLevel) * 100,
                                100
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>

                  <p>Reorder level {item.reorderLevel}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Recent Movements */}
      <section className="card recent-card">
        <div className="section-heading">
          <h3>Recent movements</h3>

          <button
            className="text-btn"
            onClick={() => navigate("/movements")}
          >
            Open ledger <ArrowUpRight size={14} />
          </button>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Product</th>
                <th>Type</th>
                <th>Qty</th>
                <th>Recorded by</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5">Loading movements...</td>
                </tr>
              ) : movements.length === 0 ? (
                <tr>
                  <td colSpan="5">No recent movements found.</td>
                </tr>
              ) : (
                movements.map((item, index) => (
                  <tr key={index}>
                    <td>{item.time}</td>
                    <td className="product-name">{item.product}</td>

                    <td>
                      <span
                        className={`movement-badge ${item.type.toLowerCase()}`}
                      >
                        {item.type}
                      </span>
                    </td>

                    <td className="quantity-cell">{item.qty}</td>
                    <td>{item.user}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
