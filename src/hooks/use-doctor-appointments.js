import { useState, useEffect } from 'react';
import { getDoctorAppointments, updateAppointment } from '../lib/api';

export function useDoctorAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const response = await getDoctorAppointments();
      setAppointments(response.data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateAppointmentStatus = async (id, status) => {
    try {
      const response = await updateAppointment(id, { status });
      setAppointments(prevAppointments =>
        prevAppointments.map(appointment =>
          appointment._id === id ? response.data : appointment
        )
      );
      return response.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  return {
    appointments,
    loading,
    error,
    fetchAppointments,
    updateAppointmentStatus
  };
}