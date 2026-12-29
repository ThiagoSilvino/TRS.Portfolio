/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      { source: '/tasteindex', destination: '/tasteindex/index.html' },
      { source: '/tools/fritexplorer', destination: '/fritexplorer.html' },
    ];
  },
};
module.exports = nextConfig;
