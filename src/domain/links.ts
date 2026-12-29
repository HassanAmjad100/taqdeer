const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Every internal link goes through here, so the site can live in a subfolder. */
export function to(path: string): string {
  // The portable build has no fixed address: links are worked out from the page's own depth.
  if (import.meta.env['PUBLIC_PORTABLE'] && typeof document !== 'undefined') {
    const [, folder = '/', rest = ''] = /^([^?#]*)(.*)$/.exec(path) ?? [];
    return `${document.documentElement.dataset['root'] ?? './'}${folder.slice(1)}index.html${rest}`;
  }
  return `${base}${path}`;
}
