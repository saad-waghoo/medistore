import { config } from '../config';
const API_URL = config.API_URL;

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : await res.text();

  if (!res.ok) {
    const msg = isJson ? data?.error || data?.message : data;
    throw new Error(msg || `Request failed (${res.status})`);
  }

  return data;
}

export async function login({ email, password }) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  
  // Store the token
  if (data.token) {
    localStorage.setItem('token', data.token);
  }
  
  return data;
}

export async function register(userData) {
  const data = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      ...userData,
      role: userData.role || 'patient',
    }),
  });

  // Store the token
  if (data.token) {
    localStorage.setItem('token', data.token);
  }

  return data;
}

// Appointments
export async function getAppointments() {
  return request('/patient/appointments');
}

export async function createAppointment(appointmentData) {
  return request('/appointments', {
    method: 'POST',
    body: JSON.stringify(appointmentData),
  });
}

export async function updateAppointment(id, appointmentData) {
  return request(`/appointments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(appointmentData),
  });
}

// Medical Records
export async function getMedicalRecords() {
  return request('/patient/medical-records');
}

export async function createMedicalRecord(recordData) {
  return request('/doctor/medical-records', {
    method: 'POST',
    body: JSON.stringify(recordData),
  });
}

// Admin APIs
export async function getSystemLogs() {
  return request('/admin/logs');
}

export async function createSystemLog(logData) {
  return request('/admin/logs', {
    method: 'POST',
    body: JSON.stringify(logData),
  });
}

export async function getUsers(filters = {}) {
  const queryString = new URLSearchParams(filters).toString();
  return request(`/admin/users${queryString ? `?${queryString}` : ''}`);
}

export async function createUser(userData) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ ...userData, password: 'password123' }),
  });
}

export async function updateUser(id, userData) {
  return request(`/admin/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(userData),
  });
}

export async function deleteUser(id) {
  return request(`/admin/users/${id}`, {
    method: 'DELETE',
  });
}

// Admin - Medical Records
export async function getAllMedicalRecords() {
  return request('/admin/medical-records');
}

export async function createAdminMedicalRecord(recordData) {
  return request('/admin/medical-records', {
    method: 'POST',
    body: JSON.stringify(recordData),
  });
}

export async function updateMedicalRecord(id, recordData) {
  return request(`/admin/medical-records/${id}`, {
    method: 'PUT',
    body: JSON.stringify(recordData),
  });
}

export async function deleteMedicalRecord(id) {
  return request(`/admin/medical-records/${id}`, {
    method: 'DELETE',
  });
}

// Admin - Prescriptions
export async function getAllPrescriptions() {
  return request('/admin/prescriptions');
}

export async function updatePrescriptionAdmin(id, prescriptionData) {
  return request(`/admin/prescriptions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(prescriptionData),
  });
}

export async function deletePrescription(id) {
  return request(`/admin/prescriptions/${id}`, {
    method: 'DELETE',
  });
}

// Admin - Appointments
export async function getAllAppointments() {
  return request('/admin/appointments');
}

export async function updateAppointmentAdmin(id, appointmentData) {
  return request(`/admin/appointments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(appointmentData),
  });
}

export async function deleteAppointmentAdmin(id) {
  return request(`/admin/appointments/${id}`, {
    method: 'DELETE',
  });
}

// Admin Dashboard Stats
export async function getAdminUsers() {
  return request('/admin/users');
}

export async function getAdminAppointments() {
  return request('/admin/appointments');
}

// Doctor APIs
export async function getDoctorPatients() {
  return request('/doctor/patients');
}

export async function getPatientById(patientId) {
  return request(`/doctor/patients/${patientId}`);
}

export async function getDoctorAppointments() {
  return request('/doctor/appointments');
}

export async function createPrescription(prescriptionData) {
  return request('/doctor/prescriptions', {
    method: 'POST',
    body: JSON.stringify(prescriptionData),
  });
}

export async function updatePrescription(id, prescriptionData) {
  return request(`/doctor/prescriptions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(prescriptionData),
  });
}

export async function getPrescriptions(patientId) {
  return request(`/doctor/prescriptions${patientId ? `?patientId=${patientId}` : ''}`);
}

export async function getDoctorMedicalRecords(patientId) {
  return request(`/doctor/medical-records${patientId ? `?patientId=${patientId}` : ''}`);
}

// Patient APIs
export async function getPatientProfile() {
  return request('/patient/profile');
}

export async function updatePatientProfile(profileData) {
  return request('/patient/profile', {
    method: 'PUT',
    body: JSON.stringify(profileData),
  });
}

export async function getPatientAppointments() {
  return request('/patient/appointments');
}

export async function getPatientPrescriptions() {
  return request('/patient/prescriptions');
}

export async function getPatientMedicalRecords() {
  return request('/patient/medical-records');
}

export async function createPatientMedicalRecord(recordData) {
  return request('/patient/medical-records', {
    method: 'POST',
    body: JSON.stringify(recordData),
  });
}

export async function getPatientAnalytics() {
  return request('/patient/analytics');
}

export async function bookAppointment(appointmentData) {
  return request('/appointments/request', {
    method: 'POST',
    body: JSON.stringify(appointmentData),
  });
}

export async function cancelAppointment(appointmentId) {
  return request(`/appointments/${appointmentId}`, {
    method: 'DELETE',
  });
}
