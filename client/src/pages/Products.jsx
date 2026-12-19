
import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Plus,
  Pencil,
  Archive,
  X,
  Package,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import productService from "../services/productService";
import supplierService from "../services/supplierService";

const emptyForm = {
  name: "",
  sku: "",
  category: "",
  price: "",
  reorderLevel: 10,
  supplier: "",
};

export default function Products() {
  const { user, token } = useAuth();
  const isAdmin = user?.role === "admin";

  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [lowStock, setLowStock] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await productService.getProducts(token, {
        page: pagination.page,
        limit: 10,
        search: search || undefined,
        category: category || undefined,
        lowStock: lowStock ? "true" : undefined,
      });

      setProducts(response.products || []);
      setPagination((previous) => ({
        ...previous,
        ...(response.pagination || {}),
      }));
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  }, [token, pagination.page, search, category, lowStock]);

  useEffect(() => {
    if (token) {
      fetchProducts();
    }
  }, [token, fetchProducts]);

  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        const response = await supplierService.getSuppliers(token);
        setSuppliers(response.suppliers || []);
      } catch {
        setSuppliers([]);
      }
    };

    if (token) {
      fetchSuppliers();
    }
  }, [token]);

  const categories = [
    ...new Set(products.map((product) => product.category).filter(Boolean)),
  ];

  const openAddForm = () => {
    setEditingProduct(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (product) => {
    setEditingProduct(product);

    setForm({
      name: product.name,
      sku: product.sku,
      category: product.category,
      price: product.price,
      reorderLevel: product.reorderLevel,
      supplier: product.supplier?._id || "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingProduct(null);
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
        name: form.name.trim(),
        sku: form.sku.trim(),
        category: form.category.trim(),
        price: Number(form.price),
        reorderLevel: Number(form.reorderLevel),
        supplier: form.supplier || null,
      };

      if (editingProduct) {
        await productService.updateProduct(
          token,
          editingProduct._id,
          data
        );
        setSuccess("Product updated successfully.");
      } else {
        await productService.createProduct(token, data);
        setSuccess("Product created successfully.");
      }

      closeForm();
      setPagination((previous) => ({ ...previous, page: 1 }));

      const response = await productService.getProducts(token, {
        page: 1,
        limit: 10,
        search: search || undefined,
        category: category || undefined,
        lowStock: lowStock ? "true" : undefined,
      });

      setProducts(response.products || []);
      setPagination((previous) => ({
        ...previous,
        ...(response.pagination || {}),
      }));
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save product."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchive = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to archive "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await productService.deleteProduct(token, product._id);

      setSuccess("Product archived successfully.");
      await fetchProducts();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to archive product."
      );
    }
  };

  const changeFilter = (setter, value) => {
    setter(value);
    setPagination((previous) => ({ ...previous, page: 1 }));
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Products</h1>
          <p className="page-subtitle">
            Manage your inventory and stock details
          </p>
        </div>

        {isAdmin && (
          <button className="primary-btn products-add-btn" onClick={openAddForm}>
            <Plus size={16} />
            Add product
          </button>
        )}
      </div>

      {error && <div className="products-message error">{error}</div>}
      {success && <div className="products-message success">{success}</div>}

      <section className="card products-toolbar">
        <div className="products-search">
          <Search size={17} />
          <input
            className="form-control"
            type="text"
            placeholder="Search by product name or SKU..."
            value={search}
            onChange={(e) => changeFilter(setSearch, e.target.value)}
          />
        </div>

        <select
          className="form-control products-filter"
          value={category}
          onChange={(e) => changeFilter(setCategory, e.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <label className="low-stock-filter">
          <input
            type="checkbox"
            checked={lowStock}
            onChange={(e) => changeFilter(setLowStock, e.target.checked)}
          />
          Low stock only
        </label>
      </section>

      {showForm && isAdmin && (
        <section className="card product-form-card">
          <div className="section-heading">
            <h3>{editingProduct ? "Edit product" : "Add new product"}</h3>

            <button className="product-close-btn" onClick={closeForm}>
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="product-form-grid">
              <div>
                <label>Product name *</label>
                <input
                  className="form-control"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={120}
                  required
                />
              </div>

              <div>
                <label>SKU *</label>
                <input
                  className="form-control"
                  name="sku"
                  value={form.sku}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={50}
                  required
                />
              </div>

              <div>
                <label>Category *</label>
                <input
                  className="form-control"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={80}
                  required
                />
              </div>

              <div>
                <label>Unit price (₹) *</label>
                <input
                  className="form-control"
                  type="number"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  required
                />
              </div>

              <div>
                <label>Reorder level *</label>
                <input
                  className="form-control"
                  type="number"
                  name="reorderLevel"
                  value={form.reorderLevel}
                  onChange={handleChange}
                  min="0"
                  step="1"
                  required
                />
              </div>

              <div>
                <label>Supplier</label>
                <select
                  className="form-control"
                  name="supplier"
                  value={form.supplier}
                  onChange={handleChange}
                >
                  <option value="">No supplier</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier._id} value={supplier._id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <p className="product-form-note">
              New products start with zero stock. Use Stock Movements to
              record incoming stock.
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
                disabled={submitting}
              >
                {submitting
                  ? "Saving..."
                  : editingProduct
                    ? "Save changes"
                    : "Create product"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card products-table-card">
        <div className="section-heading">
          <h3>Inventory products</h3>
          <span className="products-count">
            {pagination.total || 0} products
          </span>
        </div>

        <div className="table-wrapper">
          <table className="products-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Price</th>
                <th>Quantity</th>
                <th>Reorder level</th>
                <th>Supplier</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="products-empty">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="products-empty">
                    <Package size={28} />
                    <strong>No products found</strong>
                    <span>Add a product or change your search filters.</span>
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const isLowStock =
                    product.quantity <= product.reorderLevel;

                  return (
                    <tr key={product._id}>
                      <td className="product-name">{product.name}</td>
                      <td>{product.sku}</td>
                      <td>{product.category}</td>
                      <td>
                        ₹{Number(product.price).toLocaleString("en-IN")}
                      </td>
                      <td>
                        <span
                          className={
                            isLowStock
                              ? "product-stock low"
                              : "product-stock"
                          }
                        >
                          {product.quantity}
                        </span>
                      </td>
                      <td>{product.reorderLevel}</td>
                      <td>{product.supplier?.name || "—"}</td>

                      {isAdmin && (
                        <td>
                          <div className="product-actions">
                            <button
                              title="Edit product"
                              onClick={() => openEditForm(product)}
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              title="Archive product"
                              className="archive-action"
                              onClick={() => handleArchive(product)}
                            >
                              <Archive size={15} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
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