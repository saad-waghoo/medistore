# 🧪 Test Accounts for MediStore

## Quick Access Credentials

### 👤 ADMIN ACCOUNT
- **Email:** `admin@medistore.com`
- **Password:** `admin123`
- **Access:** Full system access, user management, system logs

---

### 👨‍⚕️ DOCTOR ACCOUNTS

#### Dr. Priya Sharma (Cardiologist)
- **Email:** `dr.sharma@medistore.com`
- **Password:** `doctor123`
- **Patients:** Ravi Mehta, Amit Shah
- **Specialization:** Cardiology

#### Dr. Raj Patel (General Physician)
- **Email:** `dr.patel@medistore.com`
- **Password:** `doctor123`
- **Patients:** Anita Verma, Priya Joshi
- **Specialization:** General Medicine

#### Dr. Anil Kumar (Orthopedic Surgeon)
- **Email:** `dr.kumar@medistore.com`
- **Password:** `doctor123`
- **Patients:** Vikram Singh
- **Specialization:** Orthopedics

---

### 🏥 PATIENT ACCOUNTS

#### Ravi Mehta
- **Email:** `ravi.mehta@gmail.com`
- **Password:** `patient123`
- **Age:** 45, Male
- **Conditions:** Cardiac issues, high cholesterol
- **Doctor:** Dr. Priya Sharma
- **Prescriptions:** Atorvastatin 20mg, Aspirin 75mg
- **Appointments:** 2 (1 upcoming on Nov 15, 1 completed)

#### Anita Verma
- **Email:** `anita.verma@gmail.com`
- **Password:** `patient123`
- **Age:** 32, Female
- **Conditions:** Recent fever
- **Doctor:** Dr. Raj Patel
- **Prescriptions:** Paracetamol 500mg
- **Appointments:** 2 (1 upcoming on Nov 10, 1 completed)

#### Vikram Singh
- **Email:** `vikram.singh@gmail.com`
- **Password:** `patient123`
- **Age:** 28, Male
- **Conditions:** Knee pain
- **Doctor:** Dr. Anil Kumar
- **Prescriptions:** Ibuprofen 400mg
- **Appointments:** 1 upcoming (Nov 8)

#### Priya Joshi
- **Email:** `priya.joshi@gmail.com`
- **Password:** `patient123`
- **Age:** 55, Female
- **Conditions:** Diabetes Type 2
- **Doctor:** Dr. Raj Patel
- **Prescriptions:** Metformin 500mg, Glimepiride 2mg
- **Appointments:** 1 upcoming (Nov 20)

#### Amit Shah
- **Email:** `amit.shah@gmail.com`
- **Password:** `patient123`
- **Age:** 38, Male
- **Conditions:** Hypertension
- **Doctor:** Dr. Priya Sharma
- **Prescriptions:** Lisinopril 10mg
- **Appointments:** 1 completed (Oct 25)

---

## 📊 Database Contents

- **1 Admin** with full system access
- **3 Doctors** across different specializations
- **5 Patients** with various conditions
- **7 Appointments** (mix of scheduled and completed)
- **5 Medical Records** with clinical notes
- **7 Active Prescriptions**
- **5 System Logs** tracking user activities

---

## 🔄 Testing Scenarios

### Doctor Portal
1. Login as **Dr. Priya Sharma** to see cardiac patients
2. View appointments for Ravi Mehta
3. Add new prescriptions or medical records
4. Check patient history with medications

### Patient Portal
1. Login as **Ravi Mehta** to see full medical history
2. View 2 active prescriptions
3. Check upcoming appointment on Nov 15
4. Access medical records with clinical notes

### Admin Portal
1. Login as **admin@medistore.com**
2. View all users (3 doctors, 5 patients)
3. Monitor appointments across all doctors
4. Check system logs for activities
5. Manage user accounts

---

## 🎯 Features to Test

### Appointments
- **Scheduled:** 4 upcoming appointments
- **Completed:** 3 past appointments
- View from patient, doctor, and admin perspectives

### Prescriptions
- Active medications for all patients
- Different dosages and durations
- Medication instructions included

### Medical Records
- Clinical notes from doctors
- Patient self-reported data
- File attachment capability (test by adding new records)

### Notifications
- Upcoming appointments
- New prescriptions
- Medical record updates

---

## 🚀 How to Re-seed Database

If you need to reset the database with fresh test data:

```bash
cd medistore_backend
node seed-data.js
```

This will:
1. Clear all existing data
2. Create fresh test accounts
3. Populate with sample medical data
4. Display credentials summary

---

## 📝 Notes

- All passwords are simple for testing: `admin123`, `doctor123`, `patient123`
- Data includes realistic Indian names and Mumbai addresses
- Dates are set around current date (November 2025)
- Medical information is fictitious but realistic
- System is fully populated to test all features

---

**Happy Testing! 🎉**
