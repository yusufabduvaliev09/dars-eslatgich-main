// Firebase Cloud Functions for Push Notifications
// Deploy to Firebase Functions using: firebase deploy --only functions

import * as admin from 'firebase-admin';
import * as functions from 'firebase-functions';

// Initialize Firebase Admin SDK
admin.initializeApp();

interface NotificationPayload {
  userId: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  image?: string;
  icon?: string;
}

/**
 * Send push notification to a specific user
 * Finds all FCM tokens for the user and sends notifications to all devices
 */
export const sendPushNotification = functions.https.onCall(
  async (data: NotificationPayload, context) => {
    // Verify user is authenticated
    if (!context.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'User must be authenticated'
      );
    }

    const { userId, title, body, data: customData, image, icon } = data;

    // Verify user is sending notification to themselves or is admin
    if (context.auth.uid !== userId) {
      throw new functions.https.HttpsError(
        'permission-denied',
        'User can only send notifications to themselves'
      );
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
      const activeTokens = tokens.filter((t: any) => t.isActive);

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
      const results = await Promise.all(
        activeTokens.map(async (tokenData: any) => {
          try {
            await admin.messaging().send({
              ...message,
              token: tokenData.token,
            });
            return { success: true, token: tokenData.token };
          } catch (error: any) {
            console.error(`Error sending to token ${tokenData.token}:`, error);

            // If token is invalid, mark it as inactive
            if (
              error.code === 'messaging/invalid-registration-token' ||
              error.code === 'messaging/registration-token-not-registered'
            ) {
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
        })
      );

      const successful = results.filter((r) => r.success).length;
      const failed = results.filter((r) => !r.success).length;

      return {
        success: true,
        sent: successful,
        failed,
        results,
      };
    } catch (error) {
      console.error('Error sending push notification:', error);
      throw new functions.https.HttpsError(
        'internal',
        'Failed to send notification'
      );
    }
  }
);

/**
 * Send notification to multiple users
 * Useful for announcements or batch notifications
 */
export const sendBulkNotification = functions.https.onCall(
  async (
    data: {
      userIds: string[];
      title: string;
      body: string;
      data?: Record<string, string>;
    },
    context: functions.https.CallableContext
  ) => {
    // Verify user is authenticated and is admin
    if (!context.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'User must be authenticated'
      );
    }

    // Check if user is admin (optional - add custom claim check if needed)
    const userRecord = await admin.auth().getUser(context.auth.uid);
    const isAdmin = userRecord.customClaims?.admin === true;

    if (!isAdmin) {
      throw new functions.https.HttpsError(
        'permission-denied',
        'Only admins can send bulk notifications'
      );
    }

    const { userIds, title, body, data: customData } = data;

    try {
      const results = await Promise.all(
        userIds.map(async (userId) => {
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
            const activeTokens = tokens.filter((t: any) => t.isActive);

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

            const sendResults = await Promise.all(
              activeTokens.map((tokenData: any) =>
                admin.messaging().send({
                  ...message,
                  token: tokenData.token,
                } as any)
                  .catch((error: any) => {
                    if (
                      error.code === 'messaging/invalid-registration-token' ||
                      error.code === 'messaging/registration-token-not-registered'
                    ) {
                      return admin
                        .firestore()
                        .collection('userTokens')
                        .doc(userId)
                        .update({
                          tokens: admin.firestore.FieldValue.arrayRemove(tokenData),
                        });
                    }
                    return null;
                  })
              )
            );

            const successful = sendResults.filter((r) => r !== null).length;

            return {
              userId,
              sent: successful,
              failed: activeTokens.length - successful,
            };
          } catch (error) {
            return {
              userId,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }
        })
      );

      return { success: true, results };
    } catch (error) {
      console.error('Error sending bulk notification:', error);
      throw new functions.https.HttpsError(
        'internal',
        'Failed to send bulk notification'
      );
    }
  }
);

/**
 * Handle token registration (called when app registers FCM token)
 */
