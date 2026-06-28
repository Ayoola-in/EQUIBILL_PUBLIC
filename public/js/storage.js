const DB_NAME = 'EquiBillDB';
const DB_VERSION = 2; // Incremented for queue support
const STORE_NAME = 'equibill_store';
const QUEUE_STORE = 'sync_queue';

// Apply theme synchronously to prevent FOUC
(function() {
  if (localStorage.getItem('equibill_theme') === 'dark') {
    document.body.classList.add('dark-mode');
  }

  // Auth check
  const path = window.location.pathname;
  const isAuthPage = path.endsWith('login.html') || path.endsWith('signup.html');
  const session = localStorage.getItem('equibill_token');

  if (!session && !isAuthPage) {
    window.location.href = 'login.html';
  } else if (session && isAuthPage) {
    window.location.href = 'index.html';
  }
})();

const initDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { autoIncrement: true });
      }
    };
  });
};

const Storage = {
  async get(key) {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },
  async set(key, value) {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.put(value, key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },
  async remove(key) {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.delete(key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },
  async clear() {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_NAME, QUEUE_STORE], 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.objectStore(QUEUE_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
};

// Queue Sync logic
const queueMutation = async (type, entity, data) => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    const store = tx.objectStore(QUEUE_STORE);
    const request = store.add({ type, entity, data, timestamp: Date.now() });
    request.onsuccess = () => {
      triggerSync(); // attempt background sync
      resolve();
    };
    request.onerror = () => reject(request.error);
  });
};

let isSyncing = false;
const triggerSync = async () => {
  if (isSyncing || !navigator.onLine) return;
  const token = localStorage.getItem('equibill_token');
  if (!token) return;

  isSyncing = true;
  try {
    const db = await initDB();
    const queueData = await new Promise((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readonly');
      const store = tx.objectStore(QUEUE_STORE);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    if (queueData.length === 0) {
      isSyncing = false;
      return;
    }

    const response = await fetch('/api/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ mutations: queueData })
    });

    if (response.ok) {
      // clear queue on success
      await new Promise((resolve, reject) => {
        const tx = db.transaction(QUEUE_STORE, 'readwrite');
        const store = tx.objectStore(QUEUE_STORE);
        const req = store.clear();
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
  } catch (err) {
    console.error('Sync failed, will retry later:', err);
  } finally {
    isSyncing = false;
  }
};

window.addEventListener('online', triggerSync);

const pullFromServer = async () => {
  const token = localStorage.getItem('equibill_token');
  if (!token || !navigator.onLine) return;

  try {
    const response = await fetch('/api/sync', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Pull failed');
    const data = await response.json();
    
    await Storage.set('equibill_equipment', data.equipment || []);
    await Storage.set('equibill_customers', data.customers || []);
    await Storage.set('equibill_history', data.history || []);
    
    const settings = data.settings || {};
    if (settings.biz_name) await Storage.set('equibill_biz_name', settings.biz_name);
    if (settings.biz_contact) await Storage.set('equibill_biz_contact', settings.biz_contact);
    if (settings.biz_logo_url) await Storage.set('equibill_biz_logo', settings.biz_logo_url);
    if (settings.biz_currency) await Storage.set('equibill_biz_currency', settings.biz_currency);
    if (settings.tax_rate != null) await Storage.set('equibill_tax_rate', settings.tax_rate);

  } catch (err) {
    console.error('Initial pull failed', err);
  }
};

const migrateFromLocalStorage = async () => {
  // Kept for backwards compatibility if a user upgrades without clearing localstorage
  const migrated = localStorage.getItem('equibill_migrated_to_idb');
  if (migrated) return;

  const keys = [
    "equibill_equipment",
    "equibill_next_id",
    "equibill_bill_counter",
    "equibill_last_timestamp",
    "equibill_biz_name",
    "equibill_biz_contact",
    "equibill_biz_logo",
    "equibill_biz_currency"
  ];

  for (const key of keys) {
    const val = localStorage.getItem(key);
    if (val !== null) {
      if (key === "equibill_equipment") {
        try {
          await Storage.set(key, JSON.parse(val));
        } catch (e) {
          await Storage.set(key, []);
        }
      } else {
        await Storage.set(key, val);
      }
    }
  }

  keys.forEach(k => localStorage.removeItem(k));
  localStorage.setItem('equibill_migrated_to_idb', 'true');
};

window.EquiBillStorage = { Storage, migrateFromLocalStorage, queueMutation, pullFromServer, triggerSync };

// PWA Service Worker & Install Logic
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js')
      .catch(err => console.error("EquiBill: SW Registration Failed", err));
  });
}

let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  
  let installBtn = document.getElementById('installButton');
  if (!installBtn) {
    const container = document.createElement('div');
    container.id = 'installContainer';
    container.className = 'no-print';
    installBtn = document.createElement('button');
    installBtn.id = 'installButton';
    installBtn.textContent = '📲 Install App';
    container.appendChild(installBtn);
    document.body.appendChild(container);
  }
  
  installBtn.classList.add('show');
  installBtn.addEventListener('click', () => {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then((choiceResult) => {
      installBtn.classList.remove('show');
      deferredPrompt = null;
    });
  });
});

window.addEventListener("appinstalled", () => {
  deferredPrompt = null;
  const installBtn = document.getElementById('installButton');
  if (installBtn) installBtn.classList.remove("show");
});
