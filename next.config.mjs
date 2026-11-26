/** @type {import('next').NextConfig} */
const nextConfig = {
  // react-leaflet maps don't like the strict-mode double mount in dev
  reactStrictMode: false,
}

export default nextConfig
