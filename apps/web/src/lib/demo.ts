import type { Role } from '@medistore/shared';

/** Demo accounts created by the seed script. Hidden when VITE_DEMO=false. */
export const DEMO_ENABLED = import.meta.env.VITE_DEMO !== 'false';
export const DEMO_PASSWORD = 'MediStore-Demo1';

export const DEMO_ACCOUNTS: { role: Role; email: string; name: string; does: string }[] = [
  {
    role: 'patient',
    email: 'maya@medistore.dev',
    name: 'Maya Patel',
    does: 'Book a visit, log blood pressure, check refills, and see every clinician who opened her chart.',
  },
  {
    role: 'doctor',
    email: 'dr.chen@medistore.dev',
    name: 'Dr. Elena Chen',
    does: 'Work through today’s list, write notes, prescribe with allergy checks, and use emergency access.',
  },
  {
    role: 'pharmacist',
    email: 'pharmacy@medistore.dev',
    name: 'Sam Rivera',
    does: 'Look up an Rx number, confirm identity and allergies, and dispense fills against refills.',
  },
  {
    role: 'admin',
    email: 'admin@medistore.dev',
    name: 'Priya Raman',
    does: 'Issue staff accounts, assign care teams, and review the access log. No access to clinical notes.',
  },
];
