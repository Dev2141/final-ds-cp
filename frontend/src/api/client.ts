/**
 * NEXUSNET API Client
 * Connects directly to the FastAPI backend at http://localhost:8000.
 * Does not generate fake telemetry, fake predictions, or mock fallback data.
 */

import {
  OperatingMode,
  NetworkOverviewResponse,
  WorkQueueResponse,
  AssetDetailResponse,
  AssetHistoryResponse,
  MapAssetsResponse,
  AssetListResponse,
  AssetItem,
  CreateAssetPayload,
  CreateAssetResponse,
  AssetActionPayload,
  AssetActionResponse,
  TelemetryAnalysisPayload,
  TelemetryAnalysisResult,
  BatchUploadResponse,
  SavedBatchUploadsListResponse,
} from '../types/intelligence';

const RAW_API_URL =
  ((import.meta as any).env?.VITE_API_URL as string) ||
  ((import.meta as any).env?.VITE_API_BASE_URL as string) ||
  '';
const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');

export class ApiError extends Error {
  status?: number;
  statusText?: string;
  detail?: string;

  constructor(message: string, status?: number, statusText?: string, detail?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.detail = detail;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = new Headers(options.headers || {});

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

    const response = await fetch(url, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      let detail = '';
      try {
        const errorJson = await response.json();
        detail = errorJson.detail || errorJson.message || JSON.stringify(errorJson);
      } catch {
        detail = response.statusText;
      }
      throw new ApiError(
        `API request failed: ${response.status} ${response.statusText}`,
        response.status,
        response.statusText,
        detail
      );
    }

    return (await response.json()) as T;
  } catch (err: any) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err.name === 'AbortError') {
      throw new ApiError('Request timed out. Ensure the backend server is responsive.', 408);
    }
    throw new ApiError(
      'Backend unavailable. Start the FastAPI server at http://localhost:8000 to load NEXUSNET intelligence data.'
    );
  }
}

/**
 * Health check to verify whether FastAPI server at http://localhost:8000 is running.
 */
export async function checkBackendHealth(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    const response = await fetch(`${API_BASE_URL}/api/network/overview`, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * GET /api/network/overview
 * Returns fleet-wide KPI summary, health distributions, and operational counts.
 */
export async function getNetworkOverview(mode?: OperatingMode): Promise<NetworkOverviewResponse> {
  const query = mode ? `?mode=${encodeURIComponent(mode)}` : '';
  return request<NetworkOverviewResponse>(`/api/network/overview${query}`);
}

/**
 * GET /api/work-queue?mode={mode}
 * Returns prioritized operator work queue for the requested operating mode.
 */
export async function getWorkQueue(mode: OperatingMode = 'balanced'): Promise<WorkQueueResponse> {
  return request<WorkQueueResponse>(`/api/work-queue?mode=${encodeURIComponent(mode)}`);
}

/**
 * GET /api/assets/{asset_id}
 * Returns deep diagnostic detail, prediction-time telemetry, explanation, and checklist for one asset.
 */
export async function getAssetDetail(assetId: string, timestamp?: string): Promise<AssetDetailResponse> {
  const query = timestamp ? `?timestamp=${encodeURIComponent(timestamp)}` : '';
  return request<AssetDetailResponse>(`/api/assets/${encodeURIComponent(assetId)}${query}`);
}

/**
 * GET /api/assets/{asset_id}/history
 * Returns 28-reading time-series telemetry history for charting.
 */
export async function getAssetHistory(assetId: string, timestamp?: string): Promise<AssetHistoryResponse> {
  const query = timestamp ? `?timestamp=${encodeURIComponent(timestamp)}` : '';
  return request<AssetHistoryResponse>(`/api/assets/${encodeURIComponent(assetId)}/history${query}`);
}

/**
 * GET /api/map/assets?mode={mode}
 * Returns geographic coordinates, status, and priority for all 500 network assets.
 */
export async function getMapAssets(mode: OperatingMode = 'balanced'): Promise<MapAssetsResponse> {
  return request<MapAssetsResponse>(`/api/map/assets?mode=${encodeURIComponent(mode)}`);
}

/**
 * GET /api/assets
 * Returns paginated asset inventory list.
 */
export async function getAssets(params?: {
  search?: string;
  type?: string;
  region?: string;
  page?: number;
  limit?: number;
}): Promise<AssetListResponse> {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.type) query.set('type', params.type);
  if (params?.region) query.set('region', params.region);
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));

  const qs = query.toString();
  return request<AssetListResponse>(`/api/assets${qs ? `?${qs}` : ''}`);
}

/**
 * POST /api/assets
 * Provisions a new network asset.
 */
export async function createAsset(payload: CreateAssetPayload): Promise<CreateAssetResponse> {
  return request<CreateAssetResponse>('/api/assets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * POST /api/assets/{asset_id}/actions
 * Records an operator action (create investigation ticket, mark monitored, or resolve).
 */
export async function createAssetAction(
  assetId: string,
  payload: AssetActionPayload
): Promise<AssetActionResponse> {
  return request<AssetActionResponse>(`/api/assets/${encodeURIComponent(assetId)}/actions`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * POST /api/analyze-telemetry
 * Evaluates custom ad-hoc telemetry in the diagnostic sandbox.
 */
export async function analyzeTelemetry(
  payload: TelemetryAnalysisPayload
): Promise<TelemetryAnalysisResult> {
  return request<TelemetryAnalysisResult>('/api/analyze-telemetry', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * POST /api/batch-upload
 * Uploads a batch CSV file or pre-canned batch for multi-asset ML evaluation.
 */
export async function uploadBatchDataset(
  file?: File,
  csvText?: string,
  isSample = false
): Promise<BatchUploadResponse> {
  const formData = new FormData();
  if (file) {
    formData.append('file', file, file.name);
  }
  if (csvText) {
    formData.append('csv_text', csvText);
  }
  if (isSample) {
    formData.append('is_sample', 'true');
  }

  return request<BatchUploadResponse>('/api/batch-upload', {
    method: 'POST',
    body: formData,
  });
}

/**
 * GET /api/batch-template URL
 */
export function getBatchTemplateDownloadUrl(): string {
  return `${API_BASE_URL}/api/batch-template`;
}

/**
 * GET /api/batch-uploads
 * Fetches saved batch dataset evaluations stored in PostgreSQL.
 */
export async function getSavedBatchUploads(limit = 20): Promise<SavedBatchUploadsListResponse> {
  return request<SavedBatchUploadsListResponse>(`/api/batch-uploads?limit=${limit}`);
}

/**
 * GET /api/batch-uploads/{upload_id}
 * Fetches the full scored results of a saved batch dataset from PostgreSQL.
 */
export async function getSavedBatchUploadDetail(uploadId: string): Promise<BatchUploadResponse> {
  return request<BatchUploadResponse>(`/api/batch-uploads/${encodeURIComponent(uploadId)}`);
}

/**
 * DELETE /api/batch-uploads/{upload_id}
 * Deletes a saved batch dataset evaluation from PostgreSQL.
 */
export async function deleteSavedBatchUpload(uploadId: string): Promise<{ success: boolean; upload_id: string }> {
  return request<{ success: boolean; upload_id: string }>(`/api/batch-uploads/${encodeURIComponent(uploadId)}`, {
    method: 'DELETE',
  });
}
