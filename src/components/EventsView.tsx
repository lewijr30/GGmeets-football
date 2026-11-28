import React, { useMemo } from 'react';
import { Booking, EventCategory, MatchEvent } from '../types';
import { getMatchCapacity } from '../utils/capacity';
import { SpotTracker } from './SpotTracker';

interface EventsViewProps {
  events: MatchEvent[];
  allEvents: MatchEvent[];
  bookings: Booking[];
  activeCategory: EventCategory;
  setActiveCategory: (category: EventCategory) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onOpenDetail: (event: MatchEvent) => void;
  onOpenBooking: (event: MatchEvent) => void;
}

const CORE_CATEGORIES = ['5-a-side', '7-a-side', 'Full Field', 'Volleyball', 'Basketball'];

export const EventsView: React.FC<EventsViewProps> = ({
  events,
  allEvents,
  bookings,
  activeCategory,
  setActiveCategory,
  searchQuery,
  setSearchQuery,
  onOpenDetail,
  onOpenBooking,
}) => {
  const categories = useMemo<EventCategory[]>(() => {
    const seen = new Set<string>(['All', ...CORE_CATEGORIES]);
    for (const ev of allEvents) {
      const cat = String(ev.event_type || '').trim();
      if (cat) seen.add(cat);
    }
    return Array.from(seen);
  }, [allEvents]);

  return (
    <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full pb-24 md:pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">
            Daily Sports &amp; Games
          </h2>
          <p className="text-zinc-400 text-sm mt-1">
            Select a game, choose number of players, complete payment, and reserve your spots.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <span className="absolute left-3.5 top-2.5 text-zinc-400">🔍</span>
          <input
            type="text"
            placeholder="Search game, sport, or location (e.g. Bole)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D0D12] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none transition"
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-4 mb-6">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
              activeCategory === cat
                ? 'bg-[#F5A623] text-black shadow-lg shadow-[#F5A623]/20'
                : 'bg-[#14141B] text-zinc-400 hover:text-white border border-[#2A2419]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {events.length === 0 ? (
        <div className="p-12 text-center bg-[#0D0D12] rounded-3xl border border-[#262118] space-y-3">
          <div className="text-4xl">🏟️</div>
          <h3 className="text-lg font-bold text-white">
            {searchQuery || activeCategory !== 'All'
              ? 'No Matching Games Found'
              : 'No Available Games Yet'}
          </h3>
          <p className="text-zinc-400 text-xs">
            {searchQuery || activeCategory !== 'All'
              ? 'Try clearing your search or selecting a different sport or format.'
              : 'New games will appear here live as soon as the host posts them.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => {
            const capacity = getMatchCapacity(event, bookings);

            return (
              <div
                key={event.id}
                className="bg-[#0D0D12] border border-[#262118] hover:border-[#F5A623]/45 hover:-translate-y-1 rounded-3xl overflow-hidden transition-all duration-500 flex flex-col justify-between group shadow-xl"
              >
                <div>
                  <div
                    className="relative h-48 overflow-hidden bg-black cursor-pointer"
                    onClick={() => onOpenDetail(event)}
                  >
                    <img
                      src={event.image_url}
                      alt={event.title}
                      className={`w-full h-full object-cover group-hover:scale-105 transition duration-700 ease-out ${
                        capacity.isFull ? 'grayscale-[40%] opacity-80' : ''
                      }`}
                    />
                    <div className="absolute top-3 left-3 bg-[#050507]/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-[#F5A623] border border-[#F5A623]/25">
                      {event.event_type}
                    </div>
                    <div className="absolute top-3 right-3 bg-black/85 backdrop-blur-md px-3 py-1 rounded-full text-xs font-black text-white border border-white/10 tabular-nums">
                      {event.price} ETB
                    </div>
                    {capacity.isFull && (
                      <div className="absolute bottom-3 right-3 bg-red-600/95 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white shadow-lg">
                        Limit Reached
                      </div>
                    )}
                  </div>

                  <div className="p-6 space-y-3">
                    <h3
                      onClick={() => onOpenDetail(event)}
                      className="text-lg font-bold text-white group-hover:text-[#F5A623] cursor-pointer transition"
                    >
                      {event.title}
                    </h3>
                    <div className="space-y-1 text-xs text-zinc-400">
                      <p>
                        📅{' '}
                        <span className="text-zinc-200 font-medium">
                          {event.date} • {event.time}
                        </span>
                      </p>
                      <p className="truncate">📍 {event.location}</p>
                    </div>
                    <div className="pt-2">
                      <SpotTracker capacity={capacity} />
                    </div>
                  </div>
                </div>

                <div className="p-6 pt-0 flex gap-2">
                  <button
                    onClick={() => onOpenDetail(event)}
                    className="px-3.5 py-3 rounded-xl bg-[#14141B] text-zinc-300 font-bold text-xs hover:border-[#F5A623]/50 border border-[#2A2419] cursor-pointer transition"
                  >
                    ℹ️
                  </button>
                  <button
                    onClick={() => {
                      if (!capacity.isFull) onOpenBooking(event);
                    }}
                    disabled={capacity.isFull}
                    className={`flex-1 py-3 rounded-xl font-extrabold text-xs uppercase tracking-wider transition-all duration-300 ${
                      capacity.isFull
                        ? 'bg-red-500/15 text-red-400 border border-red-500/30 cursor-not-allowed'
                        : 'bg-[#F5A623] text-black hover:bg-[#FFB830] shadow-lg shadow-[#F5A623]/20 cursor-pointer'
                    }`}
                  >
                    {capacity.isFull ? '🔒 Booking Closed (Full)' : 'Book Spot Now'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
};
