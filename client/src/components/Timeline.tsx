import { useState } from 'react';
import { Check, Clock } from 'lucide-react';
import { SeverityBadge } from './StatusBadge';
import type { FlagRecord, FlagVerdict } from '../types';

interface TimelineProps {
  flags: FlagRecord[];
  onReview: (flagId: string, note: string, verdict: Exclude<FlagVerdict, 'PENDING'>) => Promise<void>;
}

export function Timeline({ flags, onReview }: TimelineProps) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  if (flags.length === 0) {
    return (
      <div className="bg-[#1E293B] border border-[#334155] rounded-lg p-8 text-center text-sm text-[#94A3B8]">
        No flags recorded for this session.
      </div>
    );
  }

  const handleAction = async (flagId: string, verdict: Exclude<FlagVerdict, 'PENDING'>) => {
    setSavingId(flagId);
    try {
      await onReview(flagId, notes[flagId] || '', verdict);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {flags.map((flag) => (
        <div
          key={flag._id}
          className="bg-[#1E293B] border border-[#334155] rounded-lg p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SeverityBadge severity={flag.severity} />
              <span className="font-mono text-sm font-semibold text-[#E2E8F0]">{flag.code}</span>
              <span className="text-xs font-mono text-[#94A3B8]">score {flag.score}</span>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-mono text-[#94A3B8]">
              <Clock className="w-3.5 h-3.5" />
              {new Date(flag.raisedAt).toLocaleString()}
            </span>
          </div>

          <div className="bg-[#0F172A] border border-[#334155] rounded p-3 text-xs font-mono text-[#94A3B8] overflow-x-auto">
            <pre className="whitespace-pre-wrap">{JSON.stringify(flag.evidence, null, 2)}</pre>
          </div>

          {flag.reviewed ? (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#334155] text-xs">
              <span className="inline-flex items-center gap-1 text-[#22C55E] font-medium">
                <Check className="w-4 h-4" />
                Reviewed · {flag.verdict}
              </span>
              {flag.note && <span className="text-[#94A3B8]">Note: {flag.note}</span>}
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#334155]">
              <input
                type="text"
                placeholder="Add proctor review note..."
                value={notes[flag._id] || ''}
                onChange={(e) => setNotes((prev) => ({ ...prev, [flag._id]: e.target.value }))}
                className="flex-1 bg-[#0F172A] border border-[#334155] rounded px-3 py-1.5 text-sm text-[#E2E8F0]"
              />
              <button
                type="button"
                disabled={savingId === flag._id}
                onClick={() => void handleAction(flag._id, 'SUSPICIOUS')}
                className="px-3 py-1.5 rounded bg-[#EF4444]/20 border border-[#EF4444]/40 text-[#EF4444] text-xs font-medium hover:bg-[#EF4444]/30 disabled:opacity-50"
              >
                Mark Suspicious
              </button>
              <button
                type="button"
                disabled={savingId === flag._id}
                onClick={() => void handleAction(flag._id, 'CLEARED')}
                className="px-3 py-1.5 rounded bg-[#22C55E]/20 border border-[#22C55E]/40 text-[#22C55E] text-xs font-medium hover:bg-[#22C55E]/30 disabled:opacity-50"
              >
                Clear Flag
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
