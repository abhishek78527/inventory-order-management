import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const client = axios.create({ baseURL });

// Surface FastAPI error detail in a predictable shape
client.interceptors.response.use(
  (res) => res,
  (error) => {
    const detail =
      error.response?.data?.detail ||
      error.message ||
      "Something went wrong";
    return Promise.reject(new Error(
      Array.isArray(detail) ? detail.map((d) => d.msg).join(", ") : detail
    ));
  }
);

export const api = {
  // products
  listProducts: () => client.get("/products").then((r) => r.data),
  createProduct: (body) => client.post("/products", body).then((r) => r.data),
  updateProduct: (id, body) => client.put(`/products/${id}`, body).then((r) => r.data),
  deleteProduct: (id) => client.delete(`/products/${id}`),
  // customers
  listCustomers: () => client.get("/customers").then((r) => r.data),
  createCustomer: (body) => client.post("/customers", body).then((r) => r.data),
  deleteCustomer: (id) => client.delete(`/customers/${id}`),
  // orders
  listOrders: () => client.get("/orders").then((r) => r.data),
  createOrder: (body) => client.post("/orders", body).then((r) => r.data),
  getOrder: (id) => client.get(`/orders/${id}`).then((r) => r.data),
  deleteOrder: (id) => client.delete(`/orders/${id}`),
  // dashboard
  dashboard: () => client.get("/dashboard").then((r) => r.data),
};
