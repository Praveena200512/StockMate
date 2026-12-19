
import { useCallback, useEffect, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  RefreshCw,
  Search,
  Plus,
  X,
  Package,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import movementService from "../services/movementService";
import productService from "../services/productService";

const emptyForm = {
  product: "",
  type: "IN",
  quantity: "",
  adjustmentDirection: "INCREASE",
  reason: "",
};

export default function Movements() {
  const { user, token } = useAuth();

  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
  });

  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchMovements = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await movementService.getMovements(token, {
        page: pagination.page,
        limit: 10,
        type: typeFilter || undefined,
      });

      setMovements(response.movements || []);
      setPagination((previous) => ({
        ...previous,
        ...(response.pagination || {}),
      }));
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load stock movements."
      );
    } finally {
      setLoading(false);
    }
  }, [token, pagination.page, typeFilter]);

  useEffect(() => {
    if (token) fetchMovements();
  }, [token, fetchMovements]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await productService.getProducts(token, {
          page: 1,
          limit: 100,
        });

        setProducts(response.products || []);
      } catch {
        setProducts([]);
      }
    };

    if (token) fetchProducts();
  }, [token]);

  const filteredMovements = movements.filter((movement) => {
    const term = search.toLowerCase();

    return (
      movement.product?.name?.toLowerCase().includes(term) ||
      movement.product?.sku?.toLowerCase().includes(term) ||
      movement.reason?.toLowerCase().includes(term) ||
      movement.performedBy?.name?.toLowerCase().includes(term)
    );
  });

  const openForm = () => {
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setForm(emptyForm);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const data = {
        product: form.product,
        type: form.type,
        quantity: Number(form.quantity),
        reason: form.reason.trim(),
      };

      if (form.type === "ADJUST") {
        data.adjustmentDirection = form.adjustmentDirection;
      }

      const response = await movementService.createMovement(token, data);

      setSuccess(response.message || "Stock movement recorded successfully.");

      closeForm();

      setPagination((previous) => ({
        ...previous,
        page: 1,
      }));

      const refreshed = await movementService.getMovements(token, {
        page: 1,
        limit: 10,
        type: typeFilter || undefined,
      });

      setMovements(refreshed.movements || []);
      setPagination((previous) => ({
        ...previous,
        ...(refreshed.pagination || {}),
      }));

      const productResponse = await productService.getProducts(token, {
        page: 1,
        limit: 100,
      });

      setProducts(productResponse.products || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to record stock movement."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const changeTypeFilter = (value) => {
    setTypeFilter(value);
    setPagination((previous) => ({
      ...previous,
      page: 1,
    }));
  };

  const formatDate = (date) =>
    new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const movementLabel = (movement) => {
    if (movement.type === "ADJUST") {
      return movement.adjustmentDirection === "DECREASE"
        ? "Adjustment (Decrease)"
        : "Adjustment (Increase)";
    }

    return movement.type === "IN" ? "Stock In" : "Stock Out";
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Stock Movements</h1>
          <p className="page-subtitle">
            Track incoming, outgoing and adjusted inventory
          </p>
        </div>

        <button className="primary-btn movement-add-btn" onClick={openForm}>
          <Plus size={16} />
          Record movement
        </button>
      </div>

      {error && <div className="products-message error">{error}</div>}
      {success && <div className="products-message success">{success}</div>}

      {showForm && (
        <section className="card product-form-card">
          <div className="section-heading">
            <h3>Record stock movement</h3>
            <button className="product-close-btn" onClick={closeForm}>
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="product-form-grid">
              <div>
                <label>Product *</label>
                <select
                  className="form-control"
                  name="product"
                  value={form.product}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select a product</option>
                  {products.map((product) => (
                    <option key={product._id} value={product._id}>
                      {product.name} ({product.sku}) — Stock: {product.quantity}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label>Movement type *</label>
                <select
                  className="form-control"
                  name="type"
                  value={form.type}
                  onChange={handleChange}
                  required
                >
                  <option value="IN">Stock In</option>
                  <option value="OUT">Stock Out</option>
                  <option value="ADJUST">Stock Adjustment</option>
                </select>
              </div>

              {form.type === "ADJUST" && (
                <div>
                  <label>Adjustment direction *</label>
                  <select
                    className="form-control"
                    name="adjustmentDirection"
                    value={form.adjustmentDirection}
                    onChange={handleChange}
                  >
                    <option value="INCREASE">Increase stock</option>
                    <option value="DECREASE">Decrease stock</option>
                  </select>
                </div>
              )}

              <div>
                <label>Quantity *</label>
                <input
                  className="form-control"
                  type="number"
                  name="quantity"
                  value={form.quantity}
                  onChange={handleChange}
                  min="0.01"
                  step="any"
                  required
                />
              </div>

              <div className="movement-reason-field">
                <label>Reason *</label>
                <input
                  className="form-control"
                  name="reason"
                  value={form.reason}
                  onChange={handleChange}
                  minLength={3}
                  maxLength={300}
                  placeholder="Enter reason for this movement"
                  required
                />
              </div>
            </div>

            <p className="product-form-note">
              Stock quantities are updated automatically when a movement is
              recorded. Outgoing movements cannot exceed available stock.
            </p>

            <div className="product-form-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-btn"
                disabled={submitting || products.length === 0}
              >
                {submitting ? "Recording..." : "Record movement"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="movement-summary-grid">
        <div className="card movement-summary-card">
          <span className="movement-summary-icon incoming">
            <ArrowDownToLine size={20} />
          </span>
          <div>
            <p>Stock In</p>
            <strong>Incoming inventory</strong>
          </div>
        </div>

        <div className="card movement-summary-card">
          <span className="movement-summary-icon outgoing">
            <ArrowUpFromLine size={20} />
          </span>
          <div>
            <p>Stock Out</p>
            <strong>Outgoing inventory</strong>
          </div>
        </div>

        <div className="card movement-summary-card">
          <span className="movement-summary-icon adjustment">
            <RefreshCw size={20} />
          </span>
          <div>
            <p>Adjustments</p>
            <strong>Stock corrections</strong>
          </div>
        </div>
      </section>

      <section className="card movement-table-card">
        <div className="section-heading">
          <h3>Movement history</h3>
          <span className="products-count">
            {pagination.total || 0} records
          </span>
        </div>

        <div className="movement-toolbar">
          <div className="products-search">
            <Search size={17} />
            <input
              className="form-control"
              placeholder="Search current page..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-control movement-filter"
            value={typeFilter}
            onChange={(e) => changeTypeFilter(e.target.value)}
          >
            <option value="">All movements</option>
            <option value="IN">Stock In</option>
            <option value="OUT">Stock Out</option>
            <option value="ADJUST">Adjustments</option>
          </select>
        </div>

        <div className="table-wrapper">
          <table className="movement-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Movement</th>
                <th>Quantity</th>
                <th>Reason</th>
                <th>Performed by</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="products-empty">
                    Loading movement history...
                  </td>
                </tr>
              ) : filteredMovements.length === 0 ? (
                <tr>
                  <td colSpan="6" className="products-empty">
                    <Package size={28} />
                    <strong>No movements found</strong>
                    <span>Record a movement to see it here.</span>
                  </td>
                </tr>
              ) : (
                filteredMovements.map((movement) => (
                  <tr key={movement._id}>
                    <td>
                      <div className="movement-product-name">
                        <strong>
                          {movement.product?.name || "Unavailable"}
                        </strong>
                        <span>{movement.product?.sku || "—"}</span>
                      </div>
                    </td>

                    <td>
                      <span className={`movement-badge ${movement.type.toLowerCase()}`}>
                        {movementLabel(movement)}
                      </span>
                    </td>

                    <td className="movement-quantity">
                      {movement.quantity}
                    </td>

                    <td>{movement.reason}</td>

                    <td>{movement.performedBy?.name || "—"}</td>

                    <td>{formatDate(movement.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="products-pagination">
          <span>
            Page {pagination.page || 1} of {pagination.totalPages || 1}
          </span>

          <div>
            <button
              className="secondary-btn"
              disabled={(pagination.page || 1) <= 1 || loading}
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  page: previous.page - 1,
                }))
              }
            >
              Previous
            </button>

            <button
              className="secondary-btn"
              disabled={
                (pagination.page || 1) >= (pagination.totalPages || 1) ||
                loading
              }
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  page: previous.page + 1,
                }))
              }
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
