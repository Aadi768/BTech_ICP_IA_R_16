import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { SeverityBadge } from './StatusBadge';
import type { FlagRecord } from '../types';

export function FlagFeed({ flags }: { flags: FlagRecord[] }) {
  if (flags.length === 0) {
    return (
      <div className="bg-[#1E293B] border border-[#334155] rounded-lg p-6 text-center text-sm text-[#94A3B8]">
        No flags raised yet. Live integrity flags will appear here for review.
      </div>
    );
  }

  return (
    <div className="space-y-2.5 max-h-[540px] overflow-auto pr-1" aria-label="Live flag feed">
      {flags.map((flag) => (
        <Link
          key={flag._id}
          to={`/proctor/session/${flag.sessionId}`}
          className="block bg-[#1E293B] border border-[#334155] rounded-lg p-3 hover:border-[#6366F1] transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <SeverityBadge severity={flag.severity} />
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#94A3B8]">
              <Clock className="w-3 h-3" />
              {new Date(flag.raisedAt).toLocaleTimeString()}
            </span>
          </div>
          <div className="mt-2 text-sm font-medium text-[#E2E8F0] truncate">
            {flag.candidate?.name || 'Candidate Session'}
          </div>
          <div className="mt-0.5 text-xs font-mono text-[#94A3B8] truncate">
            {flag.code} (score {flag.score})
          </div>
        </Link>
      ))}
    </div>
  );
}
