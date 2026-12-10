/** @type {import('next').NextConfig} */
const isGitHubPages = process.env.GITHUB_PAGES === "true";

const nextConfig = {
  reactStrictMode: true,
  // GitHub Pages serves this project from a repository subpath.
  // Local dev/build stay unchanged; only the Pages workflow sets GITHUB_PAGES=true.
  ...(isGitHubPages
    ? {
        output: "export",
        basePath: "/profitmate-nigeria",
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
