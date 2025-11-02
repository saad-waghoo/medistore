import { useState } from "react";
import { useEffect } from "react";
import { getPatientMedicalRecords, createMedicalRecord } from "../lib/api";

export function usePatientRecords(patientId) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (patientId) {
      fetchRecords();
    }
  }, [patientId]);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const response = await getPatientMedicalRecords();
      setRecords(response.data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addRecord = async (recordData) => {
    try {
      const response = await createMedicalRecord({
        ...recordData,
        patientId
      });
      setRecords(prevRecords => [...prevRecords, response.data]);
      return response.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  return {
    records,
    loading,
    error,
    fetchRecords,
    addRecord
  };
}