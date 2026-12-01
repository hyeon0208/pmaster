import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // A parent folder also has a package-lock.json (pmaster root, or the project root after copying).
  turbopack: { root: import.meta.dirname },
}

export default nextConfig
