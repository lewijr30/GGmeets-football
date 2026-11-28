import React, { useEffect, useRef } from 'react';
import {
  formatTelegramBadge,
  getTelegramDisplayFullName,
  normalizeWidgetPayload,
} from '../lib/telegramAuth';
import { MatchEvent, TelegramAccount, TelegramBotConfig } from '../types';

interface TelegramVerifyGateProps {
  detectedWebAppAccount: TelegramAccount | null;
  botConfig: TelegramBotConfig | null;
  events: MatchEvent[];
  onVerified: (account: TelegramAccount) => void;
  onNavigateAdmin: () => void;
}

export const TelegramVerifyGate: React.FC<TelegramVerifyGateProps> = ({
  detectedWebAppAccount,
  botConfig,
  events,
  onVerified,
  onNavigateAdmin,
}) => {
  const widgetContainerRef = useRef<HTMLDivElement | null>(null);

  const envFallbackUsername = String(import.meta.env.VITE_TELEGRAM_BOT_USERNAME || '')
    .replace(/^@+/, '')
    .trim();

  const activeBotUsername =
    botConfig?.enabled && botConfig.botUsername
      ? botConfig.botUsername.replace(/^@+/, '').trim()
      : envFallbackUsername;

  // Listen for official Telegram Login Widget callback & oauth.telegram.org postMessage
  useEffect(() => {
    const win = window as unknown as Record<string, unknown>;
    win.__onAddisMeetUpTelegramAuth = (rawUser: unknown) => {
      const verified = normalizeWidgetPayload(rawUser);
      if (verified) {
        onVerified(verified);
      }
    };

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://oauth.telegram.org') return;
      try {
        const parsed =
          typeof event.data === 'string'
            ? (JSON.parse(event.data) as Record<string, unknown>)
            : (event.data as Record<string, unknown>);
        if (parsed && parsed.event === 'auth_result' && parsed.result) {
          const verified = normalizeWidgetPayload(parsed.result);
          if (verified) {
            onVerified(verified);
          }
        }
      } catch {
        // Ignore unrelated postMessage frames
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      delete win.__onAddisMeetUpTelegramAuth;
      window.removeEventListener('message', handleMessage);
    };
  }, [onVerified]);

  // Mount official Telegram Login Widget script when activeBotUsername is available outside Mini App
  useEffect(() => {
    const container = widgetContainerRef.current;
    if (!container || !activeBotUsername || detectedWebAppAccount) return;

    container.innerHTML = '';
    const script = document.createElement('script');
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.async = true;
    script.setAttribute('data-telegram-login', activeBotUsername);
    script.setAttribute('data-size', 'large');
    script.setAttribute('data-radius', '12');
    script.setAttribute('data-request-access', 'write');
    script.setAttribute('data-userpic', 'true');
    script.setAttribute('data-onauth', '__onAddisMeetUpTelegramAuth(user)');
    container.appendChild(script);

    return () => {
      container.innerHTML = '';
    };
  }, [activeBotUsername, detectedWebAppAccount]);

  const liveMatchesCount = events.length;

  return (
    <div className="min-h-screen bg-[#050507] text-zinc-100 flex flex-col justify-between px-4 py-8 sm:py-12">
      <div className="max-w-md w-full mx-auto my-auto space-y-6 animate-cinematic-enter">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <img
            src="/assets/aistudio/photo_2026-08-07_20-36-32_e157072c.jpg"
            alt="Addis MeetUp"
            className="w-24 h-24 mx-auto rounded-2xl object-cover border border-[#F5A623]/30 bg-black shadow-2xl shadow-[#F5A623]/10"
          />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Addis <span className="text-[#F5A623]">MeetUp</span>
            </h1>
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-400 mt-1">
              Addis Ababa Pickup Football
            </p>
          </div>

          {liveMatchesCount > 0 && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#F5A623]/12 border border-[#F5A623]/30 text-[#F5A623] text-xs font-extrabold tabular-nums">
              <span className="w-2 h-2 rounded-full bg-[#F5A623] animate-pulse" />
              <span>
                {liveMatchesCount} Live {liveMatchesCount === 1 ? 'Match' : 'Matches'} Open for
                Booking
              </span>
            </div>
          )}
        </div>

        {/* Verification Card */}
        <div className="bg-[#0D0D12] border border-[#262118] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="space-y-2 text-center">
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#2AABEE]/15 border border-[#2AABEE]/30 text-[#2AABEE] text-xl font-bold mb-1">
              ✈️
            </div>
            <h2 className="text-xl font-extrabold text-white">
              Verify Your Telegram Account
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Every Telegram account gets its own unique player profile and private match passes.
              Verify your Telegram account below to browse and book games.
            </p>
          </div>

          {detectedWebAppAccount ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#14141B] border border-[#2AABEE]/40 flex items-center gap-3.5">
                {detectedWebAppAccount.photoUrl ? (
                  <img
                    src={detectedWebAppAccount.photoUrl}
                    alt={detectedWebAppAccount.firstName}
                    className="w-12 h-12 rounded-full object-cover border-2 border-[#2AABEE] shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[#2AABEE]/20 border-2 border-[#2AABEE] text-[#2AABEE] font-black text-lg flex items-center justify-center shrink-0">
                    {detectedWebAppAccount.firstName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#2AABEE]">
                    Active Telegram Account
                  </p>
                  <p className="text-sm font-extrabold text-white truncate">
                    {getTelegramDisplayFullName(detectedWebAppAccount)}
                  </p>
                  <p className="text-xs text-zinc-400 font-mono truncate">
                    {formatTelegramBadge(detectedWebAppAccount)} • ID #{detectedWebAppAccount.id}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onVerified(detectedWebAppAccount)}
                className="w-full py-4 rounded-2xl bg-[#F5A623] hover:bg-[#FFB830] text-black font-extrabold text-xs uppercase tracking-wider shadow-xl shadow-[#F5A623]/20 transition cursor-pointer"
              >
                ✓ Continue as {formatTelegramBadge(detectedWebAppAccount)}
              </button>
            </div>
          ) : activeBotUsername ? (
            <div className="space-y-5">
              {/* Primary Action: Open directly inside Telegram Mini App */}
              <div className="space-y-2">
                <a
                  href={`https://t.me/${activeBotUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-4 px-5 rounded-2xl bg-[#2AABEE] hover:bg-[#229ED9] text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-[#2AABEE]/25 transition flex items-center justify-center gap-2.5 text-center"
                >
                  <span className="text-base">✈️</span>
                  <span>Open & Verify in Telegram (@{activeBotUsername})</span>
                </a>
                <p className="text-[11px] text-zinc-400 text-center">
                  Tap <strong className="text-zinc-200">&ldquo;⚽ Book Match&rdquo;</strong> inside{' '}
                  <span className="font-mono text-[#2AABEE]">@{activeBotUsername}</span> on your own
                  Telegram app for instant automatic verification.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-[#221E15]" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Or Verify in Browser
                </span>
                <div className="h-px flex-1 bg-[#221E15]" />
              </div>

              {/* Official Telegram Login Widget */}
              <div className="p-4 rounded-2xl bg-[#14141B] border border-[#2A2419] flex flex-col items-center justify-center space-y-2.5 min-h-[84px]">
                <div ref={widgetContainerRef} className="flex items-center justify-center" />
                <p className="text-[10px] text-zinc-400 text-center leading-relaxed">
                  Logging in with a different Telegram account on this browser? Click{' '}
                  <strong className="text-zinc-200">&ldquo;Not you?&rdquo;</strong> under the
                  button to switch accounts.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#14141B] border border-[#2A2419] text-left space-y-2">
                <p className="text-xs font-extrabold text-[#FFB830]">
                  ⚙️ Telegram Bot Connection Pending
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Open <strong className="text-white">Addis MeetUp</strong> directly from our official
                  Telegram Bot Mini App to verify your Telegram account automatically.
                </p>
              </div>

              <button
                type="button"
                onClick={onNavigateAdmin}
                className="w-full py-3 rounded-xl bg-[#14141B] hover:border-[#F5A623]/50 text-zinc-300 border border-[#2A2419] text-xs font-bold transition cursor-pointer"
              >
                🛡️ Host Admin: Connect @BotFather Bot →
              </button>
            </div>
          )}

          {/* Security / How-It-Works Footer */}
          <div className="pt-4 border-t border-[#221E15] grid grid-cols-3 gap-2 text-center">
            <div className="p-2 rounded-xl bg-[#14141B] border border-[#262118]">
              <p className="text-sm">✈️</p>
              <p className="text-[10px] font-bold text-zinc-300 mt-0.5">1. Verify TG</p>
            </div>
            <div className="p-2 rounded-xl bg-[#14141B] border border-[#262118]">
              <p className="text-sm">📤</p>
              <p className="text-[10px] font-bold text-zinc-300 mt-0.5">2. Send Receipt</p>
            </div>
            <div className="p-2 rounded-xl bg-[#14141B] border border-[#262118]">
              <p className="text-sm">🎟️</p>
              <p className="text-[10px] font-bold text-zinc-300 mt-0.5">3. Get Pass</p>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Host Admin Link */}
      <div className="text-center pt-6">
        <button
          type="button"
          onClick={onNavigateAdmin}
          className="text-[11px] font-semibold text-zinc-500 hover:text-[#F5A623] transition cursor-pointer"
        >
          Host Admin Panel
        </button>
      </div>
    </div>
  );
};
