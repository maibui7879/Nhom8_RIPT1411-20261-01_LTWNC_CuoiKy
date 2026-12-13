import path from "node:path";

/** @type {import("next").NextConfig} */
const nextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      {
        source: "/dashboard/instructor/learners",
        destination: "/dashboard/instructor/reports",
        permanent: false,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: [
          {
            loader: "@tailwindcss/turbopack",
            // Keep generated .next files/logs outside the class scanner's
            // watched directories to avoid triggering another compilation.
            options: { base: path.resolve(process.cwd(), "src") },
          },
        ],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
