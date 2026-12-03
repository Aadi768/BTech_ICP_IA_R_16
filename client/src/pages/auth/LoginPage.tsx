import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { z } from 'zod';
import { ApiError } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { getHomePathForRole } from '../../components/ProtectedRoute';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setServerError('');

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flat.email?.[0],
        password: flat.password?.[0],
      });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const user = await login(parsed.data.email, parsed.data.password);
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-proctor="1" className="min-h-screen bg-[#0F172A] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#1E293B] border border-[#334155] rounded-lg p-6 space-y-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-[#6366F1]" />
          <h1 className="text-lg font-semibold text-[#E2E8F0]">Sign in to ProctorGrid</h1>
        </div>

        {serverError && (
          <div role="alert" className="p-3 rounded bg-[#EF4444]/15 border border-[#EF4444]/40 text-xs text-[#EF4444]">
            {serverError}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-[#E2E8F0] mb-1">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#334155] rounded px-3 py-2 text-sm text-[#E2E8F0]"
            />
            {fieldErrors.email && <p className="mt-1 text-xs text-[#EF4444]">{fieldErrors.email}</p>}
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-[#E2E8F0] mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#334155] rounded px-3 py-2 text-sm text-[#E2E8F0]"
            />
            {fieldErrors.password && <p className="mt-1 text-xs text-[#EF4444]">{fieldErrors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2 rounded bg-[#6366F1] text-white text-sm font-medium hover:bg-[#5558E3] disabled:opacity-50"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="text-xs text-[#94A3B8] text-center">
          Candidate without an account?{' '}
          <Link to="/register" className="text-[#6366F1] hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
