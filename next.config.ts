import type { NextConfig } from "next";

/* Locally, keep development and production build output in separate
 * directories. By default both `next dev` and `next build` write to `.next`;
 * running one after the other leaves mismatched chunks behind and the dev
 * server fails with "Cannot read properties of undefined (reading 'call')".
 *
 * On Vercel the platform expects the default `.next`, so the split is off there. */
const nextConfig: NextConfig = {
  ...(process.env.VERCEL ? {} : {
    distDir: process.env.NODE_ENV === "production" ? ".next-prod" : ".next-dev",
  }),
  // PGlite is the local-only database (WASM + data files). Never bundle it.
  serverExternalPackages: ["@electric-sql/pglite"],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "raw.githubusercontent.com" }],
  },
};

export default nextConfig;
