"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onTaskCompletionStreak = exports.onLessonCreated = exports.cleanupInactiveTokens = exports.registerDeviceToken = exports.sendBulkNotification = exports.sendPushNotification = void 0;
// Export all Cloud Functions
var notifications_1 = require("./notifications");
Object.defineProperty(exports, "sendPushNotification", { enumerable: true, get: function () { return notifications_1.sendPushNotification; } });
Object.defineProperty(exports, "sendBulkNotification", { enumerable: true, get: function () { return notifications_1.sendBulkNotification; } });
Object.defineProperty(exports, "registerDeviceToken", { enumerable: true, get: function () { return notifications_1.registerDeviceToken; } });
Object.defineProperty(exports, "cleanupInactiveTokens", { enumerable: true, get: function () { return notifications_1.cleanupInactiveTokens; } });
Object.defineProperty(exports, "onLessonCreated", { enumerable: true, get: function () { return notifications_1.onLessonCreated; } });
Object.defineProperty(exports, "onTaskCompletionStreak", { enumerable: true, get: function () { return notifications_1.onTaskCompletionStreak; } });
//# sourceMappingURL=index.js.map