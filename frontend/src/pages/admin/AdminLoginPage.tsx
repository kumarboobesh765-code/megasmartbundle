import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { SeoHead } from '@/components/shared/SeoHead';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseClientConfigured } from '@/lib/supabase';

export function AdminLoginPage() {
  const {
    adminProfile,
    adminStatus,
    adminError,
    loading,
    signInWithPassword,
    retryAdminCheck,
    signOut,
    user,
  } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && adminProfile) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signInWithPassword(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid login credentials');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead title="Admin Sign In" noIndex />
      <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-12">
        <Card className="w-full max-w-md p-8">
          <div className="mb-6 text-center">
            <img
              src="/logo-megasmartbundle.jpg"
              alt="MegaSmartBundle"
              className="mx-auto mb-3 h-14 w-14 rounded-full object-cover ring-2 ring-amber-400/70"
            />
            <h1 className="font-display text-2xl font-extrabold text-slate-950">
              MegaSmartBundle Admin
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Sign in with your authorized administrator Supabase account.
            </p>
          </div>

          {!isSupabaseClientConfigured() && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="min-w-0 break-words">
                Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
                <code>frontend/.env</code> to enable admin authentication.
              </span>
            </div>
          )}

          {user && !adminProfile && adminStatus === 'checking' && (
            <div className="mb-5 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-800">
              Verifying administrator permissions for <strong className="break-all">{user.email}</strong>...
            </div>
          )}

          {user && !adminProfile && !loading && adminStatus === 'not_admin' && (
            <div className="mb-5 break-words rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              Signed in as <strong className="break-all">{user.email}</strong>, but this account is not listed as an active administrator in <code>admin_users</code>.
            </div>
          )}

          {user && !adminProfile && !loading && adminStatus === 'error' && (
            <div className="mb-5 space-y-2 break-words rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p>
                Signed in as <strong className="break-all">{user.email}</strong>, but verification failed: {adminError}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => void retryAdminCheck()}>
                  Retry Verification
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => void signOut()}>
                  Sign Out
                </Button>
              </div>
            </div>
          )}

          {!adminProfile && !loading && adminStatus === 'idle' && adminError && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {adminError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email</label>
              <Input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yourdomain.com"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
              <Input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? 'Signing In...' : 'Sign In to Dashboard'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/" className="text-xs font-semibold text-slate-500 hover:text-slate-900">
              ← Return to Public Storefront
            </Link>
          </div>
        </Card>
      </div>
    </>
  );
}
