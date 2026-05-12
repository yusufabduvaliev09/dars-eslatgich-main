"use strict";
// Firebase Cloud Functions for Push Notifications
// Deploy to Firebase Functions using: firebase deploy --only functions
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.onTaskCompletionStreak = exports.onLessonCreated = exports.cleanupInactiveTokens = exports.registerDeviceToken = exports.sendBulkNotification = exports.sendPushNotification = void 0;
const admin = __importStar(require("firebase-admin"));
const functions = __importStar(require("firebase-functions"));
// Initialize Firebase Admin SDK
admin.initializeApp();
/**
 * Send push notification to a specific user
 * Finds all FCM tokens for the user and sends notifications to all devices
 */
exports.sendPushNotification = functions.https.onCall(async (data, context) => {
    // Verify user is authenticated
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }
    const { userId, title, body, data: customData, image, icon } = data;
    // Verify user is sending notification to themselves or is admin
    if (context.auth.uid !== userId) {
        throw new functions.https.HttpsError('permission-denied', 'User can only send notifications to themselves');
    }
    try {
        // Get user tokens from Firestore
        const userTokensDoc = await admin
            .firestore()
            .collection('userTokens')
            .doc(userId)
            .get();
        if (!userTokensDoc.exists) {
            console.warn(`No tokens found for user ${userId}`);
            return {
                success: true,
                sent: 0,
                failed: 0,
                message: 'No active tokens for this user',
            };
        }
        const tokens = userTokensDoc.data()?.tokens || [];
        const activeTokens = tokens.filter((t) => t.isActive);
        if (activeTokens.length === 0) {
            return {
                success: true,
                sent: 0,
                failed: 0,
                message: 'No active tokens',
            };
        }
        // Prepare notification message
        const message = {
            notification: {
                title,
                body,
                ...(icon && { icon }),
                ...(image && { image }),
            },
            data: {
                ...customData,
                userId,
                timestamp: new Date().toISOString(),
            },
            webpush: {
                notification: {
                    title,
                    body,
                    icon: icon || '/icon-192x192.png',
                    image,
                    badge: '/badge-128x128.png',
                    tag: customData?.notificationId || 'notification',
                    requireInteraction: customData?.requireInteraction === 'true',
                },
                data: customData,
                fcmOptions: {
                    link: customData?.link || '/',
                },
            },
        };
        // Send to all tokens
        const results = await Promise.all(activeTokens.map(async (tokenData) => {
            try {
                await admin.messaging().send({
                    ...message,
                    token: tokenData.token,
                });
                return { success: true, token: tokenData.token };
            }
            catch (error) {
                console.error(`Error sending to token ${tokenData.token}:`, error);
                // If token is invalid, mark it as inactive
                if (error.code === 'messaging/invalid-registration-token' ||
                    error.code === 'messaging/registration-token-not-registered') {
                    // Mark token as inactive
                    await admin
                        .firestore()
                        .collection('userTokens')
                        .doc(userId)
                        .update({
                        tokens: admin.firestore.FieldValue.arrayRemove(tokenData),
                    });
                }
                return { success: false, token: tokenData.token, error: error.message };
            }
        }));
        const successful = results.filter((r) => r.success).length;
        const failed = results.filter((r) => !r.success).length;
        return {
            success: true,
            sent: successful,
            failed,
            results,
        };
    }
    catch (error) {
        console.error('Error sending push notification:', error);
        throw new functions.https.HttpsError('internal', 'Failed to send notification');
    }
});
/**
 * Send notification to multiple users
 * Useful for announcements or batch notifications
 */
