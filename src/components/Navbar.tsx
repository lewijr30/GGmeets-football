import React from 'react';
import { formatTelegramBadge } from '../lib/telegramAuth';
import { AppView, TelegramAccount, UserProfile } from '../types';

interface NavbarProps {
  currentView: AppView;
  setCurrentView: (view: AppView) => void;
  myBookingsCount: number;
  userProfile: UserProfile;
  telegramAccount: TelegramAccount;
  onSwitchTelegram: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  myBookingsCount,
  userProfile,
  telegramAccount,
  onSwitchTelegram,
}) => {
  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#050507]/90 border-b border-[#221E15]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div
            onClick={() => setCurrentView('home')}
            className="flex items-center space-x-3 cursor-pointer group"
          >
            <img
              src="/assets/aistudio/photo_2026-08-07_20-36-32_e157072c.jpg"
              alt="Addis MeetUp"
              className="w-10 h-10 rounded-xl object-cover border border-[#F5A623]/30 bg-black shadow-lg shadow-[#F5A623]/10 transition-transform duration-300 group-hover:scale-105 shrink-0"
            />
            <div className="flex flex-col">
              <span className="font-extrabold text-xl tracking-tight text-white leading-none whitespace-nowrap">
                Addis <span className="text-[#F5A623]">MeetUp</span>
              </span>
              <span className="text-[10px] text-zinc-400 font-semibold tracking-wider uppercase">
                Addis Ababa
              </span>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center space-x-6 text-sm font-semibold">
            <button
              onClick={() => setCurrentView('home')}
              className={`${
                currentView === 'home'
                  ? 'text-[#F5A623] border-b-2 border-[#F5A623]'
                  : 'text-zinc-400 hover:text-white'
              } py-2 transition-colors duration-200 cursor-pointer whitespace-nowrap`}
            >
              Home
            </button>
            <button
              onClick={() => setCurrentView('events')}
              className={`${
                currentView === 'events'
                  ? 'text-[#F5A623] border-b-2 border-[#F5A623]'
                  : 'text-zinc-400 hover:text-white'
              } py-2 transition-colors duration-200 cursor-pointer whitespace-nowrap`}
            >
              Pickup Matches
            </button>
            <button
              onClick={() => setCurrentView('my-tickets')}
              className={`${
                currentView === 'my-tickets'
                  ? 'text-[#F5A623] border-b-2 border-[#F5A623]'
                  : 'text-zinc-400 hover:text-white'
              } py-2 flex items-center gap-1.5 transition-colors duration-200 cursor-pointer whitespace-nowrap`}
            >
              <span>My Passes</span>
              {myBookingsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#F5A623]/20 text-[#F5A623] font-bold tabular-nums">
                  {myBookingsCount}
                </span>
              )}
            </button>
          </nav>

          <div className="flex items-center gap-1.5">
            <div
              onClick={() => setCurrentView('profile')}
              className="flex items-center space-x-2.5 p-1.5 pr-3 rounded-xl bg-[#14141B] border border-[#2A2419] hover:border-[#F5A623]/50 cursor-pointer transition"
            >
              <img
                src={userProfile.avatar}
                alt="Profile"
                className="w-8 h-8 rounded-lg object-cover border border-[#F5A623]/50"
              />
              <div className="flex flex-col text-left leading-tight">
                <span className="text-xs font-bold text-white hidden sm:inline">
                  {userProfile.name.trim()
                    ? userProfile.name.trim().split(' ')[0]
                    : telegramAccount.firstName}
                </span>
                <span className="text-[10px] font-mono font-bold text-[#2AABEE]">
                  ✈️ {formatTelegramBadge(telegramAccount)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onSwitchTelegram}
              title="Switch Telegram Account"
              className="px-2.5 py-2.5 rounded-xl bg-[#14141B] hover:bg-red-500/20 text-zinc-400 hover:text-red-300 border border-[#2A2419] hover:border-red-500/30 text-xs font-bold transition cursor-pointer"
            >
              ⇄
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#050507]/95 backdrop-blur-lg border-t border-[#221E15] flex justify-around items-center py-2.5 md:hidden">
        <button
          onClick={() => setCurrentView('home')}
          className={`flex flex-col items-center text-[10px] font-semibold cursor-pointer transition ${
            currentView === 'home' ? 'text-[#F5A623]' : 'text-zinc-400'
          }`}
        >
          <span className="text-lg">🏠</span>
          <span>Home</span>
        </button>
        <button
          onClick={() => setCurrentView('events')}
          className={`flex flex-col items-center text-[10px] font-semibold cursor-pointer transition ${
            currentView === 'events' ? 'text-[#F5A623]' : 'text-zinc-400'
          }`}
        >
          <span className="text-lg">⚽</span>
          <span>Matches</span>
        </button>
        <button
          onClick={() => setCurrentView('my-tickets')}
          className={`flex flex-col items-center text-[10px] font-semibold relative cursor-pointer transition ${
            currentView === 'my-tickets' ? 'text-[#F5A623]' : 'text-zinc-400'
          }`}
        >
          <span className="text-lg">🎟️</span>
          <span>Passes</span>
          {myBookingsCount > 0 && (
            <span className="absolute -top-1 right-2 w-2 h-2 rounded-full bg-[#F5A623]" />
          )}
        </button>
        <button
          onClick={() => setCurrentView('profile')}
          className={`flex flex-col items-center text-[10px] font-semibold cursor-pointer transition ${
            currentView === 'profile' ? 'text-[#F5A623]' : 'text-zinc-400'
          }`}
        >
          <span className="text-lg">👤</span>
          <span>Profile</span>
        </button>
      </div>
    </>
  );
};
