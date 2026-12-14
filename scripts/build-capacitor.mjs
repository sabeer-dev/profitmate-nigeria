import { mkdirSync, writeFileSync } from "node:fs";

// The Android app is a lightweight WebView wrapper around the live,
// server-backed Business Record site. Keeping the web app as the single
// source of truth means Supabase auth, RLS and server actions work exactly
// the same in the APK as they do on the website.

const target = (
  process.env.APK_TARGET_URL || "https://profitmate-nigeria.vercel.app/"
).trim();

const separator = target.includes("?") ? "&" : "?";
const destination = `${target}${separator}native=1`;

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#0f5f93" />
    <title>Business Record</title>
    <script>
      location.replace(${JSON.stringify(destination)});
    </script>
  </head>
  <body style="margin:0;font-family:system-ui,sans-serif;display:grid;place-items:center;height:100vh;color:#173b5e">
    Opening Business Record…
  </body>
</html>
`;

mkdirSync("out", { recursive: true });
writeFileSync("out/index.html", html, "utf8");
writeFileSync("out/404.html", html, "utf8");

console.log(`Capacitor web assets written to out/ (target: ${destination})`);
