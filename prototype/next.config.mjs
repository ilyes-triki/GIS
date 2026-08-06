/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep the native Postgres driver on the server only
  experimental: {
    serverComponentsExternalPackages: ["pg"],
  },
};

export default nextConfig;
