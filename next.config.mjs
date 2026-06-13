/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next.js 14 uses experimental.serverComponentsExternalPackages
  // (renamed to serverExternalPackages in Next.js 15)
  experimental: {
    serverComponentsExternalPackages: [
      '@xenova/transformers',
      'sharp',
      'onnxruntime-node',
      'mammoth',
      'unpdf',
      'officeparser',
      'xlsx',
    ],
  },

  webpack(config, { isServer }) {
    // Stub out browser-only canvas/encoding modules that pdfjs-dist
    // tries to import but are never needed in a Node.js context.
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas: false,
      encoding: false,
      // Keep onnxruntime-node external on the server side
      ...(isServer ? { 'onnxruntime-node': false } : {}),
    };

    // Let webpack handle native .node binary addons via node-loader
    config.module.rules.push({
      test: /\.node$/,
      use: 'node-loader',
    });

    return config;
  },
};

export default nextConfig;
