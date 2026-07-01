import api from './api';

export interface UploadResponse {
  path: string;
  filename: string;
  originalName: string;
  size: number;
  mimetype: string;
}

export async function uploadImage(file: File, type: 'courses' | 'lessons' | 'avatars' | 'general' = 'general'): Promise<UploadResponse> {
  console.log('[UPLOAD] Starting upload process', {
    fileName: file.name,
    fileSize: file.size,
    fileType: file.type,
    fileLastModified: new Date(file.lastModified).toISOString(),
    uploadType: type,
    timestamp: new Date().toISOString(),
  });

  const formData = new FormData();
  formData.append('image', file);
  formData.append('type', type);

  // Log FormData contents
  console.log('[UPLOAD] FormData created', {
    hasImage: formData.has('image'),
    hasType: formData.has('type'),
    typeValue: type,
  });

  try {
    console.log('[UPLOAD] Sending request to /upload/image', {
      url: '/upload/image',
      method: 'POST',
      dataType: 'FormData',
    });

    // Don't set Content-Type header - axios will automatically set it with boundary for FormData
    const response = await api.post<{ success: boolean; data: UploadResponse }>('/upload/image', formData);

    console.log('[UPLOAD] Upload successful!', {
      success: response.data.success,
      responseData: response.data.data,
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });

    return response.data.data;
  } catch (error: any) {
    console.error('[UPLOAD] Upload failed!', {
      errorMessage: error.message,
      errorName: error.name,
      responseStatus: error.response?.status,
      responseStatusText: error.response?.statusText,
      responseData: error.response?.data,
      requestURL: error.config?.url,
      requestMethod: error.config?.method,
      requestHeaders: error.config?.headers,
      fullError: error,
    });
    throw error;
  }
}

