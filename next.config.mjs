/** @type {import('next').NextConfig} */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  : null;

const nextConfig = {
  allowedDevOrigins: ["10.54.52.168", "192.168.1.160", "localhost"],
  /* config options here */
  images: {
    remotePatterns: supabaseUrl
      ? [
        {
          protocol: supabaseUrl.protocol.slice(0, -1),
          hostname: supabaseUrl.hostname,
          port: supabaseUrl.port,
          pathname: "/storage/v1/object/public/**",
          search: "",
        },
      ]
      : [],
  },
  experimental: {
    agentFeedback: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;