/* Service worker لاستقبال إشعارات FCM في الخلفية (حتى مغلق التطبيق) */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

// تُستبدل القيم الفعلية أثناء البناء عبر Vite (see vite.config.ts __FIREBASE_CONFIG__)
firebase.initializeApp(self.__FIREBASE_CONFIG__ || {});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || 'Play Focus';
  const body = payload.notification?.body || 'لديك إشعار جديد';
  self.registration.showNotification(title, {
    body,
    icon: '/vite.svg',
    badge: '/vite.svg',
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      if (clientList.length > 0) {
        return clientList[0].focus();
      }
      return clients.openWindow('/');
    })
  );
});
