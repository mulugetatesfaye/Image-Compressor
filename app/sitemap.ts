import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://imagecompressor.app';
  
  const routes = ['', '/features', '/faq', '/about', '/privacy-policy', '/terms', '/compress'];
  
  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1 : route === '/compress' ? 0.9 : 0.8,
  }));
}