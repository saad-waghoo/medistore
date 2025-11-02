import { useState, useEffect } from 'react';
import { getDoctorPatients } from '../lib/api';

export function useDoctorPatients() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      setLoading(true);
      const response = await getDoctorPatients();
      setPatients(response.data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return {
    patients,
    loading,
    error,
    fetchPatients
  };
}