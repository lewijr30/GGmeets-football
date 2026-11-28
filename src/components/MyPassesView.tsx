import React from 'react';
import { formatTelegramBadge } from '../lib/telegramAuth';
import { AppView, Booking, MatchEvent, TelegramAccount } from '../types';

interface MyPassesViewProps {
  bookings: Booking[];
  events: MatchEvent[];
  telegramAccount: TelegramAccount;
  setCurrentView: (view: AppView) => void;
  onViewReceipt: (url: string) => void;
}

export const MyPassesView: React.FC<MyPassesViewProps> = ({
  bookings,
  events,
  telegramAccount,
  setCurrentView,
  onViewReceipt,
}) => {
  return (
    <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-10 w-full pb-24 md:pb-12">
      <div className="flex items-center justify-between gap-3 mb-8 flex-wrap">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">My Spots</h2>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Booked spots for{' '}
            <span className="font-mono font-bold text-[#2AABEE]">
              ✈️ {formatTelegramBadge(telegramAccount)}
            </span>{' '}
            <span className="font-mono text-zinc-500">(ID #{telegramAccount.id})</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCurrentView('events')}
          className="px-4 py-2 bg-[#14141B] hover:border-[#F5A623]/50 text-zinc-200 border border-[#2A2419] rounded-xl text-xs font-bold cursor-pointer transition"
        >
          + Book Another Spot
        </button>
      </div>

      {bookings.length === 0 ? (
        <div className="p-12 text-center bg-[#0D0D12] rounded-3xl border border-[#262118] space-y-4">
          <div className="text-5xl">🎟️</div>
          <h3 className="text-xl font-bold text-white">No Spots Booked Yet</h3>
          <p className="text-zinc-400 text-xs max-w-sm mx-auto">
            No bookings have been made with{' '}
            <span className="font-mono text-[#2AABEE]">{formatTelegramBadge(telegramAccount)}</span>{' '}
            yet. Browse games and reserve your spot.
          </p>
          <button
            type="button"
            onClick={() => setCurrentView('events')}
            className="px-6 py-3 rounded-xl bg-[#F5A623] text-black font-extrabold text-xs uppercase cursor-pointer hover:bg-[#FFB830] shadow-lg shadow-[#F5A623]/20 transition"
          >
            View Games
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const linkedEvent = events.find((e) => e.id === b.event_id);
            const matchDate = b.match_date || linkedEvent?.date || 'Scheduled';
            const matchTime = b.match_time || linkedEvent?.time || 'TBA';
            const matchLocation = b.match_location || linkedEvent?.location || 'Addis Ababa';
            const playerCount = Math.max(1, Number(b.player_count) || 1);
            const tgLabel = b.telegram_username
              ? `@${b.telegram_username.replace(/^@+/, '')}`
              : b.telegram_id
                ? `TG #${b.telegram_id}`
                : null;

            return (
              <div
                key={b.id}
                className="bg-[#0D0D12] border border-[#262118] hover:border-[#F5A623]/35 rounded-3xl p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 shadow-xl transition-all duration-300"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-block px-3 py-1 rounded-lg text-[10px] font-black uppercase ${
                        b.status === 'approved'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : b.status === 'rejected'
                            ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                            : 'bg-[#F5A623]/20 text-[#FFB830] border border-[#F5A623]/30'
                      }`}
                    >
                      {b.status === 'approved'
                        ? `✓ Verified ${playerCount === 1 ? 'Spot' : `${playerCount} Spots`}`
                        : b.status === 'rejected'
                          ? '✕ Payment Rejected'
                          : '⏳ Receipt Sent • Pending Host Approval'}
                    </span>
                    {tgLabel && (
                      <span className="inline-block px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-[#2AABEE]/15 text-[#2AABEE] border border-[#2AABEE]/30">
                        ✈️ {tgLabel}
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-extrabold text-white">{b.match_title}</h3>
                  <p className="text-xs text-zinc-400">
                    📅 {matchDate} • {matchTime} • 📍 {matchLocation}
                  </p>
                  <p className="text-xs text-zinc-300 tabular-nums">
                    Lead Player: <strong className="text-white">{b.player_name}</strong> • Players:{' '}
                    <strong className="text-white">
                      {playerCount} {playerCount === 1 ? 'Spot' : 'Spots'}
                    </strong>{' '}
                    • Total Fee: <strong className="text-[#F5A623]">{b.amount} ETB</strong> via{' '}
                    {b.payment_method}
                  </p>
                </div>

                {b.screenshot_url && (
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <img
                      onClick={() => onViewReceipt(b.screenshot_url)}
                      src={b.screenshot_url}
                      alt="Sent Receipt"
                      className="w-16 h-16 object-cover rounded-xl border border-[#2A2419] cursor-pointer hover:border-[#F5A623] transition"
                    />
                    <button
                      type="button"
                      onClick={() => onViewReceipt(b.screenshot_url)}
                      className="px-4 py-2.5 bg-[#14141B] hover:border-[#F5A623]/50 text-zinc-200 font-bold text-xs rounded-xl border border-[#2A2419] cursor-pointer transition"
                    >
                      🖼️ View Receipt
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
};
