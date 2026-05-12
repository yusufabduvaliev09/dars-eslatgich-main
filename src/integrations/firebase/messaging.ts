// Firebase Cloud Messaging (FCM) Service
import { messaging } from './config';
import { getToken, onMessage } from 'firebase/messaging';
import { doc, updateDoc, setDoc, arrayUnion, Timestamp } from 'firebase/firestore';
import { db } from './config';

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;

/**
 * Get FCM token for current device/browser
 * This token needs to be sent to the backend to save in user_tokens collection
 */
export async function getFCMToken(): Promise<string | null> {
  try {
    // Check if notification permission is granted
    if (!('Notification' in window)) {
      console.warn('This browser does not support notifications');
      return null;
    }

    if (Notification.permission === 'denied') {
      console.warn('Notification permission was denied');
      return null;
    }

    // Request permission if not yet granted
    let permission = Notification.permission;
    if (permission !== 'granted') {
      permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        console.warn('Notification permission not granted');
        return null;
      }
    }

    // Get the FCM token
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
    });

    return token;
  } catch (error) {
    console.error('Error getting FCM token:', error);
    return null;
  }
}

/**
 * Save FCM token to Firestore
 * Should be called after user authentication
 */
export async function saveFCMToken(userId: string, token: string, deviceInfo?: any) {
  try {
    const tokenRef = doc(db, 'userTokens', userId);
    
    const deviceIdentifier = deviceInfo?.deviceId || 'web_' + Date.now();
    const tokenData = {
      userId,
      token,
      deviceIdentifier,
      platform: 'web',
      userAgent: navigator.userAgent,
      savedAt: Timestamp.now(),
      isActive: true,
    };

    try {
      await updateDoc(tokenRef, {
        tokens: arrayUnion(tokenData),
        lastUpdated: Timestamp.now(),
      });
    } catch (error: any) {
      if (error.code === 'not-found') {
        // Document doesn't exist, create it
        await setDoc(tokenRef, {
          userId,
          tokens: [tokenData],
          createdAt: Timestamp.now(),
          lastUpdated: Timestamp.now(),
        });
      } else {
        throw error;
      }
    }

    return true;
  } catch (error) {
    console.error('Error saving FCM token:', error);
    throw error;
  }
}

/**
 * Setup listener for incoming messages
 * This handles messages when the app is in foreground
 */
export function setupMessageListener(
  onMessageReceived: (payload: any) => void
) {
  onMessage(messaging, (payload) => {
    console.log('Message received in foreground:', payload);
    
    // Handle notification
    if (payload.notification) {
      const notificationData = {
        title: payload.notification.title || 'Notification',
        body: payload.notification.body || '',
        icon: payload.notification.icon,
        image: payload.notification.image,
        data: payload.data,
      };

      // Show notification using Web Notification API
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(notificationData.title, {
          body: notificationData.body,
          icon: notificationData.icon || '/icon-192x192.png',
          image: notificationData.image,
          tag: payload.data?.notificationId || 'notification',
          requireInteraction: payload.data?.requireInteraction === 'true',
        });
      }
    }

    // Call callback with payload
    onMessageReceived(payload);
  });
}

/**
 * Request notification permission explicitly
 */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    if (!('Notification' in window)) {
      console.warn('Notifications are not supported in this browser');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'denied') {
      console.warn('Notification permission has been denied by user');
      return false;
    }

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return false;
  }
}

/**
 * Initialize FCM for the app
 * Call this in the main app initialization
 */
export async function initializeFCM(userId: string) {
  try {
    const hasPermission = await requestNotificationPermission();
    if (!hasPermission) {
      console.warn('Notifications not enabled');
      return;
    }

    const token = await getFCMToken();
    if (token) {
      await saveFCMToken(userId, token);
      console.log('FCM initialized successfully');
    }
  } catch (error) {
    console.error('Error initializing FCM:', error);
  }
}

/**
 * Check if notifications are enabled
 */
export function areNotificationsEnabled(): boolean {
  if (!('Notification' in window)) {
    return false;
  }
  return Notification.permission === 'granted';
}
