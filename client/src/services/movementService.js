
import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const movementService = {
  getMovements: async (token, params = {}) => {
    const response = await axios.get(`${API_URL}/movements`, {
      headers: { Authorization: `Bearer ${token}` },
      params,
    });

    return response.data;
  },

  createMovement: async (token, data) => {
    const response = await axios.post(`${API_URL}/movements`, data, {
      headers: { Authorization: `Bearer ${token}` },
    });

    return response.data;
  },

  getProductMovements: async (token, productId) => {
    const response = await axios.get(
      `${API_URL}/movements/product/${productId}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    return response.data;
  },
};

export default movementService;
