import type { APIRoute } from 'astro';
import { to } from '../domain/links';
export const GET: APIRoute = ({ site }) => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL(to('/sitemap.xml'), site).href}\n`);
