/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "localhost", port: "5013", pathname: "/uploads/**" },
      { protocol: "http", hostname: "localhost", port: "5177", pathname: "/uploads/**" },
    ],
  },
};

export default nextConfig;
