import axios, { AxiosError } from 'axios';
import { env } from '../env';

const api = axios.create({
  baseURL: env.apiUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      const isFormData = config.data instanceof FormData;

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      // For FormData, don't set Content-Type - let browser set it with boundary
      if (isFormData) {
        console.log('[API] Request interceptor: FormData detected', {
          url: config.url,
          method: config.method,
          hasAuth: !!token,
          headersBefore: { ...config.headers },
        });
        delete config.headers['Content-Type'];
        console.log('[API] Content-Type header removed for FormData');

        // Log FormData contents if possible
        if (config.data instanceof FormData) {
          const formDataEntries: Record<string, any> = {};
          for (const [key, value] of config.data.entries()) {
            if (value instanceof File) {
              formDataEntries[key] = {
                dataType: 'File',
                name: value.name,
                size: value.size,
                mimeType: value.type,
              };
            } else {
              formDataEntries[key] = value;
            }
          }
          console.log('[API] FormData contents', formDataEntries);
        }
      } else {
        console.log('[API] Request interceptor', {
          url: config.url,
          method: config.method,
          dataType: typeof config.data,
          hasAuth: !!token,
          contentType: config.headers['Content-Type'],
        });
      }
    }
    return config;
  },
  (error) => {
    console.error('[API] Request interceptor error', { error });
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    console.log('[API] Response interceptor: success', {
      url: response.config.url,
      method: response.config.method,
      status: response.status,
      statusText: response.statusText,
      dataType: typeof response.data,
      hasData: !!response.data,
      responseData: response.data,
    });
    return response;
  },
  (error: AxiosError) => {
    console.error('[API] Response interceptor: error', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      statusText: error.response?.statusText,
      responseData: error.response?.data,
      message: error.message,
      code: error.code,
      is401: error.response?.status === 401,
    });

    // Only redirect to login on 401 if we're not already on the login page
    if (error.response?.status === 401) {
      console.log('[API] 401 Unauthorized');
      if (typeof window !== 'undefined') {
        console.log('[API] 401 Unauthorized - Clearing token but NOT redirecting globally');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        // window.location.href = '/login'; // REMOVED: Don't force redirect, let individual pages handle protection
      }
    }
    return Promise.reject(error);
  }
);

export default api;
