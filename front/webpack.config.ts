import path from 'path';
import { fileURLToPath } from 'url';
import { Configuration as WebpackConfiguration } from 'webpack';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { Configuration as WebpackDevServerConfiguration } from 'webpack-dev-server';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import ForkTsCheckerWebpackPlugin from 'fork-ts-checker-webpack-plugin';

interface Configuration extends WebpackConfiguration {
  devServer?: WebpackDevServerConfiguration;
}

const config = (_env: { development?: boolean; production?: boolean }): Configuration => {
  const isDev = !_env?.production;

  return {
    mode: isDev ? 'development' : 'production',
    devtool: isDev ? 'eval-source-map' : false,
    entry: './client.tsx',
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: '[name].[contenthash].js',
      publicPath: '/',
      clean: true,
    },
    resolve: {
      extensions: ['.tsx', '.ts', '.js', '.jsx'],
      alias: {
        '@pages': path.resolve(__dirname, 'pages'),
        '@layouts': path.resolve(__dirname, 'layouts'),
        '@components': path.resolve(__dirname, 'components'),
        '@hooks': path.resolve(__dirname, 'hooks'),
        '@utils': path.resolve(__dirname, 'utils'),
        '@typings': path.resolve(__dirname, 'typings'),
      },
    },
    module: {
      rules: [
        {
          test: /\.(tsx?|jsx?)$/,
          loader: 'babel-loader',
          options: {
            presets: [
              ['@babel/preset-env', { targets: { browsers: ['last 2 versions'] }, modules: false }],
              ['@babel/preset-react', { runtime: 'automatic' }],
              '@babel/preset-typescript',
            ],
            plugins: ['@emotion/babel-plugin'],
          },
          exclude: /node_modules/,
        },
        {
          test: /\.css$/,
          use: ['style-loader', 'css-loader'],
        },
        {
          test: /\.(png|svg|jpg|jpeg|gif)$/i,
          type: 'asset/resource',
        },
      ],
    },
    plugins: [
      new HtmlWebpackPlugin({ template: './index.html' }),
      new ForkTsCheckerWebpackPlugin({
        async: isDev,
        typescript: {
          configFile: path.resolve(__dirname, 'tsconfig.json'),
          diagnosticOptions: { semantic: true, syntactic: true },
        },
      }),
    ],
    devServer: {
      port: 3090,
      hot: true,
      historyApiFallback: true,
      proxy: [
        {
          context: ['/api'],
          target: 'http://localhost:3095',
          changeOrigin: true,
        },
        {
          context: ['/uploads'],
          target: 'http://localhost:3095',
          changeOrigin: true,
        },
        {
          context: ['/socket.io'],
          target: 'http://localhost:3095',
          ws: true,
          changeOrigin: true,
        },
      ],
    },
    optimization: isDev
      ? undefined
      : {
          splitChunks: {
            chunks: 'all',
            cacheGroups: {
              vendor: { test: /[\\/]node_modules[\\/]/, name: 'vendors', chunks: 'all' },
            },
          },
        },
  };
};

export default config;
