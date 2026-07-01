// Production URLs - hardcoded for deployment
const isProduction = typeof window !== 'undefined' && window.location.hostname !== 'localhost';

export const env = {
  apiUrl: isProduction 
    ? 'https://smartlearnvn.site/api' 
    : (import.meta.env.VITE_API_URL || 'http://localhost:3000/api'),
  appName: import.meta.env.VITE_APP_NAME || 'Smart Programming Platform',
  imageBaseUrl: isProduction 
    ? 'https://smartlearnvn.site' 
    : (import.meta.env.VITE_IMAGE_BASE_URL || 'http://localhost:3000'),
};

// Log env values on module load
console.log('[ENV] Environment configuration', {
  apiUrl: env.apiUrl,
  appName: env.appName,
  imageBaseUrl: env.imageBaseUrl,
  rawEnv: {
    VITE_API_URL: import.meta.env.VITE_API_URL,
    VITE_APP_NAME: import.meta.env.VITE_APP_NAME,
    VITE_IMAGE_BASE_URL: import.meta.env.VITE_IMAGE_BASE_URL,
  },
});

// Helper function to build full image URL
export function getImageUrl(relativePath?: string | null): string {
  console.log('[ENV] getImageUrl called', {
    relativePath,
    imageBaseUrl: env.imageBaseUrl,
  });

  if (!relativePath) {
    console.log('[ENV] Empty relative path, returning empty string');
    return '';
  }
  
  // If it's already a full URL (starts with http:// or https://), return as is
  if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
    console.log('[ENV] Path is already a full URL, returning as is', { relativePath });
    return relativePath;
  }
  
  // Otherwise, prepend base URL
  const baseUrl = env.imageBaseUrl.replace(/\/$/, ''); // Remove trailing slash
  const path = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
  const fullUrl = `${baseUrl}${path}`;
  
  console.log('[ENV] Constructed full URL', {
    relativePath,
    baseUrl,
    path,
    fullUrl,
  });

  return fullUrl;
}
