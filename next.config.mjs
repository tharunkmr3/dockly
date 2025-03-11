import crypto from 'crypto';

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: false,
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
  webpack: (config, { isServer }) => {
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

    // Optimize chunks
    if (!isServer) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          chunks: 'all',
          minSize: 20000,
          maxSize: 244000,
          minChunks: 1,
          maxAsyncRequests: 30,
          maxInitialRequests: 30,
          cacheGroups: {
            default: false,
            vendors: false,
            framework: {
              chunks: 'all',
              name: 'framework',
              test: /(?<!node_modules.*)[\\/]node_modules[\\/](react|react-dom|scheduler|prop-types|use-subscription)[\\/]/,
              priority: 40,
              enforce: true,
            },
            lib: {
              test(module) {
                return module.size() > 160000 &&
                  /node_modules[/\\]/.test(module.identifier());
              },
              name(module) {
                const hash = crypto.createHash('sha1');
                hash.update(module.identifier());
                return hash.digest('hex').slice(0, 8);
              },
              priority: 30,
              minChunks: 1,
              reuseExistingChunk: true,
            },
            commons: {
              name: 'commons',
              minChunks: 2,
              priority: 20,
            },
            shared: {
              name(module, chunks) {
                return crypto
                  .createHash('sha1')
                  .update(chunks.reduce((acc, chunk) => acc + chunk.name, ''))
                  .digest('hex');
              },
              priority: 10,
              minChunks: 2,
              reuseExistingChunk: true,
            },
          },
        },
      };
    }

    return config;
  },
  // Force Next.js to use port 3000
  env: {
    PORT: '3000'
  }
}

export default config 