import React, { useState } from 'react';
import {
  FileSearch,
  MessageSquare,
  AlertTriangle,
  HelpCircle,
  TrendingUp,
  Activity,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { OperatorIntelligenceRecord } from '../../types/intelligence';

interface ExplanationNarrativeProps {
  obs: OperatorIntelligenceRecord;
}

interface ParsedNarrativeSections {
  whatHappened: string[];
  whatChanged: string[];
  whyHappened: string[];
  whatNext: string[];
  confidence: string[];
  operatorAction: string[];
  evidence: string[];
}

/**
 * Intelligently decomposes the continuous Explanation_Text into structured,
 * canonical operational inquiry sections (Q1-Q4 + supporting telemetry).
 */
function parseExplanationText(text: string): ParsedNarrativeSections {
  const sections: ParsedNarrativeSections = {
    whatHappened: [],
    whatChanged: [],
    whyHappened: [],
    whatNext: [],
    confidence: [],
    operatorAction: [],
    evidence: [],
  };

  if (!text || text.trim().length === 0) return sections;

  // Split into sentences / discrete statements cleanly
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  for (const s of sentences) {
    const lower = s.toLowerCase();

    // Disclaimer statements
    if (lower.startsWith('disclaimer:') || lower.includes('not diagnose exact physical root causes')) {
      continue;
    }

    // Confidence
    if (lower.startsWith('confidence is') || lower.includes('model-based statistical estimate')) {
      sections.confidence.push(s);
      continue;
    }

    // What next / Forecast
    if (
      lower.includes('the model predicts') ||
      lower.includes('probability of network degradation') ||
      lower.includes('next scheduled')
    ) {
      sections.whatNext.push(s);
      continue;
    }

    // Why it may have happened / Pattern association
    if (
      lower.includes('consistent with') ||
      lower.includes('pattern is consistent') ||
      lower.includes('pattern indicates') ||
      lower.includes('demand is elevated relative')
    ) {
      sections.whyHappened.push(s);
      continue;
    }

    // What changed (Deltas, yesterday comparisons, increases/decreases)
    if (
      lower.includes('increased by') ||
      lower.includes('decreased by') ||
      lower.includes('compared with the previous') ||
      lower.includes('higher than') ||
      lower.includes('lower than') ||
      lower.includes('yesterday') ||
      lower.includes('trend divergence')
    ) {
      sections.whatChanged.push(s);
      continue;
    }

    // Evidence / Supporting context
    if (
      lower.includes('telemetry tracks closely') ||
      lower.includes('diurnal') ||
      lower.includes('baseline rhythms') ||
      lower.includes('trajectories exhibit') ||
      lower.includes('concurrently') ||
      lower.includes('while radio signal strength')
    ) {
      sections.evidence.push(s);
      continue;
    }

    // What happened (Current observation state)
    if (
      lower.includes('elevated at') ||
      lower.includes('is high at') ||
      lower.includes('is moderate at') ||
      lower.includes('nominal baseline') ||
      lower.includes('operating within') ||
      lower.includes('is stable') ||
      lower.includes('no immediate network degradation')
    ) {
      sections.whatHappened.push(s);
      continue;
    }

    // Default fallback into evidence
    sections.evidence.push(s);
  }

  // If some primary sections are empty, supply balanced fallbacks from available text
  if (sections.whatHappened.length === 0 && sentences.length > 0) {
    sections.whatHappened.push(sentences[0]);
  }

  return sections;
}

/**
 * Highlights metrics, numbers, units, and keywords in prose with styled JetBrains Mono chips.
 */
function renderHighlightedText(sentence: string) {
  // Pattern matching: numbers with units (e.g. 130.1 ms, 2.58%, 200 mbps, -75 dBm, 14.0 percentage points)
  const regex = /(\b\d+(?:\.\d+)?\s*(?:ms|mbps|%|percentage points|dbm|dBm)\b|\b(?:Critical|High|Medium|Low|Very High)\b)/gi;

  const parts = sentence.split(regex);
  return (
    <span>
      {parts.map((part, i) => {
        if (!part) return null;
        if (regex.test(part)) {
          return (
            <span
              key={i}
              className="inline-block px-1.5 py-0.5 mx-0.5 rounded font-mono text-[11px] font-bold bg-purple-100/70 text-purple-900 border border-purple-200/60"
            >
              {part}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </span>
  );
}

type TabKey = 'what' | 'why' | 'next' | 'action';

export const ExplanationNarrative: React.FC<ExplanationNarrativeProps> = ({ obs }) => {
  const text = obs.Explanation_Text || '';
  const parsed = parseExplanationText(text);
  const [activeTab, setActiveTab] = useState<TabKey>('what');

  const tabs: { key: TabKey; title: string; subtitle: string; icon: any }[] = [
    {
      key: 'what',
      title: 'What happened?',
      subtitle: 'Observed telemetry & delta changes',
      icon: Activity,
    },
    {
      key: 'why',
      title: 'Why may it have happened?',
      subtitle: 'Pattern-based hypothesis',
      icon: HelpCircle,
    },
    {
      key: 'next',
      title: 'What may happen next?',
      subtitle: 'Predicted 6h horizon risk',
      icon: TrendingUp,
    },
    {
      key: 'action',
      title: 'What should operator do?',
      subtitle: 'Prescriptive action directive',
      icon: Sparkles,
    },
  ];

  return (
    <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-sm flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 pt-6 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-700">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-serif italic font-bold text-base text-slate-900">
                AI Explanation Narrative
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-purple-50 text-purple-700 border border-purple-200">
                CONFIDENCE: {obs.Confidence_Level || 'Standard'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 font-sans">
              Structured story-based investigation across four operational questions
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Tabs Header */}
      <div className="px-6 pt-4 pb-2 border-b border-slate-100 bg-slate-50/60">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2" role="tablist">
          {tabs.map((tab, idx) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                role="tab"
                aria-selected={isActive}
                tabIndex={0}
                onClick={() => setActiveTab(tab.key)}
                className={`flex flex-col items-start p-3 rounded-2xl border text-left transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500/20 ${
                  isActive
                    ? 'bg-white border-purple-300 shadow-sm text-slate-900'
                    : 'bg-white/60 border-slate-200/70 hover:bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span
                    className={`text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                      isActive
                        ? 'bg-purple-100 text-purple-800'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    Q{idx + 1}
                  </span>
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      isActive ? 'text-purple-600' : 'text-slate-400'
                    }`}
                  />
                </div>
                <span className="font-serif italic font-bold text-xs leading-snug line-clamp-1">
                  {tab.title}
                </span>
                <span className="text-[10px] text-slate-400 line-clamp-1 font-sans mt-0.5">
                  {tab.subtitle}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Panel Content with Generous Spacing and Enhanced Typography */}
      <div className="p-6">
        {/* TAB 1: What Happened & What Changed */}
        {activeTab === 'what' && (
          <div className="flex flex-col gap-5 animate-page-transition">
            {/* Section: What Happened */}
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <span className="w-2 h-2 rounded-full bg-purple-500" />
                <h4 className="font-serif italic font-bold text-sm text-slate-900">
                  What happened?
                </h4>
                <span className="text-[10px] font-mono text-slate-400">Current Observation</span>
              </div>
              {parsed.whatHappened.length > 0 ? (
                <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100 flex flex-col gap-2">
                  {parsed.whatHappened.map((s, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed font-sans">
                      <span className="font-mono text-purple-600 font-bold text-[11px] mt-0.5">•</span>
                      <div>{renderHighlightedText(s)}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic bg-slate-50 p-4 rounded-2xl">
                  Key telemetry is operating within nominal baseline bounds.
                </p>
              )}
            </div>

            {/* Section: What Changed */}
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                <h4 className="font-serif italic font-bold text-sm text-slate-900">
                  What changed?
                </h4>
                <span className="text-[10px] font-mono text-slate-400">Telemetry Progression & Deltas</span>
              </div>
              {parsed.whatChanged.length > 0 ? (
                <div className="bg-indigo-50/40 rounded-2xl p-4 border border-indigo-100/60 flex flex-col gap-2">
                  {parsed.whatChanged.map((s, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed font-sans">
                      <TrendingUp className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                      <div>{renderHighlightedText(s)}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic bg-slate-50 p-4 rounded-2xl">
                  No sudden trend divergence observed relative to previous observation cycle.
                </p>
              )}
            </div>

            {/* Section: Supporting Telemetry Evidence */}
            {parsed.evidence.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                  <h5 className="font-serif italic font-semibold text-xs text-slate-800">
                    What evidence supports this assessment?
                  </h5>
                </div>
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100 flex flex-col gap-1.5">
                  {parsed.evidence.map((s, idx) => (
                    <div key={idx} className="text-xs text-slate-600 leading-relaxed font-sans">
                      {renderHighlightedText(s)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Why May It Have Happened? */}
        {activeTab === 'why' && (
          <div className="flex flex-col gap-5 animate-page-transition">
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <h4 className="font-serif italic font-bold text-sm text-slate-900">
                  Why may it have happened?
                </h4>
                <span className="text-[10px] font-mono text-slate-400">Pattern Association</span>
              </div>
              <div className="bg-amber-50/50 rounded-2xl p-4 border border-amber-200/70 flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-full">
                    Category: {obs.Likely_Issue_Category ? obs.Likely_Issue_Category.replace(/_/g, ' ') : 'Unspecified'}
                  </span>
                </div>
                {parsed.whyHappened.length > 0 ? (
                  parsed.whyHappened.map((s, idx) => (
                    <p key={idx} className="text-xs text-slate-800 font-medium leading-relaxed font-sans">
                      {renderHighlightedText(s)}
                    </p>
                  ))
                ) : (
                  <p className="text-xs text-slate-700 leading-relaxed font-sans">
                    Observed telemetry metrics remain aligned with nominal operating thresholds without acute signature signatures.
                  </p>
                )}
              </div>
            </div>

            {/* Model Confidence Panel */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="flex flex-col gap-1">
                <h5 className="font-serif italic font-semibold text-xs text-slate-900">
                  How confident is the model?
                </h5>
                <p className="text-xs text-slate-600 leading-relaxed font-sans">
                  {parsed.confidence.length > 0
                    ? parsed.confidence.join(' ')
                    : `Confidence is ${obs.Confidence_Level || 'Standard'}. Model-based statistical estimate from synthetic telemetric evaluation.`}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: What May Happen Next? */}
        {activeTab === 'next' && (
          <div className="flex flex-col gap-5 animate-page-transition">
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                <h4 className="font-serif italic font-bold text-sm text-slate-900">
                  What may happen next?
                </h4>
                <span className="text-[10px] font-mono text-slate-400">Forecast Horizon</span>
              </div>
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 flex flex-col gap-4">
                <div className="flex items-baseline justify-between pb-3 border-b border-slate-200/60">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                      Scheduled Horizon
                    </span>
                    <span className="font-serif italic font-bold text-base text-slate-900">
                      Next 6-Hour Observation Window
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                      Degradation Risk
                    </span>
                    <span className="font-mono text-xl font-black text-purple-700">
                      {(obs.Predicted_Probability * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>

                {parsed.whatNext.map((s, idx) => (
                  <p key={idx} className="text-xs text-slate-700 leading-relaxed font-sans">
                    {renderHighlightedText(s)}
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: What Should Operator Do Next? */}
        {activeTab === 'action' && (
          <div className="flex flex-col gap-5 animate-page-transition">
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <h4 className="font-serif italic font-bold text-sm text-slate-900">
                  What should the operator do next?
                </h4>
                <span className="text-[10px] font-mono text-slate-400">Prescriptive Action Directive</span>
              </div>
              <div className="bg-purple-50/70 rounded-2xl p-4 border border-purple-100 flex flex-col gap-2.5">
                <span className="text-[10px] font-mono font-bold text-purple-700 uppercase tracking-wider">
                  Target: {obs.Likely_Issue_Category ? obs.Likely_Issue_Category.replace(/_/g, ' ') : 'General SOP'}
                </span>
                <p className="text-xs font-semibold text-slate-900 leading-relaxed font-sans">
                  {obs.Recommended_Action || 'Execute standard telemetry monitoring and verify interface stability.'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Governance Footer */}
      <div className="px-6 py-3.5 bg-slate-50/90 border-t border-slate-100 flex items-center gap-2 text-[10px] text-slate-400 italic font-sans">
        <ShieldAlert className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span>
          NEXUSNET pattern-based assessment from ML model feature importance. Guidance only; physical root cause requires site verification.
        </span>
      </div>
    </div>
  );
};

interface InvestigationChecklistProps {
  obs: OperatorIntelligenceRecord;
}

/**
 * Parses pipe-separated or newline-separated checklist strings into clean, discrete steps.
 */
function parseChecklistItems(text: string): string[] {
  if (!text || text.trim().length === 0) return [];

  // Check if pipe-separated
  if (text.includes('|')) {
    return text
      .split('|')
      .map((item) => item.replace(/^\s*\d+[\.\)]\s*/, '').trim())
      .filter((item) => item.length > 0);
  }

  // Fallback to newline-separated
  return text
    .split('\n')
    .map((item) => item.replace(/^\s*\d+[\.\)]\s*/, '').trim())
    .filter((item) => item.length > 0);
}

export const InvestigationChecklist: React.FC<InvestigationChecklistProps> = ({ obs }) => {
  const steps = parseChecklistItems(obs.Investigation_Checklist || '');
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const resetChecklist = () => {
    setCheckedSteps({});
  };

  const completedCount = steps.filter((_, idx) => checkedSteps[idx]).length;
  const isAllComplete = steps.length > 0 && completedCount === steps.length;

  return (
    <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-sm flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 pt-6 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-700">
            <FileSearch className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-serif italic font-bold text-base text-slate-900">
              Recommended Investigation Areas
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5 font-sans">
              Interactive 5-Point standard operating procedure checklist
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="font-mono text-[11px] font-semibold text-slate-700 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
            {completedCount} of {steps.length} completed
          </span>
          {completedCount > 0 && (
            <button
              onClick={resetChecklist}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-full border border-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Recommended Action Callout Card */}
      <div className="p-6 pb-4">
        <div className="bg-purple-50/70 rounded-2xl p-4 border border-purple-200/70 flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider font-sans">
              Recommended Investigation Area
            </span>
          </div>
          <p className="text-xs font-semibold text-slate-900 leading-relaxed font-sans">
            {obs.Recommended_Action || 'Execute standard baseline surveillance telemetry monitoring.'}
          </p>
        </div>
      </div>

      {/* 5-Point SOP Vertical Checklist */}
      <div className="px-6 pb-6 flex flex-col gap-2.5">
        {/* Progress Bar */}
        {steps.length > 0 && (
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-1">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                isAllComplete ? 'bg-emerald-500' : 'bg-purple-600'
              }`}
              style={{ width: `${(completedCount / steps.length) * 100}%` }}
            />
          </div>
        )}

        {steps.length === 0 ? (
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 text-xs text-slate-400 italic text-center font-sans">
            No investigation checklist steps provided for this asset.
          </div>
        ) : (
          steps.map((step, idx) => {
            const isChecked = !!checkedSteps[idx];
            return (
              <div
                key={idx}
                role="checkbox"
                aria-checked={isChecked}
                tabIndex={0}
                onClick={() => toggleStep(idx)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    toggleStep(idx);
                  }
                }}
                className={`flex items-start gap-3.5 p-3.5 rounded-2xl border transition-all cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-purple-500/20 ${
                  isChecked
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : 'bg-white border-slate-200/80 hover:border-purple-200 hover:bg-slate-50/50 text-slate-800'
                }`}
              >
                {/* Step indicator / Checkbox */}
                <div
                  className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-all text-[11px] font-mono font-bold ${
                    isChecked
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 border border-slate-300 text-slate-600'
                  }`}
                >
                  {isChecked ? '✓' : idx + 1}
                </div>

                {/* Step Text */}
                <div className="flex-1">
                  <p
                    className={`text-xs leading-relaxed font-sans ${
                      isChecked ? 'line-through text-slate-400 font-normal' : 'font-medium text-slate-800'
                    }`}
                  >
                    {step}
                  </p>
                </div>
              </div>
            );
          })
        )}

        {/* Governance Disclaimer Note */}
        <div className="mt-3 p-3 bg-slate-50 border border-slate-200/80 rounded-2xl text-[10px] text-slate-500 leading-relaxed font-sans">
          <strong className="text-slate-700">Governance note:</strong> These are recommended investigation areas, not automated repair actions.
        </div>
      </div>
    </div>
  );
};
