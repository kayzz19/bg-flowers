const databaseName = 'bogorodskie-flowers';
export const catalogStore = 'catalog';
export const mediaStore = 'media';
const mediaPrefix = 'flowers-local-media:';

let connection: Promise<IDBDatabase> | undefined;

export function openLocalDatabase() {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(catalogStore);
      request.result.createObjectStore(mediaStore);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => {
        database.close();
        connection = undefined;
      };
      resolve(database);
    };
  }).catch((error: unknown) => {
    connection = undefined;
    throw error;
  });
  return connection;
}

export function readRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function transactionComplete(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('Операция отменена.'));
  });
}

function mediaId(url: string) {
  return url.startsWith(mediaPrefix)
    ? url.slice(mediaPrefix.length)
    : undefined;
}

export async function saveLocalPhoto(file: File) {
  const database = await openLocalDatabase();
  const id = crypto.randomUUID();
  const transaction = database.transaction(mediaStore, 'readwrite');
  const done = transactionComplete(transaction);
  transaction.objectStore(mediaStore).put(file, id);
  await done;
  return { url: mediaPrefix + id };
}

export async function loadLocalPhoto(url: string) {
  const id = mediaId(url);
  if (!id) return undefined;
  const database = await openLocalDatabase();
  const value: unknown = await readRequest(
    database.transaction(mediaStore).objectStore(mediaStore).get(id),
  );
  return value instanceof Blob ? value : undefined;
}

export function isLocalPhoto(url: string) {
  return url.startsWith(mediaPrefix);
}
