# Руководство по тестированию Push-Уведомлений

## Требования

1. **Firebase проект** с включенным Cloud Messaging
2. **Веб-приложение** с установленным Firebase SDK
3. **FCM VAPID ключ** из Firebase Console
4. **Cloud Functions** развернутые в Firebase
5. **Service Worker** зарегистрирован (см. main.tsx)

## Шаг 1: Подготовка окружения

### 1.1 Установка зависимостей

```bash
# Установить Firebase SDK
npm install firebase

# Установить Firebase CLI для тестирования функций
npm install -g firebase-tools
```

### 1.2 Конфигурация .env.local

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_FIREBASE_VAPID_KEY=your-vapid-key
```

## Шаг 2: Локальное тестирование

### 2.1 Запуск Firebase Emulator Suite

```bash
# Установить Firebase Emulator Suite
firebase init emulators

# Запустить эмуляторы
firebase emulators:start --only auth,firestore,functions
```

Это запустит:
- Auth Emulator на `http://localhost:9099`
- Firestore Emulator на `localhost:8080`
- Functions Emulator на `http://localhost:5001`

### 2.2 Запуск приложения в режиме разработки

```bash
npm run dev
```

### 2.3 Первый тест: Создание аккаунта

1. Откройте приложение на `http://localhost:5173`
2. Нажмите "Ro'yxatdan o'tish"
3. Заполните форму регистрации
4. После успешной регистрации приложение должно запросить разрешение на уведомления

### 2.4 Тест разрешения на уведомления

1. При появлении окна разрешения нажмите "Allow" (Разрешить)
2. Приложение должно зарегистрировать FCM токен
3. Проверьте консоль браузера (F12 → Console):
   ```
   FCM initialized successfully
   FCM token registered
   ```

## Шаг 3: Тестирование отправки push-уведомления

### 3.1 Способ 1: Использование Firebase Console

1. Firebase Console → Cloud Messaging
2. Создайте сообщение (Compose notification)
3. Заполните заголовок и текст
4. В "Advance options" → "Custom data" добавьте:
   ```json
   {
     "type": "test_notification",
     "link": "/"
   }
   ```
5. Отправьте тестовое сообщение

### 3.2 Способ 2: Использование Cloud Functions

Создайте тестовый HTTP endpoint в `functions/src/test.ts`:

```typescript
import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

export const testSendNotification = functions.https.onRequest(async (req, res) => {
  try {
    const { userId, title, body } = req.body;
    
    if (!userId || !title || !body) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    const userTokensDoc = await admin
      .firestore()
      .collection('userTokens')
      .doc(userId)
      .get();

    if (!userTokensDoc.exists) {
      res.status(404).json({ error: 'User tokens not found' });
      return;
    }

    const tokens = userTokensDoc.data()?.tokens || [];
    const results = await Promise.all(
      tokens.map(async (tokenData: any) => {
        try {
          await admin.messaging().send({
            token: tokenData.token,
            notification: { title, body },
            data: { type: 'test' },
          });
          return { success: true, token: tokenData.token };
        } catch (error) {
          return { success: false, token: tokenData.token, error };
        }
      })
    );

    res.json({ success: true, results });
  } catch (error) {
    res.status(500).json({ error: error.toString() });
  }
});
```

Затем разверните:

```bash
firebase deploy --only functions:testSendNotification
```

И тестируйте через curl:

```bash
curl -X POST https://us-central1-your-project.cloudfunctions.net/testSendNotification \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user-id-here",
    "title": "Test Notification",
    "body": "This is a test notification"
  }'
```

### 3.3 Способ 3: Использование JavaScript в браузере

1. Откройте Developer Tools (F12)
2. В Console выполните:

```javascript
import { getFunctions, httpsCallable } from 'firebase/functions';
import { auth } from '@/integrations/firebase/config';

const functions = getFunctions();
const sendNotification = httpsCallable(functions, 'sendPushNotification');

sendNotification({
  userId: auth.currentUser.uid,
  title: 'Тестовое уведомление',
  body: 'Это тестовое сообщение',
  data: {
    type: 'test_notification',
    link: '/',
  },
}).then(result => {
  console.log('Notification sent:', result.data);
}).catch(error => {
  console.error('Error sending notification:', error);
});
```

