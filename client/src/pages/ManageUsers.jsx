
import { useState } from "react";
import { Users, UserPlus, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import authService from "../services/authService";
import "./ManageUsers.css";

export default function ManageUsers() {
  const { token } = useAuth();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await authService.createStaff(token, formData);

      setMessage(
        response.message || "Staff account created successfully."
      );

      setFormData({
        name: "",
        email: "",
        password: "",
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create staff account."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="manage-users-page">
      <div className="manage-users-header">
        <div>
          <h1>Manage Users</h1>
          <p>Create and manage staff access to your StockMate inventory.</p>
        </div>
        <div className="manage-users-header-icon">
          <Users size={25} />
        </div>
      </div>

      <div className="manage-users-content">
        <div className="manage-users-info">
          <div className="manage-users-info-icon">
            <ShieldCheck size={24} />
          </div>
          <div>
            <h3>Administrator Access</h3>
            <p>
              Only administrators can create new staff accounts.
              Staff members will have access to the shared inventory.
            </p>
          </div>
        </div>

        <div className="manage-users-card">
          <div className="manage-users-card-header">
            <div className="manage-users-card-icon">
              <UserPlus size={21} />
            </div>
            <div>
              <h2>Create Staff Account</h2>
              <p>Add a new team member to StockMate.</p>
            </div>
          </div>

          {message && (
            <div className="manage-users-alert success">
              {message}
            </div>
          )}

          {error && (
            <div className="manage-users-alert error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="manage-users-form">
            <div className="manage-users-field">
              <label htmlFor="staff-name">Full Name</label>
              <input
                id="staff-name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter full name"
                minLength={2}
                maxLength={80}
                required
              />
            </div>

            <div className="manage-users-field">
              <label htmlFor="staff-email">Email Address</label>
              <input
                id="staff-email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter email address"
                required
              />
            </div>

            <div className="manage-users-field">
              <label htmlFor="staff-password">Temporary Password</label>
              <input
                id="staff-password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
              />
              <span className="manage-users-hint">
                Share this password securely with the staff member.
              </span>
            </div>

            <button
              type="submit"
              className="manage-users-submit"
              disabled={loading}
            >
              <UserPlus size={18} />
              {loading ? "Creating Account..." : "Create Staff Account"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
