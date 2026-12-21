// The preview server alone sets __phonePreview, supplies these files and
// accepts the manifest's fixed launch URL. Do not claim the host's app
// identity in a Patch player, a public build, or a third-party embedding.
export function installMobileApp() {
  if (window.top !== window || window.__phonePreview !== true) return false;
  const { hostname, pathname, search } = location;
  if (pathname !== '/' && pathname !== '/index.html') return false;
  if (!/^(?:localhost|127\.0\.0\.1|\[::1\]|(?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+)$/.test(hostname)) return false;
  const query = new URLSearchParams(search);
  if (query.get('app') !== '1' || query.get('touch') !== '1' || !query.has('sandbox')) return false;
  if (document.querySelector('link[rel~="manifest"]')) return false;
  const add = (tag, attrs) => {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    document.head.append(el);
  };
  add('link', { rel: 'manifest', href: '/mobile.webmanifest' });
  add('link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/mobile/apple-touch-icon.png' });
  for (const [name, content] of [
    ['theme-color', '#100c22'],
    ['mobile-web-app-capable', 'yes'],
    ['apple-mobile-web-app-capable', 'yes'],
    ['apple-mobile-web-app-title', 'Small Magic'],
    ['apple-mobile-web-app-status-bar-style', 'black-translucent'],
  ]) add('meta', { name, content });
  return true;
}
