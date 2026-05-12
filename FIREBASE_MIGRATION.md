# Миграция с Supabase на Firebase

## Обзор

Это руководство описывает полную миграцию проекта "Дарс ва Амалиёт" с Supabase на Firebase с добавлением поддержки push-уведомлений для Flutter-приложения.

## Что было изменено

### 1. Замена База Данных

**Было:** Supabase PostgreSQL
**Стало:** Firebase Firestore

#### Структура Firestore:

```
users/
  {userId}/
    - email: string
    - displayName: string
    - settings: Settings
    - createdAt: timestamp
    - lessons/
      {lessonId}/
        - title: string
        - teacher?: string
        - weekday: number
        - time: string
        - durationMin: number
        - notes?: string
        - createdAt: timestamp
    - tasks/
      {taskId}/
        - title: string
        - emoji?: string
        - createdAt: timestamp
    - completions/
      {completionId}/
        - taskId: string
        - date: string (YYYY-MM-DD)
        - createdAt: timestamp
    - attendance/
      {attendanceId}/
        - lessonId: string
        - date: string (YYYY-MM-DD)
        - attended: boolean
        - createdAt: timestamp
    - quranEntries/
      {entryId}/
        - date: string (YYYY-MM-DD)
        - pages: number
        - verses: number
        - createdAt: timestamp

userTokens/
  {userId}/
    - userId: string
    - tokens: [
        {
          token: string (FCM token)
          deviceIdentifier: string
          platform: string
          userAgent: string
          savedAt: timestamp
          isActive: boolean
        }
      ]
    - createdAt: timestamp
    - lastUpdated: timestamp
```

### 2. Замена Аутентификации

**Было:** Supabase Auth
**Стало:** Firebase Authentication

- Файлы:
  - `src/integrations/firebase/config.ts` - конфигурация Firebase
  - `src/integrations/firebase/auth.ts` - методы аутентификации
  - `src/pages/Auth.tsx` - страница входа/регистрации

### 3. Система Push-Уведомлений

Добавлена полная система push-уведомлений:

**Компоненты:**
- `src/integrations/firebase/messaging.ts` - работа с FCM
- `src/lib/pushNotifications.ts` - сервис для управления уведомлениями
- `functions/src/notifications.ts` - Cloud Functions для отправки

**Основные функции:**
- Регистрация FCM токена при входе
- Отправка push-уведомлений на клиент
- Автоматическая отправка при событиях (новый урок, выполнение задачи)
- Периодическая очистка неактивных токенов

### 4. Миграция Data Layer

**Было:** `src/lib/storage.ts` - локальное хранилище (localStorage/Capacitor Preferences)
**Стало:** `src/integrations/firebase/firestore.ts` - Firestore

## Как начать

### 1. Настройка Firebase

1. Создайте Firebase проект на https://console.firebase.google.com
2. Добавьте веб-приложение (Web App)
3. Скопируйте конфиг из Firebase Console → Project Settings → Your apps
4. Создайте файл `.env.local` на основе `.env.example`:

```bash
cp .env.example .env.local
```

5. Заполните переменные окружения:

```env
VITE_FIREBASE_API_KEY=xxxxxxx
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=xxxxxxx
VITE_FIREBASE_APP_ID=xxxxxxx
VITE_FIREBASE_VAPID_KEY=xxxxxxx  # Для FCM
```

### 2. Включение Firestore

1. Firebase Console → Firestore Database → Create Database
2. Выберите режим (Начните с режима производства)
3. Выберите регион (например, us-central1)

### 3. Включение Cloud Messaging

1. Firebase Console → Cloud Messaging → Create Web Configuration
2. Скопируйте VAPID ключ в переменную `VITE_FIREBASE_VAPID_KEY`

### 4. Развертывание Cloud Functions

```bash
# Установка Firebase CLI (если не установлен)
npm install -g firebase-tools

# Вход в Firebase
firebase login

# Инициализация (выполнить один раз)
firebase init functions

# Развертывание функций
firebase deploy --only functions
```

### 5. Установка зависимостей

```bash
# Установка Firebase SDK (уже установлен)
npm install firebase

# Для разработки Cloud Functions
cd functions
npm install
```

## Структура проекта после миграции

```
src/
  integrations/
    firebase/
      config.ts          # Конфигурация Firebase
      auth.ts            # Методы аутентификации
      firestore.ts       # Операции с Firestore
      messaging.ts       # Firebase Cloud Messaging
  lib/
    pushNotifications.ts # Сервис push-уведомлений
  hooks/
    useAppData.ts       # Хук с Firebase интеграцией
    useFirebaseAppData.ts # Альтернативный хук
  pages/
    Auth.tsx            # Страница аутентификации
functions/
  src/
    notifications.ts    # Cloud Functions для уведомлений
    index.ts            # Экспорт функций
```

## Использование в компонентах

### Получение данных пользователя

