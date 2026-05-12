// Firebase Cloud Messaging Service Worker
// This file handles push notifications when the app is closed/in background

importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-messaging-compat.js');

// Initialize Firebase (same config as main app)
const firebaseConfig = {
  apiKey: "AIzaSyA2FCMVrqyU7xd9GWcUa3cTHELYJXzfC4M",
  authDomain: "darseslatgich.firebaseapp.com",
  projectId: "darseslatgich",
  storageBucket: "darseslatgich.firebasestorage.app",
  messagingSenderId: "743316366162",
  appId: "1:743316366162:web:b33e44551d45c47390108b",
  measurementId: "G-5BSJGH2K5E"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  // Customize notification title and body
  const title = payload.notification.title || 'Bildirishnoma';
  const options = {
    body: payload.notification.body || '',
    icon: payload.notification.icon || '/icon-192x192.png',
    image: payload.notification.image,
    badge: '/badge-128x128.png',
    tag: payload.data?.notificationId || 'notification',
    data: payload.data,
    requireInteraction: payload.data?.requireInteraction === 'true',
    actions: [
      {
        action: 'open',
        title: 'Ochish'
      },
      {
        action: 'close',
        title: 'Yopish'
      }
    ]
  };

  // Show notification
  self.registration.showNotification(title, options);
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  console.log('[firebase-messaging-sw.js] Notification click:', event);
  
  event.notification.close();

  if (event.action === 'close') {
    return;
  }

  // Get the link from notification data
  const link = event.notification.data?.link || '/';
  
  // Open or focus the app window
  event.waitUntil(
    clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then((clientList) => {
      // Check if app is already open
      for (let client of clientList) {
        if (client.url === link && 'focus' in client) {
          return client.focus();
        }
      }
      // Open new window if not open
      if (clients.openWindow) {
        return clients.openWindow(link);
      }
    })
  );
});

// Handle notification close
self.addEventListener('notificationclose', (event) => {
  console.log('[firebase-messaging-sw.js] Notification closed:', event);
});
