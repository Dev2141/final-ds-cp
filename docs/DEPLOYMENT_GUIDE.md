# NEXUSNET Production Deployment Guide (Supabase + Render + Vercel)

This guide walks you through deploying NEXUSNET completely free using **Supabase** (PostgreSQL), **Render** (FastAPI backend), and **Vercel** (Vite + React frontend).

---

## Architecture Flow

```
[ Operator Web Browser ]
           │
           ▼
[ Vercel (Frontend SPA) ]
  URL: https://nexusnet.vercel.app
           │ (HTTPS API Calls)
           ▼
[ Render (FastAPI Backend + ML Engine) ]
  URL: https://nexusnet-backend.onrender.com
           │
           ▼
[ Supabase (PostgreSQL Database) ]
  URI: postgresql://postgres:PASSWORD@db.xxx.supabase.co:5432/postgres
  Tables: assets, operator_intelligence, sample_asset_histories, action_tickets, batch_uploads
```

---

## Step 1: Set Up Supabase (Database)

1. Go to [https://supabase.com](https://supabase.com) and sign in (Free account, no credit card required).
2. Click **New Project**:
   - **Name**: `nexusnet-db`
   - **Database Password**: Set a strong password (save this password!).
   - **Region**: Choose a region close to you (e.g. `ap-south-1` Mumbai or `us-east-1` US East).
3. Once the database is ready (takes ~1 minute), get your connection string:
   - Go to **Project Settings** (gear icon at the bottom left) $\rightarrow$ **Database**.
   - Scroll down to **Connection String** $\rightarrow$ Click the **URI** tab.
   - Copy the URI string. It looks like:
     ```
     postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
     ```
   - Replace `[YOUR-PASSWORD]` with the actual password you created.
4. Seed your database from your local machine:
   - Open your terminal in the `NEXUSNET-DSA-cp-main` folder.
   - Run the automated seeder script:
     ```bash
     python scripts/seed_supabase.py --db-url "postgresql://postgres:YOUR_PASSWORD@db.xxx.supabase.co:5432/postgres"
     ```
   - The script will automatically execute `database/schema.sql`, create the 5 tables with performance indexes, and bulk-insert your 14,000 network assets and 3,500 precomputed intelligence records.

---

## Step 2: Deploy Backend to Render

1. Push your project to GitHub (if not already done).
2. Go to [https://render.com](https://render.com) and sign in.
3. Click **New +** $\rightarrow$ **Web Service**:
   - Connect your GitHub repository: `NEXUSNET-DSA-cp-main`.
   - **Name**: `nexusnet-backend`
   - **Region**: Select the same region as Supabase (e.g., `Oregon` or `Ohio`).
   - **Environment**: Choose **Docker** (Render will automatically detect the root `Dockerfile`).
   - **Plan Type**: **Free** (512 MB RAM).
4. Scroll down to **Environment Variables**:
   - Add Variable 1:
     - **Key**: `DATABASE_URL`
     - **Value**: Your Supabase connection URI from Step 1 (`postgresql://postgres:PASSWORD@db...`).
   - Add Variable 2:
     - **Key**: `ALLOWED_ORIGINS`
     - **Value**: `*`
5. Click **Deploy Web Service**:
   - Render will build the container, install dependencies, load the ML model into memory, and connect to Supabase.
   - Once deployment completes, copy your live backend URL from the top of the Render dashboard (e.g. `https://nexusnet-backend.onrender.com`).
   - Verify by visiting: `https://nexusnet-backend.onrender.com/api/health` in your browser. You should see `{"status":"ok","mode":"cloud_db"}` or similar healthy response!

---

## Step 3: Deploy Frontend to Vercel

1. Go to [https://vercel.com](https://vercel.com) and sign in.
2. Click **Add New...** $\rightarrow$ **Project**:
   - Import your GitHub repository.
3. In the project configuration:
   - **Framework Preset**: **Vite**
   - **Root Directory**: Click `Edit` and select `frontend` (or leave as root if using the root `vercel.json`).
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Expand **Environment Variables**:
   - **Key**: `VITE_API_URL`
   - **Value**: Your Render live URL from Step 2 (e.g. `https://nexusnet-backend.onrender.com`).
5. Click **Deploy**:
   - Vercel builds the React frontend in ~30 seconds and outputs your live public URL (e.g. `https://nexusnet.vercel.app`).

---

## Step 4: Final Link (CORS Whitelist)

1. Open your live Vercel URL in your browser (e.g. `https://nexusnet.vercel.app`).
2. Verify:
   - **Overview Page**: KPIs, regional health bars, and fleet health distribution load live from Supabase.
   - **Global Map**: All geographic coordinates and status markers render smoothly.
   - **Batch Upload**: Drag and drop any network telemetry CSV in the Overview section. The backend evaluates it through the ML model and permanently commits the newly uploaded assets to your Supabase PostgreSQL database.
   - **Asset Detail**: Navigate to any asset page (`/assets/NEX-00010`) to see AI Prediction and AI Narrative side by side with compact Operator Actions below.
