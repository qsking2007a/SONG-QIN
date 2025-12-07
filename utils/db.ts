
import { WordCardData } from "../types";

const DB_NAME = 'IndoChatContentCache';
const DB_VERSION = 5; // Increment to force upgrade
const STORE_AUDIO = 'audio_files';
const STORE_CARDS = 'word_cards';

/**
 * Opens (or creates) the IndexedDB database.
 */
const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      // Create Audio Store
      if (!db.objectStoreNames.contains(STORE_AUDIO)) {
        db.createObjectStore(STORE_AUDIO);
      }

      // Create Word Card Store (keypath: word)
      if (!db.objectStoreNames.contains(STORE_CARDS)) {
        db.createObjectStore(STORE_CARDS, { keyPath: 'word' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

/**
 * AUDIO: Retrieves a cached audio Blob.
 */
export const getCachedAudio = async (key: string): Promise<Blob | null> => {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const store = tx.objectStore(STORE_AUDIO);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
      req.onerror = () => resolve(null);
    });
  } catch (e) {
    return null;
  }
};

/**
 * AUDIO: Saves an audio Blob.
 */
export const cacheAudio = async (key: string, blob: Blob): Promise<void> => {
   try {
    const db = await openDB();
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    tx.objectStore(STORE_AUDIO).put(blob, key);
  } catch (e) {
    console.warn("Audio cache write error:", e);
  }
};

/**
 * CARDS: Retrieves a full word card (text + image).
 */
export const getCachedCard = async (word: string): Promise<WordCardData | null> => {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_CARDS, 'readonly');
      const store = tx.objectStore(STORE_CARDS);
      const req = store.get(word);
      req.onsuccess = () => resolve(req.result as WordCardData || null);
      req.onerror = () => resolve(null);
    });
  } catch (e) {
    return null;
  }
};

/**
 * CARDS: Saves a word card.
 */
export const cacheCard = async (card: WordCardData): Promise<void> => {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_CARDS, 'readwrite');
    tx.objectStore(STORE_CARDS).put(card);
  } catch (e) {
    console.warn("Card cache write error:", e);
  }
};

/**
 * CARDS: Check if a list of words exists in DB.
 * Returns array of missing words.
 */
export const checkMissingCards = async (words: string[]): Promise<string[]> => {
    try {
        const db = await openDB();
        return new Promise((resolve) => {
            const tx = db.transaction(STORE_CARDS, 'readonly');
            const store = tx.objectStore(STORE_CARDS);
            const missing: string[] = [];
            let completed = 0;

            if (words.length === 0) {
                resolve([]);
                return;
            }

            words.forEach(word => {
                const req = store.count(word);
                req.onsuccess = () => {
                    if (req.result === 0) missing.push(word);
                    completed++;
                    if (completed === words.length) resolve(missing);
                };
                req.onerror = () => {
                    missing.push(word); // Assume missing on error
                    completed++;
                    if (completed === words.length) resolve(missing);
                }
            });
        });
    } catch (e) {
        return words; // Assume all missing if DB fails
    }
};
