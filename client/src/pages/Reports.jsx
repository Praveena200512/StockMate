
import { useEffect, useState } from "react";
import {
  Download,
  FileSpreadsheet,
  Package,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import reportService from "../services/reportService";

export default function Reports() {
  const { token } = useAuth();

  const [products, setProducts] = useState([]);
  const [summary, setSummary] = useState({
    stockIn: 0,
    stockOut: 0,
    totalMovements: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchReports = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await reportService.getReport(token);

        setProducts(response.products || []);
        setSummary(response.summary || {
          stockIn: 0,
          stockOut: 0,
          totalMovements: 0,
        });
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load reports."
        );
      } finally {
        setLoading(false);
      }
    };

    if (token) fetchReports();
  }, [token]);

  const totalStock = products.reduce(
    (sum, product) => sum + Number(product.quantity || 0),
    0
  );

  const stockValue = products.reduce(
    (sum, product) =>
      sum + Number(product.price || 0) * Number(product.quantity || 0),
    0
  );

  const lowStock = products.filter(
    (product) => product.quantity <= product.reorderLevel
  );

  const exportCSV = () => {
    const headers = [
      "Product",
      "SKU",
      "Category",
      "Price",
      "Quantity",
      "Reorder Level",
      "Stock Value",
    ];

    const rows = products.map((product) => [
      product.name,
      product.sku,
      product.category,
      product.price,
      product.quantity,
      product.reorderLevel,
      Number(product.price) * Number(product.quantity),
    ]);

    const escapeCSV = (value) => {
      let text = String(value ?? "");

      if (/^[\s]*[=+\-@]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    };

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "stockmate-inventory-report.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="page-container">Loading reports...</div>;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Inventory Reports</h1>
          <p className="page-subtitle">
            Review inventory performance and stock levels
          </p>
        </div>

        <button className="primary-btn" onClick={exportCSV}>
          <Download size={16} />
          Export CSV
        </button>
      </div>

      {error && <div className="products-message error">{error}</div>}

      <div className="reports-stats">
        <div className="reports-stat-card">
          <Package size={22} />
          <p>Total products</p>
          <h2>{products.length}</h2>
        </div>

        <div className="reports-stat-card">
          <TrendingUp size={22} />
          <p>Total stock quantity</p>
          <h2>{totalStock}</h2>
        </div>

        <div className="reports-stat-card">
          <FileSpreadsheet size={22} />
          <p>Total stock value</p>
          <h2>
            {stockValue.toLocaleString("en-IN", {
              style: "currency",
              currency: "INR",
              maximumFractionDigits: 0,
            })}
          </h2>
        </div>

        <div className="reports-stat-card">
          <TrendingDown size={22} />
          <p>Low-stock products</p>
          <h2>{lowStock.length}</h2>
        </div>
      </div>

      <section className="card" style={{ marginTop: "24px" }}>
        <div className="section-heading">
          <h3>Stock movement summary</h3>
        </div>

        <div className="movement-summary-grid">
          <div className="movement-summary-card">
            <div>
              <p>Stock received</p>
              <strong>{summary.stockIn} units</strong>
            </div>
          </div>

          <div className="movement-summary-card">
            <div>
              <p>Stock issued</p>
              <strong>{summary.stockOut} units</strong>
            </div>
          </div>

          <div className="movement-summary-card">
            <div>
              <p>Total recorded movements</p>
              <strong>{summary.totalMovements}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="card" style={{ marginTop: "24px" }}>
        <div className="section-heading">
          <h3>Inventory details</h3>
          <span className="products-count">
            {products.length} products
          </span>
        </div>

        <div className="table-wrapper">
          <table className="movement-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Price</th>
                <th>Quantity</th>
                <th>Stock value</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {products.map((product) => {
                const isLow =
                  product.quantity <= product.reorderLevel;

                return (
                  <tr key={product._id}>
                    <td><strong>{product.name}</strong></td>
                    <td>{product.sku}</td>
                    <td>{product.category}</td>
                    <td>
                      ₹{Number(product.price).toLocaleString("en-IN")}
                    </td>
                    <td>{product.quantity}</td>
                    <td>
                      ₹{(
                        Number(product.price) *
                        Number(product.quantity)
                      ).toLocaleString("en-IN")}
                    </td>
                    <td>
                      <span
                        className={`movement-badge ${
                          isLow ? "out" : "in"
                        }`}
                      >
                        {isLow ? "Low stock" : "Available"}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {products.length === 0 && (
                <tr>
                  <td colSpan="7" className="products-empty">
                    No inventory records available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
