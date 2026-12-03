import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Layout } from '../../components/Layout';
import { SeverityBadge } from '../../components/StatusBadge';
import { api, getExportUrl } from '../../lib/api';
import type { Severity } from '../../types';

interface ExamReport {
  examTitle: string;
  flagsByType: Array<{ code: string; count: number }>;
  candidates: Array<{
    sessionId: string;
    name: string;
    email: string;
    flagCount: number;
    maxSeverity: Severity;
  }>;
}

export default function ReportPage() {
  const { examId } = useParams<{ examId: string }>();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['exam-report', examId],
    queryFn: () => api.get<ExamReport>(`/exams/${examId}/report`),
    enabled: Boolean(examId),
  });

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-[#E2E8F0]">
              Integrity Report {data?.examTitle ? `· ${data.examTitle}` : ''}
            </h1>
            <p className="text-xs text-[#94A3B8]">Metadata-only integrity summary for human proctor review.</p>
          </div>
          {examId && (
            <div className="flex items-center gap-2">
              <a
                href={getExportUrl(examId, 'csv')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1E293B] border border-[#334155] text-xs text-[#E2E8F0]"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </a>
              <a
                href={getExportUrl(examId, 'pdf')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#6366F1] text-white text-xs font-medium"
              >
                <Download className="w-3.5 h-3.5" />
                Export PDF
              </a>
            </div>
          )}
        </div>

        {isLoading && <div className="h-48 rounded-lg bg-[#1E293B] border border-[#334155] animate-pulse" />}

        {isError && (
          <div className="bg-[#1E293B] border border-[#EF4444]/40 rounded-lg p-6 text-sm text-[#EF4444]">
            {(error as Error).message}
          </div>
        )}

        {data && (
          <>
            <div className="bg-[#1E293B] border border-[#334155] rounded-lg p-4">
              <h2 className="text-sm font-medium text-[#E2E8F0] mb-3">Flags by Signal Code</h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.flagsByType}>
                    <XAxis dataKey="code" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', color: '#E2E8F0' }}
                    />
                    <Bar dataKey="count" fill="#6366F1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-[#1E293B] border border-[#334155] rounded-lg overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#334155] text-[#94A3B8]">
                  <tr>
                    <th className="p-3">Candidate</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Flags</th>
                    <th className="p-3">Max Severity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#334155]">
                  {data.candidates.map((row) => (
                    <tr key={row.sessionId}>
                      <td className="p-3 font-medium text-[#E2E8F0]">{row.name}</td>
                      <td className="p-3 text-[#94A3B8]">{row.email}</td>
                      <td className="p-3 font-mono text-[#E2E8F0]">{row.flagCount}</td>
                      <td className="p-3">
                        <SeverityBadge severity={row.maxSeverity} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
