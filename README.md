# Household Information Assistant (খানা তথ্য সহকারী)

A modern, responsive Bengali & English web application for scanning Bangladesh National ID (NID) cards and Birth Registration Certificates locally in the browser using **Tesseract.js OCR**, editing extracted fields, and saving verified records securely.

> **Important Disclaimer:** OCR results are generated automatically for personal assistance only and are **not** officially verified by the Bangladesh government or any issuing authority.

## Features
- **Local Bengali + English OCR (`ben+eng`)** via Tesseract.js with canvas image preprocessing (grayscale, contrast enhancement, rotation)
- **Real Smart Scan Progress Modal** (`স্মার্ট AI স্ক্যান চলছে...`) bound directly to live Tesseract.js progress events
- **Dedicated NID Scanner & Birth Registration Scanner** (old and new 17-digit formats)
- **Protected Scan History** with live search, document-type filtering, copy actions, and delete confirmation
- **Live, Today's & Total Visitor Counter** (BroadcastChannel cross-tab sync locally, or aggregate Supabase RPC)
- **Light, Dark & System Default Themes** with `Noto Sans Bengali` typography and `#08634E` emerald accent
- **Dual Persistence Mode:** Works out of the box with secure browser-local storage (PBKDF2-hashed local accounts) and automatically switches to **Supabase Auth + PostgreSQL with RLS** when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured.

## Local Installation & Running

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Connecting Supabase (Optional Cloud Sync)

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the full contents of `supabase_schema.sql`. This creates `profiles`, `scan_records`, and `visitor_daily_counts` with Row Level Security (RLS) enabled.
3. In **Authentication → Providers**, keep **Email** enabled.
4. Copy your `.env.example` file to `.env`:
   ```env
   VITE_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
   VITE_SUPABASE_ANON_KEY="YOUR_PUBLIC_ANON_KEY"
   ```
   > **Security note:** Never place your `service_role` key in frontend code or any `VITE_*` environment variable.
5. Restart the dev server (`npm run dev`). The app will automatically use live Supabase Authentication and PostgreSQL storage.
