import { useState, useEffect } from 'react';
import { getPrescriptions, createPrescription, updatePrescription } from '../lib/api';

export function usePrescriptions(patientId = null) {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPrescriptions();
  }, [patientId]);

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      const response = await getPrescriptions(patientId);
      setPrescriptions(response.data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addPrescription = async (prescriptionData) => {
    try {
      const response = await createPrescription({
        ...prescriptionData,
        patient: patientId
      });
      setPrescriptions(prevPrescriptions => [...prevPrescriptions, response.data]);
      return response.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const updatePrescriptionData = async (id, data) => {
    try {
      const response = await updatePrescription(id, data);
      setPrescriptions(prevPrescriptions =>
        prevPrescriptions.map(prescription =>
          prescription._id === id ? response.data : prescription
        )
      );
      return response.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  return {
    prescriptions,
    loading,
    error,
    fetchPrescriptions,
    addPrescription,
    updatePrescription: updatePrescriptionData
  };
}