import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Download,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Activity,
  Layers,
  Search,
  ChevronDown,
  Info,
  SlidersHorizontal,
  Database,
  Trash2,
} from 'lucide-react';
import {
  uploadBatchDataset,
  getBatchTemplateDownloadUrl,
  getSavedBatchUploads,
  getSavedBatchUploadDetail,
  deleteSavedBatchUpload,
} from '../../api/client';
import {
  BatchUploadResponse,
  ProcessedBatchAsset,
  SavedBatchUploadSummary,
} from '../../types/intelligence';
import { RiskBadge } from '../common/RiskBadge';
import { UrgencyBadge } from '../common/UrgencyBadge';

interface BatchUploadSectionProps {
  onUploadSuccess?: () => void;
}

export const BatchUploadSection: React.FC<BatchUploadSectionProps> = ({ onUploadSuccess }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileRowCount, setFileRowCount] = useState<number | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [batchResult, setBatchResult] = useState<BatchUploadResponse | null>(null);

  // Table search and filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [expandedAssetId, setExpandedAssetId] = useState<string | null>(null);

  // Saved batch uploads from PostgreSQL database
  const [savedUploads, setSavedUploads] = useState<SavedBatchUploadSummary[]>([]);
  const [savedSource, setSavedSource] = useState<'postgresql' | 'memory'>('postgresql');
  const [loadingSavedId, setLoadingSavedId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const refreshSavedUploads = useCallback(async () => {
    try {
      const res = await getSavedBatchUploads(15);
      setSavedUploads(res.uploads || []);
      setSavedSource(res.source || 'postgresql');
    } catch {
      // ignore if backend not ready yet
    }
  }, []);

  useEffect(() => {
    refreshSavedUploads();
  }, [refreshSavedUploads]);

  // Parse row count from file for UI preview
  const inspectFile = async (file: File) => {
    try {
      const text = await file.text();
      const lines = text.trim().split(/\r\n|\n/).filter((l) => l.trim().length > 0);
      setFileRowCount(Math.max(0, lines.length - 1));
    } catch {
      setFileRowCount(null);
    }
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const isCsv =
        file.name.toLowerCase().endsWith('.csv') ||
        file.type.includes('csv') ||
        file.type.includes('excel') ||
        file.type === 'text/plain';

      if (isCsv) {
        setSelectedFile(file);
        setError(null);
        await inspectFile(file);
      } else {
        setError('Please upload a valid .csv file.');
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setError(null);
      await inspectFile(file);
    }
  };

  // Submit and process batch (universal for any uploaded dataset)
  const handleProcessBatch = async (
    fileToUpload?: File,
    isSample = false
  ) => {
    const file = fileToUpload || selectedFile;
    if (!file && !isSample) {
      setError('Please select or drop a CSV file to evaluate.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let textContent: string | undefined = undefined;
      if (file) {
        try {
          textContent = await file.text();
        } catch (textErr) {
          console.warn('Could not read file as text directly, using binary stream:', textErr);
        }
      }

      const res = await uploadBatchDataset(file || undefined, textContent, isSample);
      setBatchResult(res);
      setSelectedFile(null);
      setFileRowCount(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      refreshSavedUploads();
      if (onUploadSuccess) {
        onUploadSuccess();
      }
    } catch (err: any) {
      setError(err.detail || err.message || 'Failed to process batch dataset. Please verify the CSV format.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSavedBatch = async (uploadId: string) => {
    setLoadingSavedId(uploadId);
    setError(null);
    try {
      const res = await getSavedBatchUploadDetail(uploadId);
      setBatchResult(res);
      setSearchQuery('');
      setRiskFilter('ALL');
    } catch (err: any) {
      setError(err.detail || err.message || 'Failed to fetch saved batch dataset.');
    } finally {
      setLoadingSavedId(null);
    }
  };

  const handleDeleteSavedBatch = async (uploadId: string) => {
    try {
      await deleteSavedBatchUpload(uploadId);
      setSavedUploads((prev) => prev.filter((u) => u.upload_id !== uploadId));
      if (batchResult?.upload_id === uploadId) {
        setBatchResult(null);
      }
      if (onUploadSuccess) {
        onUploadSuccess();
      }
    } catch {
      // ignore
    }
  };

  // 1-Click demo test batch - Global sample (12 nodes)
  const handleLoadSampleBatch = () => {
    handleProcessBatch(undefined, true);
  };

  // Filter processed assets for table view
  const filteredAssets = useMemo(() => {
    if (!batchResult?.processed_assets) return [];
    return batchResult.processed_assets.filter((asset) => {
      // Risk filter
      if (riskFilter !== 'ALL' && asset.risk_level.toUpperCase() !== riskFilter) {
        return false;
      }
      // Text search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const match =
          asset.asset_id.toLowerCase().includes(query) ||
          asset.city.toLowerCase().includes(query) ||
          asset.country.toLowerCase().includes(query) ||
          asset.asset_type.toLowerCase().includes(query) ||
          asset.likely_issue_category.toLowerCase().includes(query);
        if (!match) return false;
      }
      return true;
    });
  }, [batchResult, riskFilter, searchQuery]);

  // Export processed predictions to CSV
  const handleExportCSV = () => {
    if (!batchResult?.processed_assets) return;

    const headers = [
      'Asset_ID',
      'Asset_Type',
      'Technology',
      'City',
      'Country',
      'Latitude',
      'Longitude',
      'Connected_Users',
      'Latency_ms',
      'Packet_Loss_pct',
      'Throughput_Mbps',
      'Predicted_Probability',
      'Risk_Level',
      'Urgency',
      'Priority_Score',
      'Likely_Issue_Category',
      'Recommended_Action',
    ];

    const rows = batchResult.processed_assets.map((a) => [
      `"${a.asset_id}"`,
      `"${a.asset_type}"`,
      `"${a.technology}"`,
      `"${a.city}"`,
      `"${a.country}"`,
      a.latitude,
      a.longitude,
      a.connected_users,
      a.latency_ms,
      a.packet_loss_pct,
      a.throughput_mbps,
      a.predicted_probability,
      `"${a.risk_level}"`,
      `"${a.urgency}"`,
      a.priority_score,
      `"${a.likely_issue_category}"`,
      `"${a.recommended_action.replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `nexusnet_batch_evaluation_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClear = () => {
    setBatchResult(null);
    setSelectedFile(null);
    setError(null);
    setSearchQuery('');
    setRiskFilter('ALL');
  };

  return (
    <div className="w-full bg-white rounded-[28px] p-7 md:p-10 border border-slate-200/80 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.04)] flex flex-col gap-8 transition-all">
      {/* ── 1. HEADER & ACTION ACTIONS ──────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
              <Upload className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                Batch Dataset <span className="font-serif italic text-purple-700 font-normal">Evaluation</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload new unlabeled asset telemetry in batch to execute on-the-fly ML degradation scoring and diagnostic triage.
              </p>
            </div>
          </div>
        </div>

        {/* Action utility buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <a
            href={getBatchTemplateDownloadUrl()}
            download="nexusnet_batch_telemetry_template.csv"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-sm transition-all cursor-pointer"
            title="Download CSV column template with sample structure"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Download CSV Template</span>
          </a>

          <button
            type="button"
            onClick={handleLoadSampleBatch}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-purple-50 hover:bg-purple-100 border border-purple-200/80 text-purple-700 text-xs font-semibold shadow-sm transition-all cursor-pointer disabled:opacity-60"
            title="Evaluate 12 pre-configured sample nodes across global regions"
          >
            <Play className="w-3.5 h-3.5 fill-purple-700 text-purple-700" />
            <span>Load Sample Batch (12 Nodes)</span>
          </button>
        </div>
      </div>

      {/* ── 2. UPLOAD DROPZONE AREA ─────────────────────────────────────────── */}
      {!batchResult && (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`relative w-full rounded-2xl border-2 border-dashed p-8 md:p-12 text-center flex flex-col items-center justify-center gap-4 transition-all ${
            dragActive
              ? 'border-purple-600 bg-purple-50/40'
              : selectedFile
              ? 'border-emerald-500 bg-emerald-50/30'
              : 'border-slate-300 bg-slate-50/50 hover:bg-slate-50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv,application/vnd.ms-excel,text/plain"
            onChange={handleFileChange}
            className="hidden"
            id="batch-csv-upload"
          />

          <div className="w-16 h-16 rounded-3xl bg-white shadow-md border border-slate-200/80 flex items-center justify-center text-purple-600">
            {selectedFile ? (
              <FileSpreadsheet className="w-8 h-8 text-emerald-600" />
            ) : (
              <Upload className="w-8 h-8 text-purple-600" />
            )}
          </div>

          <div>
            {selectedFile ? (
              <div>
                <p className="text-sm font-bold text-slate-900">{selectedFile.name}</p>
                <p className="text-xs text-emerald-700 font-medium mt-0.5">
                  {(selectedFile.size / 1024).toFixed(1)} KB
                  {fileRowCount !== null && ` • ${fileRowCount} Nodes Detected`} • Ready for AI Evaluation
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Drag and drop your batch telemetry CSV here, or{' '}
                  <label
                    htmlFor="batch-csv-upload"
                    className="text-purple-600 hover:text-purple-700 underline cursor-pointer font-bold"
                  >
                    browse files
                  </label>
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  Accepts unlabelled network telemetry including coordinates, latency, packet loss, throughput, and connected users.
                </p>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3 mt-2">
            {selectedFile && (
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  setFileRowCount(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-white transition-all cursor-pointer"
              >
                Cancel
              </button>
            )}

            <button
              type="button"
              disabled={loading || !selectedFile}
              onClick={() => handleProcessBatch(selectedFile || undefined, false)}
              className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold shadow-md transition-all cursor-pointer ${
                selectedFile
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200 hover:shadow-lg'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Evaluating with ML Model…</span>
                </>
              ) : (
                <>
                  <Play className={`w-3.5 h-3.5 ${selectedFile ? 'fill-white' : 'fill-slate-400'}`} />
                  <span>
                    {selectedFile
                      ? `Evaluate ${selectedFile.name} ${fileRowCount !== null ? `(${fileRowCount} Nodes)` : ''}`
                      : 'Choose or drop a CSV file to evaluate'}
                  </span>
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="mt-3 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}
        </div>
      )}

      {/* ── SAVED BATCH DATASETS (STORED IN DATABASE) ───────────────────────── */}
      {!batchResult && savedUploads.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-purple-600" />
              <span className="text-xs font-bold text-slate-800">
                Saved Batch Datasets ({savedUploads.length})
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {savedSource === 'postgresql' ? 'PostgreSQL Synced' : 'Session Store'}
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              Synced across Overview, Work Queue, Global Map, and Asset Registry.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {savedUploads.slice(0, 6).map((u) => (
              <div
                key={u.upload_id}
                className="bg-white rounded-xl border border-slate-200/80 p-3 flex items-center justify-between gap-2 shadow-2xs hover:border-purple-300 transition-all"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate" title={u.filename}>
                    {u.filename}
                  </p>
                  <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                    {u.total_assets} nodes · {u.critical_count} crit · {u.high_count} high
                  </p>
                  <p className="text-[9px] font-mono text-slate-400 mt-0.5 truncate">
                    {u.upload_id} · {u.uploaded_at}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={loadingSavedId === u.upload_id}
                    onClick={() => handleLoadSavedBatch(u.upload_id)}
                    className="px-2.5 py-1.5 rounded-full bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-[10px] font-bold transition-all cursor-pointer disabled:opacity-60"
                  >
                    {loadingSavedId === u.upload_id ? 'Loading…' : 'Fetch'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSavedBatch(u.upload_id)}
                    title="Delete saved batch record"
                    className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 3. SCORED BATCH RESULTS VIEW ────────────────────────────────────── */}
      {batchResult && (
        <div className="flex flex-col gap-6 animate-page-transition">
          {/* Evaluation Banner */}
          <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r from-purple-50 via-indigo-50 to-emerald-50 border border-slate-200/80 flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold shadow-sm">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-900">
                    Evaluated Dataset: {batchResult.filename || 'batch_telemetry.csv'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    {batchResult.summary.total_assets} Nodes Scored
                  </span>
                  {batchResult.persisted_to_db && (
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold inline-flex items-center gap-1">
                      <Database className="w-2.5 h-2.5" />
                      Stored in DB ({batchResult.upload_id})
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Scored live with NEXUSNET HistGradientBoosting ML model.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 text-slate-500" />
              <span>Evaluate New Batch</span>
            </button>
          </div>

          {/* Summary Bento Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* Total assets */}
            <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80 flex flex-col justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Total Uploaded
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold font-mono text-slate-900">
                  {batchResult.summary.total_assets}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Assets</span>
              </div>
            </div>

            {/* Critical */}
            <div className="bg-rose-50/60 rounded-2xl p-4 border border-rose-200/70 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">
                  Critical
                </span>
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold font-mono text-rose-700">
                  {batchResult.summary.critical}
                </span>
                <span className="text-[10px] text-rose-600 font-semibold font-mono">
                  {((batchResult.summary.critical / batchResult.summary.total_assets) * 100).toFixed(0)}%
                </span>
              </div>
            </div>

            {/* High */}
            <div className="bg-orange-50/60 rounded-2xl p-4 border border-orange-200/70 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-orange-700 uppercase tracking-wider">
                High Risk
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold font-mono text-orange-700">
                  {batchResult.summary.high}
                </span>
                <span className="text-[10px] text-orange-600 font-semibold font-mono">
                  {((batchResult.summary.high / batchResult.summary.total_assets) * 100).toFixed(0)}%
                </span>
              </div>
            </div>

            {/* Medium */}
            <div className="bg-amber-50/60 rounded-2xl p-4 border border-amber-200/70 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">
                Watchlist
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold font-mono text-amber-700">
                  {batchResult.summary.medium}
                </span>
                <span className="text-[10px] text-amber-600 font-semibold font-mono">
                  {((batchResult.summary.medium / batchResult.summary.total_assets) * 100).toFixed(0)}%
                </span>
              </div>
            </div>

            {/* Healthy */}
            <div className="bg-emerald-50/60 rounded-2xl p-4 border border-emerald-200/70 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                Nominal
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold font-mono text-emerald-700">
                  {batchResult.summary.healthy}
                </span>
                <span className="text-[10px] text-emerald-600 font-semibold font-mono">
                  {((batchResult.summary.healthy / batchResult.summary.total_assets) * 100).toFixed(0)}%
                </span>
              </div>
            </div>

            {/* Average Probability */}
            <div className="bg-indigo-50/60 rounded-2xl p-4 border border-indigo-200/70 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider">
                Avg Risk
              </span>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-2xl font-extrabold font-mono text-indigo-900">
                  {(batchResult.summary.avg_probability * 100).toFixed(1)}%
                </span>
                <span className="text-[10px] text-indigo-600 font-semibold">Prob</span>
              </div>
            </div>
          </div>

          {/* Search, Filter & Export Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            {/* Search input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by Asset ID, City, Issue Category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-full border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400"
              />
            </div>

            {/* Filter Pills & Actions */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Risk category pills */}
              <div className="inline-flex items-center bg-slate-100 p-1 rounded-full text-[11px] font-semibold text-slate-600">
                {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((risk) => (
                  <button
                    key={risk}
                    onClick={() => setRiskFilter(risk)}
                    className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${
                      riskFilter === risk
                        ? 'bg-white text-slate-900 shadow-sm font-bold'
                        : 'hover:text-slate-900'
                    }`}
                  >
                    {risk}
                  </button>
                ))}
              </div>

              {/* Export Scored CSV */}
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 hover:bg-purple-900 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
                title="Download enriched CSV with ML model predictions"
              >
                <Download className="w-3.5 h-3.5 text-purple-300" />
                <span>Export Scored CSV</span>
              </button>

              {/* Reset / Upload Another Batch */}
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-all cursor-pointer"
                title="Upload a new dataset"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Upload New</span>
              </button>
            </div>
          </div>

          {/* Detailed Batch Evaluation Table */}
          <div className="w-full overflow-x-auto rounded-2xl border border-slate-200/80 bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3.5">Asset ID</th>
                  <th className="py-3 px-3">Location & GPS</th>
                  <th className="py-3 px-3">Users</th>
                  <th className="py-3 px-3">Telemetry</th>
                  <th className="py-3 px-3">Degradation Probability</th>
                  <th className="py-3 px-3">Risk Level</th>
                  <th className="py-3 px-3">Issue Diagnosis</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 px-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredAssets.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-400">
                      No uploaded assets match the search criteria.
                    </td>
                  </tr>
                ) : (
                  filteredAssets.map((asset) => {
                    const isExpanded = expandedAssetId === asset.asset_id;
                    const probPct = (asset.predicted_probability * 100).toFixed(1);

                    return (
                      <React.Fragment key={asset.asset_id}>
                        <tr className="hover:bg-purple-50/20 transition-colors group">
                          {/* Asset ID & Type */}
                          <td className="py-3 px-3.5">
                            <div className="font-mono font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{asset.asset_id}</span>
                              <span className="text-[10px] font-sans font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                {asset.technology}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {asset.asset_type}
                            </div>
                          </td>

                          {/* Location */}
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-800">
                              {asset.city}, {asset.country}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                              {asset.latitude.toFixed(4)}, {asset.longitude.toFixed(4)}
                            </div>
                          </td>

                          {/* Connected Users */}
                          <td className="py-3 px-3 font-mono text-slate-700">
                            {asset.connected_users.toLocaleString()}
                          </td>

                          {/* Telemetry (Latency, Loss, Throughput) */}
                          <td className="py-3 px-3">
                            <div className="flex flex-col gap-0.5 font-mono text-[11px]">
                              <span className="text-slate-700">
                                Lat: <strong className="text-slate-900">{asset.latency_ms}ms</strong>
                              </span>
                              <span className="text-slate-700">
                                Loss: <strong className={asset.packet_loss_pct >= 2.0 ? 'text-rose-600' : 'text-slate-900'}>{asset.packet_loss_pct}%</strong>
                              </span>
                              <span className="text-slate-500 text-[10px]">
                                {asset.throughput_mbps} Mbps
                              </span>
                            </div>
                          </td>

                          {/* Predicted Probability with bar */}
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-extrabold text-slate-900 text-xs">
                                {probPct}%
                              </span>
                            </div>
                            <div className="w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden mt-1">
                              <div
                                className={`h-full rounded-full ${
                                  asset.predicted_probability >= 0.70
                                    ? 'bg-rose-500'
                                    : asset.predicted_probability >= 0.50
                                    ? 'bg-orange-500'
                                    : asset.predicted_probability >= 0.35
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.min(100, Math.max(5, asset.predicted_probability * 100))}%` }}
                              />
                            </div>
                          </td>

                          {/* Risk Badge */}
                          <td className="py-3 px-3">
                            <RiskBadge level={asset.risk_level} size="sm" />
                          </td>

                          {/* Issue Diagnosis */}
                          <td className="py-3 px-3 text-slate-700 max-w-[180px] truncate" title={asset.likely_issue_category}>
                            {asset.likely_issue_category.replace(/_/g, ' ')}
                          </td>

                          {/* Urgency & Priority Score */}
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1.5">
                              <UrgencyBadge urgency={asset.urgency} size="sm" />
                              <span className="font-mono text-xs font-bold text-slate-800">
                                {asset.priority_score.toFixed(3)}
                              </span>
                            </div>
                          </td>

                          {/* Expand action */}
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => setExpandedAssetId(isExpanded ? null : asset.asset_id)}
                              className="px-2.5 py-1 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
                            >
                              {isExpanded ? 'Hide' : 'SOP'}
                            </button>
                          </td>
                        </tr>

                        {/* Expandable SOP & Diagnostic row */}
                        {isExpanded && (
                          <tr className="bg-purple-50/30">
                            <td colSpan={9} className="p-4 border-b border-purple-100">
                              <div className="flex flex-col gap-2.5 max-w-4xl text-xs">
                                <div>
                                  <strong className="text-slate-800 font-bold block mb-1">
                                    Recommended Operational Mitigation:
                                  </strong>
                                  <p className="text-slate-700 font-medium bg-white p-2.5 rounded-xl border border-purple-200/70">
                                    {asset.recommended_action}
                                  </p>
                                </div>

                                {asset.checklist && asset.checklist.length > 0 && (
                                  <div>
                                    <strong className="text-slate-800 font-bold block mb-1">
                                      Standard Operating Procedure (SOP) Checklist:
                                    </strong>
                                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11px] text-slate-600 font-mono bg-white p-3 rounded-xl border border-purple-200/70">
                                      {asset.checklist.map((item, idx) => (
                                        <li key={idx} className="flex items-center gap-1.5">
                                          <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                          <span>{item}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
