/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  images: {
    domains: ['images.unsplash.com'],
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
    // Enable legacy peer dependencies
    config.resolve = {
      ...config.resolve,
      extensionAlias: {
        '.js': ['.js', '.ts', '.tsx']
      },
      fallback: {
        ...config.resolve?.fallback,
        '@tauri-apps/api': false,
      }
    }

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