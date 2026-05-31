const CACHE_NAME = 'garden-reminder-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/')) {
    return;
  }
  
  event.respondWith(
    caches.match(event.request).then((response) => {
      if (response) {
        return response;
      }
      return fetch(event.request);
    })
  );
});

self.addEventListener('push', (event) => {
  const data = event.data?.json() || {};
  const title = data.title || '菜园提醒';
  const options = {
    body: data.body || '您有新的菜园护理任务',
    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🌱</text></svg>',
    badge: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🌱</text></svg>',
    data: { url: '/' },
    requireInteraction: true
  };
  
  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  const urlToOpen = event.notification.data?.url || '/';
  
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'check-reminders') {
    event.waitUntil(checkReminders());
  }
});

async function checkReminders() {
  try {
    const response = await fetch('/api/reminders/upcoming');
    const reminders = await response.json();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayReminders = reminders.filter(r => {
      const reminderDate = new Date(r.reminderDate);
      reminderDate.setHours(0, 0, 0, 0);
      return reminderDate.getTime() === today.getTime();
    });
    
    const notifiedKeys = await getNotifiedKeys();
    
    for (const reminder of todayReminders) {
      const key = `notified_${reminder.id}`;
      if (!notifiedKeys.includes(key)) {
        await self.registration.showNotification(
          `${reminder.icon} ${reminder.typeName}提醒`,
          {
            body: `您的${reminder.vegetable?.name || '蔬菜'}需要${reminder.typeName}了！\n${reminder.message}`,
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🌱</text></svg>',
            requireInteraction: true,
            tag: `reminder-${reminder.id}`
          }
        );
        await markAsNotified(key);
      }
    }
  } catch (error) {
    console.log('Service Worker: 检查提醒失败', error);
  }
}

async function getNotifiedKeys() {
  return new Promise((resolve) => {
    const openRequest = indexedDB.open('garden-reminder-db', 1);
    
    openRequest.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('notified')) {
        db.createObjectStore('notified', { keyPath: 'key' });
      }
    };
    
    openRequest.onsuccess = (event) => {
      const db = event.target.result;
      const transaction = db.transaction(['notified'], 'readonly');
      const store = transaction.objectStore('notified');
      const request = store.getAll();
      
      request.onsuccess = () => {
        resolve(request.result.map(item => item.key));
      };
      
      request.onerror = () => {
        resolve([]);
      };
    };
    
    openRequest.onerror = () => {
      resolve([]);
    };
  });
}

async function markAsNotified(key) {
  return new Promise((resolve) => {
    const openRequest = indexedDB.open('garden-reminder-db', 1);
    
    openRequest.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('notified')) {
        db.createObjectStore('notified', { keyPath: 'key' });
      }
    };
    
    openRequest.onsuccess = (event) => {
      const db = event.target.result;
      const transaction = db.transaction(['notified'], 'readwrite');
      const store = transaction.objectStore('notified');
      store.put({ key, timestamp: Date.now() });
      transaction.oncomplete = resolve;
      transaction.onerror = resolve;
    };
    
    openRequest.onerror = resolve;
  });
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'daily-reminder-check') {
    event.waitUntil(checkReminders());
  }
});
