# Business Record

Business Record is a mobile-first profit calculator and lightweight business record app for Nigerian entrepreneurs. It includes a real-data dashboard, saved profit calculations, a local expense ledger, and an installable Progressive Web App.

## Features

- Calculates revenue, product costs, additional costs, profit or loss, margin, and per-item profit.
- Keeps existing `profitmate:ng:calculations:v1` records compatible in browser storage.
- Searches and date-filters saved calculation records; opens details, edits, shares, and deletes them.
- Saves categorized expenses and summarizes them by month.
- Shows dashboard totals and recent activity derived from the calculations and expenses saved on the device.
- Supports PWA installation, an offline app shell, and iPhone/iPad Home Screen instructions.
- Uses the existing blue-and-white branding and a mobile bottom navigation.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Build and deployment

For Vercel, use the standard Next.js build command:

```bash
npm run build
npm run start
```

Deploy to HTTPS for PWA installation and service-worker support. `localhost` is also treated as a secure development origin.

GitHub Pages static export remains supported:

```powershell
$env:GITHUB_PAGES="true"; npm run build
```

The GitHub Pages workflow builds `out` with the `/profitmate-nigeria` base path.

## Android packaging

Capacitor is configured with application ID `com.businessrecord.app`. To generate the web export, add the Android platform, and sync it:

```bash
npm run build:capacitor
npx cap add android
npm run cap:sync
npm run cap:open
```

Android Studio and a compatible Android SDK/JDK are required to run an emulator or build an APK. The application uses an exported local web bundle; it does not point the native WebView at a remote server. After changing the web app, run the Capacitor build and sync again.

## Data, privacy, and current limitations

The inspected project contains no Supabase client, database schema, authentication, API, or environment configuration. To avoid fabricating backend functionality or changing customer data, calculations, expenses, and the optional business profile are currently stored in browser `localStorage` on the device. They are not encrypted for multiple people sharing a device, backed up, or synchronized. The service worker caches only public app pages and static assets; it does not cache customer records.

The app does not currently have login, registration, password reset, multi-user isolation, Supabase writes, or cross-device/offline queue synchronization. Records saved while offline are saved on the device and are never described as server-synced. Configure and verify the actual Supabase project, schema, RLS policies, and authentication before adding cloud account features.
