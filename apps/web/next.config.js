/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  transpilePackages: ['@aramis/shared', '@aramis/ui', '@aramis/config'],
};

module.exports = nextConfig;
