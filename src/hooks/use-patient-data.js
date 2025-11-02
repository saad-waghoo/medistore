import { useState, useEffect } from 'react';
import { getPatientAppointments, getPatientPrescriptions, getPatientProfile } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export function usePatientData() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [medications, setMedications] = useState([]);
  const [profile, setProfile] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        
        // Fetch patient profile
        const profileData = await getPatientProfile();
        setProfile(profileData.data);

        // Fetch appointments
        const appointmentsData = await getPatientAppointments();
        setAppointments(appointmentsData.data || []);

        // Fetch prescriptions
        const prescriptionsData = await getPatientPrescriptions();
        const activeMedications = prescriptionsData.data?.filter(med => med.status === 'active') || [];
        setMedications(activeMedications);
        
        setError(null);
      } catch (err) {
        console.error('Error fetching patient data:', err);
        setError(err.message);
        // Set empty arrays on error
        setAppointments([]);
        setMedications([]);
      } finally {
        setLoading(false);
      }
    }

    if (user) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [user]);

  return {
    loading,
    error,
    appointments,
    medications,
    profile: profile || user,
    user
  };
}