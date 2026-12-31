import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../services/firebaseConfig';
import { dataService } from '../services/dataService';
import { getDevCurrentUid, subscribeDevDb } from '../services/devDataService';
import { generateAvatarDataUri } from '../utils/avatar';
import type { UserPreferences, UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  preferences: UserPreferences | null;
  loading: boolean;
  isDevMode: boolean;
  refreshUserData: () => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<UserProfile>;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signInWithGoogle: () => Promise<UserProfile>;
  signInWithDevQuickAccount: (email: string) => Promise<UserProfile>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [loading, setLoading] = useState(true);

  const loadForUid = useCallback(async (uid: string | null, fbUser?: FirebaseUser | null) => {
    if (!uid) {
      setUser(null);
      setPreferences(null);
      setLoading(false);
      return;
    }
    try {
      let [profile, prefs] = await Promise.all([
        dataService.getUserProfile(uid),
        dataService.getUserPreferences(uid),
      ]);

      // Ensure authenticated Firebase users always have a Firestore profile document
      if (!profile && fbUser && isFirebaseConfigured) {
        const nowIso = new Date().toISOString();
        const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'ROOMMATE User';
        profile = await dataService.saveUserProfile(uid, {
          id: uid,
          email: (fbUser.email || '').toLowerCase(),
          emailVerified: fbUser.emailVerified,
          role: 'user',
          name: displayName,
          profileImage: fbUser.photoURL || generateAvatarDataUri(displayName),
          age: 23,
          gender: 'Prefer not to say',
          occupation: '',
          organization: '',
          bio: '',
          onboardingComplete: false,
          isActive: true,
          verificationStatus: 'unverified',
          privacySettings: {
            showOnlineStatus: true,
            showExactBudget: true,
            discoverable: true,
          },
          onlineAt: nowIso,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }

      setUser(profile);
      setPreferences(prefs);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshUserData = useCallback(async () => {
    if (isFirebaseConfigured && auth?.currentUser) {
      await loadForUid(auth.currentUser.uid, auth.currentUser);
    } else if (!isFirebaseConfigured) {
      await loadForUid(getDevCurrentUid());
    }
  }, [loadForUid]);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsub = onAuthStateChanged(auth, (fbUser) => {
        loadForUid(fbUser ? fbUser.uid : null, fbUser);
      });
      return unsub;
    }

    loadForUid(getDevCurrentUid());
    const unsub = subscribeDevDb(() => {
      loadForUid(getDevCurrentUid());
    });
    return unsub;
  }, [loadForUid]);

  const signUp = async (email: string, password: string, name: string) => {
    const profile = await dataService.signUp(email, password, name);
    await loadForUid(profile.id);
    return profile;
  };

  const signIn = async (email: string, password: string) => {
    const profile = await dataService.signIn(email, password);
    await loadForUid(profile.id);
    return profile;
  };

  const signInWithGoogle = async () => {
    const profile = await dataService.signInWithGoogle();
    await loadForUid(profile.id);
    return profile;
  };

  const signInWithDevQuickAccount = async (email: string) => {
    const profile = await dataService.signInWithDevQuickAccount(email);
    await loadForUid(profile.id);
    return profile;
  };

  const signOut = async () => {
    await dataService.signOut();
    setUser(null);
    setPreferences(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        preferences,
        loading,
        isDevMode: !isFirebaseConfigured,
        refreshUserData,
        signUp,
        signIn,
        signInWithGoogle,
        signInWithDevQuickAccount,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
