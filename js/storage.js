const DB_NAME = 'EquiBillDB';
const DB_VERSION = 1;
const STORE_NAME = 'equibill_store';

// Apply theme synchronously to prevent FOUC (runs at end of body)
(function() {
  if (localStorage.getItem('equibill_theme') === 'dark') {
    document.body.classList.add('dark-mode');
  }

  // Auth check
  const path = window.location.pathname;
  const isAuthPage = path.endsWith('login.html') || path.endsWith('signup.html');
  const session = localStorage.getItem('equibill_session');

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
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
};

const migrateFromLocalStorage = async () => {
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

  // Clear localStorage to free up space
  keys.forEach(k => localStorage.removeItem(k));
  localStorage.setItem('equibill_migrated_to_idb', 'true');
};

window.EquiBillStorage = { Storage, migrateFromLocalStorage };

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
