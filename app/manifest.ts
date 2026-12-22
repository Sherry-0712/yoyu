import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '日日有餘', short_name: '日日有餘', description: '我的療癒系財務手帳', start_url: '/', display: 'standalone', lang: 'zh-Hant',
    background_color: '#FFF9F0', theme_color: '#FFF9F0',
    icons: [192, 512].flatMap((s) => (['any', 'maskable'] as const).map((purpose) => ({ src: `/icons/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose }))),
  };
}
