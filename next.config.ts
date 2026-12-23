import type { NextConfig } from 'next';
// bullmq is loaded from node_modules at runtime instead of bundled (it has optional native/Valkey imports).
const nextConfig: NextConfig = { typedRoutes: true, serverExternalPackages: ['bullmq'] };
export default nextConfig;
