// The root entry also serves admin sign-in when nested Pages URLs are unavailable.
export const adminSite = document.documentElement.hasAttribute('data-admin') ||
  new URLSearchParams(location.search).get('portal') === 'admin';

export function portalUrl(key) {
  const root = new URL(import.meta.env.BASE_URL, location.origin);
  if (key === 'admin') root.searchParams.set('portal', 'admin');
  else root.hash = 'sign-in/' + key;
  return root.href;
}
