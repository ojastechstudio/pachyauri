import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Pachhyauri — Handwoven Nepali Pashmina & Shawls',
    short_name: 'Pachhyauri',
    description:
      'Authentic handwoven Nepali pashmina shawls, bridal wraps, stoles, and heirloom gift sets from Kathmandu, Nepal.',
    start_url: '/',
    display: 'standalone',
    background_color: '#1C1110',
    theme_color: '#7D1010',
    icons: [
      {
        src: '/images/logo_english.jpeg',
        sizes: '512x512',
        type: 'image/jpeg',
      },
    ],
  };
}
