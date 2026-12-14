/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.simpleicons.org" },
      { protocol: "https", hostname: "i.scdn.co" }, // Spotify album art
    ],
  },
  // Standalone HTML case study served at /maximem
  async rewrites() {
    return [{ source: "/maximem", destination: "/maximem/index.html" }];
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

export default nextConfig;
