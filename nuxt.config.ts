export default defineNuxtConfig({
  ssr: true,
  modules: ['@nuxt/ui', 'nuxt-auth-utils'],
  colorMode: {
    preference: 'system',
    fallback: 'light',
    classSuffix: '',
  },
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    // 30 days; h3 also rejects older sealed sessions server-side, not only via cookie expiry.
    session: { maxAge: 60 * 60 * 24 * 30 }
  },
  // Nitro's esbuild defaults to es2019, which lacks the BigInt literals (10n) used for money math.
  nitro: { 
    preset: process.env.NITRO_PRESET || 'vercel',
    esbuild: { options: { target: 'es2022' } } },
  routeRules: {
    '/**': {
      headers: {
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
        // shortcut: no script-src yet (Nuxt inline payload needs a nonce/hash setup); add one when the CSP is tightened.
        'Content-Security-Policy': "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
        // Production builds only, so local http dev is never pinned to https.
        ...(process.env.NODE_ENV === 'production' ? { 'Strict-Transport-Security': 'max-age=31536000' } : {})
      }
    }
  },
  vite: {
    ssr: { noExternal: ['unctx'] }
  },
  app: {
    head: {
      htmlAttrs: { lang: 'vi' },
      title: 'MyRenewals',
      meta: [
        { name: 'description', content: 'Theo dõi chi phí định kỳ và các mốc gia hạn.' },
        { name: 'theme-color', content: '#f4f7fa', media: '(prefers-color-scheme: light)' },
        { name: 'theme-color', content: '#0c1620', media: '(prefers-color-scheme: dark)' },
      ]
    }
  }
})
