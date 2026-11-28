import React, { useState } from 'react';

interface AdminLoginViewProps {
  isConfigured: boolean;
  onUnlock: (password: string) => Promise<string | null>;
  onSetupPassword: (password: string) => Promise<string | null>;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({
  isConfigured,
  onUnlock,
  onSetupPassword,
}) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isConfigured) {
      if (password.trim().length < 4) {
        setErrorMessage('Password must be at least 4 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match.');
        return;
      }
      setIsSubmitting(true);
      const err = await onSetupPassword(password);
      setIsSubmitting(false);
      if (err) {
        setErrorMessage(err);
      }
      return;
    }

    setIsSubmitting(true);
    const err = await onUnlock(password);
    setIsSubmitting(false);
    if (err) {
      setErrorMessage(err);
      setPassword('');
    }
  };

  return (
    <div className="min-h-screen bg-[#050507] text-zinc-100 flex flex-col">
      <header className="border-b border-[#221E15] bg-[#050507]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <img
              src="/assets/aistudio/photo_2026-08-07_20-36-32_e157072c.jpg"
              alt="Addis MeetUp"
              className="w-10 h-10 rounded-xl object-cover border border-[#F5A623]/30 bg-black shadow-lg shadow-[#F5A623]/10 shrink-0"
            />
            <div className="flex flex-col">
              <span className="font-extrabold text-xl tracking-tight text-white leading-none whitespace-nowrap">
                Addis <span className="text-[#F5A623]">MeetUp</span>
              </span>
              <span className="text-[10px] text-zinc-400 font-semibold tracking-wider uppercase">
                Host Admin Lock
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12 animate-cinematic-enter">
        <div className="w-full max-w-md bg-[#0D0D12] border border-[#262118] rounded-3xl p-7 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <img
              src="/assets/aistudio/photo_2026-08-07_20-36-32_e157072c.jpg"
              alt="Addis MeetUp"
              className="w-20 h-20 mx-auto rounded-2xl object-cover border border-[#F5A623]/30 bg-black shadow-xl"
            />
            <h1 className="text-2xl font-extrabold text-white pt-1">
              {isConfigured ? 'Admin Page Locked' : 'Set Admin Password'}
            </h1>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {isConfigured
                ? 'Enter the Host Admin password to unlock payment verification and match management.'
                : 'Choose a password to lock the Host Admin page. Visitors will be required to enter this password at /admin/login.'}
            </p>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-semibold text-center">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase text-zinc-400 block mb-1.5">
                {isConfigured ? 'Admin Password' : 'New Admin Password'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoFocus
                  autoComplete={isConfigured ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isConfigured ? 'Enter password to unlock' : 'At least 4 characters'}
                  className="w-full pl-4 pr-16 py-3.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-sm focus:border-[#F5A623] focus:outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-zinc-400 hover:text-white cursor-pointer transition"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {!isConfigured && (
              <div>
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1.5">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-4 py-3.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-sm focus:border-[#F5A623] focus:outline-none transition"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 mt-2 rounded-2xl bg-[#F5A623] text-black font-extrabold text-xs uppercase tracking-wider hover:bg-[#FFB830] shadow-xl shadow-[#F5A623]/20 transition-all duration-300 cursor-pointer disabled:opacity-60 active:scale-[0.98]"
            >
              {isSubmitting
                ? 'Verifying...'
                : isConfigured
                  ? 'Unlock Admin Page'
                  : 'Save Password & Lock Admin'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};
