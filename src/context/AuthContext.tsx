import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import type { DbUser } from '../types/restoku';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  dbUser: DbUser | null;
  loading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  refreshProfile: () => Promise<void>;
  updateProfile: (data: { name: string; phone: string; address: string }) => Promise<DbUser>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncUserWithBackend = useCallback(async (user: FirebaseUser) => {
    const token = await user.getIdToken();
    const res = await fetch('/api/auth/sync', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Gagal menyinkronkan akun.');
    }
    const data = await res.json();
    setDbUser(data.user);
    return data.user as DbUser;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setDbUser(null);
        setLoading(false);
        return;
      }

      try {
        setAuthError(null);
        await syncUserWithBackend(user);
      } catch (error: unknown) {
        console.error('Auth sync error:', error);
        setAuthError(error instanceof Error ? error.message : 'Gagal memuat profil.');
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [syncUserWithBackend]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const credential = await signInWithPopup(auth, googleAuthProvider);
      await syncUserWithBackend(credential.user);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Gagal masuk dengan Google.';
      setAuthError(message);
      throw new Error(message);
    }
  }, [syncUserWithBackend]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setDbUser(null);
    setFirebaseUser(null);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    return await auth.currentUser.getIdToken();
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await syncUserWithBackend(auth.currentUser);
    }
  }, [syncUserWithBackend]);

  const updateProfile = useCallback(
    async (data: { name: string; phone: string; address: string }) => {
      const token = await getIdToken();
      if (!token) {
        throw new Error('Silakan masuk terlebih dahulu.');
      }
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Gagal memperbarui profil.');
      }
      setDbUser(json.user);
      return json.user as DbUser;
    },
    [getIdToken]
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        dbUser,
        loading,
        authError,
        signInWithGoogle,
        signOutUser,
        getIdToken,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
