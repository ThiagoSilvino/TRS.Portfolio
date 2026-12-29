/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      { source: '/tasteindex', destination: '/tasteindex/index.html' },
      { source: '/tools', destination: '/tools.html' },
      { source: '/tools/fritexplorer', destination: '/fritexplorer.html' },
      { source: '/tools/StarryNight', destination: '/starry.html' },
    ];
  },
};
module.exports = nextConfig;
