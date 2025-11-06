# MediStore — MERN Stack Application

MediStore is a full-stack hospital management system built using the MERN stack (MongoDB, Express.js, React.js, Node.js).  
It supports three roles: Admin, Doctor, and Patient. The app provides authentication, appointment management, and CRUD operations for medical records.  
The project is fully deployed using Railway (backend), Vercel (frontend), and MongoDB Atlas (database).

---

## Tech Stack

| Component | Technology |
|------------|-------------|
| Frontend | React.js (Vite) |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| Deployment | Railway (Backend), Vercel (Frontend) |
| Version Control | Git + GitHub |

---

## Features

**Admin**
- Manage doctors, patients, and appointments  
- Access all system data  

**Doctor**
- View and update patient medical records  
- Create and manage appointments  

**Patient**
- Register, log in, and book appointments  
- Access personal medical history  

---

## Deployment Links

**Frontend:** [https://medistore-kjsse.vercel.app]
**Backend:** [https://medistorekjsse-production.up.railway.app/api]

---

## Environment Variables

**Backend (.env):**
MONGODB_URI=<your MongoDB connection string>
JWT_SECRET=medistore_secret_key_2025
PORT=5001

**Frontend (.env):**
VITE_API_URL=https://medistorekjsse-production.up.railway.app/api

---

## Running Locally

1. Clone the repository:
git clone https://github.com/RN90210/medistore_kjsse.git
cd medistore_kjsse

2. Install dependencies:
npm install
cd medistore_backend
npm install

3. Add environment variables as shown above.

4. Start the backend:
cd medistore_backend
npm run dev

5. Start the frontend:
cd ..
npm run dev

6. Visit: [http://localhost:5173]

---

## Documentation

- Experiment Report: `docs/Experiment8_Deployment_Report.pdf`
- Screenshots: `docs/screenshots/`

---

## Author

**Saad Waghoo**   
GitHub: [https://github.com/RN90210]
