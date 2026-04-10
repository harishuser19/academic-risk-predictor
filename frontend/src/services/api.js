import axios from 'axios'

const api = axios.create({ baseURL: '' })

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('academiQ_token')
      localStorage.removeItem('academiQ_user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  me: () => api.get('/api/auth/me'),
}

// ─── Students ─────────────────────────────────────────────────────────────────
export const studentsAPI = {
  list:    ()         => api.get('/api/students/'),
  get:     (id)       => api.get(`/api/students/${id}`),
  myProfile:()        => api.get('/api/students/me/profile'),
  update:  (id, data) => api.patch(`/api/students/${id}`, data),
}

// ─── Mentors ──────────────────────────────────────────────────────────────────
export const mentorsAPI = {
  dashboard: () => api.get('/api/mentors/dashboard'),
  heatmap:   () => api.get('/api/mentors/students/heatmap'),
}

// ─── Admin ────────────────────────────────────────────────────────────────────
export const adminAPI = {
  dashboard:       ()          => api.get('/api/admin/dashboard'),
  users:           (role)      => api.get('/api/admin/users', { params: { role } }),
  createUser:      (data)      => api.post('/api/admin/users', data),
  deleteUser:      (id)        => api.delete(`/api/admin/users/${id}`),
  toggleActive:    (id)        => api.patch(`/api/admin/users/${id}/toggle-active`),
  riskDistribution:()          => api.get('/api/admin/stats/risk-distribution'),
}

// ─── Predictions ──────────────────────────────────────────────────────────────
export const predictionsAPI = {
  predict:  (studentId) => api.post(`/api/predictions/student/${studentId}`),
  batch:    ()          => api.post('/api/predictions/batch'),
  history:  (studentId) => api.get(`/api/predictions/history/${studentId}`),
}

// ─── Interventions ────────────────────────────────────────────────────────────
export const interventionsAPI = {
  list:    (studentId) => api.get('/api/interventions/', { params: { student_id: studentId } }),
  create:  (data)      => api.post('/api/interventions/', data),
  update:  (id, data)  => api.patch(`/api/interventions/${id}`, data),
  delete:  (id)        => api.delete(`/api/interventions/${id}`),
  goals:   (studentId) => api.get(`/api/interventions/goals/student/${studentId}`),
  createGoal: (data)   => api.post('/api/interventions/goals', data),
  updateGoal: (id, d)  => api.patch(`/api/interventions/goals/${id}`, d),
}

// ─── Alerts ───────────────────────────────────────────────────────────────────
export const alertsAPI = {
  send:    (studentId) => api.post(`/api/alerts/send/${studentId}`),
  check:   ()          => api.get('/api/alerts/threshold-check'),
}