export const registerDeviceToken = functions.https.onCall(
  async (
    data: {
      token: string;
      deviceId: string;
      platform: string;
    },
    context
  ) => {
    if (!context.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'User must be authenticated'
      );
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
        const tokenExists = existingTokens.some(
          (t: any) => t.token === token
        );

        if (!tokenExists) {
          // Add new token
          await userTokensRef.update({
            tokens: admin.firestore.FieldValue.arrayUnion(tokenData),
            lastUpdated: admin.firestore.Timestamp.now(),
          });
        } else {
          // Update existing token
          await userTokensRef.update({
            tokens: existingTokens.map((t: any) =>
              t.token === token
                ? { ...t, isActive: true, savedAt: admin.firestore.Timestamp.now() }
                : t
            ),
            lastUpdated: admin.firestore.Timestamp.now(),
          });
        }
      } else {
        // Create new document
        await userTokensRef.set({
          userId,
          tokens: [tokenData],
          createdAt: admin.firestore.Timestamp.now(),
          lastUpdated: admin.firestore.Timestamp.now(),
        });
      }

      return { success: true, message: 'Token registered successfully' };
    } catch (error) {
      console.error('Error registering token:', error);
      throw new functions.https.HttpsError(
        'internal',
        'Failed to register token'
      );
    }
  }
);

/**
 * Cleanup inactive tokens periodically
 * Run on schedule: every day at 2 AM UTC
 */
export const cleanupInactiveTokens = functions.pubsub
  .schedule('every day 02:00')
  .timeZone('UTC')
  .onRun(async () => {
    try {
      const userTokensSnapshot = await admin
        .firestore()
        .collection('userTokens')
        .get();

      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

      await Promise.all(
        userTokensSnapshot.docs.map((doc: any) => {
          const tokens = doc.data().tokens || [];
          const activeTokens = tokens.filter(
            (t: any) =>
              t.isActive &&
              t.savedAt.toDate() > sevenDaysAgo
          );

          if (activeTokens.length < tokens.length) {
            return doc.ref.update({ tokens: activeTokens });
          }
          return Promise.resolve();
        })
      );

      console.log('Cleaned up inactive tokens');
      return null;
    } catch (error) {
      console.error('Error cleaning up tokens:', error);
    }
  });

/**
 * Trigger notification when new lesson is scheduled
 */
export const onLessonCreated = functions.firestore
  .document('users/{userId}/lessons/{lessonId}')
  .onCreate(async (snap: any, context: any) => {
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
      const activeTokens = tokens.filter((t: any) => t.isActive);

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

      await Promise.all(
        activeTokens.map((tokenData: any) =>
          admin.messaging().send({
            ...message,
            token: tokenData.token,
          } as any)
            .catch((error: any) => {
              if (
                error.code === 'messaging/invalid-registration-token' ||
                error.code === 'messaging/registration-token-not-registered'
              ) {
                return admin
                  .firestore()
                  .collection('userTokens')
                  .doc(userId)
                  .update({
                    tokens: admin.firestore.FieldValue.arrayRemove(tokenData),
                  });
              }
              return null;
            })
        )
      );
    } catch (error) {
      console.error('Error sending lesson notification:', error);
    }
  });

/**
 * Trigger notification when task is completed
 */
export const onTaskCompletionStreak = functions.firestore
  .document('users/{userId}/completions/{completionId}')
  .onCreate(async (snap: any, context: any) => {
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
      const activeTokens = tokens.filter((t: any) => t.isActive);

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

      await Promise.all(
        activeTokens.map((tokenData: any) =>
          admin.messaging().send({
            ...message,
            token: tokenData.token,
          } as any)
            .catch((error: any) => {
              if (
                error.code === 'messaging/invalid-registration-token' ||
                error.code === 'messaging/registration-token-not-registered'
              ) {
                return admin
                  .firestore()
                  .collection('userTokens')
                  .doc(userId)
                  .update({
                    tokens: admin.firestore.FieldValue.arrayRemove(tokenData),
                  });
              }
              return null;
            })
        )
      );
    } catch (error) {
      console.error('Error sending completion notification:', error);
    }
  });
