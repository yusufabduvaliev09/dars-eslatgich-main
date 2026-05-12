import * as functions from 'firebase-functions';
/**
 * Send push notification to a specific user
 * Finds all FCM tokens for the user and sends notifications to all devices
 */
export declare const sendPushNotification: functions.HttpsFunction & functions.Runnable<any>;
/**
 * Send notification to multiple users
 * Useful for announcements or batch notifications
 */
export declare const sendBulkNotification: functions.HttpsFunction & functions.Runnable<any>;
/**
 * Handle token registration (called when app registers FCM token)
 */
export declare const registerDeviceToken: functions.HttpsFunction & functions.Runnable<any>;
/**
 * Cleanup inactive tokens periodically
 * Run on schedule: every day at 2 AM UTC
 */
export declare const cleanupInactiveTokens: functions.CloudFunction<unknown>;
/**
 * Trigger notification when new lesson is scheduled
 */
export declare const onLessonCreated: functions.CloudFunction<functions.firestore.QueryDocumentSnapshot>;
/**
 * Trigger notification when task is completed
 */
export declare const onTaskCompletionStreak: functions.CloudFunction<functions.firestore.QueryDocumentSnapshot>;
//# sourceMappingURL=notifications.d.ts.map