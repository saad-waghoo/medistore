import { useState, useEffect } from 'react';
import { getSystemLogs, createSystemLog } from '../lib/api';

export function useSystemLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const response = await getSystemLogs();
      setLogs(response.data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addLog = async (logData) => {
    try {
      const response = await createSystemLog(logData);
      setLogs(prevLogs => [...prevLogs, response.data]);
      return response.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  return {
    logs,
    loading,
    error,
    fetchLogs,
    addLog
  };
}