exports.sendBulkNotification = functions.https.onCall(async (data, context) => {
    // Verify user is authenticated and is admin
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }
    // Check if user is admin (optional - add custom claim check if needed)
    const userRecord = await admin.auth().getUser(context.auth.uid);
    const isAdmin = userRecord.customClaims?.admin === true;
    if (!isAdmin) {
        throw new functions.https.HttpsError('permission-denied', 'Only admins can send bulk notifications');
    }
    const { userIds, title, body, data: customData } = data;
    try {
        const results = await Promise.all(userIds.map(async (userId) => {
            try {
                // Send notification directly instead of calling httpsCallable
                const userTokensDoc = await admin
                    .firestore()
                    .collection('userTokens')
                    .doc(userId)
                    .get();
                if (!userTokensDoc.exists) {
                    return {
                        userId,
                        sent: 0,
                        failed: 0,
                    };
                }
                const tokens = userTokensDoc.data()?.tokens || [];
                const activeTokens = tokens.filter((t) => t.isActive);
                const message = {
                    notification: {
                        title,
                        body,
                    },
                    data: {
                        ...customData,
                        userId,
                        timestamp: new Date().toISOString(),
                    },
                    webpush: {
                        notification: {
                            title,
                            body,
                            badge: '/badge-128x128.png',
                            tag: customData?.notificationId || 'notification',
                        },
                        data: customData,
                    },
                };
                const sendResults = await Promise.all(activeTokens.map((tokenData) => admin.messaging().send({
                    ...message,
                    token: tokenData.token,
                })
                    .catch((error) => {
                    if (error.code === 'messaging/invalid-registration-token' ||
                        error.code === 'messaging/registration-token-not-registered') {
                        return admin
                            .firestore()
                            .collection('userTokens')
                            .doc(userId)
                            .update({
                            tokens: admin.firestore.FieldValue.arrayRemove(tokenData),
                        });
                    }
                    return null;
                })));
                const successful = sendResults.filter((r) => r !== null).length;
                return {
                    userId,
                    sent: successful,
                    failed: activeTokens.length - successful,
                };
            }
            catch (error) {
                return {
                    userId,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
            }
        }));
        return { success: true, results };
    }
    catch (error) {
        console.error('Error sending bulk notification:', error);
        throw new functions.https.HttpsError('internal', 'Failed to send bulk notification');
    }
});
/**
 * Handle token registration (called when app registers FCM token)
 */
exports.registerDeviceToken = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }
    const userId = context.auth.uid;
    const { token, deviceId, platform } = data;
    try {
        const userTokensRef = admin
            .firestore()
            .collection('userTokens')
            .doc(userId);
        const userTokensDoc = await userTokensRef.get();
        const tokenData = {
            token,
            deviceId,
            platform,
            userAgent: context.rawRequest.headers['user-agent'] || '',
            savedAt: admin.firestore.Timestamp.now(),
            isActive: true,
        };
        if (userTokensDoc.exists) {
            // Check if token already exists
            const existingTokens = userTokensDoc.data()?.tokens || [];
            const tokenExists = existingTokens.some((t) => t.token === token);
            if (!tokenExists) {
                // Add new token
                await userTokensRef.update({
                    tokens: admin.firestore.FieldValue.arrayUnion(tokenData),
                    lastUpdated: admin.firestore.Timestamp.now(),
                });
            }
            else {
                // Update existing token
                await userTokensRef.update({
                    tokens: existingTokens.map((t) => t.token === token
                        ? { ...t, isActive: true, savedAt: admin.firestore.Timestamp.now() }
                        : t),
                    lastUpdated: admin.firestore.Timestamp.now(),
                });
            }
        }
        else {
            // Create new document
            await userTokensRef.set({
                userId,
                tokens: [tokenData],
                createdAt: admin.firestore.Timestamp.now(),
                lastUpdated: admin.firestore.Timestamp.now(),
            });
        }
        return { success: true, message: 'Token registered successfully' };
    }
    catch (error) {
        console.error('Error registering token:', error);
        throw new functions.https.HttpsError('internal', 'Failed to register token');
    }
});
/**
 * Cleanup inactive tokens periodically
 * Run on schedule: every day at 2 AM UTC
 */
exports.cleanupInactiveTokens = functions.pubsub
    .schedule('every day 02:00')
    .timeZone('UTC')
    .onRun(async () => {
    try {
        const userTokensSnapshot = await admin
            .firestore()
            .collection('userTokens')
            .get();
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        await Promise.all(userTokensSnapshot.docs.map((doc) => {
            const tokens = doc.data().tokens || [];
            const activeTokens = tokens.filter((t) => t.isActive &&
                t.savedAt.toDate() > sevenDaysAgo);
            if (activeTokens.length < tokens.length) {
                return doc.ref.update({ tokens: activeTokens });
            }
            return Promise.resolve();
        }));
        console.log('Cleaned up inactive tokens');
        return null;
    }
    catch (error) {
        console.error('Error cleaning up tokens:', error);
    }
});
/**
 * Trigger notification when new lesson is scheduled
 */
