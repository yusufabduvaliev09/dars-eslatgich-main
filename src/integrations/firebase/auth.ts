// Firebase Authentication Service
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';
import { auth } from './config';
import { initializeUserDocument } from './firestore';

// Set persistence on app start
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Persistence may fail in some environments
});

export async function signUp(email: string, password: string, displayName?: string) {
  try {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    
    // Initialize user document in Firestore
    await initializeUserDocument(user.uid, email, displayName);
    
    return { user, error: null };
  } catch (error: any) {
    return {
      user: null,
      error: error.message || 'Failed to sign up',
    };
  }
}

export async function signIn(email: string, password: string) {
  try {
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    return { user, error: null };
  } catch (error: any) {
    return {
      user: null,
      error: error.message || 'Failed to sign in',
    };
  }
}

export async function signOut() {
  try {
    await firebaseSignOut(auth);
    return { error: null };
  } catch (error: any) {
    return { error: error.message || 'Failed to sign out' };
  }
}

export function onAuthStateChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export function getCurrentUser() {
  return auth.currentUser;
}
