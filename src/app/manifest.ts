import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Snooker World', short_name: 'Snooker World', start_url: '/hi', display: 'standalone',
    background_color: '#07100D', theme_color: '#07100D', lang: 'hi',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
  };
}
