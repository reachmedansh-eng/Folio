import { Config } from '@remotion/cli/config'
import { enableTailwind } from '@remotion/tailwind-v4'
import webpack from 'webpack'

Config.setVideoImageFormat('jpeg')
Config.setOverwriteOutput(true)

Config.overrideWebpackConfig((config) => {
  const withTailwind = enableTailwind(config)
  return {
    ...withTailwind,
    plugins: [
      ...(withTailwind.plugins ?? []),
      // The app is written for Vite; videos run it as a production build with no backend.
      new webpack.DefinePlugin({
        'import.meta.env.DEV': 'false',
        'import.meta.env.PROD': 'true',
        'import.meta.env.BASE_URL': JSON.stringify('/'),
        'import.meta.env.VITE_SUPABASE_URL': 'undefined',
        'import.meta.env.VITE_SUPABASE_ANON_KEY': 'undefined',
      }),
    ],
  }
})
