import React, { useRef } from 'react';
import { PAYMENT_INFO } from '../constants/data';
import { formatTelegramBadge } from '../lib/telegramAuth';
import { Booking, MatchEvent, PaymentMethod, TelegramAccount } from '../types';
import { getMatchCapacity } from '../utils/capacity';
import { SpotTracker } from './SpotTracker';

interface BookingModalProps {
  event: MatchEvent;
  bookings: Booking[];
  telegramAccount: TelegramAccount;
  playerName: string;
  setPlayerName: (val: string) => void;
  playerPhone: string;
  setPlayerPhone: (val: string) => void;
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;
  receiptFilePreview: string | null;
  isProcessingReceipt: boolean;
  bookingError: string | null;
  onClearError: () => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onPreviewReceipt: (url: string) => void;
  onCopyText: (text: string, label: string) => void;
  onSubmit: (
    e: React.FormEvent,
    refs: {
      nameInput: HTMLInputElement | null;
      phoneInput: HTMLInputElement | null;
      receiptSection: HTMLDivElement | null;
    }
  ) => void;
  isSubmitting: boolean;
  onClose: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  event,
  bookings,
  telegramAccount,
  playerName,
  setPlayerName,
  playerPhone,
  setPlayerPhone,
  paymentMethod,
  setPaymentMethod,
  receiptFilePreview,
  isProcessingReceipt,
  bookingError,
  onClearError,
  onFileUpload,
  onPreviewReceipt,
  onCopyText,
  onSubmit,
  isSubmitting,
  onClose,
}) => {
  const paymentMethods: PaymentMethod[] = ['Telebirr', 'CBE'];
  const capacity = getMatchCapacity(event, bookings);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const receiptSectionRef = useRef<HTMLDivElement | null>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-backdrop-in">
      <div className="bg-[#0D0D12] border border-[#262118] w-full max-w-lg rounded-3xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl animate-modal-in">
        <div className="flex justify-between items-start border-b border-[#221E15] pb-4">
          <div>
            <h4 className="font-extrabold text-xl text-white">Confirm Spot Registration</h4>
            <p className="text-xs text-[#F5A623] font-semibold mt-0.5">{event.title}</p>
            <p className="text-xs text-zinc-400">
              📅 {event.date} • {event.time}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white font-bold text-xl leading-none p-1 cursor-pointer transition"
          >
            ✕
          </button>
        </div>

        <div className="bg-[#14141B] p-4 rounded-2xl border border-[#2A2419]">
          <SpotTracker capacity={capacity} />
        </div>

        {capacity.isFull ? (
          <div className="p-5 rounded-2xl bg-red-500/15 border border-red-500/30 text-center space-y-2">
            <p className="text-sm font-extrabold text-red-400 tabular-nums">
              🔒 Booking Limit Reached ({capacity.totalSpots}/{capacity.totalSpots})
            </p>
            <p className="text-xs text-zinc-300">
              All spots for this match have been filled and new bookings are closed.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 px-5 py-2.5 rounded-xl bg-[#14141B] text-white text-xs font-bold border border-[#2A2419] cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={(e) =>
              onSubmit(e, {
                nameInput: nameInputRef.current,
                phoneInput: phoneInputRef.current,
                receiptSection: receiptSectionRef.current,
              })
            }
            className="space-y-4"
          >
            {/* Verified Telegram Identity Badge */}
            <div className="p-3 rounded-2xl bg-[#2AABEE]/10 border border-[#2AABEE]/30 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm">✈️</span>
                <span className="text-xs font-bold text-zinc-200 truncate">
                  Verified Telegram:{' '}
                  <strong className="font-mono text-[#2AABEE]">
                    {formatTelegramBadge(telegramAccount)}
                  </strong>
                </span>
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 shrink-0">
                ✓ Verified
              </span>
            </div>

            <div className="bg-[#14141B] p-4 rounded-2xl flex justify-between items-center border border-[#2A2419]">
              <span className="text-xs text-zinc-300 font-semibold">Amount to Pay:</span>
              <span className="text-[#F5A623] font-black text-lg tabular-nums">
                {event.price} ETB
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                  Your Full Name *
                </label>
                <input
                  ref={nameInputRef}
                  type="text"
                  maxLength={80}
                  value={playerName}
                  onChange={(e) => {
                    setPlayerName(e.target.value);
                    onClearError();
                  }}
                  placeholder="e.g. Yared Tadesse"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none transition"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                  Phone Number *
                </label>
                <input
                  ref={phoneInputRef}
                  type="tel"
                  maxLength={30}
                  value={playerPhone}
                  onChange={(e) => {
                    setPlayerPhone(e.target.value);
                    onClearError();
                  }}
                  placeholder="e.g. 0911 23 45 67"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-zinc-400 block mb-2">
                Choose Mobile Banking
              </label>
              <div className="grid grid-cols-2 gap-3">
                {paymentMethods.map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => setPaymentMethod(m)}
                    className={`py-3 rounded-2xl text-xs font-extrabold border transition cursor-pointer ${
                      paymentMethod === m
                        ? 'bg-[#F5A623]/20 border-[#F5A623] text-[#F5A623]'
                        : 'bg-[#14141B] border-[#2A2419] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {m === 'Telebirr' ? '📱 Telebirr' : '🏦 CBE / CBE Birr'}
                  </button>
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-[#14141B] border border-[#2A2419] mt-3 space-y-2">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-[10px] uppercase font-bold text-zinc-400">Transfer To:</p>
                    <p className="font-mono text-white text-base font-bold">
                      {PAYMENT_INFO[paymentMethod].displayName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onCopyText(PAYMENT_INFO[paymentMethod].accountNumber, paymentMethod)
                    }
                    className="px-3 py-1.5 bg-[#F5A623] hover:bg-[#FFB830] text-black font-extrabold text-xs rounded-xl transition cursor-pointer"
                  >
                    Copy Number
                  </button>
                </div>
                <p className="text-[11px] text-zinc-400 pt-1 border-t border-[#221E15]">
                  Account Holder:{' '}
                  <strong className="text-zinc-200">{PAYMENT_INFO[paymentMethod].receiver}</strong>
                </p>
                <p className="text-[11px] text-zinc-400">{PAYMENT_INFO[paymentMethod].note}</p>
              </div>
            </div>

            <div ref={receiptSectionRef} className="space-y-2">
              <label className="text-xs font-bold uppercase text-zinc-400 block">
                Upload Payment Screenshot *
              </label>

              {receiptFilePreview ? (
                <div className="rounded-2xl border-2 border-[#F5A623]/70 bg-[#14141B] p-3 space-y-3">
                  <div
                    onClick={() => onPreviewReceipt(receiptFilePreview)}
                    className="relative h-44 w-full rounded-xl overflow-hidden bg-black/75 border border-[#2A2419] cursor-pointer group"
                  >
                    <img
                      src={receiptFilePreview}
                      alt="Uploaded Payment Screenshot"
                      className="w-full h-full object-contain"
                    />
                    <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-black/80 text-white text-[10px] font-bold border border-white/15">
                      🔍 Tap to Zoom
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#F5A623]">
                      ✓ Payment Screenshot Ready to Send
                    </span>
                    <label className="px-3 py-1.5 rounded-xl bg-[#0D0D12] hover:border-[#F5A623]/50 text-zinc-200 text-[11px] font-bold border border-[#2A2419] cursor-pointer transition">
                      Replace Photo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={onFileUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <label className="border-2 border-dashed border-[#2A2419] hover:border-[#F5A623] rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition bg-[#08080C] text-center">
                  {isProcessingReceipt ? (
                    <>
                      <span className="text-2xl mb-1 animate-spin">⏳</span>
                      <span className="text-xs font-extrabold text-[#F5A623]">
                        Preparing your payment screenshot...
                      </span>
                      <span className="text-[10px] text-zinc-400 mt-0.5">
                        Optimizing photo for fast upload
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-3xl mb-1">📤</span>
                      <span className="text-xs font-bold text-zinc-200">
                        Tap here to upload Telebirr / CBE screenshot
                      </span>
                      <span className="text-[10px] text-zinc-500 mt-0.5">
                        JPG, PNG, or WebP receipt screenshot
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={onFileUpload}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            {bookingError && (
              <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-bold flex items-start gap-2.5">
                <span className="shrink-0">⚠️</span>
                <span>{bookingError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isProcessingReceipt}
              className="w-full py-4 rounded-2xl bg-[#F5A623] text-black font-extrabold text-xs uppercase hover:bg-[#FFB830] shadow-xl shadow-[#F5A623]/20 transition cursor-pointer disabled:opacity-60 active:scale-[0.98]"
            >
              {isProcessingReceipt
                ? 'Preparing Screenshot...'
                : isSubmitting
                  ? 'Sending Receipt to Host...'
                  : 'Send Receipt & Confirm Spot'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

interface DetailModalProps {
  event: MatchEvent;
  bookings: Booking[];
  onClose: () => void;
  onJoinGame: (event: MatchEvent) => void;
}

export const DetailModal: React.FC<DetailModalProps> = ({
  event,
  bookings,
  onClose,
  onJoinGame,
}) => {
  const capacity = getMatchCapacity(event, bookings);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-backdrop-in">
      <div className="bg-[#0D0D12] border border-[#262118] w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl space-y-4 animate-modal-in">
        <div className="relative h-56">
          <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/75 text-white flex items-center justify-center font-bold cursor-pointer hover:bg-black transition"
          >
            ✕
          </button>
          <div className="absolute bottom-3 left-3 bg-[#F5A623] text-black text-xs font-black px-3 py-1 rounded-lg">
            {event.event_type}
          </div>
        </div>

        <div className="p-6 pt-0 space-y-4">
          <div>
            <h3 className="text-xl font-extrabold text-white">{event.title}</h3>
            <p className="text-xs text-[#F5A623] font-semibold mt-0.5">📍 {event.location}</p>
            <p className="text-xs text-zinc-400">
              ⏰ {event.date} • {event.time}
            </p>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">{event.description}</p>
          {event.amenities && event.amenities.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {event.amenities.map((amenity) => (
                <span
                  key={amenity}
                  className="px-2.5 py-1 rounded-lg bg-[#14141B] border border-[#2A2419] text-[10px] font-semibold text-zinc-300"
                >
                  {amenity}
                </span>
              ))}
            </div>
          )}

          <div className="p-3.5 rounded-2xl bg-[#14141B] border border-[#2A2419]">
            <SpotTracker capacity={capacity} />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#221E15]">
            <div>
              <span className="text-zinc-400 text-xs block">Fee per Player</span>
              <span className="text-2xl font-black text-white tabular-nums">
                {event.price} ETB
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!capacity.isFull) onJoinGame(event);
              }}
              disabled={capacity.isFull}
              className={`px-6 py-3 rounded-xl font-extrabold text-xs uppercase transition ${
                capacity.isFull
                  ? 'bg-red-500/15 text-red-400 border border-red-500/30 cursor-not-allowed'
                  : 'bg-[#F5A623] text-black hover:bg-[#FFB830] cursor-pointer'
              }`}
            >
              {capacity.isFull ? '🔒 Limit Reached' : 'Join Game'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ReceiptZoomModalProps {
  receiptUrl: string;
  booking?: Booking | null;
  onApprove?: (booking: Booking) => void;
  onReject?: (booking: Booking) => void;
  onClose: () => void;
}

export const ReceiptZoomModal: React.FC<ReceiptZoomModalProps> = ({
  receiptUrl,
  booking,
  onApprove,
  onReject,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-backdrop-in">
      <div className="relative max-w-2xl w-full bg-[#0D0D12] p-5 rounded-3xl border border-[#262118] space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto animate-modal-in">
        <div className="flex justify-between items-start gap-3 pb-3 border-b border-[#221E15]">
          <div className="space-y-1">
            <h4 className="font-extrabold text-white text-base">
              Payment Screenshot Verification
            </h4>
            {booking ? (
              <>
                <p className="text-xs text-zinc-300 tabular-nums">
                  <strong className="text-white">{booking.player_name}</strong> • 📞{' '}
                  <span className="font-mono">{booking.player_phone}</span> •{' '}
                  <span className="text-[#F5A623] font-extrabold">{booking.amount} ETB</span> via{' '}
                  {booking.payment_method}
                </p>
                {(booking.telegram_username || booking.telegram_id) && (
                  <p className="text-xs text-[#2AABEE] font-mono font-bold">
                    ✈️ Verified Telegram:{' '}
                    {booking.telegram_username ? (
                      <a
                        href={`https://t.me/${booking.telegram_username.replace(/^@+/, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-white"
                      >
                        @{booking.telegram_username.replace(/^@+/, '')}
                      </a>
                    ) : (
                      <span>ID #{booking.telegram_id}</span>
                    )}
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-zinc-400">Attached payment transfer receipt</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#14141B] text-zinc-300 hover:text-white font-bold text-base flex items-center justify-center cursor-pointer border border-[#2A2419]"
          >
            ✕
          </button>
        </div>

        <div className="rounded-2xl bg-black/85 border border-[#2A2419] p-2 flex items-center justify-center">
          <img
            src={receiptUrl}
            alt="Payment Receipt Full Screenshot"
            className="max-h-[65vh] w-full object-contain rounded-xl"
          />
        </div>

        {booking && booking.status === 'pending' && onApprove && onReject && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-[#221E15]">
            <span className="text-xs text-[#FFB830] font-bold">
              ⏳ Match: {booking.match_title}
            </span>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onApprove(booking);
                  onClose();
                }}
                className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-[#F5A623] hover:bg-[#FFB830] text-black font-extrabold text-xs cursor-pointer transition"
              >
                Approve Spot ✓
              </button>
              <button
                type="button"
                onClick={() => {
                  onReject(booking);
                  onClose();
                }}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-400 font-bold text-xs border border-red-500/30 cursor-pointer transition"
              >
                Reject ✕
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface DeleteMatchModalProps {
  event: MatchEvent;
  onConfirm: () => void;
  onCancel: () => void;
}

export const DeleteMatchModal: React.FC<DeleteMatchModalProps> = ({
  event,
  onConfirm,
  onCancel,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-backdrop-in">
      <div className="bg-[#0D0D12] border border-[#262118] w-full max-w-sm rounded-3xl p-6 space-y-4 shadow-2xl animate-modal-in">
        <h4 className="font-extrabold text-lg text-white">Remove Match Listing?</h4>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Are you sure you want to remove <strong className="text-white">{event.title}</strong>?
        </p>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-[#14141B] text-zinc-300 font-bold text-xs border border-[#2A2419] hover:border-[#F5A623]/40 cursor-pointer transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-red-500 text-white font-extrabold text-xs hover:bg-red-600 cursor-pointer transition"
          >
            Remove Match
          </button>
        </div>
      </div>
    </div>
  );
};
