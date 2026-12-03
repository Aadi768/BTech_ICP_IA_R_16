import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { Timeline } from '../../components/Timeline';
import { api } from '../../lib/api';
import type { FlagRecord, FlagVerdict } from '../../types';

export default function SessionDrilldownPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const queryClient = useQueryClient();

  const { data: flags, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['session-flags', sessionId],
    queryFn: () => api.get<FlagRecord[]>(`/sessions/${sessionId}/flags`),
    enabled: Boolean(sessionId),
  });

  const handleReview = async (
    flagId: string,
    note: string,
    verdict: Exclude<FlagVerdict, 'PENDING'>,
  ) => {
    await api.patch(`/flags/${flagId}`, { reviewed: true, note, verdict });
    await queryClient.invalidateQueries({ queryKey: ['session-flags', sessionId] });
  };

  return (
    <Layout>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/proctor/console"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1E293B] border border-[#334155] text-xs text-[#E2E8F0]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Console
            </Link>
            <h1 className="text-lg font-semibold text-[#E2E8F0]">Session Flag Timeline</h1>
          </div>
          <span className="text-xs font-mono text-[#94A3B8]">Session: {sessionId}</span>
        </div>

        {isLoading && (
          <div className="h-48 rounded-lg bg-[#1E293B] border border-[#334155] animate-pulse" />
        )}

        {isError && (
          <div className="bg-[#1E293B] border border-[#EF4444]/40 rounded-lg p-6 text-center space-y-3">
            <p className="text-sm text-[#EF4444]">{(error as Error).message}</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#334155] text-xs text-[#E2E8F0]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {!isLoading && !isError && <Timeline flags={flags || []} onReview={handleReview} />}
      </div>
    </Layout>
  );
}
