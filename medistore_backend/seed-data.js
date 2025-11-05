import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './src/models/User.js';
import Appointment from './src/models/Appointment.js';
import MedicalRecord from './src/models/MedicalRecord.js';
import Prescription from './src/models/Prescription.js';
import SystemLog from './src/models/SystemLog.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://medistore:QWEASD123@medistore.nfzgw.mongodb.net/medistore?retryWrites=true&w=majority';

// Test accounts
const testAccounts = {
  admin: {
    email: 'admin@medistore.com',
    password: 'admin123',
    name: 'Admin User'
  },
  doctors: [
    {
      email: 'dr.sharma@medistore.com',
      password: 'doctor123',
      name: 'Dr. Priya Sharma',
      specialization: 'Cardiologist'
    },
    {
      email: 'dr.patel@medistore.com',
      password: 'doctor123',
      name: 'Dr. Raj Patel',
      specialization: 'General Physician'
    },
    {
      email: 'dr.kumar@medistore.com',
      password: 'doctor123',
      name: 'Dr. Anil Kumar',
      specialization: 'Orthopedic Surgeon'
    }
  ],
  patients: [
    {
      email: 'ravi.mehta@gmail.com',
      password: 'patient123',
      name: 'Ravi Mehta',
      age: 45,
      gender: 'Male',
      phone: '+91 9876543210',
      address: 'A-101, Sunshine Apartments, Bandra West, Mumbai',
      bloodType: 'O+',
      conditions: ['Hypertension', 'High Cholesterol'],
      allergens: ['Penicillin']
    },
    {
      email: 'anita.verma@gmail.com',
      password: 'patient123',
      name: 'Anita Verma',
      age: 32,
      gender: 'Female',
      phone: '+91 9823456789',
      address: 'B-205, Green Valley Society, Andheri East, Mumbai',
      bloodType: 'A+',
      conditions: ['Seasonal Allergies'],
      allergens: ['Dust', 'Pollen']
    },
    {
      email: 'vikram.singh@gmail.com',
      password: 'patient123',
      name: 'Vikram Singh',
      age: 28,
      gender: 'Male',
      phone: '+91 9765432109',
      address: 'C-303, Palm Heights, Powai, Mumbai',
      bloodType: 'B+',
      conditions: ['Previous Knee Injury'],
      allergens: []
    },
    {
      email: 'priya.joshi@gmail.com',
      password: 'patient123',
      name: 'Priya Joshi',
      age: 55,
      gender: 'Female',
      phone: '+91 9654321098',
      address: 'D-402, Royal Gardens, Juhu, Mumbai',
      bloodType: 'AB+',
      conditions: ['Type 2 Diabetes', 'Mild Hypertension'],
      allergens: ['Sulfa drugs']
    },
    {
      email: 'amit.shah@gmail.com',
      password: 'patient123',
      name: 'Amit Shah',
      age: 38,
      gender: 'Male',
      phone: '+91 9543210987',
      address: 'E-104, Skyline Towers, Lower Parel, Mumbai',
      bloodType: 'A-',
      conditions: ['Mild Asthma'],
      allergens: ['Peanuts', 'Shellfish']
    }
  ]
};

