# Deployment Guide for MediStore

## Step 1: MongoDB Atlas Setup

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a new account or sign in
3. Create a new cluster (Free tier is sufficient)
4. Click "Connect" and choose "Connect your application"
5. Copy the connection string
6. Replace `<password>` with your database password
7. Save this URI for later use

## Step 2: Backend Deployment (Railway)

1. Go to [Railway](https://railway.app/)
2. Sign up with your GitHub account
3. Click "New Project" → "Deploy from GitHub repo"
4. Select your repository
5. Configure the following environment variables:
   - `MONGODB_URI`: (paste your MongoDB connection string)
   - `JWT_SECRET`: (generate a secure random string)
   - `PORT`: 5000
6. Click Deploy

## Step 3: Frontend Deployment (Vercel)

1. Go to [Vercel](https://vercel.com/)
2. Sign up with your GitHub account
3. Click "New Project" → Import your repository
4. Configure the following environment variables:
   - `VITE_API_URL`: (your Railway backend URL)/api
5. Click Deploy

## Step 4: Verify Deployment

1. Test the frontend URL provided by Vercel
2. Test user registration and login
3. Test all CRUD operations
4. Monitor the logs in both Railway and Vercel dashboards

## Troubleshooting

If you encounter any issues:

1. Check the deployment logs in Vercel/Railway
2. Verify environment variables are set correctly
3. Check MongoDB Atlas connection
4. Verify CORS settings if API calls fail
5. Check browser console for frontend errors

## Important Notes

- The free tier of Railway has usage limits
- MongoDB Atlas free tier has storage limits
- Keep your environment variables secure
- Regular monitoring of logs is recommended