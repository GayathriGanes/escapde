import React, { useState } from 'react';
import {
  UserCheck,
  Shield,
  Key,
  Lock,
  Mail,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Database,
  Terminal,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';

export const AdminProfile: React.FC = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (newPassword.length < 12) {
      setFeedback({ type: 'error', message: 'New password must be at least 12 characters long.' });
      return;
    }
    if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setFeedback({ type: 'error', message: 'Password must include uppercase, lowercase, and numeric characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', message: 'Password confirmation does not match.' });
      return;
    }

    setFeedback({
      type: 'success',
      message: 'Password strength validated. (In live mode, updates will be handled via the backend auth API).',
    });
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header bar */}
      <div className="border-b border-[#DDD6CB] pb-5">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-bold text-[#29271F] font-display">
            Super Admin Profile & Security
          </h2>
          <span className="rounded bg-[#FAF3E4] px-2 py-0.5 text-xs font-semibold text-[#82520F] border border-[#82520F]/20">
            Locked SUPER_ADMIN Role
          </span>
        </div>
        <p className="text-xs text-[#746B60] mt-0.5">
          Account identity, server-managed session details and password credential security.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Profile Card */}
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 space-y-4 shadow-sm">
          <div className="flex flex-col items-center text-center p-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#915C27] text-[#FFFDFC] font-bold text-xl shadow-md mb-3">
              SA
            </div>
            <h3 className="font-bold text-[#29271F] text-base">Super Admin</h3>
            <p className="text-xs text-[#746B60] mt-0.5 font-mono">bookingbyescapde@gmail.com</p>
            <div className="mt-2.5">
              <Badge variant="bronze" size="md">
                <Shield className="h-3 w-3" />
                <span>SUPER_ADMIN</span>
              </Badge>
            </div>
          </div>

          <div className="border-t border-[#DDD6CB] pt-3 space-y-2 text-xs">
            <div className="flex justify-between text-[#746B60]">
              <span>Account Status:</span>
              <span className="text-[#505C28] font-semibold flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Active
              </span>
            </div>
            <div className="flex justify-between text-[#746B60]">
              <span>Database:</span>
              <span className="text-[#29271F] font-mono text-[11px]">escapde_travels</span>
            </div>
            <div className="flex justify-between text-[#746B60]">
              <span>Hash Algorithm:</span>
              <span className="text-[#29271F] font-mono text-[11px]">Bcrypt (Work 12)</span>
            </div>
            <div className="flex justify-between text-[#746B60]">
              <span>Active Origin:</span>
              <span className="text-[#29271F] font-mono text-[11px]">localhost:5173</span>
            </div>
          </div>
        </div>

        {/* Right Column: Change Password Card */}
        <div className="md:col-span-2 rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2 border-b border-[#DDD6CB] pb-3">
            <Key className="h-4 w-4 text-[#915C27]" />
            <h3 className="text-sm font-bold text-[#29271F] font-display">
              Change Super Admin Password
            </h3>
          </div>

          {feedback && (
            <div
              className={`rounded-xl p-3 text-xs border ${
                feedback.type === 'success'
                  ? 'bg-[#F6F8EF] border-[#505C28]/20 text-[#505C28]'
                  : 'bg-[#FCF0ED] border-[#A33E32]/20 text-[#A33E32]'
              }`}
            >
              {feedback.message}
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="space-y-4 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-[#514A41] uppercase tracking-wider mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] placeholder:text-[#8E8476] focus:border-[#915C27] focus:outline-none focus:ring-1 focus:ring-[#915C27] transition-colors"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-bold text-[#514A41] uppercase tracking-wider">
                  New Password
                </label>
                <span className="text-[10px] text-[#8E8476]">Min 12 chars (Upper, Lower, Num, Sym)</span>
              </div>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] placeholder:text-[#8E8476] focus:border-[#915C27] focus:outline-none focus:ring-1 focus:ring-[#915C27] transition-colors"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#514A41] uppercase tracking-wider mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] placeholder:text-[#8E8476] focus:border-[#915C27] focus:outline-none focus:ring-1 focus:ring-[#915C27] transition-colors"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#7A4C1E] transition-colors shadow-sm"
              >
                Update Password
              </button>
            </div>
          </form>

          {/* Security architecture highlights */}
          <div className="border-t border-[#DDD6CB] pt-4 text-xs text-[#746B60] space-y-1.5">
            <p className="font-semibold text-[#514A41] text-[11px] uppercase tracking-wider">
              Security Architecture Safeguards:
            </p>
            <p>• Plain passwords are never stored or logged in any format.</p>
            <p>• Cookies use HttpOnly, SameSite=Lax, and Secure flags in production.</p>
            <p>• Separate origin policy prevents cross-origin public-site access to admin operations.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
