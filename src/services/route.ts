export function getHashPath(hash = window.location.hash): string {
  const cleaned = hash.replace(/^#/, '') || '/';
  const [path] = cleaned.split('?');
  return path.startsWith('/') ? path : `/${path}`;
}

export function getHashQuery(hash = window.location.hash): URLSearchParams {
  return new URLSearchParams(hash.split('?')[1] || '');
}

export function navigate(path: string) {
  window.location.hash = `#${path}`;
}
