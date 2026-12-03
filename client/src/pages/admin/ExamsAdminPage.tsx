import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Eye, FileBarChart2 } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { api, ApiError } from '../../lib/api';
import type { Exam, PaginatedResult, Sensitivity } from '../../types';

export default function ExamsAdminPage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [sensitivity, setSensitivity] = useState<Sensitivity>('MEDIUM');
  const [candidateEmails, setCandidateEmails] = useState('');
  const [proctorEmails, setProctorEmails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-exams'],
    queryFn: () => api.get<PaginatedResult<Exam>>('/exams?limit=50'),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');

    if (!title.trim() || !startAt || !endAt) {
      setFormError('Title, start time, and end time are required.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/exams', {
        title: title.trim(),
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(endAt).toISOString(),
        sensitivity,
        candidateEmails: candidateEmails
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        proctorEmails: proctorEmails
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setTitle('');
      setCandidateEmails('');
      setProctorEmails('');
      await queryClient.invalidateQueries({ queryKey: ['admin-exams'] });
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to create exam');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="bg-[#1E293B] border border-[#334155] rounded-lg p-5 space-y-4 h-fit"
        >
          <h1 className="text-base font-semibold text-[#E2E8F0]">Create Exam</h1>

          {formError && <p role="alert" className="text-xs text-[#EF4444]">{formError}</p>}

          <div>
            <label htmlFor="exam-title" className="block text-xs font-medium text-[#E2E8F0] mb-1">
              Exam title
            </label>
            <input
              id="exam-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#334155] rounded px-3 py-1.5 text-sm text-[#E2E8F0]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="startAt" className="block text-xs font-medium text-[#E2E8F0] mb-1">
                Start time
              </label>
              <input
                id="startAt"
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="w-full bg-[#0F172A] border border-[#334155] rounded px-2.5 py-1.5 text-xs text-[#E2E8F0]"
              />
            </div>
            <div>
              <label htmlFor="endAt" className="block text-xs font-medium text-[#E2E8F0] mb-1">
                End time
              </label>
              <input
                id="endAt"
                type="datetime-local"
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                className="w-full bg-[#0F172A] border border-[#334155] rounded px-2.5 py-1.5 text-xs text-[#E2E8F0]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sensitivity" className="block text-xs font-medium text-[#E2E8F0] mb-1">
              Detection sensitivity
            </label>
            <select
              id="sensitivity"
              value={sensitivity}
              onChange={(e) => setSensitivity(e.target.value as Sensitivity)}
              className="w-full bg-[#0F172A] border border-[#334155] rounded px-3 py-1.5 text-sm text-[#E2E8F0]"
            >
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
            </select>
          </div>

          <div>
            <label htmlFor="candidates" className="block text-xs font-medium text-[#E2E8F0] mb-1">
              Candidate emails (comma-separated)
            </label>
            <input
              id="candidates"
              type="text"
              value={candidateEmails}
              onChange={(e) => setCandidateEmails(e.target.value)}
              placeholder="c1@demo.com, c2@demo.com"
              className="w-full bg-[#0F172A] border border-[#334155] rounded px-3 py-1.5 text-sm text-[#E2E8F0]"
            />
          </div>

          <div>
            <label htmlFor="proctors" className="block text-xs font-medium text-[#E2E8F0] mb-1">
              Proctor emails (comma-separated)
            </label>
            <input
              id="proctors"
              type="text"
              value={proctorEmails}
              onChange={(e) => setProctorEmails(e.target.value)}
              placeholder="proctor@demo.com"
              className="w-full bg-[#0F172A] border border-[#334155] rounded px-3 py-1.5 text-sm text-[#E2E8F0]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded bg-[#6366F1] text-white text-sm font-medium hover:bg-[#5558E3] disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {submitting ? 'Creating...' : 'Create Exam'}
          </button>
        </form>

        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-base font-semibold text-[#E2E8F0]">Configured Exams</h2>

          {isLoading ? (
            <div className="h-40 rounded-lg bg-[#1E293B] border border-[#334155] animate-pulse" />
          ) : (data?.items || []).length === 0 ? (
            <div className="bg-[#1E293B] border border-[#334155] rounded-lg p-6 text-sm text-[#94A3B8]">
              No exams created yet.
            </div>
          ) : (
            <div className="space-y-3">
              {(data?.items || []).map((exam) => (
                <div
                  key={exam._id}
                  className="bg-[#1E293B] border border-[#334155] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#E2E8F0]">{exam.title}</div>
                    <div className="text-xs font-mono text-[#94A3B8] mt-1">
                      Sensitivity: {exam.sensitivity} · Candidates: {exam.candidateIds.length} · Proctors:{' '}
                      {exam.proctorIds.length}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/proctor/console/${exam._id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#0F172A] border border-[#334155] text-xs text-[#E2E8F0]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Console
                    </Link>
                    <Link
                      to={`/exams/${exam._id}/report`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#0F172A] border border-[#334155] text-xs text-[#E2E8F0]"
                    >
                      <FileBarChart2 className="w-3.5 h-3.5" />
                      Report
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
