export const getFileUrl = (path) => {
  if (!path) return '';
  const normalized = path.replace(/\\/g, '/').trim();
  const baseUrl = (import.meta.env.VITE_API_URL || 'https://api.praxis.org.in/api').replace(/\/api\/?$/, '');

  const uploadsMatch = normalized.match(/\/?(uploads\/.*)$/i);
  if (uploadsMatch) {
    const relativeUploadPath = `/${uploadsMatch[1]}`;
    if (
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ) {
      return `${baseUrl}${relativeUploadPath}`;
    }
    return relativeUploadPath;
  }

  if (normalized.startsWith('http://') || normalized.startsWith('https://')) {
    return normalized;
  }
  return `${baseUrl}/${normalized.replace(/^\/+/, '')}`;
};
