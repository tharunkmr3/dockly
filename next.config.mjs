/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  output: 'export',  // Required for Tauri static exports
  images: {
    domains: ['images.unsplash.com', 'api.iconify.design'],
    unoptimized: true
  },
  experimental: {
    webpackBuildWorker: true,
    serverActions: {
      bodySizeLimit: '2mb'
    },
    esmExternals: true
  },
  typescript: {
    // !! WARN !!
    // Dangerously allow production builds to successfully complete even if
    // your project has type errors.
    ignoreBuildErrors: true,
  },
  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // your project has ESLint errors.
    ignoreDuringBuilds: true,
  },
  devIndicators: {
    position: "bottom-right"
  },
  webpack: (config) => {
    config.resolve = {
      ...config.resolve,
      extensionAlias: {
        '.js': ['.js', '.ts', '.tsx']
      },
      alias: {
        ...config.resolve?.alias,
        '@tauri-apps/api': '@tauri-apps/api',
        'react-server-dom-webpack/client': 'next/dist/compiled/react-server-dom-webpack/client'
      }
    };

    // Handle ESM modules
    config.module.rules.push({
      test: /\.m?js$/,
      type: "javascript/auto",
      resolve: {
        fullySpecified: false,
      },
    });

    // Add legacy module resolution
    config.module.rules.push({
      test: /\.(js|mjs|jsx|ts|tsx)$/,
      resolve: {
        fullySpecified: false,
      },
    });

    return config;
  },
  // Force Next.js to use port 3000
  env: {
    PORT: '3000'
  }
}

export default config 