import type { APIRoute } from 'astro';
import universities from '../data/universities.json';
import { CAREERS } from '../domain/careers';
import { to } from '../domain/links';

export const GET: APIRoute = ({ site }) => {
  const paths = ['/', '/start/', '/careers/', '/universities/', '/about/', ...CAREERS.map((c) => `/careers/${c.slug}/`), ...universities.map((u) => `/universities/${u.slug}/`)];
  const urls = paths.map((p) => `<url><loc>${new URL(to(p), site).href}</loc></url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
};
