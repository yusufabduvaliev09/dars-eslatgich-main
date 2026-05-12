import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getMessaging } from 'firebase/messaging';

const firebaseConfig = {
  // Внимательно проверь эти переменные в .env
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Проверка для отладки (удали после исправления)
if (!firebaseConfig.apiKey) {
  console.error("КРИТИЧЕСКАЯ ОШИБКА: API Key не найден! Проверь файл .env и перезапусти сервер.");
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services без эмуляторов
export const auth = getAuth(app);
export const db = getFirestore(app);

// Messaging инициализируем с проверкой на поддержку в браузере
export const messaging = typeof window !== 'undefined' ? getMessaging(app) : null;

export default app;