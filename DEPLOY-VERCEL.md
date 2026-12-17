# Deploying FuzzMade by J&Y Loyalty Card to Vercel

This project is pre-configured for **Vercel** (`vercel.json` + `api/index.js`) with **Upstash Redis** for permanent cloud storage.

## 1. Push or Upload to GitHub (or use Vercel CLI)
- If using GitHub: push this folder to a GitHub repository, then import it in [Vercel](https://vercel.com/new).
- If using Vercel CLI directly from this folder:
  ```powershell
  npx vercel --prod
  ```

## 2. Connect Free Persistent Storage (Important!)
Without a cloud database, Vercel's serverless filesystem resets after inactivity.
1. Open your project in the **Vercel Dashboard**.
2. Go to the **Storage** tab &rarr; **Browse Marketplace** &rarr; select **Upstash** (Serverless Redis, free tier).
3. Create a free Redis database and link it to your project (Production + Preview).
   - Vercel automatically adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`).
4. **Redeploy** once so the environment variables take effect.

## 3. Separate URLs & First Setup
- **Customer Link (QR Code):** `https://your-site.vercel.app/` (no admin button shown to customers)
- **Seller Admin Link (Private):** `https://your-site.vercel.app/admin`

1. Open your live **`/admin`** link and enter default PIN `1234`.
2. Go to **Shop QR & Rewards** to:
   - Change your **Admin PIN**
   - Set your **3rd Petal Mini-Perk**, **6th Center Bloom Reward**, and **Messenger Link**
   - Download your **General Shop QR PNG** for your FB/IG bio & packaging.
