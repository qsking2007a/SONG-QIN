
const DB_NAME = 'IndoChatAudioCache';
const STORE_NAME = 'audio_files';
const DB_VERSION = 4; // Bumped version to revert to standard WAVs

/**
 * Opens (or creates) the IndexedDB database for audio caching.
 */
const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      // If store exists from version 1 or 2, delete it to clear cache
      if (db.objectStoreNames.contains(STORE_NAME)) {
        db.deleteObjectStore(STORE_NAME);
      }
      db.createObjectStore(STORE_NAME); // Key will be the cacheKey string
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

/**
 * Retrieves a cached audio Blob by its unique key.
 */
export const getCachedAudio = async (key: string): Promise<Blob | null> => {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(key);
      
      request.onsuccess = () => {
        const result = request.result;
        resolve(result instanceof Blob ? result : null);
      };
      
      request.onerror = () => {
        console.warn("Audio cache read error:", request.error);
        resolve(null); // Fail gracefully
      };
    });
  } catch (e) {
    console.warn("Failed to open DB for reading:", e);
    return null;
  }
};

/**
 * Saves an audio Blob to the cache.
 */
export const cacheAudio = async (key: string, blob: Blob): Promise<void> => {
   try {
    const db = await openDB();
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    store.put(blob, key);
  } catch (e) {
    console.warn("Audio cache write error:", e);
  }
};
