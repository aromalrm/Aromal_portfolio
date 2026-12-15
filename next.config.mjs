/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.simpleicons.org" },
      { protocol: "https", hostname: "i.scdn.co" }, // Spotify album art
    ],
  },
  // Standalone HTML case studies served at /maximem, /nometria, /rumik, /isomorph, /sidecar and /revrag
  async rewrites() {
    return [
      { source: "/maximem", destination: "/maximem/index.html" },
      { source: "/vobiz", destination: "/vobiz/index.html" },
      { source: "/nometria", destination: "/nometria/index.html" },
      { source: "/isomorph", destination: "/isomorph/index.html" },
      { source: "/rumik", destination: "/rumik/index.html" },
      { source: "/sidecar", destination: "/sidecar/index.html" },
      { source: "/revrag", destination: "/revrag/index.html" },
    ];
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

export default nextConfig;
