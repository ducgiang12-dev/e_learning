import api from './api';

export interface User {
  id?: string | number;
  user_id?: string;
  username: string;
  email: string;
  full_name?: string | null;
  role: 'admin' | 'user';
  avatar_url?: string | null;
}

export interface LoginResponse {
  token: string;
  user: User;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const authService = {
  async login(email: string, password: string, rememberMe: boolean = true): Promise<LoginResponse> {
    const response = await api.post<ApiResponse<LoginResponse>>('/auth/login', {
      email,
      password,
    });
    const { user, token } = response.data.data;
    
    // Ensure user has id field (map user_id to id if needed)
    const transformedUser = {
      ...user,
      id: (user as any).user_id || (user as any).id,
    } as User;
    
    if (typeof window !== 'undefined' && token) {
      // Token is always saved to localStorage (expires in 7 days anyway)
      // The rememberMe flag mainly controls whether to save email for convenience
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(transformedUser));
    }
    return { user: transformedUser, token };
  },

  async register(
    username: string,
    email: string,
    password: string,
    fullName?: string
  ): Promise<LoginResponse> {
    const response = await api.post<ApiResponse<LoginResponse>>('/auth/register', {
      username,
      email,
      password,
      full_name: fullName,
    });
    const { user, token } = response.data.data;
    
    // Ensure user has id field (map user_id to id if needed)
    const transformedUser = {
      ...user,
      id: (user as any).user_id || (user as any).id,
    } as User;
    
    if (typeof window !== 'undefined' && token) {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(transformedUser));
    }
    return { user: transformedUser, token };
  },

  logout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Optionally remove remembered email on logout
      // localStorage.removeItem('rememberedEmail');
    }
  },

  getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token');
    }
    return null;
  },

  getUser(): User | null {
    if (typeof window !== 'undefined') {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        try {
          return JSON.parse(userStr);
        } catch {
          return null;
        }
      }
    }
    return null;
  },

  isAuthenticated(): boolean {
    return !!this.getToken();
  },
};
