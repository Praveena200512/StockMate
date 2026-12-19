
import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const productService = {
  getProducts: async (token, params = {}) => {
    const response = await axios.get(`${API_URL}/products`, {
      headers: { Authorization: `Bearer ${token}` },
      params,
    });
    return response.data;
  },

  createProduct: async (token, data) => {
    const response = await axios.post(`${API_URL}/products`, data, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  updateProduct: async (token, id, data) => {
    const response = await axios.put(`${API_URL}/products/${id}`, data, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  deleteProduct: async (token, id) => {
    const response = await axios.delete(`${API_URL}/products/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },
};

export default productService;
