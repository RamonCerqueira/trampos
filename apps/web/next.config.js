const nextConfig = {
  transpilePackages: ['three'],
  async rewrites() {
    const apiUrl = process.env.API_URL ?? 'http://localhost:3815';
    return [
      {
        source: '/api/:path*',
        destination: `${apiUrl}/api/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;

