
import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const supplierService = {
  getSuppliers: async (token, params = {}) => {
    const response = await axios.get(`${API_URL}/suppliers`, {
      headers: { Authorization: `Bearer ${token}` },
      params,
    });

    return response.data;
  },

  createSupplier: async (token, data) => {
    const response = await axios.post(`${API_URL}/suppliers`, data, {
      headers: { Authorization: `Bearer ${token}` },
    });

    return response.data;
  },

  updateSupplier: async (token, id, data) => {
    const response = await axios.put(`${API_URL}/suppliers/${id}`, data, {
      headers: { Authorization: `Bearer ${token}` },
    });

    return response.data;
  },

  deleteSupplier: async (token, id) => {
    const response = await axios.delete(`${API_URL}/suppliers/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    return response.data;
  },
};

export default supplierService;
