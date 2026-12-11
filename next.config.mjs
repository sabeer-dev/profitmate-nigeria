/** @type {import('next').NextConfig} */
const isGitHubPages = process.env.GITHUB_PAGES === "true";
const isCapacitorBuild = process.env.CAPACITOR_BUILD === "true";

const nextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_APP_BASE_PATH: isGitHubPages ? "/profitmate-nigeria" : "",
    NEXT_PUBLIC_APP_TRAILING_SLASH:
      isGitHubPages || isCapacitorBuild ? "true" : "false",
    NEXT_PUBLIC_CAPACITOR_BUILD: isCapacitorBuild ? "true" : "false",
  },
  // GitHub Pages serves this project from a repository subpath.
  // Local dev/build stay unchanged; only the Pages workflow sets GITHUB_PAGES=true.
  ...(isGitHubPages || isCapacitorBuild
    ? {
        output: "export",
        trailingSlash: true,
        images: { unoptimized: true },
        ...(isGitHubPages ? { basePath: "/profitmate-nigeria" } : {}),
      }
    : {
        async redirects() {
          return [
            {
              source: "/apk",
              destination:
                "https://github.com/sabeer-dev/profitmate-nigeria/releases/download/android-latest/business-record-android.apk",
              permanent: false,
            },
          ];
        },
      }),
};

export default nextConfig;
