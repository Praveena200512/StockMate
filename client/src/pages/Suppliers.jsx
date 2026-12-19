
import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Plus,
  Pencil,
  Archive,
  X,
  Building2,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import supplierService from "../services/supplierService";

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  address: "",
};

export default function Suppliers() {
  const { user, token } = useAuth();
  const isAdmin = user?.role === "admin";

  const [suppliers, setSuppliers] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchSuppliers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await supplierService.getSuppliers(token, {
        page: pagination.page,
        limit: 10,
        search: search || undefined,
      });

      setSuppliers(response.suppliers || []);
      setPagination((previous) => ({
        ...previous,
        ...(response.pagination || {}),
      }));
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load suppliers."
      );
    } finally {
      setLoading(false);
    }
  }, [token, pagination.page, search]);

  useEffect(() => {
    if (token) fetchSuppliers();
  }, [token, fetchSuppliers]);

  const openAddForm = () => {
    setEditingSupplier(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (supplier) => {
    setEditingSupplier(supplier);
    setForm({
      name: supplier.name || "",
      email: supplier.email || "",
      phone: supplier.phone || "",
      address: supplier.address || "",
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingSupplier(null);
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
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
      };

      if (editingSupplier) {
        await supplierService.updateSupplier(
          token,
          editingSupplier._id,
          data
        );
        setSuccess("Supplier updated successfully.");
      } else {
        await supplierService.createSupplier(token, data);
        setSuccess("Supplier added successfully.");
      }

      closeForm();
      setPagination((previous) => ({ ...previous, page: 1 }));

      const response = await supplierService.getSuppliers(token, {
        page: 1,
        limit: 10,
        search: search || undefined,
      });

      setSuppliers(response.suppliers || []);
      setPagination((previous) => ({
        ...previous,
        ...(response.pagination || {}),
      }));
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save supplier."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchive = async (supplier) => {
    const confirmed = window.confirm(
      `Are you sure you want to archive "${supplier.name}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await supplierService.deleteSupplier(token, supplier._id);

      setSuccess("Supplier archived successfully.");
      await fetchSuppliers();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to archive supplier."
      );
    }
  };

  const changeSearch = (value) => {
    setSearch(value);
    setPagination((previous) => ({ ...previous, page: 1 }));
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Suppliers</h1>
          <p className="page-subtitle">
            Manage your supplier information and contacts
          </p>
        </div>

        {isAdmin && (
          <button className="primary-btn suppliers-add-btn" onClick={openAddForm}>
            <Plus size={16} />
            Add supplier
          </button>
        )}
      </div>

      {error && <div className="products-message error">{error}</div>}
      {success && <div className="products-message success">{success}</div>}

      <section className="card suppliers-toolbar">
        <div className="products-search">
          <Search size={17} />
          <input
            className="form-control"
            placeholder="Search suppliers by name or email..."
            value={search}
            onChange={(e) => changeSearch(e.target.value)}
          />
        </div>
        <span className="products-count">
          {pagination.total || 0} suppliers
        </span>
      </section>

      {showForm && isAdmin && (
        <section className="card product-form-card">
          <div className="section-heading">
            <h3>{editingSupplier ? "Edit supplier" : "Add new supplier"}</h3>
            <button className="product-close-btn" onClick={closeForm}>
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="product-form-grid">
              <div>
                <label>Supplier name *</label>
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
                <label>Email address</label>
                <input
                  className="form-control"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="supplier@example.com"
                />
              </div>

              <div>
                <label>Phone number</label>
                <input
                  className="form-control"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  maxLength={30}
                  placeholder="Enter contact number"
                />
              </div>

              <div>
                <label>Address</label>
                <input
                  className="form-control"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  maxLength={300}
                  placeholder="Enter supplier address"
                />
              </div>
            </div>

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
                  : editingSupplier
                    ? "Save changes"
                    : "Add supplier"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card suppliers-table-card">
        <div className="section-heading">
          <h3>Supplier directory</h3>
        </div>

        <div className="table-wrapper">
          <table className="suppliers-table">
            <thead>
              <tr>
                <th>Supplier</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Address</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4} className="products-empty">
                    Loading suppliers...
                  </td>
                </tr>
              ) : suppliers.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4} className="products-empty">
                    <Building2 size={28} />
                    <strong>No suppliers found</strong>
                    <span>Add a supplier or change your search.</span>
                  </td>
                </tr>
              ) : (
                suppliers.map((supplier) => (
                  <tr key={supplier._id}>
                    <td className="supplier-name">
                      <Building2 size={17} />
                      {supplier.name}
                    </td>
                    <td>
                      <span className="supplier-contact">
                        <Mail size={14} />
                        {supplier.email || "—"}
                      </span>
                    </td>
                    <td>
                      <span className="supplier-contact">
                        <Phone size={14} />
                        {supplier.phone || "—"}
                      </span>
                    </td>
                    <td>
                      <span className="supplier-contact">
                        <MapPin size={14} />
                        {supplier.address || "—"}
                      </span>
                    </td>

                    {isAdmin && (
                      <td>
                        <div className="product-actions">
                          <button
                            title="Edit supplier"
                            onClick={() => openEditForm(supplier)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            title="Archive supplier"
                            className="archive-action"
                            onClick={() => handleArchive(supplier)}
                          >
                            <Archive size={15} />
                          </button>
                        </div>
                      </td>
                    )}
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