async function seedDatabase() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Appointment.deleteMany({});
    await MedicalRecord.deleteMany({});
    await Prescription.deleteMany({});
    await SystemLog.deleteMany({});
    console.log('Data cleared');

    // Create Admin
    const admin = await User.create({
      name: testAccounts.admin.name,
      email: testAccounts.admin.email,
      password: testAccounts.admin.password,
      role: 'admin'
    });
    console.log(`Admin created: ${admin.email}`);

    // Create Doctors
    const doctors = [];
    for (const doc of testAccounts.doctors) {
      const doctor = await User.create({
        name: doc.name,
        email: doc.email,
        password: doc.password,
        role: 'doctor',
        specialization: doc.specialization
      });
      doctors.push(doctor);
    }
    console.log(`${doctors.length} doctors created`);

    // Create Patients
    const patients = [];
    for (const pat of testAccounts.patients) {
      const patient = await User.create({
        name: pat.name,
        email: pat.email,
        password: pat.password,
        role: 'patient',
        age: pat.age,
        gender: pat.gender,
        phone: pat.phone,
        address: pat.address,
        bloodType: pat.bloodType,
        conditions: pat.conditions,
        allergens: pat.allergens
      });
      patients.push(patient);
    }
    console.log(`${patients.length} patients created`)

    // Create Appointments
    console.log('\n📅 Creating Appointments...');
    const appointmentData = [
      {
        patient: patients[0]._id,
        doctor: doctors[0]._id,
        date: new Date('2025-11-15'),
        time: '10:00 AM',
        notes: 'Chest pain and irregular heartbeat - Follow-up',
        status: 'scheduled'
      },
      {
        patient: patients[0]._id,
        doctor: doctors[0]._id,
        date: new Date('2025-10-20'),
        time: '2:00 PM',
        notes: 'Routine cardiac checkup',
        status: 'completed'
      },
      {
        patient: patients[1]._id,
        doctor: doctors[1]._id,
        date: new Date('2025-11-10'),
        time: '11:30 AM',
        notes: 'Fever and body ache for 3 days',
        status: 'scheduled'
      },
      {
        patient: patients[2]._id,
        doctor: doctors[2]._id,
        date: new Date('2025-11-08'),
        time: '3:00 PM',
        notes: 'Knee pain after running',
        status: 'scheduled'
      },
      {
        patient: patients[3]._id,
        doctor: doctors[1]._id,
        date: new Date('2025-11-20'),
        time: '9:00 AM',
        notes: 'Diabetes management and review',
        status: 'scheduled'
      },
      {
        patient: patients[4]._id,
        doctor: doctors[0]._id,
        date: new Date('2025-10-25'),
        time: '4:00 PM',
        notes: 'High blood pressure consultation',
        status: 'completed'
      },
      {
        patient: patients[1]._id,
        doctor: doctors[1]._id,
        date: new Date('2025-10-28'),
        time: '10:30 AM',
        notes: 'Annual health checkup',
        status: 'completed'
      }
    ];

    for (const apt of appointmentData) {
      await Appointment.create(apt);
    }
    console.log(`${appointmentData.length} appointments created`);

    // Create Medical Records
    const medicalRecords = [
      {
        patient: patients[0]._id,
        doctor: doctors[0]._id,
        title: 'ECG Report - Routine Checkup',
        description: 'Annual cardiac screening',
        date: new Date('2025-10-20'),
        notes: 'ECG shows normal sinus rhythm. No abnormalities detected. Patient advised to continue current medication and maintain healthy lifestyle. Next checkup recommended in 6 months.',
        attachments: []
      },
      {
        patient: patients[0]._id,
        doctor: doctors[0]._id,
        title: 'Blood Test Results',
        description: 'Lipid profile and cardiac markers',
        date: new Date('2025-10-18'),
        notes: 'Cholesterol levels slightly elevated. LDL: 145 mg/dL (should be <100). HDL: 45 mg/dL. Triglycerides: 180 mg/dL. Recommended dietary changes and statin medication.',
        attachments: []
      },
      {
        patient: patients[1]._id,
        doctor: doctors[1]._id,
        title: 'Complete Blood Count (CBC)',
        description: 'Routine blood work',
        date: new Date('2025-10-28'),
        notes: 'All parameters within normal range. Hemoglobin: 13.5 g/dL, WBC count normal. No signs of infection or anemia. Patient in good health.',
        attachments: []
      },
      {
        patient: patients[3]._id,
        title: 'Home Blood Glucose Monitoring',
        description: 'Self-reported glucose readings',
        date: new Date('2025-11-01'),
        notes: 'Fasting glucose: 110 mg/dL, Post-meal: 145 mg/dL. Levels showing good control with current medication regimen.',
        attachments: []
      },
      {
        patient: patients[4]._id,
        doctor: doctors[0]._id,
        title: 'Blood Pressure Monitoring Report',
        description: 'Hypertension follow-up',
        date: new Date('2025-10-25'),
        notes: 'BP readings: 138/88 mmHg. Improvement noted from previous visit (was 155/95). Current medication (Lisinopril 10mg) effective. Continue treatment and monitor weekly.',
        attachments: []
      }
    ];

    for (const record of medicalRecords) {
      await MedicalRecord.create(record);
    }
    console.log(`${medicalRecords.length} medical records created`);

    // Create Prescriptions
    const prescriptions = [
      {
        patient: patients[0]._id,
        doctor: doctors[0]._id,
        medicationName: 'Atorvastatin 20mg',
        dosage: 'Once daily at bedtime',
        duration: '90 days',
        instructions: 'Take with water. Avoid grapefruit juice. Monitor for muscle pain.',
        datePrescribed: new Date('2025-10-20'),
        status: 'active'
      },
      {
        patient: patients[0]._id,
        doctor: doctors[0]._id,
        medicationName: 'Aspirin 75mg',
        dosage: 'Once daily after breakfast',
        duration: 'Ongoing',
        instructions: 'Take with food to avoid stomach upset. Do not skip doses.',
        datePrescribed: new Date('2025-10-20'),
        status: 'active'
      },
      {
        patient: patients[1]._id,
        doctor: doctors[1]._id,
        medicationName: 'Paracetamol 500mg',
        dosage: 'One tablet every 6 hours as needed',
        duration: '5 days',
        instructions: 'Take with water. Do not exceed 4 tablets in 24 hours. For fever above 100°F.',
        datePrescribed: new Date('2025-10-28'),
        status: 'active'
      },
      {
        patient: patients[3]._id,
        doctor: doctors[1]._id,
        medicationName: 'Metformin 500mg',
        dosage: 'Twice daily with meals',
        duration: 'Ongoing',
        instructions: 'Take with breakfast and dinner. May cause mild stomach upset initially. Monitor blood sugar regularly.',
        datePrescribed: new Date('2025-09-15'),
        status: 'active'
      },
      {
        patient: patients[3]._id,
        doctor: doctors[1]._id,
        medicationName: 'Glimepiride 2mg',
        dosage: 'Once daily before breakfast',
        duration: 'Ongoing',
        instructions: 'Take 30 minutes before first meal. Keep glucose tablets handy in case of low blood sugar.',
        datePrescribed: new Date('2025-09-15'),
        status: 'active'
      },
      {
        patient: patients[4]._id,
        doctor: doctors[0]._id,
        medicationName: 'Lisinopril 10mg',
        dosage: 'Once daily in the morning',
        duration: 'Ongoing',
        instructions: 'Take at same time each day. Rise slowly from sitting/lying position. Monitor blood pressure weekly.',
        datePrescribed: new Date('2025-10-01'),
        status: 'active'
      },
      {
        patient: patients[2]._id,
        doctor: doctors[2]._id,
        medicationName: 'Ibuprofen 400mg',
        dosage: 'One tablet three times daily after meals',
        duration: '7 days',
        instructions: 'Take with food. Apply ice to affected area. Rest and avoid strenuous activity.',
        datePrescribed: new Date('2025-10-30'),
        status: 'active'
      }
    ];

    for (const prescription of prescriptions) {
      await Prescription.create(prescription);
    }
    console.log(`${prescriptions.length} prescriptions created`);

    // Create System Logs
    const systemLogs = [
      {
        action: 'USER_LOGIN',
        performedBy: admin._id,
        details: 'Admin logged in successfully',
        timestamp: new Date('2025-11-01T09:00:00')
      },
      {
        action: 'APPOINTMENT_CREATED',
        performedBy: patients[0]._id,
        details: `Appointment scheduled with Dr. ${doctors[0].name}`,
        timestamp: new Date('2025-11-01T10:30:00')
      },
      {
        action: 'PRESCRIPTION_ADDED',
        performedBy: doctors[0]._id,
        details: `Prescribed Atorvastatin to ${patients[0].name}`,
        timestamp: new Date('2025-10-20T14:00:00')
      },
      {
        action: 'MEDICAL_RECORD_CREATED',
        performedBy: doctors[1]._id,
        details: `Added CBC report for ${patients[1].name}`,
        timestamp: new Date('2025-10-28T11:00:00')
      },
      {
        action: 'USER_REGISTERED',
        performedBy: patients[4]._id,
        details: 'New patient registered',
        timestamp: new Date('2025-09-28T16:00:00')
      }
    ];

    for (const log of systemLogs) {
      await SystemLog.create(log);
    }
    console.log(`${systemLogs.length} system logs created`);

    // Print summary
    console.log('\nDatabase seeded successfully!');
    console.log('\nTEST ACCOUNTS:');
    console.log(`\nAdmin: ${testAccounts.admin.email} / ${testAccounts.admin.password}`);
    console.log('\nDoctors:');
    testAccounts.doctors.forEach(doc => {
      console.log(`  ${doc.email} / ${doc.password}`);
    });
    console.log('\nPatients:');
    testAccounts.patients.forEach(pat => {
      console.log(`  ${pat.email} / ${pat.password}`);
    });
    console.log(`\nData created: ${doctors.length} doctors, ${patients.length} patients, ${appointmentData.length} appointments, ${medicalRecords.length} records, ${prescriptions.length} prescriptions`);

  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
    process.exit(0);
  }
}

// Run the seeding
seedDatabase();
