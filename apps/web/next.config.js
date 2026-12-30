const nextConfig = {
  transpilePackages: ['three'],
  async headers() {
    return [{
      source: '/assets/android/Trampos-1.0.0.apk',
      headers: [
        { key: 'Content-Type', value: 'application/vnd.android.package-archive' },
        { key: 'Content-Disposition', value: 'attachment; filename="Trampos-1.0.0.apk"' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
      ],
    }];
  },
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

