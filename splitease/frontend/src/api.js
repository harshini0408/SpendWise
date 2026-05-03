// FILE: frontend/src/api.js
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,          // required for session cookies
})

export default api
