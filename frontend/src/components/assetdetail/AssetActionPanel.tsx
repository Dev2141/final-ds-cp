import React, { useState } from 'react';
import { FileText, Bookmark, Eye, CheckCircle, AlertCircle, Loader2, SlidersHorizontal } from 'lucide-react';
import { createAssetAction } from '../../api/client';
import { UrgencyLevel } from '../../types/intelligence';

interface AssetActionPanelProps {
  assetId: string;
  urgency: UrgencyLevel;
  probability: number;
}

type ActionType = 'create_investigation_task' | 'add_to_watchlist' | 'mark_resolved';

interface ActionConfig {
  type: ActionType;
  label: string;
  description: string;
  icon: React.ReactNode;
  style: string;
  defaultNote: string;
}

const ACTIONS: ActionConfig[] = [
  {
    type: 'create_investigation_task',
    label: 'Create Investigation Task',
    description: 'Open a formal investigation task for this asset.',
    icon: <FileText className="w-3.5 h-3.5" />,
    style: 'bg-slate-900 hover:bg-purple-700 text-white border-transparent shadow-xs',
    defaultNote: 'Investigation task created from asset detail view.',
  },
  {
    type: 'add_to_watchlist',
    label: 'Add to Watchlist',
    description: 'Mark for continued monitoring.',
    icon: <Bookmark className="w-3.5 h-3.5" />,
    style: 'bg-white hover:bg-purple-50 text-slate-700 hover:text-purple-700 border-slate-200 hover:border-purple-200',
    defaultNote: 'Asset added to watchlist from detail view.',
  },
  {
    type: 'mark_resolved',
    label: 'Mark as Investigated',
    description: 'Log that this alert has been reviewed.',
    icon: <Eye className="w-3.5 h-3.5" />,
    style: 'bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border-slate-200 hover:border-emerald-200',
    defaultNote: 'Asset marked as investigated from detail view.',
  },
];

export const AssetActionPanel: React.FC<AssetActionPanelProps> = ({
  assetId,
  urgency,
  probability,
}) => {
  const [activeAction, setActiveAction] = useState<ActionType | null>(null);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Record<ActionType, { ticketId: string; message: string } | null>>({
    create_investigation_task: null,
    add_to_watchlist: null,
    mark_resolved: null,
  });
  const [errors, setErrors] = useState<Record<ActionType, string | null>>({
    create_investigation_task: null,
    add_to_watchlist: null,
    mark_resolved: null,
  });

  const handleSubmit = async (cfg: ActionConfig) => {
    setLoading(true);
    setErrors((prev) => ({ ...prev, [cfg.type]: null }));
    try {
      const res = await createAssetAction(assetId, {
        action_type: cfg.type,
        operator_notes: note.trim() || cfg.defaultNote,
        priority_override: urgency,
      });
      setResults((prev) => ({
        ...prev,
        [cfg.type]: { ticketId: res.ticket_id, message: res.message },
      }));
      setActiveAction(null);
      setNote('');
    } catch (err: any) {
      setErrors((prev) => ({
        ...prev,
        [cfg.type]: err?.message || 'Action failed. Ensure the backend is running at http://localhost:8000.',
      }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs flex flex-col overflow-hidden transition-all">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-3.5 pb-2.5 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold text-slate-900 tracking-wide">
            Operator Actions
          </span>
        </div>
        <span className="text-[10px] text-slate-400 font-mono bg-slate-50 px-2 py-0.5 rounded-full border border-slate-200">
          POST /api/assets/{assetId}/actions
        </span>
      </div>

      <div className="p-4 sm:p-5 flex flex-col gap-3">
        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          {ACTIONS.map((cfg) => {
            const done = results[cfg.type] !== null;
            return (
              <button
                key={cfg.type}
                onClick={() => setActiveAction(activeAction === cfg.type ? null : cfg.type)}
                disabled={loading}
                className={`flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                  done
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : activeAction === cfg.type
                    ? 'ring-2 ring-purple-500/30 ' + cfg.style
                    : cfg.style
                }`}
              >
                {done ? <CheckCircle className="w-3.5 h-3.5" /> : cfg.icon}
                <span>{done ? 'Recorded' : cfg.label}</span>
              </button>
            );
          })}
        </div>

        {/* Inline note input when action is selected */}
        {activeAction && (() => {
          const cfg = ACTIONS.find((a) => a.type === activeAction)!;
          const error = errors[activeAction];
          return (
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 flex flex-col gap-2.5 animate-page-transition">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                {cfg.label} · Add note (optional)
              </p>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                disabled={loading}
                placeholder={cfg.defaultNote}
                rows={2}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 resize-none transition-all"
              />

              {error && (
                <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5 text-xs text-rose-700">
                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center gap-2 justify-end">
                <button
                  onClick={() => { setActiveAction(null); setNote(''); }}
                  disabled={loading}
                  className="px-3.5 py-1 rounded-full border border-slate-200 text-xs text-slate-500 hover:bg-white transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleSubmit(cfg)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-slate-900 hover:bg-purple-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{loading ? 'Recording…' : 'Confirm'}</span>
                </button>
              </div>
            </div>
          );
        })()}

        {/* Success notices */}
        {(Object.entries(results) as [ActionType, { ticketId: string; message: string } | null][])
          .filter(([, v]) => v !== null)
          .map(([type, v]) => {
            const cfg = ACTIONS.find((a) => a.type === type)!;
            return (
              <div
                key={type}
                className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 text-xs text-emerald-700"
              >
                <CheckCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600" />
                <div>
                  <p className="font-semibold text-xs">{cfg.label} recorded</p>
                  <p className="text-[11px] text-emerald-600">{v!.message}</p>
                  <p className="font-mono text-[10px] text-emerald-500">
                    Ticket: {v!.ticketId}
                  </p>
                </div>
              </div>
            );
          })}

        {/* Governance note */}
        <p className="text-[10px] text-slate-400 italic pt-1 border-t border-slate-100">
          Actions are logged to the backend audit trail. NEXUSNET decision-support does not dispatch field teams automatically; human operator sign-off is required.
        </p>
      </div>
    </div>
  );
};
