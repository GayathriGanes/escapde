import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Compass,
  Lock,
  Mail,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Database,
} from 'lucide-react';
import { authApi, ApiError } from '../lib/api';
import { ENABLE_QUOTATIONS } from '../config/features';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }

    setIsLoading(true);

    try {
      const { user } = await authApi.login(email, password);
      localStorage.setItem(
        'escapde_admin_auth',
        JSON.stringify({
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          timestamp: new Date().toISOString(),
        }),
      );
      navigate('/');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to reach authentication server. Please verify the API is running.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#FAF8F4] text-[#29271F]">
      {/* Left panel: Deep Botanical Olive (#292F17) from design spec */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between border-r border-[#3C451F] bg-[#292F17] p-12 text-[#FAF8F4] relative overflow-hidden">
        {/* Subtle decorative background tints */}
        <div className="absolute top-1/4 -left-20 h-80 w-80 rounded-full bg-[#647332]/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 -right-20 h-80 w-80 rounded-full bg-[#915C27]/15 blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#D4AF6A]/30 bg-[#915C27] text-[#FFFDFC] shadow-sm">
            <img src="/logo.jpg" alt="Escapde Travels" className="h-full w-full object-cover" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#FFFDFC] font-display">
              Escapde Travels
            </h1>
            <p className="text-xs text-[#BDB3A5]">
              Where Every Journey's Perfectly Mapped
            </p>
          </div>
        </div>

        {/* Central Presentation */}
        <div className="my-auto max-w-md space-y-6 relative z-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#7C8E40] bg-[#3C451F] px-3.5 py-1 text-xs font-semibold text-[#D4DFB1]">
            <ShieldCheck className="h-4 w-4 text-[#B8C983]" />
            Independent Admin Portal
          </span>

          <h2 className="text-3xl font-extrabold tracking-tight text-[#FFFDFC] font-display leading-tight">
            Earthbound colour. Extraordinary journeys.
          </h2>

          <p className="text-sm text-[#DDD6CB] leading-relaxed">
            {ENABLE_QUOTATIONS
              ? 'Manage authentic destinations, curated packages, day-by-day itineraries and client quotations with complete operational independence.'
              : 'Manage authentic destinations, curated packages, day-by-day itineraries and client enquiries with complete operational independence.'}
          </p>

          <div className="space-y-3 pt-2 text-xs text-[#E8E2D8]">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#B8C983] shrink-0" />
              <span>Warm bronze and botanical olive design system</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#B8C983] shrink-0" />
              <span>Strict Single Super Admin role enforcement</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#B8C983] shrink-0" />
              <span>Direct PostgreSQL 16 & Prisma architecture</span>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between border-t border-[#3C451F] pt-6 text-xs text-[#8E8476] relative z-10">
          <div className="flex items-center gap-2">
            <Database className="h-3.5 w-3.5 text-[#B8C983]" />
            <span>Database: escapde_travels</span>
          </div>
          <span>Light Sandstone Theme</span>
        </div>
      </div>

      {/* Right panel: Login form with Sandstone canvas (#FAF8F4) */}
      <div className="flex w-full lg:w-1/2 flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 xl:px-24 bg-[#FAF8F4]">
        <div className="mx-auto w-full max-w-sm">
          {/* Mobile brand header */}
          <div className="flex items-center gap-3 lg:hidden mb-8">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#DDD6CB] bg-[#915C27] text-[#FFFDFC]">
              <img src="/logo.jpg" alt="Escapde Travels" className="h-full w-full object-cover" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#29271F] font-display">Escapde Travels</h2>
              <p className="text-xs text-[#746B60]">Admin Console</p>
            </div>
          </div>

          <div className="mb-8">
            <div className="hidden lg:flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] shadow-xs mb-4">
              <img src="/logo.jpg" alt="Escapde Travels" className="h-full w-full object-cover" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[#29271F] font-display">
              Super Admin Sign In
            </h2>
            <p className="mt-1 text-xs text-[#746B60]">
              {ENABLE_QUOTATIONS
                ? 'Sign in to manage itineraries, quotations and customer operations.'
                : 'Sign in to manage itineraries, enquiries and customer operations.'}
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-[#F4E7D5] bg-[#FCF0ED] p-3 text-xs text-[#A33E32] font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#746B60]">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@escapdetravels.com"
                  required
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2.5 pl-9 pr-3 text-sm text-[#29271F] placeholder:text-[#746B60] transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider">
                  Password
                </label>
                <span className="text-[11px] text-[#746B60]">Bcrypt Work Factor 12</span>
              </div>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#746B60]">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2.5 pl-9 pr-3 text-sm text-[#29271F] placeholder:text-[#746B60] transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#915C27] hover:bg-[#74481E] active:bg-[#593718] py-3 text-sm font-semibold text-[#FFFDFC] transition-all disabled:opacity-50 shadow-sm"
            >
              {isLoading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Provisioned Account Guidance */}
          <div className="mt-8 border-t border-[#E8E2D8] pt-6">
            <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-[#746B60] uppercase tracking-wider">
                  Super Admin Access
                </span>
                <span className="rounded bg-[#EAF0D8] px-1.5 py-0.2 text-[10px] font-bold text-[#3C451F] border border-[#D4DFB1]">
                  PostgreSQL Auth
                </span>
              </div>
              <p className="text-xs text-[#746B60] leading-relaxed">
                Sign in with the Super Admin account configured via{' '}
                <code className="font-mono text-[#29271F]">pnpm --filter api run setup:admin</code>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
