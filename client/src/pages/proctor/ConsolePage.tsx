import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FileBarChart2, Radio } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { SessionGrid } from '../../components/SessionGrid';
import { FlagFeed } from '../../components/FlagFeed';
import { api } from '../../lib/api';
import { connectSocket, disconnectSocket } from '../../realtime/socket';
import type { Exam, ExamSummary, FlagRecord, PaginatedResult, SessionRecord } from '../../types';

export default function ConsolePage() {
  const { examId } = useParams<{ examId?: string }>();
  const navigate = useNavigate();

  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [liveFlags, setLiveFlags] = useState<FlagRecord[]>([]);
  const [summary, setSummary] = useState<ExamSummary | null>(null);
  const [pulsingIds, setPulsingIds] = useState<Set<string>>(new Set());

  const { data: examsData, isLoading: examsLoading } = useQuery({
    queryKey: ['proctor-exams'],
    queryFn: () => api.get<PaginatedResult<Exam>>('/exams?limit=50'),
  });

  const activeExamId = examId || examsData?.items?.[0]?._id;

  useEffect(() => {
    if (!examId && activeExamId) {
      navigate(`/proctor/console/${activeExamId}`, { replace: true });
    }
  }, [examId, activeExamId, navigate]);

  const { data: sessionsData, isLoading: sessionsLoading, isError, error } = useQuery({
    queryKey: ['exam-sessions', activeExamId],
    queryFn: () => api.get<PaginatedResult<SessionRecord>>(`/exams/${activeExamId}/sessions?limit=500`),
    enabled: Boolean(activeExamId),
  });

  useEffect(() => {
    if (sessionsData?.items) {
      setSessions(sessionsData.items);
    }
  }, [sessionsData]);

  useEffect(() => {
    if (!activeExamId) return;

    const socket = connectSocket();
    socket.emit('proctor:join', { examId: activeExamId });

    const onFlagNew = (flag: FlagRecord) => {
      setLiveFlags((prev) => [flag, ...prev].slice(0, 50));
      setPulsingIds((prev) => new Set(prev).add(flag.sessionId));
      window.setTimeout(() => {
        setPulsingIds((prev) => {
          const next = new Set(prev);
          next.delete(flag.sessionId);
          return next;
        });
      }, 2500);
    };

    const onSessionStatus = (update: Partial<SessionRecord> & { sessionId: string }) => {
      setSessions((prev) => {
        const idx = prev.findIndex((s) => s._id === update.sessionId);
        if (idx === -1) return prev;
        const copy = [...prev];
        copy[idx] = { ...copy[idx], ...update };
        return copy;
      });
    };

    const onExamSummary = (nextSummary: ExamSummary) => {
      if (nextSummary.examId === activeExamId) {
        setSummary(nextSummary);
      }
    };

    socket.on('flag:new', onFlagNew);
    socket.on('session:status', onSessionStatus);
    socket.on('exam:summary', onExamSummary);

    return () => {
      socket.off('flag:new', onFlagNew);
      socket.off('session:status', onSessionStatus);
      socket.off('exam:summary', onExamSummary);
      disconnectSocket();
    };
  }, [activeExamId]);

  const onlineCount = summary?.online ?? sessions.filter((s) => s.status === 'ONLINE').length;
  const flaggedCount = summary?.flaggedCount ?? sessions.filter((s) => s.flagCount > 0).length;

  return (
    <Layout>
      <div className="space-y-5">
        <div className="bg-[#1E293B] border border-[#334155] rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Radio className="w-5 h-5 text-[#22C55E]" />
            <div>
              <h1 className="text-lg font-semibold text-[#E2E8F0]">Proctor Live Console</h1>
              <div className="mt-1">
                <select
                  aria-label="Select exam"
                  value={activeExamId || ''}
                  onChange={(e) => navigate(`/proctor/console/${e.target.value}`)}
                  className="bg-[#0F172A] border border-[#334155] rounded px-2.5 py-1 text-xs text-[#E2E8F0]"
                >
                  {(examsData?.items || []).map((ex) => (
                    <option key={ex._id} value={ex._id}>
                      {ex.title} ({ex.sensitivity})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            <span className="px-3 py-1.5 rounded bg-[#0F172A] border border-[#334155] text-[#22C55E]">
              Online: {onlineCount}
            </span>
            <span className="px-3 py-1.5 rounded bg-[#0F172A] border border-[#334155] text-[#F59E0B]">
              Flagged: {flaggedCount}
            </span>
            <span className="px-3 py-1.5 rounded bg-[#0F172A] border border-[#334155] text-[#EF4444]">
              HIGH: {summary?.bySeverity?.HIGH ?? 0}
            </span>
            {activeExamId && (
              <Link
                to={`/exams/${activeExamId}/report`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#6366F1] text-white font-sans font-medium"
              >
                <FileBarChart2 className="w-3.5 h-3.5" />
                Report
              </Link>
            )}
          </div>
        </div>

        {(examsLoading || sessionsLoading) && (
          <div className="h-64 rounded-lg bg-[#1E293B] border border-[#334155] animate-pulse" />
        )}

        {isError && (
          <div className="bg-[#1E293B] border border-[#EF4444]/40 rounded-lg p-6 text-sm text-[#EF4444]">
            {(error as Error).message}
          </div>
        )}

        {!examsLoading && !sessionsLoading && !isError && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 space-y-2">
              <h2 className="text-sm font-medium text-[#94A3B8]">
                Candidate Sessions ({sessions.length})
              </h2>
              <SessionGrid sessions={sessions} pulsingSessionIds={pulsingIds} />
            </div>

            <div className="space-y-2">
              <h2 className="text-sm font-medium text-[#94A3B8]">Live Flag Feed</h2>
              <FlagFeed flags={liveFlags} />
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