exports.onLessonCreated = functions.firestore
    .document('users/{userId}/lessons/{lessonId}')
    .onCreate(async (snap, context) => {
    const lesson = snap.data();
    const userId = context.params.userId;
    try {
        const userSettings = await admin
            .firestore()
            .collection('users')
            .doc(userId)
            .get();
        const settings = userSettings.data()?.settings || {};
        // Only send notification if user has notifications enabled
        if (!settings.notificationsEnabled) {
            return;
        }
        const userTokensDoc = await admin
            .firestore()
            .collection('userTokens')
            .doc(userId)
            .get();
        if (!userTokensDoc.exists) {
            return;
        }
        const tokens = userTokensDoc.data()?.tokens || [];
        const activeTokens = tokens.filter((t) => t.isActive);
        if (activeTokens.length === 0) {
            return;
        }
        const message = {
            notification: {
                title: '📚 Yangi dars qo\'shildi',
                body: `"${lesson.title}" - ${lesson.time}`,
            },
            data: {
                type: 'lesson_created',
                lessonId: context.params.lessonId,
                link: '/jadval',
                timestamp: new Date().toISOString(),
            },
            webpush: {
                notification: {
                    title: '📚 Yangi dars qo\'shildi',
                    body: `"${lesson.title}" - ${lesson.time}`,
                    badge: '/badge-128x128.png',
                    tag: 'lesson_created',
                },
            },
        };
        await Promise.all(activeTokens.map((tokenData) => admin.messaging().send({
            ...message,
            token: tokenData.token,
        })
            .catch((error) => {
            if (error.code === 'messaging/invalid-registration-token' ||
                error.code === 'messaging/registration-token-not-registered') {
                return admin
                    .firestore()
                    .collection('userTokens')
                    .doc(userId)
                    .update({
                    tokens: admin.firestore.FieldValue.arrayRemove(tokenData),
                });
            }
            return null;
        })));
    }
    catch (error) {
        console.error('Error sending lesson notification:', error);
    }
});
/**
 * Trigger notification when task is completed
 */
exports.onTaskCompletionStreak = functions.firestore
    .document('users/{userId}/completions/{completionId}')
    .onCreate(async (snap, context) => {
    const userId = context.params.userId;
    const completion = snap.data();
    try {
        // Get task info
        const taskSnap = await admin
            .firestore()
            .collection('users')
            .doc(userId)
            .collection('tasks')
            .doc(completion.taskId)
            .get();
        if (!taskSnap.exists) {
            return;
        }
        const task = taskSnap.data();
        // Get user settings
        const userSettings = await admin
            .firestore()
            .collection('users')
            .doc(userId)
            .get();
        const settings = userSettings.data()?.settings || {};
        if (!settings.notificationsEnabled) {
            return;
        }
        if (!task) {
            return;
        }
        const userTokensDoc = await admin
            .firestore()
            .collection('userTokens')
            .doc(userId)
            .get();
        if (!userTokensDoc.exists) {
            return;
        }
        const tokens = userTokensDoc.data()?.tokens || [];
        const activeTokens = tokens.filter((t) => t.isActive);
        if (activeTokens.length === 0) {
            return;
        }
        const message = {
            notification: {
                title: '✅ Vazifa bajarildi!',
                body: `"${task.title}" ${task.emoji || ''}`,
            },
            data: {
                type: 'task_completed',
                taskId: completion.taskId,
                link: '/today',
                timestamp: new Date().toISOString(),
            },
            webpush: {
                notification: {
                    title: '✅ Vazifa bajarildi!',
                    body: `"${task.title}" ${task.emoji || ''}`,
                    badge: '/badge-128x128.png',
                    tag: 'task_completed',
                },
            },
        };
        await Promise.all(activeTokens.map((tokenData) => admin.messaging().send({
            ...message,
            token: tokenData.token,
        })
            .catch((error) => {
            if (error.code === 'messaging/invalid-registration-token' ||
                error.code === 'messaging/registration-token-not-registered') {
                return admin
                    .firestore()
                    .collection('userTokens')
                    .doc(userId)
                    .update({
                    tokens: admin.firestore.FieldValue.arrayRemove(tokenData),
                });
            }
            return null;
        })));
    }
    catch (error) {
        console.error('Error sending completion notification:', error);
    }
});
//# sourceMappingURL=notifications.js.map