import { User, Session, AuthError } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';

export interface AppUser {
  id: string;
  email: string;
  role?: string;
}

const LOCAL_STORAGE_AUTH_USER_KEY = 'support_app_auth_user_v1';

export const authService = {
  // Get current session/user
  async getCurrentUser(): Promise<AppUser | null> {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          return {
            id: session.user.id,
            email: session.user.email || '',
            role: session.user.role || 'authenticated'
          };
        }
      } catch (err) {
        console.warn('Error fetching Supabase session, checking local fallback:', err);
      }
    }

    // Fallback: check local storage mock user session
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_AUTH_USER_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      console.error('Error reading local auth user:', e);
    }

    return null;
  },

  // Log in with email & password
  async login(email: string, password: string): Promise<{ user: AppUser | null; error?: string }> {
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: cleanPassword,
        });

        if (error) {
          // If Supabase returned an error (e.g. invalid credentials or user not found)
          return { user: null, error: error.message };
        }

        if (data.user) {
          const user: AppUser = {
            id: data.user.id,
            email: data.user.email || cleanEmail,
            role: data.user.role || 'authenticated'
          };
          localStorage.setItem(LOCAL_STORAGE_AUTH_USER_KEY, JSON.stringify(user));
          return { user };
        }
      } catch (err: any) {
        console.warn('Supabase auth exception, attempting local demo credentials:', err);
        return { user: null, error: err.message || 'Authentication failed' };
      }
    }

    // If Supabase client is not configured, support local agent login (e.g. adityajogdand15@gmail.com / 123456)
    if (cleanEmail === 'adityajogdand15@gmail.com' && cleanPassword === '123456') {
      const mockUser: AppUser = {
        id: 'user-aditya-101',
        email: 'adityajogdand15@gmail.com',
        role: 'agent'
      };
      localStorage.setItem(LOCAL_STORAGE_AUTH_USER_KEY, JSON.stringify(mockUser));
      return { user: mockUser };
    }

    // Generic local demo support
    if (cleanPassword.length >= 6) {
      const mockUser: AppUser = {
        id: `usr-${Date.now()}`,
        email: cleanEmail,
        role: 'agent'
      };
      localStorage.setItem(LOCAL_STORAGE_AUTH_USER_KEY, JSON.stringify(mockUser));
      return { user: mockUser };
    }

    return { user: null, error: 'Invalid login credentials. Please check your email and password.' };
  },

  // Log out
  async logout(): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.warn('Error during Supabase signOut:', err);
      }
    }

    localStorage.removeItem(LOCAL_STORAGE_AUTH_USER_KEY);
  },

  // Subscribe to auth state changes
  onAuthStateChange(callback: (user: AppUser | null) => void) {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          const user: AppUser = {
            id: session.user.id,
            email: session.user.email || '',
            role: session.user.role || 'authenticated'
          };
          localStorage.setItem(LOCAL_STORAGE_AUTH_USER_KEY, JSON.stringify(user));
          callback(user);
        } else {
          // If no active session
          const localRaw = localStorage.getItem(LOCAL_STORAGE_AUTH_USER_KEY);
          if (localRaw) {
            callback(JSON.parse(localRaw));
          } else {
            callback(null);
          }
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    }

    return () => {};
  }
};
