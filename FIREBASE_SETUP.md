# Firebase Setup & Deployment Guide

## Обзор

Полное руководство по развертыванию приложения "Дарс ва Амалиёт" с Firebase и поддержкой push-уведомлений для Flutter WebView.

## Содержание

1. [Быстрый старт](#быстрый-старт)
2. [Подробная конфигурация Firebase](#подробная-конфигурация-firebase)
3. [Развертывание Cloud Functions](#развертывание-cloud-functions)
4. [Конфигурация безопасности](#конфигурация-безопасности)
5. [Интеграция с Flutter](#интеграция-с-flutter)
6. [Отладка и мониторинг](#отладка-и-мониторинг)
7. [Чек-лист развертывания](#чек-лист-развертывания)

## Быстрый старт

### 1. Создание Firebase проекта (5 минут)

1. Перейдите на https://console.firebase.google.com
2. Нажмите "Create a new project"
3. Введите название: `dars-eslatgich`
4. Выберите регион: `Europe (Europe-west1)` или ближайший
5. Нажмите "Create project"

### 2. Добавление веб-приложения (2 минуты)

1. В Firebase Console нажмите иконку `</>` для добавления веб-приложения
2. Зарегистрируйте приложение
3. Firebase автоматически создаст конфиг
4. Скопируйте firebaseConfig и сохраните

### 3. Создание файла конфигурации (1 минута)

Создайте `.env.local` в корне проекта:

```bash
cp .env.example .env.local
```

Заполните значения из Firebase Console:

```env
VITE_FIREBASE_API_KEY=AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
VITE_FIREBASE_AUTH_DOMAIN=dars-eslatgich.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=dars-eslatgich
VITE_FIREBASE_STORAGE_BUCKET=dars-eslatgich.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:xxxxxxxxxxxxxxxxxx
VITE_FIREBASE_VAPID_KEY=Bxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### 4. Локальное тестирование (5 минут)

```bash
# Установка зависимостей (если не установлены)
npm install

# Запуск в режиме разработки
npm run dev
```

Откройте http://localhost:5173 в браузере.

## Подробная конфигурация Firebase

### Шаг 1: Включение Firestore Database

1. Firebase Console → Firestore Database → "Create database"
2. Выберите режим: "Start in production mode"
3. Выберите регион: Ближайший к вашему расположению
4. Нажмите "Create"

### Шаг 2: Включение Cloud Messaging

1. Firebase Console → Cloud Messaging
2. Нажмите "Generate a new keypair" если не существует
3. Скопируйте VAPID ключ
4. Вставьте в `.env.local` → `VITE_FIREBASE_VAPID_KEY`

### Шаг 3: Включение Authentication

1. Firebase Console → Authentication → "Get started"
2. Включите "Email/Password" провайдер
3. Нажмите "Save"

### Шаг 4: Создание Firestore правил безопасности

1. Firebase Console → Firestore Database → Rules
2. Замените содержимое на:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection - каждый пользователь может читать/писать только свои данные
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
      
      // Все подколлекции пользователя
      match /{document=**} {
        allow read, write: if request.auth.uid == userId;
      }
    }
    
    // userTokens collection - для FCM токенов
    match /userTokens/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
  }
}
```

3. Нажмите "Publish"

## Развертывание Cloud Functions

### Шаг 1: Установка Firebase CLI

```bash
npm install -g firebase-tools
firebase login
```

### Шаг 2: Инициализация Functions (если еще не инициализировано)

```bash
cd /Users/yusuf/Downloads/dars-eslatgich-main
firebase init functions
```

При вопросах:
- Language: **TypeScript**
- ESLint: **Y**
- Overwrite: **N**

### Шаг 3: Развертывание Functions

```bash
firebase deploy --only functions
```

При успехе вы увидите URL функций:
```
✓ functions[sendPushNotification] deployed at...
✓ functions[sendBulkNotification] deployed at...
...
```

## Конфигурация безопасности

### Cloud Functions Security

Все функции требуют аутентификации. В коде функций добавлено:

```typescript
if (!context.auth) {
  throw new functions.https.HttpsError(
    'unauthenticated',
    'User must be authenticated'
  );
}
```

### Firestore Security Rules

Правила защищают данные:
- Пользователи могут читать/писать только свои данные
- Нет доступа к чужим токенам FCM
- Admin может отправлять массовые уведомления (требует custom claim `admin: true`)

## Интеграция с Flutter

### Flutter WebView Configuration

В Flutter приложении используйте:

```dart
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:webview_flutter/webview_flutter.dart';

// Получить FCM токен Flutter части
final messaging = FirebaseMessaging.instance;
final flutterFcmToken = await messaging.getToken();

// Создать WebViewController
final webViewController = WebViewController()
  ..setJavaScriptMode(JavaScriptMode.unrestricted)
  ..addJavaScriptChannel(
    'FirebaseMessaging',
    onMessageReceived: (JavaScriptMessage message) {
      // Получить токен с веб-части
      print('Web FCM Token: ${message.message}');
    },
  )
  ..loadRequest(Uri.parse('https://your-app-url.com'));

// Загрузить веб-приложение и передать Flutter токен
await webViewController.runJavaScript('''
  window.flutterFcmToken = '$flutterFcmToken';
  console.log('Flutter FCM Token set:', window.flutterFcmToken);
''');
```

### Получение FCM токена в React приложении

В `integrations/firebase/messaging.ts`:

```typescript
export async function getFCMTokenWithFlutterSupport(): Promise<string | null> {
  // Проверить если есть токен от Flutter
  if ((window as any).flutterFcmToken) {
    return (window as any).flutterFcmToken;
  }
  
  // Иначе получить веб-токен
  return getFCMToken();
}
```

## Отладка и мониторинг

### Просмотр логов функций

```bash
firebase functions:log
```

### Просмотр метрик

1. Firebase Console → Functions → Metrics
2. Просмотрите:
   - Execution count
   - Response times
   - Error rates

### Включение debug режима

В `main.tsx` добавьте:

```typescript
// Enable verbose logging
if (import.meta.env.DEV) {
  import('firebase/firestore').then(({ enableLogging }) => {
    enableLogging(true);
  });
}
```

### Мониторинг push-уведомлений

1. Firebase Console → Cloud Messaging → Recent activity
2. Просмотрите статус отправленных уведомлений

## Чек-лист развертывания

### Pre-deployment
- [ ] Firebase проект создан
- [ ] Firestore включен
- [ ] Cloud Messaging включен
- [ ] Authentication включен
- [ ] `.env.local` заполнен всеми переменными
- [ ] Service Worker находится в `public/firebase-messaging-sw.js`
- [ ] Cloud Functions скомпилированы без ошибок

### Deployment
- [ ] `firebase deploy --only functions` выполнена успешно
- [ ] Все функции развернуты
- [ ] Firestore правила применены
- [ ] API ключ имеет ограничения (только для веб-приложений)

### Post-deployment
- [ ] Тестовая регистрация успешна
- [ ] FCM токен регистрируется в Firestore
- [ ] Тестовое уведомление отправляется
- [ ] Уведомление получено на клиенте
- [ ] Service Worker обработал фоновое сообщение
- [ ] Flutter WebView может получить токены

### Production
- [ ] Настроены резервные копии Firestore
- [ ] Включен мониторинг функций
- [ ] Установлены алерты для ошибок
- [ ] Документированы процедуры масштабирования
- [ ] Проведен нагрузочный тест

## Масштабирование

### Автоматическое масштабирование Cloud Functions

Firestore и Cloud Functions автоматически масштабируются:
- Firestore: до 25 тыс. параллельных соединений
- Functions: до 1000 параллельных executions (по умолчанию)

### Увеличение лимита Functions

```bash
firebase functions:config:set functions.max_instances=5000
firebase deploy --only functions
```

### Оптимизация FCM отправки

Используйте `sendEachForMulticast()` для параллельной отправки:

```typescript
// Отправка на несколько токенов параллельно
const response = await admin.messaging().sendEachForMulticast({
  tokens: tokenList,
  notification: { title, body },
  data,
}, true); // validateOnly=false для реальной отправки
```

## Стоимость

### Firebase Free Tier включает

- Firestore: 1 GB хранилища, 50k читаний/сутки
- Cloud Functions: 2M вызовов/месяц
- Cloud Messaging: Unlimited (для веб-приложений)
- Authentication: 50k users (с email/password)

### Для продакшена

Ориентировочная стоимость на 10k пользователей:
- Firestore: $5-10/месяц
- Cloud Functions: $5-15/месяц
- Cloud Messaging: ~$0 (не биллируется для веб)
- **Всего: ~$10-25/месяц**

## Документация

- [Firebase Firestore](https://firebase.google.com/docs/firestore)
- [Cloud Functions](https://firebase.google.com/docs/functions)
- [Cloud Messaging](https://firebase.google.com/docs/cloud-messaging)
- [Firebase Authentication](https://firebase.google.com/docs/auth)
- [Firebase Console](https://console.firebase.google.com)

## Поддержка

Если возникают проблемы:

1. Проверьте [FIREBASE_MIGRATION.md](./FIREBASE_MIGRATION.md)
2. Смотрите [TESTING_PUSH_NOTIFICATIONS.md](./TESTING_PUSH_NOTIFICATIONS.md)
3. Посмотрите логи: `firebase functions:log`
4. Откройте Issue на GitHub с подробным описанием

## Следующие шаги

1. [Миграция пользовательских данных](./FIREBASE_MIGRATION.md#миграция-пользовательских-данных)
2. [Интеграция с Flutter](./FIREBASE_MIGRATION.md#интеграция-с-flutter)
3. [Настройка CI/CD для автоматического развертывания](./GITHUB_ACTIONS.md) (в планах)
