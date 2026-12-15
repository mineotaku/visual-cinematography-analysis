import type { AnalysisRecord, HistorySummaryItem } from '../types/cinematography';

const STORE = 'reports';

async function runArchiveRequest<T>(
  mode: IDBTransactionMode,
  request: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('cineframe', 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });

  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const result = request(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(result.result);
      transaction.onabort = () => reject(transaction.error ?? new Error('Archive operation aborted.'));
    });
  } finally {
    database.close();
  }
}

export async function saveLocalAnalysis(record: AnalysisRecord): Promise<AnalysisRecord> {
  const { id: _id, ...report } = record;
  const key = await runArchiveRequest('readwrite', (store) => store.add(report));
  return { ...record, id: -Number(key), saved: true };
}

export async function readLocalAnalysis(id: number): Promise<AnalysisRecord> {
  const record: AnalysisRecord | undefined = await runArchiveRequest('readonly', (store) => store.get(-id));
  if (!record) throw new Error('This report could not be found in this browser.');
  return { ...record, id, saved: true };
}

export async function listLocalAnalyses(): Promise<HistorySummaryItem[]> {
  const records: Array<AnalysisRecord & { id: number }> = await runArchiveRequest('readonly', (store) => store.getAll());
  return records.reverse().map((record) => ({
    id: -record.id,
    fileName: record.image.fileName,
    width: record.image.width,
    height: record.image.height,
    aspectRatio: record.image.aspectRatio,
    thumbnailData: record.image.thumbnailData,
    cameraShot: record.cameraShot,
    cameraShotConfidence: record.cameraShotConfidence,
    colourStyle: record.colourStyle,
    lightingStyle: record.lightingStyle,
    emotionPrediction: record.emotionPrediction,
    emotionStatus: record.emotionStatus,
    visualMood: record.visualMood,
    processingTimeMs: record.processingTimeMs,
    createdAt: record.createdAt,
    palette: record.palette,
  }));
}

export async function deleteLocalAnalysis(id: number): Promise<void> {
  await runArchiveRequest('readwrite', (store) => store.delete(-id));
}
