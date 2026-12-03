import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, ArrowRight, RotateCcw } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { api } from '../../lib/api';
import type { Exam, PaginatedResult } from '../../types';

export default function ExamsListPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['candidate-exams'],
    queryFn: () => api.get<PaginatedResult<Exam>>('/exams?limit=20'),
  });

  const exams = data?.items || [];

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-[#E2E8F0]">Assigned Exams</h1>
          <p className="text-sm text-[#94A3B8]">Select an active exam to review the integrity notice and begin.</p>
        </div>

        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((n) => (
              <div key={n} className="h-28 rounded-lg bg-[#1E293B] border border-[#334155] animate-pulse" />
            ))}
          </div>
        )}

        {isError && (
          <div className="bg-[#1E293B] border border-[#EF4444]/40 rounded-lg p-6 text-center space-y-3">
            <p className="text-sm text-[#EF4444]">{(error as Error).message}</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#334155] text-xs font-medium text-[#E2E8F0]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {!isLoading && !isError && exams.length === 0 && (
          <div className="bg-[#1E293B] border border-[#334155] rounded-lg p-8 text-center text-sm text-[#94A3B8]">
            No exams are currently assigned to your account.
          </div>
        )}

        {!isLoading && !isError && exams.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exams.map((exam) => (
              <div
                key={exam._id}
                className="bg-[#1E293B] border border-[#334155] rounded-lg p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <h2 className="text-base font-semibold text-[#E2E8F0]">{exam.title}</h2>
                  <div className="mt-2 flex items-center gap-2 text-xs font-mono text-[#94A3B8]">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {new Date(exam.startAt).toLocaleString()} — {new Date(exam.endAt).toLocaleString()}
                    </span>
                  </div>
                </div>
                <Link
                  to={`/candidate/exam/${exam._id}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-[#6366F1] text-white text-sm font-medium hover:bg-[#5558E3]"
                >
                  Open Exam
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
