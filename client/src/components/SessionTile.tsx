import React from 'react';
import { Link } from 'react-router-dom';
import { ConnectionBadge, SeverityBadge } from './StatusBadge';
import type { SessionRecord, User } from '../types';

interface SessionTileProps {
  session: SessionRecord;
  pulsing?: boolean;
}

export const SessionTile = React.memo(function SessionTile({ session, pulsing }: SessionTileProps) {
  const candidate = typeof session.candidateId === 'object' ? (session.candidateId as User) : null;
  const name = candidate?.name || 'Candidate';
  const email = candidate?.email || '';

  const borderClass =
    session.maxSeverity === 'HIGH'
      ? 'border-[#EF4444]/60'
      : session.maxSeverity === 'MED'
        ? 'border-[#F59E0B]/60'
        : 'border-[#334155]';

  return (
    <Link
      to={`/proctor/session/${session._id}`}
      className={`block bg-[#1E293B] border ${borderClass} rounded-lg p-3 hover:border-[#6366F1] transition-colors ${
        pulsing ? 'ring-2 ring-[#EF4444]/70' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-medium text-[#E2E8F0] truncate">{name}</div>
          {email && <div className="text-xs text-[#94A3B8] truncate">{email}</div>}
        </div>
        <SeverityBadge severity={session.maxSeverity} />
      </div>

      <div className="mt-3 pt-2 border-t border-[#334155]/70 flex items-center justify-between">
        <ConnectionBadge status={session.status} focused={session.focused} />
        <span className="text-xs font-mono text-[#E2E8F0]">
          {session.flagCount} {session.flagCount === 1 ? 'flag' : 'flags'}
        </span>
      </div>
    </Link>
  );
});
