/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow API routes to receive files up to 10MB
  api: {
    bodyParser: {
      sizeLimit: '10mb',
    },
  },
};

module.exports = nextConfig;
