import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:5000/api';

async function request(endpoint, options = {}) {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    }
  });
  
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

async function runTests() {
  console.log('🏥 Running MediStore smoke tests...\n');
  
  try {
    // 1. Register a patient with full profile
    console.log('1️⃣ Testing patient registration and profile...');
    const patientData = {
      name: 'Test Patient',
      email: `patient${Date.now()}@test.com`,
      password: 'Test123!',
      role: 'patient',
      phone: '+1234567890',
      address: '123 Test St',
      age: 30,
      gender: 'Male',
      bloodType: 'O+',
      conditions: ['Asthma'],
      allergens: ['Peanuts'],
      emergencyContact: 'John Emergency',
      emergencyRelationship: 'Father',
      emergencyPhone: '+1987654321'
    };

    const patientRes = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(patientData)
    });
    console.log('✅ Patient registered:', patientRes.data.email);
    const patientToken = patientRes.token;

    // 2. Register a doctor
    console.log('\n2️⃣ Testing doctor registration...');
    const doctorData = {
      name: 'Test Doctor',
      email: `doctor${Date.now()}@test.com`,
      password: 'Test123!',
      role: 'doctor'
    };

    const doctorRes = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(doctorData)
    });
    console.log('✅ Doctor registered:', doctorRes.data.email);
    const doctorToken = doctorRes.token;

    // 3. Create an appointment (as patient)
    console.log('\n3️⃣ Testing appointment creation...');
    const appointmentData = {
      date: new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0],
      time: '10:00',
      type: 'Check-up',
      notes: 'Regular check-up',
      doctorId: doctorRes.data.id
    };

    const appointmentRes = await request('/patient/appointments', {
      method: 'POST',
      headers: { Authorization: `Bearer ${patientToken}` },
      body: JSON.stringify(appointmentData)
    });
    console.log('✅ Appointment created');

    // 4. Doctor creates medical record
    console.log('\n4️⃣ Testing medical record creation...');
    const recordData = {
      patientId: patientRes.data.id,
      diagnosis: 'Seasonal allergies',
      treatment: 'Antihistamines',
      notes: 'Follow up in 3 months'
    };

    const recordRes = await request('/doctor/medical-records', {
      method: 'POST',
      headers: { Authorization: `Bearer ${doctorToken}` },
      body: JSON.stringify(recordData)
    });
    console.log('✅ Medical record created');

    // 5. Register an admin
    console.log('\n5️⃣ Testing admin registration...');
    const adminData = {
      name: 'Test Admin',
      email: `admin${Date.now()}@test.com`,
      password: 'Test123!',
      role: 'admin'
    };

    const adminRes = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(adminData)
    });
    console.log('✅ Admin registered:', adminRes.data.email);
    const adminToken = adminRes.token;

    // 6. Admin fetches system logs
    console.log('\n6️⃣ Testing admin system logs access...');
    const logsRes = await request('/admin/logs', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log('✅ System logs retrieved');

    console.log('\n✨ All tests passed successfully!');

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  }
}

runTests().catch(console.error);