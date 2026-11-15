import React, { useState } from 'react';
import { X, FileText, Bookmark, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { WorkQueueItem, AssetActionPayload } from '../../types/intelligence';
import { UrgencyBadge } from '../common/UrgencyBadge';
import { RiskBadge } from '../common/RiskBadge';
import { createAssetAction } from '../../api/client';

type ActionType = 'create_investigation_task' | 'add_to_watchlist';

interface QuickActionModalProps {
  item: WorkQueueItem;
  actionType: ActionType;
  onClose: () => void;
  onSuccess: (ticketId: string, actionType: ActionType) => void;
}

const ISSUE_LABELS: Record<string, string> = {
  Congestion_Like_Pattern: 'Congestion Pattern',
  Radio_Coverage_Issue: 'Radio Coverage Issue',
  Backhaul_Degradation_Pattern: 'Backhaul Degradation Pattern',
  Hardware_Resource_Stress_Pattern: 'Hardware / Resource Stress',
  Packet_Loss_Degradation_Pattern: 'Packet Loss Degradation',
  Unusual_Telemetry_Pattern: 'Unusual Telemetry Pattern',
  No_Immediate_Issue_Detected: 'No Immediate Issue Detected',
};

export const QuickActionModal: React.FC<QuickActionModalProps> = ({
  item,
  actionType,
  onClose,
  onSuccess,
}) => {
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ ticketId: string; message: string } | null>(null);

  const isInvestigation = actionType === 'create_investigation_task';

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      const payload: AssetActionPayload = {
        action_type: actionType,
        operator_notes: note.trim() || (isInvestigation
          ? 'Investigation task created from operator work queue.'
          : 'Asset added to watchlist from operator work queue.'),
      };
      const res = await createAssetAction(item.Asset_ID, payload);
      setSuccess({ ticketId: res.ticket_id, message: res.message });
      onSuccess(res.ticket_id, actionType);
    } catch (err: any) {
      setError(
        err?.message ||
          'Action could not be recorded. Ensure the FastAPI backend is running at http://localhost:8000.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Blurred overlay */}
      <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm" />

      {/* Modal card */}
      <div className="relative bg-white rounded-[28px] border border-slate-200/80 shadow-2xl w-full max-w-lg overflow-hidden animate-page-transition">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                isInvestigation
                  ? 'bg-purple-50 text-purple-600'
                  : 'bg-blue-50 text-blue-600'
              }`}
            >
              {isInvestigation ? (
                <FileText className="w-5 h-5" />
              ) : (
                <Bookmark className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {isInvestigation ? 'Create Investigation Task' : 'Add to Watchlist'}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Operator action — recorded via POST /api/assets/{item.Asset_ID}/actions</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 flex flex-col gap-4">
          {/* Asset summary */}
          <div className="bg-slate-50 rounded-[18px] p-4 flex flex-col gap-2.5 border border-slate-100">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-slate-900 text-sm">{item.Asset_ID}</span>
              <UrgencyBadge urgency={item.Recommended_Urgency} size="sm" />
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-500">
              <span>
                <span className="font-medium text-slate-600">Type: </span>
                {item.Asset_Type}
              </span>
              <span>
                <span className="font-medium text-slate-600">Region: </span>
                {item.City ? `${item.City}, ` : ''}{item.Region}
              </span>
              <span>
                <span className="font-medium text-slate-600">Degradation probability: </span>
                <span className="font-mono font-semibold text-slate-800">
                  {(item.Predicted_Probability * 100).toFixed(1)}%
                </span>
              </span>
              <span>
                <span className="font-medium text-slate-600">Priority score: </span>
                <span className="font-mono font-semibold text-purple-700">
                  {item.Priority_Score.toFixed(4)}
                </span>
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <RiskBadge level={item.Risk_Level} size="sm" />
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium border border-slate-200">
                {ISSUE_LABELS[item.Likely_Issue_Category] ?? item.Likely_Issue_Category.replace(/_/g, ' ')}
              </span>
            </div>
          </div>

          {/* Note input */}
          {!success && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Operator note{' '}
                <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                disabled={loading}
                placeholder={
                  isInvestigation
                    ? 'e.g. Elevated latency and packet loss since 02:00 UTC — assign to RF team for backhaul check.'
                    : 'e.g. Borderline probability — monitor for change over the next two readings.'
                }
                rows={3}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 resize-none transition-all disabled:opacity-50"
              />
              <p className="text-[10px] text-slate-400">
                This note will be attached to the {isInvestigation ? 'investigation task' : 'watchlist entry'} in the backend record.
              </p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-2xl px-4 py-3 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Success */}
          {success && (
            <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-4">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1">
                <p className="text-xs font-semibold text-emerald-800">
                  {isInvestigation ? 'Investigation task created' : 'Added to watchlist'}
                </p>
                <p className="text-[11px] text-emerald-700">{success.message}</p>
                <p className="text-[10px] text-emerald-600 font-mono mt-1">
                  Ticket ID: {success.ticketId}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-6 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 rounded-full border border-slate-200 text-xs text-slate-600 font-medium hover:bg-slate-50 transition-all disabled:opacity-40"
          >
            {success ? 'Close' : 'Cancel'}
          </button>
          {!success && (
            <button
              onClick={handleSubmit}
              disabled={loading}
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-white text-xs font-semibold transition-all shadow-sm disabled:opacity-60 ${
                isInvestigation
                  ? 'bg-purple-600 hover:bg-purple-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {loading
                ? 'Recording…'
                : isInvestigation
                ? 'Create Task'
                : 'Add to Watchlist'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
