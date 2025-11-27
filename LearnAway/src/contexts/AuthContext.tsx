import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Session, User, AuthError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: 'student' | 'teacher' | 'admin';
  school_name?: string | null;
  grade_level?: string | null;
  location?: string | null;
  phone_number?: string | null;
  avatar_url?: string | null;
  is_active: boolean;
  is_first_login?: boolean;
  temporary_password?: string | null;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (email: string, password: string, userData: Partial<Profile>) => Promise<{ data: any; error: AuthError | null }>;
  signIn: (email: string, password: string) => Promise<{ data: any; error: AuthError | null }>;
  signOut: () => Promise<{ error: AuthError | null }>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ data: Profile | null; error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes with debounce to prevent rapid changes
    let timeoutId: NodeJS.Timeout;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      
      // Clear any pending timeout
      if (timeoutId) clearTimeout(timeoutId);
      
      console.log('Auth state change:', event, session?.user?.id);
      
      // Handle sign out immediately without debounce
      if (event === 'SIGNED_OUT') {
        setSession(null);
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      
      // Debounce other session changes to prevent rapid switches during admin operations
      timeoutId = setTimeout(async () => {
        if (!mounted) return;
        
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          await fetchProfile(session.user.id);
        } else {
          setProfile(null);
          setLoading(false);
        }
      }, 300); // 300ms debounce
    });

    return () => {
      mounted = false;
      if (timeoutId) clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, []);

  const fetchProfile = useCallback(async (userId: string) => {
    try {
      setLoading(true);
      console.log('🔍 Fetching profile for user ID:', userId);
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        // If profile doesn't exist, log out the user instead of creating fallback
        if (error.code === 'PGRST116' || error.code === 'PGRST301') {
          console.warn('Profile not found for user, signing out...');
          await supabase.auth.signOut();
          setProfile(null);
          setUser(null);
          setSession(null);
          return;
        }
        throw error;
      }
      
      console.log('✅ Profile fetched successfully:', data?.role, data?.email);
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
      // On error, clear everything instead of creating fallback
      setProfile(null);
      setUser(null);
      setSession(null);
      await supabase.auth.signOut();
    } finally {
      setLoading(false);
    }
  }, []);

  const signUp = async (email: string, password: string, userData: Partial<Profile>) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: userData.full_name,
          role: userData.role || 'student',
        },
      },
    });

    if (!error && data.user) {
      // Update profile with additional data
      await supabase
        .from('profiles')
        .update({
          school_name: userData.school_name,
          grade_level: userData.grade_level,
          location: userData.location,
          phone_number: userData.phone_number,
        })
        .eq('id', data.user.id);
    }

    return { data, error };
  };

  const signIn = async (email: string, password: string) => {
    return await supabase.auth.signInWithPassword({ email, password });
  };

  const signOut = async () => {
    // Clear state immediately before sign out
    setSession(null);
    setUser(null);
    setProfile(null);
    setLoading(false);
    
    const result = await supabase.auth.signOut();
    
    // Ensure state is cleared even if signOut has issues
    if (result.error) {
      console.error('Sign out error:', result.error);
    }
    
    return result;
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) throw new Error('No user logged in');

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single();

    if (!error) {
      setProfile(data);
    }

    return { data, error };
  };

  const value = {
    session,
    user,
    profile,
    loading,
    signUp,
    signIn,
    signOut,
    updateProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
