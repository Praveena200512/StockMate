
import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const authService = {
  login: async (email, password) => {
    const response = await axios.post(`${API_URL}/auth/login`, {
      email,
      password,
    });

    return response.data;
  },

  register: async (name, email, password) => {
    const response = await axios.post(`${API_URL}/auth/register`, {
      name,
      email,
      password,
    });

    return response.data;
  },

  getMe: async (token) => {
    const response = await axios.get(`${API_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data;
  },

  forgotPassword: async (email) => {
    const response = await axios.post(
      `${API_URL}/auth/forgot-password`,
      { email }
    );

    return response.data;
  },

  createStaff: async (token, data) => {
    const response = await axios.post(`${API_URL}/auth/staff`, data, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data;
  },

  resetPassword: async (token, password) => {
    const response = await axios.post(
      `${API_URL}/auth/reset-password/${token}`,
      { password }
    );

    return response.data;
  },
};

export default authService;
