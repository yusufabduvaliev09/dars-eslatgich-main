// Push Notifications Service
// Handles FCM token registration and notification sending

import { getFunctions, httpsCallable } from 'firebase/functions';
import { auth } from '@/integrations/firebase/config';
import { initializeFCM, getFCMToken, setupMessageListener } from '@/integrations/firebase/messaging';

let isInitialized = false;

/**
 * Initialize push notifications for the app
 * Call this after user authentication
 */
export async function initializePushNotifications() {
  if (isInitialized) {
    return;
  }

  const user = auth.currentUser;
  if (!user) {
    console.warn('User not authenticated');
    return;
  }

  try {
    // Initialize FCM for this user
    await initializeFCM(user.uid);
    isInitialized = true;

    // Setup listener for messages when app is in foreground
    setupMessageListener((payload) => {
      handleIncomingMessage(payload);
    });

    console.log('Push notifications initialized');
  } catch (error) {
    console.error('Error initializing push notifications:', error);
  }
}

/**
 * Handle incoming push notification
 */
function handleIncomingMessage(payload: any) {
  console.log('Handling incoming message:', payload);

  const data = payload.data || {};
  const notification = payload.notification || {};

  // You can add custom handling here based on notification type
  if (data.type === 'lesson_reminder') {
    console.log('Lesson reminder:', notification.body);
    // Trigger app state update, show toast, etc.
  } else if (data.type === 'task_completed') {
    console.log('Task completed:', notification.body);
  }
}

/**
 * Send a push notification to the current user
 * Useful for testing
 */
export async function sendTestNotification(title: string, body: string) {
  if (!auth.currentUser) {
    throw new Error('User not authenticated');
  }

  try {
    const functions = getFunctions();
    const sendNotification = httpsCallable(functions, 'sendPushNotification');

    const result = await sendNotification({
      userId: auth.currentUser.uid,
      title,
      body,
      data: {
        type: 'test_notification',
        timestamp: new Date().toISOString(),
      },
    });

    console.log('Test notification sent:', result.data);
    return result.data;
  } catch (error) {
    console.error('Error sending test notification:', error);
    throw error;
  }
}

/**
 * Register FCM token for current user
 */
export async function registerFCMTokenForUser() {
  if (!auth.currentUser) {
    throw new Error('User not authenticated');
  }

  try {
    const token = await getFCMToken();
    if (!token) {
      console.warn('Could not get FCM token');
      return false;
    }

    const functions = getFunctions();
    const registerToken = httpsCallable(functions, 'registerDeviceToken');

    await registerToken({
      token,
      deviceId: getDeviceId(),
      platform: 'web',
    });

    console.log('FCM token registered');
    return true;
  } catch (error) {
    console.error('Error registering FCM token:', error);
    throw error;
  }
}

/**
 * Get or generate a unique device ID
 */
function getDeviceId(): string {
  const storageKey = 'app_device_id';
  let deviceId = localStorage.getItem(storageKey);

  if (!deviceId) {
    deviceId = 'web_' + generateUUID();
    localStorage.setItem(storageKey, deviceId);
  }

  return deviceId;
}

/**
 * Generate UUID
 */
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Request notification permission from user
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.warn('Notifications not supported');
    return false;
  }

  try {
    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'denied') {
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
 * Check if notifications are enabled
 */
export function areNotificationsEnabled(): boolean {
  if (!('Notification' in window)) {
    return false;
  }
  return Notification.permission === 'granted';
}
