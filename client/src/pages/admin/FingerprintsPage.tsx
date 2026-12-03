import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { SeverityBadge } from '../../components/StatusBadge';
import { api } from '../../lib/api';
import type { Fingerprint, FlagSeverity, ThresholdConfig } from '../../types';

export default function FingerprintsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [tool, setTool] = useState('');
  const [matcherType, setMatcherType] = useState<'SELECTOR' | 'IFRAME_SRC' | 'GLOBAL_VAR'>('SELECTOR');
  const [matcher, setMatcher] = useState('');
  const [weight, setWeight] = useState(10);
  const [severity, setSeverity] = useState<FlagSeverity>('HIGH');
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-fingerprints'],
    queryFn: () =>
      api.get<{ fingerprints: Fingerprint[]; thresholds: ThresholdConfig[] }>('/admin/fingerprints'),
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !name.trim() || !tool.trim() || !matcher.trim()) return;
    setSubmitting(true);
    try {
      await api.post('/admin/fingerprints', {
        name: name.trim(),
        tool: tool.trim(),
        matcherType,
        matcher: matcher.trim(),
        weight: Number(weight),
        severity,
      });
      setName('');
      setTool('');
      setMatcher('');
      await queryClient.invalidateQueries({ queryKey: ['admin-fingerprints'] });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (fp: Fingerprint) => {
    await api.patch(`/admin/fingerprints/${fp._id}`, { isActive: !fp.isActive });
    await queryClient.invalidateQueries({ queryKey: ['admin-fingerprints'] });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <h1 className="text-xl font-semibold text-[#E2E8F0]">Fingerprints & Scoring Thresholds</h1>

        <form
          onSubmit={(e) => void handleAdd(e)}
          className="bg-[#1E293B] border border-[#334155] rounded-lg p-4 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
        >
          <div>
            <label htmlFor="fp-name" className="block text-xs text-[#94A3B8] mb-1">
              Name
            </label>
            <input
              id="fp-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sider Sidebar"
              className="w-full bg-[#0F172A] border border-[#334155] rounded px-2.5 py-1.5 text-xs text-[#E2E8F0]"
            />
          </div>
          <div>
            <label htmlFor="fp-tool" className="block text-xs text-[#94A3B8] mb-1">
              Tool Key
            </label>
            <input
              id="fp-tool"
              value={tool}
              onChange={(e) => setTool(e.target.value)}
              placeholder="sider"
              className="w-full bg-[#0F172A] border border-[#334155] rounded px-2.5 py-1.5 text-xs text-[#E2E8F0]"
            />
          </div>
          <div>
            <label htmlFor="fp-type" className="block text-xs text-[#94A3B8] mb-1">
              Matcher Type
            </label>
            <select
              id="fp-type"
              value={matcherType}
              onChange={(e) => setMatcherType(e.target.value as typeof matcherType)}
              className="w-full bg-[#0F172A] border border-[#334155] rounded px-2.5 py-1.5 text-xs text-[#E2E8F0]"
            >
              <option value="SELECTOR">SELECTOR</option>
              <option value="IFRAME_SRC">IFRAME_SRC</option>
              <option value="GLOBAL_VAR">GLOBAL_VAR</option>
            </select>
          </div>
          <div>
            <label htmlFor="fp-matcher" className="block text-xs text-[#94A3B8] mb-1">
              Matcher
            </label>
            <input
              id="fp-matcher"
              value={matcher}
              onChange={(e) => setMatcher(e.target.value)}
              placeholder="[id*='sider']"
              className="w-full bg-[#0F172A] border border-[#334155] rounded px-2.5 py-1.5 text-xs text-[#E2E8F0]"
            />
          </div>
          <div className="flex gap-2">
            <div className="w-16">
              <label htmlFor="fp-weight" className="block text-xs text-[#94A3B8] mb-1">
                Weight
              </label>
              <input
                id="fp-weight"
                type="number"
                min={1}
                max={20}
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                className="w-full bg-[#0F172A] border border-[#334155] rounded px-2 py-1.5 text-xs text-[#E2E8F0]"
              />
            </div>
            <div className="flex-1">
              <label htmlFor="fp-sev" className="block text-xs text-[#94A3B8] mb-1">
                Severity
              </label>
              <select
                id="fp-sev"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as FlagSeverity)}
                className="w-full bg-[#0F172A] border border-[#334155] rounded px-2 py-1.5 text-xs text-[#E2E8F0]"
              >
                <option value="LOW">LOW</option>
                <option value="MED">MED</option>
                <option value="HIGH">HIGH</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-[#6366F1] text-white text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </form>

        {isLoading ? (
          <div className="h-40 rounded-lg bg-[#1E293B] border border-[#334155] animate-pulse" />
        ) : (
          <div className="bg-[#1E293B] border border-[#334155] rounded-lg overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#334155] text-[#94A3B8]">
                <tr>
                  <th className="p-3">Tool</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Matcher</th>
                  <th className="p-3">Weight</th>
                  <th className="p-3">Severity</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#334155]">
                {(data?.fingerprints || []).map((fp) => (
                  <tr key={fp._id}>
                    <td className="p-3 font-medium text-[#E2E8F0]">{fp.name}</td>
                    <td className="p-3 font-mono text-[#94A3B8]">{fp.matcherType}</td>
                    <td className="p-3 font-mono text-[#94A3B8]">{fp.matcher}</td>
                    <td className="p-3 font-mono text-[#E2E8F0]">{fp.weight}</td>
                    <td className="p-3">
                      <SeverityBadge severity={fp.severity} />
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => void toggleActive(fp)}
                        className={`px-2 py-0.5 rounded font-mono ${
                          fp.isActive ? 'bg-[#22C55E]/20 text-[#22C55E]' : 'bg-[#334155] text-[#94A3B8]'
                        }`}
                      >
                        {fp.isActive ? 'ACTIVE' : 'DISABLED'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
