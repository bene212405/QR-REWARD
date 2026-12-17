# Deploying FuzzMade by J&Y Loyalty Card to Vercel

This project is pre-configured for **Vercel** (`vercel.json` + `api/index.js`) with **Supabase (Postgres)** or **Redis** for permanent cloud storage.

## 1. Connect to Vercel
Import your GitHub repository (`bene212405/QR-REWARD`) in [Vercel](https://vercel.com/new).

## 2. Connect Free Persistent Storage (Supabase — Recommended)
### Option A: Via Vercel Storage (Easiest — Zero SQL needed)
1. Open your project in the **Vercel Dashboard**.
2. Go to the **Storage** tab &rarr; **Create Database / Browse Marketplace** &rarr; select **Supabase** (Free tier).
3. Create and connect it to your project (Production + Preview).
   - Vercel automatically injects `POSTGRES_URL` (the table `fuzzmade_state` is created automatically on first load).
4. **Redeploy** once in the **Deployments** tab.

### Option B: Manual Supabase Project (`supabase.com`)
1. Create a free project on [supabase.com](https://supabase.com).
2. Either:
   - Copy the Postgres **Connection string** (Transaction/Session pooler) into Vercel **Settings &rarr; Environment Variables** as `POSTGRES_URL` (table auto-creates!), **OR**
   - Run `supabase-setup.sql` in Supabase **SQL Editor** and add `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` to Vercel Environment Variables.
3. **Redeploy** once so the environment variables take effect.

## 3. Separate URLs & First Setup
- **Customer Link (QR Code):** `https://your-site.vercel.app/` (no admin button shown to customers)
- **Seller Admin Link (Private):** `https://your-site.vercel.app/admin`

1. Open your live **`/admin`** link and enter default PIN `1234`.
2. Go to **Shop QR & Rewards** to:
   - Change your **Admin PIN**
   - Set your **3rd Petal Mini-Perk**, **6th Center Bloom Reward**, and **Messenger Link**
   - Download your **General Shop QR PNG** for your FB/IG bio & packaging.