```typescript
import { useAppData } from '@/hooks/useAppData';

function MyComponent() {
  const {
    lessons,
    tasks,
    completions,
    settings,
    loaded,
    updateLessons,
  } = useAppData();

  if (!loaded) return <div>Загружается...</div>;

  return (
    // ...
  );
}
```

### Отправка push-уведомления (для тестирования)

```typescript
import { sendTestNotification } from '@/lib/pushNotifications';

async function sendTest() {
  try {
    await sendTestNotification('Тест', 'Это тестовое уведомление');
  } catch (error) {
    console.error('Error:', error);
  }
}
```

### Работа с Cloud Functions

```typescript
import { getFunctions, httpsCallable } from 'firebase/functions';

const functions = getFunctions();
const sendNotification = httpsCallable(functions, 'sendPushNotification');

await sendNotification({
  userId: 'user-id',
  title: 'Заголовок',
  body: 'Текст уведомления',
  data: {
    type: 'lesson_reminder',
    lessonId: 'lesson-id',
  },
});
```

## Правила безопасности Firestore

Используйте эти правила для защиты данных:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Пользователи могут читать/писать только свои данные
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
      
      match /{document=**} {
        allow read, write: if request.auth.uid == userId;
      }
    }
    
    // Токены - только для администраторов
    match /userTokens/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
  }
}
```

## Правила Cloud Functions

Для безопасности используйте аутентификацию в Cloud Functions:

```typescript
if (!context.auth) {
  throw new functions.https.HttpsError(
    'unauthenticated',
    'User must be authenticated'
  );
}
```

## Миграция пользовательских данных

Если у вас есть существующие пользователи в Supabase:

1. Экспортируйте данные из Supabase в JSON
2. Создайте скрипт миграции для импорта в Firestore
3. Переведите пользователей на новую систему аутентификации

Пример скрипта миграции:

```typescript
// migration-script.ts
import * as admin from 'firebase-admin';

async function migrateUsers(usersData: any[]) {
  const db = admin.firestore();
  
  for (const user of usersData) {
    const userRef = db.collection('users').doc(user.id);
    
    await userRef.set({
      email: user.email,
      displayName: user.name,
      settings: DEFAULT_SETTINGS,
      createdAt: admin.firestore.Timestamp.fromDate(new Date(user.created_at)),
    });
    
    // Мигрируйте подколлекции...
  }
}
```

## Отладка

### Включение логов Firebase

```typescript
import { enableLogging } from 'firebase/firestore';
enableLogging(true);
```

### Использование Firebase Emulator Suite (для разработки)

```bash
firebase emulators:start
```

## Удаление Supabase зависимостей

После полной миграции удалите Supabase:

```bash
npm uninstall @supabase/supabase-js
```

Удалите файлы:
- `src/integrations/supabase/` - вся папка

## Чек-лист миграции

- [ ] Создан Firebase проект
- [ ] Включен Firestore
- [ ] Включено Cloud Messaging
- [ ] Установлены переменные окружения
- [ ] Развернуты Cloud Functions
- [ ] Протестирована аутентификация
- [ ] Протестированы push-уведомления
- [ ] Мигрированы пользовательские данные
- [ ] Обновлены все компоненты
- [ ] Удалены Supabase зависимости

## Поддержка Flutter WebView

Для интеграции с Flutter приложением на WebView:

1. Настройте CORS в вашем Firebase проекте
2. Используйте WebView с поддержкой cookies и localStorage
3. Сохраняйте Firebase auth токены в WebView storage
4. Используйте JavaScript bridge для получения FCM токена из Flutter части

Пример JavaScript кода для Flutter integration:

```typescript
// Отправка FCM токена в Flutter приложение
if (window.flutter_inappwebview) {
  const fcmToken = await getFCMToken();
  window.flutter_inappwebview.callHandler('fcmTokenReady', fcmToken);
}

// Слушание сообщений от Flutter приложения
window.addEventListener('message', (event) => {
  if (event.data.type === 'notification') {
    // Обработка уведомления от Flutter
  }
});
```

## Требования для Flutter части

Flutter приложение должно:

1. Запустить WebView с сайтом
2. Получить FCM токен из Flutter части (через firebase_messaging)
3. Передать токен на веб-сайт через JavaScript bridge
4. Сохранить токен в Firestore через API

Пример Flutter кода:

```dart
final messaging = FirebaseMessaging.instance;
final fcmToken = await messaging.getToken();

// Передать токен в WebView через JavaScript
await webViewController.runJavascript('''
  window.flutter_fcm_token = '$fcmToken';
''');
```

## Ссылки

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firestore Documentation](https://firebase.google.com/docs/firestore)
- [Firebase Cloud Messaging](https://firebase.google.com/docs/cloud-messaging)
- [Firebase Authentication](https://firebase.google.com/docs/auth)
- [Cloud Functions Documentation](https://firebase.google.com/docs/functions)
