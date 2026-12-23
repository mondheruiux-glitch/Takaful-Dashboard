/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },
  turbopack: {},
  webpack: (config, { isServer, dev }) => {
    if (!isServer && !dev) {
      config.output.chunkFilename = "static/chunks/chunk-[contenthash].js";
    }
    return config;
  },
};

export default nextConfig;
