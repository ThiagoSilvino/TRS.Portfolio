/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [{ source: '/tools', destination: '/toolindex', permanent: true }];
  },
  async rewrites() {
    return [
      { source: '/tasteindex', destination: '/tasteindex/index.html' },
      { source: '/toolindex', destination: '/tools.html' },
      { source: '/readingroom', destination: '/readingroom/publications.html' },
      { source: '/tools/fritexplorer', destination: '/fritexplorer.html' },
      { source: '/tools/StarryNight', destination: '/starry.html' },
    ];
  },
};
module.exports = nextConfig;
