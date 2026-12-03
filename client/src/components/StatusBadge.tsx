import { AlertCircle, AlertTriangle, CheckCircle2, ShieldAlert, WifiOff } from 'lucide-react';
import type { SessionStatus, Severity } from '../types';

export function SeverityBadge({ severity }: { severity: Severity }) {
  if (severity === 'HIGH') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-medium bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30">
        <ShieldAlert className="w-3.5 h-3.5" />
        HIGH
      </span>
    );
  }
  if (severity === 'MED') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-medium bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30">
        <AlertTriangle className="w-3.5 h-3.5" />
        MED
      </span>
    );
  }
  if (severity === 'LOW') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-medium bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/30">
        <AlertCircle className="w-3.5 h-3.5" />
        LOW
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-medium bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/30">
      <CheckCircle2 className="w-3.5 h-3.5" />
      CLEAR
    </span>
  );
}

export function ConnectionBadge({ status, focused }: { status: SessionStatus; focused: boolean }) {
  if (status === 'OFFLINE') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-mono text-[#94A3B8]">
        <WifiOff className="w-3.5 h-3.5 text-[#F59E0B]" />
        OFFLINE
      </span>
    );
  }
  if (status === 'ENDED') {
    return <span className="text-xs font-mono text-[#94A3B8]">ENDED</span>;
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#22C55E]">
      <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
      {focused ? 'ONLINE' : 'BLURRED'}
    </span>
  );
}
