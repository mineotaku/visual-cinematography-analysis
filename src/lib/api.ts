import { buildDownloadableHtmlReport, buildJsonReport } from './reportGenerator';
import { getImageMimeType } from './imageProcessor';
import type {
  AnalysisRecord,
  CameraShotCategory,
  HistorySummaryItem,
  UserProfile,
} from '../types/cinematography';
import type { ProcessedImagePayload } from './imageProcessor';

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const message =
      data?.error ||
      `Request failed (${res.status}). Please try again.`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchProfile(token: string): Promise<UserProfile> {
  const res = await fetch('/api/profile', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow<UserProfile>(res);
}

export async function updateProfileApi(
  token: string,
  payload: { name: string; role: string; bio: string }
): Promise<UserProfile> {
  const res = await fetch('/api/profile', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<UserProfile>(res);
}

export async function analyzeFrameApi(
  processed: ProcessedImagePayload,
  token: string,
  shot?: CameraShotCategory
): Promise<AnalysisRecord> {
  const formData = new FormData();
  const { file } = processed;
  formData.append('image', file.slice(0, file.size, getImageMimeType(file)), file.name);
  if (shot) formData.append('cameraShot', shot);
  formData.append('pixelMetrics', JSON.stringify(processed.pixelMetrics));
  formData.append('thumbnailData', processed.thumbnailData);
  formData.append('processingTimeMs', String(processed.processingTimeMs));

  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  return parseJsonOrThrow<AnalysisRecord>(res);
}

export async function fetchHistoryApi(
  token: string
): Promise<HistorySummaryItem[]> {
  const res = await fetch('/api/history', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await parseJsonOrThrow<{ items: HistorySummaryItem[] }>(res);
  return data.items;
}

export async function fetchAnalysisByIdApi(
  id: number,
  token: string
): Promise<AnalysisRecord> {
  const res = await fetch(`/api/results/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow<AnalysisRecord>(res);
}

export async function deleteAnalysisApi(
  id: number,
  token: string
): Promise<void> {
  const res = await fetch(`/api/results/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJsonOrThrow<{ deleted: boolean }>(res);
}

export async function downloadSavedReportApi(
  id: number,
  format: 'html' | 'json',
  fileName: string,
  token: string
): Promise<void> {
  const res = await fetch(`/api/report/${id}?format=${format}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error('Could not generate the downloadable report.');
  }
  const blob = await res.blob();
  const baseName = fileName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  triggerBlobDownload(blob, `cinematography_report_${baseName}.${format}`);
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadLocalReport(record: AnalysisRecord, format: 'html' | 'json') {
  const baseName = record.image.fileName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const content = format === 'json'
    ? JSON.stringify(buildJsonReport(record), null, 2)
    : buildDownloadableHtmlReport(record);
  const type = format === 'json' ? 'application/json' : 'text/html';
  const blob = new Blob([content], { type: `${type};charset=utf-8` });
  triggerBlobDownload(blob, `cinematography_report_${baseName}.${format}`);
}