## Шаг 4: Проверка результатов

### 4.1 Проверка в браузере

**Когда приложение открыто (foreground):**
- Должно появиться встроенное уведомление браузера
- В консоли браузера должна появиться запись:
  ```
  Message received in foreground: {payload}
  ```

**Когда приложение закрыто (background):**
- Должно появиться системное уведомление операционной системы
- Service Worker обработает сообщение в фоне

### 4.2 Проверка логов Firebase Functions

```bash
firebase functions:log
```

Должны появиться логи вроде:
```
sendPushNotification: Message sent successfully to user-id
```

### 4.3 Проверка Firestore

1. Firebase Console → Firestore Database
2. Перейдите в коллекцию `userTokens`
3. Должны быть документы с сохраненными FCM токенами

## Шаг 5: Тестирование различных сценариев

### 5.1 Тест 1: Отправка на несколько устройств

1. Откройте приложение в двух разных браузерах/устройствах
2. Зарегистрируйтесь с одним и тем же аккаунтом
3. Отправьте уведомление
4. Оба устройства должны получить уведомление

### 5.2 Тест 2: Обработка недействительных токенов

1. Отправьте уведомление
2. Удалите токен вручную из Firestore
3. Отправьте еще одно уведомление
4. Cloud Function должна обработать ошибку и удалить недействительный токен

### 5.3 Тест 3: Кастомные данные

Отправьте уведомление с кастомными данными:

```javascript
sendNotification({
  userId: auth.currentUser.uid,
  title: 'Новый урок',
  body: 'Математика в 10:00',
  data: {
    type: 'lesson_created',
    lessonId: '123',
    link: '/jadval',
    icon: 'lesson-icon',
  },
});
```

## Шаг 6: Отладка проблем

### 6.1 Проблема: Уведомление не приходит

**Проверка 1: Токен зарегистрирован**
```javascript
// В консоли браузера
import { auth } from '@/integrations/firebase/config';
console.log('Current user:', auth.currentUser?.uid);

// Проверьте Firestore userTokens коллекцию
```

**Проверка 2: Разрешение на уведомления**
```javascript
console.log('Notification permission:', Notification.permission);
// Должно быть 'granted'
```

**Проверка 3: Service Worker зарегистрирован**
```javascript
navigator.serviceWorker.getRegistrations().then(regs => {
  console.log('Service Workers:', regs);
});
```

### 6.2 Проблема: Service Worker не работает

1. Проверьте файл `public/firebase-messaging-sw.js`
2. Убедитесь, что Service Worker правильно зарегистрирован в `main.tsx`
3. Откройте Developer Tools → Application → Service Workers
4. Service Worker должен быть в статусе "activated"

### 6.3 Включение отладочных логов

```javascript
// В integrations/firebase/messaging.ts
import { enableLogging } from 'firebase/messaging';
enableLogging(true);
```

## Шаг 7: Нагрузочное тестирование

### 7.1 Тест производительности

Создайте скрипт для отправки большого количества уведомлений:

```typescript
// test-load.ts
import * as admin from 'firebase-admin';

async function sendBulkNotifications() {
  const db = admin.firestore();
  
  const userTokensSnapshot = await db.collection('userTokens').get();
  
  let successCount = 0;
  let errorCount = 0;

  for (const doc of userTokensSnapshot.docs) {
    const tokens = doc.data().tokens || [];
    
    for (const tokenData of tokens) {
      try {
        await admin.messaging().send({
          token: tokenData.token,
          notification: {
            title: 'Нагрузочный тест',
            body: `Тест ${successCount + errorCount + 1}`,
          },
        });
        successCount++;
      } catch (error) {
        errorCount++;
      }
    }
  }

  console.log(`Sent: ${successCount}, Failed: ${errorCount}`);
}

sendBulkNotifications();
```

Запустите:

```bash
npx ts-node test-load.ts
```

## Ссылки

- [Firebase Cloud Messaging Documentation](https://firebase.google.com/docs/cloud-messaging)
- [Service Workers API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [Firebase Console](https://console.firebase.google.com)
- [Firebase Emulator Suite](https://firebase.google.com/docs/emulator-suite)
