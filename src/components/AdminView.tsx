import React, { useMemo, useState } from 'react';
import { SPORT_FORMAT_OPTIONS } from '../constants/data';
import {
  AdminTab,
  ApprovalFilter,
  Booking,
  BookingStatus,
  MatchEvent,
  PaymentAccountInfo,
  TelegramBotConfig,
} from '../types';
import { getMatchCapacity } from '../utils/capacity';
import { compressLogoFile } from '../utils/image';
import { PaymentIcon, isImageIconValue } from './PaymentIcon';
import { SpotTracker } from './SpotTracker';

export interface MatchUpdatePayload {
  title: string;
  event_type: string;
  date: string;
  time: string;
  location: string;
  price: number;
  total_spots: number;
  image_url: string;
  description: string;
  amenities: string[];
}

interface AdminViewProps {
  adminTab: AdminTab;
  setAdminTab: (tab: AdminTab) => void;
  approvalFilter: ApprovalFilter;
  setApprovalFilter: (filter: ApprovalFilter) => void;
  allBookings: Booking[];
  pendingCount: number;
  events: MatchEvent[];
  paymentMethods: PaymentAccountInfo[];
  telegramBotConfig: TelegramBotConfig | null;
  onSavePaymentMethods: (methods: PaymentAccountInfo[]) => Promise<string | null>;
  onSaveTelegramBotConfig: (config: TelegramBotConfig) => Promise<string | null>;
  onUpdatePaymentStatus: (bookingId: string, eventId: string, newStatus: BookingStatus) => void;
  onCreateMatch: (match: MatchEvent) => Promise<void>;
  onUpdateMatch: (eventId: string, updates: MatchUpdatePayload) => Promise<string | null>;
  onUpdateMatchLimit: (eventId: string, newLimit: number) => Promise<void>;
  onRequestDeleteMatch: (match: MatchEvent) => void;
  onInspectReceipt: (booking: Booking) => void;
  onFileUpload: (
    e: React.ChangeEvent<HTMLInputElement>,
    callback: (dataUrl: string) => void
  ) => void;
}

interface MatchPaymentGroup {
  eventId: string;
  title: string;
  date: string;
  time: string;
  location: string;
  price: number;
  imageUrl: string | null;
  isLive: boolean;
  allForMatch: Booking[];
  filteredForMatch: Booking[];
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  approvedTotalEtb: number;
}

const FILTER_STATUSES: ApprovalFilter[] = ['all', 'pending', 'approved', 'rejected'];

const DEFAULT_MATCH_COVER_IMAGE =
  'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=700';

export const AdminView: React.FC<AdminViewProps> = ({
  adminTab,
  setAdminTab,
  approvalFilter,
  setApprovalFilter,
  allBookings,
  pendingCount,
  events,
  paymentMethods,
  telegramBotConfig,
  onSavePaymentMethods,
  onSaveTelegramBotConfig,
  onUpdatePaymentStatus,
  onCreateMatch,
  onUpdateMatch,
  onUpdateMatchLimit,
  onRequestDeleteMatch,
  onInspectReceipt,
  onFileUpload,
}) => {
  // Post Game Form State
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState('Football');
  const [customSport, setCustomSport] = useState('');
  const [price, setPrice] = useState('150');
  const [date, setDate] = useState('Today');
  const [time, setTime] = useState('5:30 PM - 7:00 PM');
  const [totalSpots, setTotalSpots] = useState('10');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [uploadedImagePreview, setUploadedImagePreview] = useState<string | null>(null);
  const [customImageUrl, setCustomImageUrl] = useState<string>('');
  const [isPublishing, setIsPublishing] = useState(false);

  // Edit Game Modal State
  const [editingMatch, setEditingMatch] = useState<MatchEvent | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editEventType, setEditEventType] = useState('Football');
  const [editCustomSport, setEditCustomSport] = useState('');
  const [editPrice, setEditPrice] = useState('150');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editTotalSpots, setEditTotalSpots] = useState('10');
  const [editLocation, setEditLocation] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editAmenitiesText, setEditAmenitiesText] = useState('');
  const [editUploadedImagePreview, setEditUploadedImagePreview] = useState<string | null>(null);
  const [editCustomImageUrl, setEditCustomImageUrl] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Payment Match Categorization Filter & Collapse State
  const [selectedMatchId, setSelectedMatchId] = useState<string>('all');
  const [collapsedMatchIds, setCollapsedMatchIds] = useState<Record<string, boolean>>({});

  // Payment Methods Management State
  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);
  const [editMethodDraft, setEditMethodDraft] = useState<PaymentAccountInfo | null>(null);
  const [newMethodName, setNewMethodName] = useState('');
  const [newMethodIcon, setNewMethodIcon] = useState('💳');
  const [newMethodAccount, setNewMethodAccount] = useState('');
  const [newMethodReceiver, setNewMethodReceiver] = useState('');
  const [newMethodNote, setNewMethodNote] = useState('');
  const [isUploadingPaymentIcon, setIsUploadingPaymentIcon] = useState(false);
  const [isSavingPayments, setIsSavingPayments] = useState(false);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);
  const [paymentsSuccess, setPaymentsSuccess] = useState<string | null>(null);

  // Telegram Bot Setup State
  const [manualBotUsername, setManualBotUsername] = useState(
    telegramBotConfig?.botUsername || ''
  );
  const [manualBotId, setManualBotId] = useState(telegramBotConfig?.botId || '');
  const [isConnectingBot, setIsConnectingBot] = useState(false);
  const [botSetupError, setBotSetupError] = useState<string | null>(null);
  const [botSetupSuccess, setBotSetupSuccess] = useState<string | null>(null);

  const activeCoverImage =
    uploadedImagePreview ||
    (customImageUrl.trim().length > 0 ? customImageUrl.trim() : DEFAULT_MATCH_COVER_IMAGE);

  const editActiveCoverImage =
    editUploadedImagePreview ||
    (editCustomImageUrl.trim().length > 0
      ? editCustomImageUrl.trim()
      : editingMatch?.image_url || DEFAULT_MATCH_COVER_IMAGE);

  // Group and categorize all payment submissions strictly by match
  const matchPaymentGroups = useMemo<MatchPaymentGroup[]>(() => {
    const eventsById = new Map<string, MatchEvent>();
    for (const ev of events) {
      eventsById.set(ev.id, ev);
    }

    const bookingsByEventId = new Map<string, Booking[]>();
    for (const b of allBookings) {
      const key = b.event_id || 'unknown';
      const list = bookingsByEventId.get(key) || [];
      list.push(b);
      bookingsByEventId.set(key, list);
    }

    const orderedEventIds: string[] = [];
    const seen = new Set<string>();
    for (const ev of events) {
      if (!seen.has(ev.id)) {
        seen.add(ev.id);
        orderedEventIds.push(ev.id);
      }
    }
    for (const b of allBookings) {
      const key = b.event_id || 'unknown';
      if (!seen.has(key)) {
        seen.add(key);
        orderedEventIds.push(key);
      }
    }

    const groups: MatchPaymentGroup[] = orderedEventIds.map((eventId) => {
      const ev = eventsById.get(eventId) || null;
      const allForMatch = bookingsByEventId.get(eventId) || [];
      const firstBooking = allForMatch[0];

      const filteredForMatch =
        approvalFilter === 'all'
          ? allForMatch
          : allForMatch.filter((b) => b.status === approvalFilter);

      let pendingForMatch = 0;
      let approvedForMatch = 0;
      let rejectedForMatch = 0;
      let approvedTotalEtb = 0;

      for (const b of allForMatch) {
        if (b.status === 'pending') pendingForMatch += 1;
        else if (b.status === 'approved') {
          approvedForMatch += 1;
          approvedTotalEtb += Number(b.amount) || 0;
        } else if (b.status === 'rejected') rejectedForMatch += 1;
      }

      return {
        eventId,
        title: ev?.title || firstBooking?.match_title || 'Pickup Match',
        date: ev?.date || firstBooking?.match_date || '',
        time: ev?.time || firstBooking?.match_time || '',
        location: ev?.location || firstBooking?.match_location || '',
        price: ev?.price ?? firstBooking?.amount ?? 0,
        imageUrl: ev?.image_url || null,
        isLive: Boolean(ev),
        allForMatch,
        filteredForMatch,
        pendingCount: pendingForMatch,
        approvedCount: approvedForMatch,
        rejectedCount: rejectedForMatch,
        approvedTotalEtb,
      };
    });

    groups.sort((a, b) => {
      if (a.pendingCount > 0 !== b.pendingCount > 0) {
        return a.pendingCount > 0 ? -1 : 1;
      }
      if (a.isLive !== b.isLive) {
        return a.isLive ? -1 : 1;
      }
      return 0;
    });

    return groups;
  }, [events, allBookings, approvalFilter]);

  const effectiveSelectedMatchId = useMemo(() => {
    if (selectedMatchId === 'all') return 'all';
    const stillExists = matchPaymentGroups.some((g) => g.eventId === selectedMatchId);
    return stillExists ? selectedMatchId : 'all';
  }, [selectedMatchId, matchPaymentGroups]);

  const statusCountsForSelectedMatch = useMemo(() => {
    const sourceBookings =
      effectiveSelectedMatchId === 'all'
        ? allBookings
        : allBookings.filter((b) => b.event_id === effectiveSelectedMatchId);

    const counts: Record<ApprovalFilter, number> = {
      all: sourceBookings.length,
      pending: 0,
      approved: 0,
      rejected: 0,
    };
    for (const b of sourceBookings) {
      if (b.status === 'pending') counts.pending += 1;
      else if (b.status === 'approved') counts.approved += 1;
      else if (b.status === 'rejected') counts.rejected += 1;
    }
    return counts;
  }, [allBookings, effectiveSelectedMatchId]);

  const visiblePaymentGroups = useMemo(() => {
    return matchPaymentGroups.filter((group) => {
      if (effectiveSelectedMatchId !== 'all') {
        return group.eventId === effectiveSelectedMatchId;
      }
      if (approvalFilter === 'all') {
        return group.isLive || group.allForMatch.length > 0;
      }
      return group.filteredForMatch.length > 0;
    });
  }, [matchPaymentGroups, effectiveSelectedMatchId, approvalFilter]);

  const openEditModal = (ev: MatchEvent) => {
    setEditingMatch(ev);
    setEditTitle(ev.title);
    const currentType = ev.event_type || 'Football';
    if (SPORT_FORMAT_OPTIONS.includes(currentType)) {
      setEditEventType(currentType);
      setEditCustomSport('');
    } else {
      setEditEventType('__custom__');
      setEditCustomSport(currentType);
    }
    setEditPrice(String(ev.price ?? 0));
    setEditDate(ev.date || 'Today');
    setEditTime(ev.time || '5:30 PM - 7:00 PM');
    setEditTotalSpots(String(ev.total_spots || 10));
    setEditLocation(ev.location || '');
    setEditDescription(ev.description || '');
    setEditAmenitiesText((ev.amenities || []).join(', '));
    setEditUploadedImagePreview(null);
    setEditCustomImageUrl(ev.image_url || '');
    setEditError(null);
    setIsSavingEdit(false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMatch) return;
    setEditError(null);

    const resolvedSport =
      editEventType === '__custom__' ? editCustomSport.trim().slice(0, 40) : editEventType;
    if (!resolvedSport) {
      setEditError('Please select a sport / format or enter a custom sport name.');
      return;
    }

    setIsSavingEdit(true);

    const parsedAmenities = editAmenitiesText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 10);

    const err = await onUpdateMatch(editingMatch.id, {
      title: editTitle.trim(),
      event_type: resolvedSport,
      date: editDate.trim(),
      time: editTime.trim(),
      location: editLocation.trim(),
      price: Number(editPrice),
      total_spots: Math.max(1, Number(editTotalSpots) || 1),
      image_url: editActiveCoverImage,
      description: editDescription.trim(),
      amenities: parsedAmenities,
    });

    setIsSavingEdit(false);
    if (err) {
      setEditError(err);
      return;
    }
    setEditingMatch(null);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedSport =
      eventType === '__custom__' ? customSport.trim().slice(0, 40) || 'Pickup Game' : eventType;
    setIsPublishing(true);
    const createdMatch: MatchEvent = {
      id: Date.now().toString(),
      title: title.trim(),
      event_type: resolvedSport,
      date: date.trim(),
      time: time.trim(),
      location: location.trim(),
      price: Number(price),
      total_spots: Math.max(1, Number(totalSpots) || 10),
      booked_spots: 0,
      image_url: activeCoverImage,
      description: description.trim() || 'Friendly pickup game.',
      amenities: ['Court / Turf Ready', 'Water Available', 'All Levels Welcome'],
    };
    await onCreateMatch(createdMatch);
    setIsPublishing(false);
    setTitle('');
    setLocation('');
    setDescription('');
    setCustomSport('');
    setUploadedImagePreview(null);
  };

  const handleStartEditPaymentMethod = (method: PaymentAccountInfo) => {
    setPaymentsError(null);
    setPaymentsSuccess(null);
    setEditingMethodId(method.id);
    setEditMethodDraft({ ...method });
  };

  const handleSavePaymentMethodEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMethodDraft) return;
    setPaymentsError(null);
    setPaymentsSuccess(null);

    if (
      !editMethodDraft.name.trim() ||
      !editMethodDraft.accountNumber.trim() ||
      !editMethodDraft.receiver.trim()
    ) {
      setPaymentsError('Method Name, Account Number, and Account Holder Name are required.');
      return;
    }

    const updatedList = paymentMethods.map((m) =>
      m.id === editMethodDraft.id
        ? {
            ...editMethodDraft,
            name: editMethodDraft.name.trim(),
            icon: editMethodDraft.icon.trim() || '💳',
            accountNumber: editMethodDraft.accountNumber.trim(),
            receiver: editMethodDraft.receiver.trim(),
            note: editMethodDraft.note.trim(),
          }
        : m
    );

    if (!updatedList.some((m) => m.enabled)) {
      setPaymentsError('At least one payment method must remain enabled.');
      return;
    }

    setIsSavingPayments(true);
    const err = await onSavePaymentMethods(updatedList);
    setIsSavingPayments(false);

    if (err) {
      setPaymentsError(err);
      return;
    }
    setEditingMethodId(null);
    setEditMethodDraft(null);
    setPaymentsSuccess('✓ Payment method updated and synced to booking form.');
  };

  const handleTogglePaymentMethodEnabled = async (methodId: string) => {
    setPaymentsError(null);
    setPaymentsSuccess(null);
    const updatedList = paymentMethods.map((m) =>
      m.id === methodId ? { ...m, enabled: !m.enabled } : m
    );
    if (!updatedList.some((m) => m.enabled)) {
      setPaymentsError('At least one payment method must remain enabled for players.');
      return;
    }
    setIsSavingPayments(true);
    const err = await onSavePaymentMethods(updatedList);
    setIsSavingPayments(false);
    if (err) {
      setPaymentsError(err);
    } else {
      setPaymentsSuccess('✓ Payment method availability updated.');
    }
  };

  const handleDeletePaymentMethod = async (methodId: string) => {
    setPaymentsError(null);
    setPaymentsSuccess(null);
    if (paymentMethods.length <= 1) {
      setPaymentsError('You must keep at least one payment method.');
      return;
    }
    const updatedList = paymentMethods.filter((m) => m.id !== methodId);
    if (!updatedList.some((m) => m.enabled)) {
      updatedList[0] = { ...updatedList[0], enabled: true };
    }
    setIsSavingPayments(true);
    const err = await onSavePaymentMethods(updatedList);
    setIsSavingPayments(false);
    if (err) {
      setPaymentsError(err);
    } else {
      if (editingMethodId === methodId) {
        setEditingMethodId(null);
        setEditMethodDraft(null);
      }
      setPaymentsSuccess('✓ Payment method removed.');
    }
  };

  const handleAddNewPaymentMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentsError(null);
    setPaymentsSuccess(null);

    const cleanName = newMethodName.trim();
    const cleanAccount = newMethodAccount.trim();
    const cleanReceiver = newMethodReceiver.trim();

    if (!cleanName || !cleanAccount || !cleanReceiver) {
      setPaymentsError('Enter the Method Name, Account Number, and Account Holder Name.');
      return;
    }

    const newEntry: PaymentAccountInfo = {
      id: `pm-${Date.now().toString(36)}`,
      name: cleanName,
      icon: newMethodIcon.trim() || '💳',
      accountNumber: cleanAccount,
      receiver: cleanReceiver,
      note: newMethodNote.trim(),
      enabled: true,
    };

    setIsSavingPayments(true);
    const err = await onSavePaymentMethods([...paymentMethods, newEntry]);
    setIsSavingPayments(false);

    if (err) {
      setPaymentsError(err);
      return;
    }

    setNewMethodName('');
    setNewMethodIcon('💳');
    setNewMethodAccount('');
    setNewMethodReceiver('');
    setNewMethodNote('');
    setPaymentsSuccess(`✓ Added "${cleanName}" and published to player checkout!`);
  };

  const handlePaymentIconUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onDone: (iconValue: string) => void
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPaymentsError(null);
    if (file.size > 15 * 1024 * 1024) {
      setPaymentsError('Icon file exceeds 15MB. Please pick a smaller image.');
      return;
    }
    setIsUploadingPaymentIcon(true);
    try {
      const compressed = await compressLogoFile(file);
      onDone(compressed);
    } catch (err) {
      setPaymentsError(err instanceof Error ? err.message : 'Failed to process payment icon.');
    } finally {
      setIsUploadingPaymentIcon(false);
    }
  };

  const handlePaymentIconPaste = async (
    e: React.ClipboardEvent<HTMLInputElement>,
    onDone: (iconValue: string) => void
  ) => {
    setPaymentsError(null);
    const clipboard = e.clipboardData;
    if (!clipboard) return;

    // 1. Pasted image file/blob directly from clipboard (e.g. Copy Image)
    const imageFile =
      Array.from(clipboard.files || []).find((f) => f.type.startsWith('image/')) ||
      Array.from(clipboard.items || [])
        .find((item) => item.kind === 'file' && item.type.startsWith('image/'))
        ?.getAsFile();

    if (imageFile) {
      e.preventDefault();
      setIsUploadingPaymentIcon(true);
      try {
        const compressed = await compressLogoFile(imageFile);
        onDone(compressed);
      } catch (err) {
        setPaymentsError(err instanceof Error ? err.message : 'Failed to paste icon image.');
      } finally {
        setIsUploadingPaymentIcon(false);
      }
      return;
    }

    const plain = clipboard.getData('text/plain').trim();
    const html = clipboard.getData('text/html').trim();

    // 2. Pasted SVG code or HTML containing an SVG / <img> icon
    const svgSource =
      plain.startsWith('<svg') && plain.includes('</svg>')
        ? plain
        : html.match(/<svg[\s\S]*?<\/svg>/i)?.[0] || '';

    if (svgSource) {
      e.preventDefault();
      const sanitizedSvg = svgSource
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/javascript:/gi, '');
      const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sanitizedSvg)}`;
      if (svgDataUrl.length <= 45000) {
        onDone(svgDataUrl);
      } else {
        setPaymentsError('Pasted SVG icon is too large. Please paste a simpler SVG or image.');
      }
      return;
    }

    if (!plain && html) {
      const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i);
      const extractedSrc = imgMatch?.[1]?.trim() || '';
      if (extractedSrc && isImageIconValue(extractedSrc) && extractedSrc.length <= 45000) {
        e.preventDefault();
        onDone(extractedSrc);
        return;
      }
    }

    // 3. Pasted emoji, symbol, or image URL — replace cleanly instead of mixing with old icon
    if (plain) {
      e.preventDefault();
      if (isImageIconValue(plain)) {
        if (plain.length > 45000) {
          setPaymentsError('Pasted icon URL/data is too large. Please use a shorter image URL.');
          return;
        }
        onDone(plain);
      } else {
        onDone(Array.from(plain).slice(0, 12).join(''));
      }
    }
  };

  const handleSaveManualBot = async (e: React.FormEvent) => {
    e.preventDefault();
    setBotSetupError(null);
    setBotSetupSuccess(null);

    const cleanHandle = manualBotUsername.replace(/^@+/, '').trim();
    const cleanId = manualBotId.trim();

    if (!cleanHandle || !cleanId) {
      setBotSetupError('Enter both your @BotUsername and numeric Bot ID.');
      return;
    }

    setIsConnectingBot(true);
    const saveErr = await onSaveTelegramBotConfig({
      botId: cleanId,
      botUsername: cleanHandle,
      botName: cleanHandle,
      enabled: true,
    });
    setIsConnectingBot(false);

    if (saveErr) {
      setBotSetupError(saveErr);
      return;
    }

    setBotSetupSuccess(`✓ Saved @${cleanHandle} for client Telegram verification!`);
  };

  const toggleMatchCollapse = (eventId: string) => {
    setCollapsedMatchIds((prev) => ({
      ...prev,
      [eventId]: !prev[eventId],
    }));
  };

  return (
    <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6 animate-cinematic-enter">
      {/* Telegram Bot Not Yet Connected Prompt */}
      {!telegramBotConfig && adminTab !== 'telegram' && (
        <div className="p-4 rounded-2xl bg-[#2AABEE]/10 border border-[#2AABEE]/35 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#2AABEE] text-white flex items-center justify-center text-base font-black shrink-0">
              ✈️
            </span>
            <div>
              <p className="text-sm font-extrabold text-white">
                Connect Your @BotFather Telegram Bot
              </p>
              <p className="text-xs text-zinc-300">
                Link your Telegram Bot so players verify their Telegram account automatically.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAdminTab('telegram')}
            className="px-4 py-2 rounded-xl bg-[#2AABEE] hover:bg-[#229ED9] text-white font-extrabold text-xs shrink-0 cursor-pointer transition"
          >
            Setup Telegram Bot →
          </button>
        </div>
      )}

      {/* Unreviewed Pending Payments Alert Banner */}
      {pendingCount > 0 && (
        <div className="p-4 rounded-2xl bg-[#F5A623]/12 border border-[#F5A623]/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg shadow-[#F5A623]/5">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#F5A623] text-black flex items-center justify-center text-base font-black shrink-0">
              🔔
            </span>
            <div>
              <p className="text-sm font-extrabold text-[#FFB830] tabular-nums">
                {pendingCount} Payment Screenshot{pendingCount === 1 ? '' : 's'} Pending Verification
              </p>
              <p className="text-xs text-zinc-300">
                Payments are grouped by match below. Tap any screenshot to verify the transfer.
              </p>
            </div>
          </div>
          {adminTab !== 'approvals' || approvalFilter !== 'pending' ? (
            <button
              type="button"
              onClick={() => {
                setAdminTab('approvals');
                setApprovalFilter('pending');
                setSelectedMatchId('all');
              }}
              className="px-4 py-2 rounded-xl bg-[#F5A623] hover:bg-[#FFB830] text-black font-extrabold text-xs shrink-0 cursor-pointer transition tabular-nums"
            >
              Review Pending ({pendingCount}) →
            </button>
          ) : null}
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">Host Admin Panel</h2>
          <p className="text-zinc-400 text-sm">
            Inspect payment screenshots by match, edit match details, and publish games.
          </p>
        </div>

        <div className="flex flex-wrap bg-[#0D0D12] p-1.5 rounded-2xl border border-[#262118] gap-1">
          <button
            type="button"
            onClick={() => setAdminTab('approvals')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all duration-300 whitespace-nowrap ${
              adminTab === 'approvals'
                ? 'bg-[#F5A623] text-black shadow-lg shadow-[#F5A623]/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <span>Payment Reviews</span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-red-600 text-white font-black tabular-nums">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setAdminTab('create')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all duration-300 whitespace-nowrap ${
              adminTab === 'create'
                ? 'bg-[#F5A623] text-black shadow-lg shadow-[#F5A623]/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            + Post Game
          </button>
          <button
            type="button"
            onClick={() => setAdminTab('games')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all duration-300 whitespace-nowrap tabular-nums ${
              adminTab === 'games'
                ? 'bg-[#F5A623] text-black shadow-lg shadow-[#F5A623]/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Manage ({events.length})
          </button>
          <button
            type="button"
            onClick={() => setAdminTab('payments')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all duration-300 whitespace-nowrap tabular-nums ${
              adminTab === 'payments'
                ? 'bg-[#F5A623] text-black shadow-lg shadow-[#F5A623]/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            💳 Payment Methods ({paymentMethods.length})
          </button>
          <button
            type="button"
            onClick={() => setAdminTab('telegram')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all duration-300 whitespace-nowrap ${
              adminTab === 'telegram'
                ? 'bg-[#2AABEE] text-white shadow-lg shadow-[#2AABEE]/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <span>✈️ Telegram Bot</span>
          </button>
        </div>
      </div>

      <div key={adminTab} className="animate-cinematic-enter">
        {/* PAYMENT REVIEWS — CATEGORIZED & FILTERED ACCORDING TO MATCH */}
        {adminTab === 'approvals' && (
          <div className="space-y-5">
            {/* Match Category Filter Selector */}
            <div className="bg-[#0D0D12] border border-[#262118] rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-zinc-200">
                  Filter & Categorize by Match
                </span>
                <span className="text-[11px] text-zinc-400 tabular-nums">
                  {matchPaymentGroups.length}{' '}
                  {matchPaymentGroups.length === 1 ? 'Match Category' : 'Match Categories'} ·{' '}
                  {allBookings.length} Total Payments
                </span>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedMatchId('all')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-2 border transition-all duration-200 cursor-pointer ${
                    effectiveSelectedMatchId === 'all'
                      ? 'bg-[#F5A623] text-black border-[#F5A623]'
                      : 'bg-[#14141B] text-zinc-300 border-[#2A2419] hover:border-[#F5A623]/50'
                  }`}
                >
                  <span>All Matches</span>
                  <span
                    className={`text-[10px] font-black tabular-nums ${
                      effectiveSelectedMatchId === 'all' ? 'text-black/75' : 'text-zinc-400'
                    }`}
                  >
                    ({allBookings.length})
                  </span>
                </button>

                {matchPaymentGroups.map((group) => {
                  const isSelected = effectiveSelectedMatchId === group.eventId;
                  return (
                    <button
                      type="button"
                      key={group.eventId}
                      onClick={() => setSelectedMatchId(group.eventId)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-2 border transition-all duration-200 cursor-pointer max-w-[260px] ${
                        isSelected
                          ? 'bg-[#F5A623] text-black border-[#F5A623]'
                          : 'bg-[#14141B] text-zinc-300 border-[#2A2419] hover:border-[#F5A623]/50'
                      }`}
                    >
                      <span className="truncate">{group.title}</span>
                      <span
                        className={`text-[10px] font-black tabular-nums shrink-0 ${
                          isSelected ? 'text-black/75' : 'text-zinc-400'
                        }`}
                      >
                        ({group.allForMatch.length})
                      </span>
                      {group.pendingCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums shrink-0 ${
                            isSelected
                              ? 'bg-black text-[#FFB830]'
                              : 'bg-[#F5A623]/15 text-[#FFB830] border border-[#F5A623]/30'
                          }`}
                        >
                          {group.pendingCount} pending
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Status Segmented Filter */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#221E15]">
                <span className="text-[11px] font-bold text-zinc-400 mr-1">Status:</span>
                {FILTER_STATUSES.map((status) => (
                  <button
                    type="button"
                    key={status}
                    onClick={() => setApprovalFilter(status)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer transition tabular-nums ${
                      approvalFilter === status
                        ? 'bg-zinc-100 text-black'
                        : 'bg-[#14141B] text-zinc-400 hover:text-white border border-[#2A2419]'
                    }`}
                  >
                    {status} ({statusCountsForSelectedMatch[status]})
                  </button>
                ))}
              </div>
            </div>

            {visiblePaymentGroups.length === 0 ? (
              <div className="bg-[#0D0D12] border border-[#262118] rounded-2xl p-8 text-center text-zinc-400 text-xs">
                No payment submissions match this match and status filter yet. When a
                Telegram-verified player sends a Telebirr or CBE receipt screenshot, it will appear
                under its match category here immediately.
              </div>
            ) : (
              <div className="space-y-6">
                {visiblePaymentGroups.map((group) => {
                  const isCollapsed = Boolean(collapsedMatchIds[group.eventId]);

                  return (
                    <section
                      key={group.eventId}
                      className="bg-[#09090D] border border-[#262118] rounded-3xl overflow-hidden shadow-xl"
                    >
                      {/* Match Category Header */}
                      <div className="p-4 sm:p-5 bg-[#0D0D12] border-b border-[#221E15] flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          {group.imageUrl ? (
                            <img
                              src={group.imageUrl}
                              alt={group.title}
                              className="w-14 h-14 rounded-2xl object-cover border border-[#2A2419] shrink-0"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-2xl bg-[#14141B] border border-[#2A2419] flex items-center justify-center text-xl shrink-0">
                              ⚽
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-base sm:text-lg font-extrabold text-white truncate">
                                {group.title}
                              </h3>
                              {!group.isLive && (
                                <span className="text-[11px] font-bold text-zinc-400">
                                  · Archived Match
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-400 truncate mt-0.5">
                              {group.date ? `${group.date}` : 'Scheduled'}
                              {group.time ? ` · ${group.time}` : ''}
                              {group.location ? ` · ${group.location}` : ''}
                              {' · '}
                              <span className="text-[#F5A623] font-bold tabular-nums">
                                {group.price} ETB
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center flex-wrap gap-2.5 sm:gap-3 justify-between md:justify-end">
                          <div className="flex items-center gap-3 text-xs tabular-nums">
                            {group.pendingCount > 0 && (
                              <span className="text-[#FFB830] font-extrabold">
                                {group.pendingCount} Pending
                              </span>
                            )}
                            <span className="text-emerald-400 font-extrabold">
                              {group.approvedCount} Approved · {group.approvedTotalEtb} ETB
                            </span>
                            {group.rejectedCount > 0 && (
                              <span className="text-red-400 font-bold">
                                {group.rejectedCount} Rejected
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleMatchCollapse(group.eventId)}
                            className="px-3 py-1.5 rounded-xl bg-[#14141B] hover:border-[#F5A623]/50 text-zinc-300 border border-[#2A2419] text-[11px] font-bold cursor-pointer transition whitespace-nowrap"
                          >
                            {isCollapsed ? `Show (${group.filteredForMatch.length})` : 'Hide'}
                          </button>
                        </div>
                      </div>

                      {/* Bookings strictly belonging to this Match */}
                      {!isCollapsed && (
                        <div className="p-4 sm:p-5 space-y-3.5">
                          {group.filteredForMatch.length === 0 ? (
                            <div className="p-5 rounded-2xl bg-[#0D0D12] border border-[#262118] text-center text-xs text-zinc-400">
                              No {approvalFilter === 'all' ? '' : `${approvalFilter} `}payments for{' '}
                              <strong className="text-zinc-200">{group.title}</strong> yet.
                            </div>
                          ) : (
                            group.filteredForMatch.map((booking) => (
                              <div
                                key={booking.id}
                                className={`bg-[#0D0D12] border rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-5 transition-all duration-300 ${
                                  booking.status === 'pending'
                                    ? 'border-[#F5A623]/55 shadow-lg shadow-[#F5A623]/5'
                                    : 'border-[#262118]'
                                }`}
                              >
                                <div className="space-y-2 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="font-extrabold text-white text-lg">
                                      {booking.player_name}
                                    </h4>
                                    <span
                                      className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase ${
                                        booking.status === 'approved'
                                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                          : booking.status === 'rejected'
                                            ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                            : 'bg-[#F5A623]/20 text-[#FFB830] border border-[#F5A623]/30'
                                      }`}
                                    >
                                      {booking.status}
                                    </span>
                                    <span className="text-[11px] text-zinc-500 tabular-nums">
                                      · {booking.submitted_at}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-3 flex-wrap">
                                    <span className="text-xs text-zinc-300 font-mono tabular-nums">
                                      📞 {booking.player_phone}
                                    </span>
                                    {(booking.telegram_username || booking.telegram_id) && (
                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#2AABEE]/15 border border-[#2AABEE]/30 text-xs font-mono font-bold text-[#2AABEE]">
                                        <span>✈️</span>
                                        {booking.telegram_username ? (
                                          <a
                                            href={`https://t.me/${booking.telegram_username.replace(/^@+/, '')}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="hover:underline"
                                          >
                                            @{booking.telegram_username.replace(/^@+/, '')}
                                          </a>
                                        ) : (
                                          <span>TG #{booking.telegram_id}</span>
                                        )}
                                      </span>
                                    )}
                                  </div>

                                  <p className="text-xs text-zinc-300 tabular-nums">
                                    Booked:{' '}
                                    <span className="font-extrabold text-white">
                                      {Math.max(1, Number(booking.player_count) || 1)}{' '}
                                      {Math.max(1, Number(booking.player_count) || 1) === 1
                                        ? 'Spot'
                                        : 'Spots'}
                                    </span>{' '}
                                    · Payment:{' '}
                                    <span className="text-[#F5A623] font-extrabold">
                                      {booking.amount} ETB
                                    </span>{' '}
                                    via{' '}
                                    <span className="font-bold text-white">
                                      {booking.payment_method}
                                    </span>
                                  </p>
                                </div>

                                {/* Payment Screenshot Preview + Actions */}
                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                                  <button
                                    type="button"
                                    onClick={() => onInspectReceipt(booking)}
                                    className="group relative w-full sm:w-44 h-32 rounded-2xl overflow-hidden border-2 border-[#2A2419] hover:border-[#F5A623] bg-[#050507] cursor-pointer transition shrink-0 text-left"
                                  >
                                    <img
                                      src={booking.screenshot_url}
                                      alt={`${booking.player_name} Payment Screenshot`}
                                      className="w-full h-full object-contain bg-black/70"
                                    />
                                    <span className="absolute inset-x-0 bottom-0 bg-black/85 text-[#F5A623] text-[10px] font-extrabold px-2.5 py-1.5 text-center group-hover:bg-[#F5A623] group-hover:text-black transition">
                                      🔍 View Full Screenshot
                                    </span>
                                  </button>

                                  <div className="flex flex-wrap sm:flex-col gap-2 justify-end">
                                    <button
                                      type="button"
                                      onClick={() => onInspectReceipt(booking)}
                                      className="px-4 py-2 rounded-xl bg-[#14141B] hover:border-[#F5A623]/50 text-white font-bold text-xs border border-[#2A2419] cursor-pointer transition whitespace-nowrap"
                                    >
                                      🖼️ View Screenshot
                                    </button>

                                    {booking.status === 'pending' ? (
                                      <div className="flex gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onUpdatePaymentStatus(
                                              booking.id,
                                              booking.event_id,
                                              'approved'
                                            )
                                          }
                                          className="px-4 py-2 bg-[#F5A623] hover:bg-[#FFB830] text-black font-extrabold text-xs rounded-xl cursor-pointer transition whitespace-nowrap"
                                        >
                                          Approve ✓
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onUpdatePaymentStatus(
                                              booking.id,
                                              booking.event_id,
                                              'rejected'
                                            )
                                          }
                                          className="px-3.5 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 font-bold text-xs rounded-xl border border-red-500/30 cursor-pointer transition whitespace-nowrap"
                                        >
                                          Reject ✕
                                        </button>
                                      </div>
                                    ) : (
                                      <span className="text-xs text-zinc-400 text-center font-semibold capitalize">
                                        Status: {booking.status}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* POST NEW MATCH */}
        {adminTab === 'create' && (
          <div className="bg-[#0D0D12] border border-[#262118] rounded-3xl p-6 md:p-8 shadow-2xl">
            <form onSubmit={handlePublish} className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Match Cover Photo Upload & Preview */}
              <div className="md:col-span-2 space-y-3">
                <label className="text-xs font-bold uppercase text-zinc-400 block">
                  Match / Pitch Cover Image
                </label>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                  <div className="md:col-span-5 relative h-44 rounded-2xl overflow-hidden border border-[#2A2419] bg-[#050507]">
                    <img
                      src={activeCoverImage}
                      alt="Match Cover Preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/80 text-[10px] font-bold text-[#F5A623] border border-[#F5A623]/25">
                      Live Card Preview
                    </div>
                    {uploadedImagePreview && (
                      <button
                        type="button"
                        onClick={() => setUploadedImagePreview(null)}
                        className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-red-600/90 text-white text-[10px] font-bold cursor-pointer hover:bg-red-500"
                      >
                        Remove Upload ✕
                      </button>
                    )}
                  </div>

                  <div className="md:col-span-7 flex flex-col justify-between gap-3">
                    <label className="flex-1 border-2 border-dashed border-[#2A2419] hover:border-[#F5A623] rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition bg-[#08080C] text-center">
                      <span className="text-2xl mb-1">📷</span>
                      <span className="text-xs font-extrabold text-white">
                        {uploadedImagePreview
                          ? 'Tap to change uploaded photo'
                          : 'Upload Pitch Photo from Device'}
                      </span>
                      <span className="text-[11px] text-zinc-400 mt-0.5">
                        JPG, PNG, or WebP (max 15MB)
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => onFileUpload(e, setUploadedImagePreview)}
                        className="sr-only"
                      />
                    </label>

                    <input
                      type="url"
                      value={uploadedImagePreview ? '' : customImageUrl}
                      onChange={(e) => {
                        setUploadedImagePreview(null);
                        setCustomImageUrl(e.target.value);
                      }}
                      placeholder="Or paste custom image URL (https://...)"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Game Title
                </label>
                <input
                  name="title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Saturday Evening Football / Volleyball Game"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Sport / Format
                </label>
                <select
                  name="event_type"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                >
                  {SPORT_FORMAT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                  <option value="__custom__">+ Custom Sport...</option>
                </select>
                {eventType === '__custom__' && (
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={customSport}
                    onChange={(e) => setCustomSport(e.target.value)}
                    placeholder="Enter sport name (e.g. Futsal, Yoga)"
                    className="mt-2 w-full px-4 py-2.5 rounded-xl bg-[#14141B] border border-[#F5A623]/60 text-white text-xs focus:border-[#F5A623] focus:outline-none"
                  />
                )}
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Price per Player (ETB)
                </label>
                <input
                  name="price"
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">Date</label>
                <input
                  name="date"
                  type="text"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">Time</label>
                <input
                  name="time"
                  type="text"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Booking Limit (Max Players)
                </label>
                <input
                  name="total_spots"
                  type="number"
                  min={1}
                  value={totalSpots}
                  onChange={(e) => setTotalSpots(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none tabular-nums"
                />
                <span className="text-[10px] text-zinc-500 mt-1 block">
                  Bookings automatically lock once this player limit is reached.
                </span>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Venue / Court Location
                </label>
                <input
                  name="location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Bole Atlas Court / Pitch, Addis Ababa"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Rules / Info
                </label>
                <textarea
                  name="description"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Bring proper court or turf shoes, arrive 10 mins early."
                  className="w-full px-4 py-3 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                />
              </div>
              <div className="md:col-span-2 pt-2">
                <button
                  type="submit"
                  disabled={isPublishing}
                  className="w-full py-4 rounded-2xl bg-[#F5A623] text-black font-extrabold text-xs uppercase hover:bg-[#FFB830] shadow-xl shadow-[#F5A623]/20 cursor-pointer transition disabled:opacity-60 active:scale-[0.99]"
                >
                  {isPublishing ? 'Publishing Game...' : 'Publish Live'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* MANAGE MATCHES — WITH EDIT MATCH OPTION */}
        {adminTab === 'games' && (
          <div className="space-y-4">
            {events.length === 0 ? (
              <div className="bg-[#0D0D12] border border-[#262118] rounded-2xl p-8 text-center text-zinc-400 text-xs">
                No active matches listed. Post a match to get started.
              </div>
            ) : (
              events.map((ev) => {
                const capacity = getMatchCapacity(ev, allBookings);

                return (
                  <div
                    key={ev.id}
                    className="bg-[#0D0D12] border border-[#262118] hover:border-[#F5A623]/35 rounded-2xl p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 transition-all duration-300"
                  >
                    <div className="flex items-start gap-4 flex-1 w-full">
                      <img
                        src={ev.image_url}
                        alt={ev.title}
                        className="w-20 h-20 rounded-2xl object-cover border border-[#2A2419] shrink-0"
                      />
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-extrabold text-white text-base">{ev.title}</h4>
                          <span className="text-xs font-extrabold text-[#F5A623] tabular-nums">
                            · {ev.price} ETB
                          </span>
                          <span className="text-xs text-zinc-400">· {ev.event_type}</span>
                        </div>
                        <p className="text-xs text-zinc-400">
                          📅 {ev.date} • {ev.time} • 📍 {ev.location}
                        </p>
                        <div className="max-w-md pt-1">
                          <SpotTracker capacity={capacity} />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 self-end lg:self-center">
                      <div className="flex items-center gap-1.5 bg-[#14141B] border border-[#2A2419] rounded-xl px-2.5 py-1.5">
                        <span className="text-[10px] font-bold uppercase text-zinc-400 mr-1">
                          Limit:
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateMatchLimit(ev.id, Math.max(1, ev.total_spots - 1))
                          }
                          className="w-6 h-6 rounded-lg bg-[#1D1B16] hover:bg-[#2B251B] text-white font-bold text-xs cursor-pointer transition"
                        >
                          −
                        </button>
                        <span className="text-xs font-mono font-bold text-white px-1.5 tabular-nums">
                          {ev.total_spots}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateMatchLimit(ev.id, ev.total_spots + 1)}
                          className="w-6 h-6 rounded-lg bg-[#1D1B16] hover:bg-[#2B251B] text-white font-bold text-xs cursor-pointer transition"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => openEditModal(ev)}
                        className="px-3.5 py-2 bg-[#14141B] hover:border-[#F5A623] text-[#F5A623] text-xs font-extrabold rounded-xl border border-[#F5A623]/40 cursor-pointer transition whitespace-nowrap"
                      >
                        ✏️ Edit Game
                      </button>

                      <button
                        type="button"
                        onClick={() => onRequestDeleteMatch(ev)}
                        className="px-3.5 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 text-xs font-bold rounded-xl border border-red-500/30 cursor-pointer transition whitespace-nowrap"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* PAYMENT METHODS MANAGEMENT TAB */}
        {adminTab === 'payments' && (
          <div className="space-y-6">
            <div className="bg-[#0D0D12] border border-[#262118] rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#221E15] pb-5">
                <div>
                  <h3 className="text-xl font-extrabold text-white">
                    Payment Methods &amp; Accounts
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Edit account numbers, account holder names, or add new payment methods shown to
                    players at checkout.
                  </p>
                </div>
                <span className="px-3.5 py-1.5 rounded-xl bg-[#F5A623]/15 border border-[#F5A623]/30 text-[#F5A623] text-xs font-extrabold tabular-nums shrink-0">
                  {paymentMethods.filter((m) => m.enabled).length} Active Method
                  {paymentMethods.filter((m) => m.enabled).length === 1 ? '' : 's'}
                </span>
              </div>

              {paymentsError && (
                <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-bold">
                  ⚠️ {paymentsError}
                </div>
              )}

              {paymentsSuccess && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
                  {paymentsSuccess}
                </div>
              )}

              {/* Existing Configured Payment Methods */}
              <div className="space-y-3.5">
                {paymentMethods.map((method) => {
                  const isEditingThis = editingMethodId === method.id && editMethodDraft;
                  return (
                    <div
                      key={method.id}
                      className={`p-5 rounded-2xl border transition ${
                        method.enabled
                          ? 'bg-[#14141B] border-[#2A2419]'
                          : 'bg-[#0A0A0E] border-[#1F1B14] opacity-75'
                      }`}
                    >
                      {isEditingThis && editMethodDraft ? (
                        <form onSubmit={handleSavePaymentMethodEdit} className="space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                            <div className="sm:col-span-12">
                              <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                                Custom Icon (Paste Emoji, Copied Image, SVG, or Image URL)
                              </label>
                              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-2.5 rounded-xl bg-[#0D0D12] border border-[#2A2419]">
                                <div className="w-11 h-11 rounded-xl bg-[#14141B] border border-[#2A2419] flex items-center justify-center overflow-hidden shrink-0">
                                  <PaymentIcon
                                    icon={editMethodDraft.icon}
                                    name={editMethodDraft.name}
                                    imgClassName="w-full h-full object-contain p-1"
                                    textClassName="text-xl leading-none"
                                  />
                                </div>
                                <input
                                  type="text"
                                  value={
                                    editMethodDraft.icon.startsWith('data:')
                                      ? ''
                                      : editMethodDraft.icon
                                  }
                                  onFocus={(e) => e.currentTarget.select()}
                                  onPaste={(e) =>
                                    handlePaymentIconPaste(e, (val) =>
                                      setEditMethodDraft((prev) =>
                                        prev ? { ...prev, icon: val } : prev
                                      )
                                    )
                                  }
                                  onChange={(e) =>
                                    setEditMethodDraft({ ...editMethodDraft, icon: e.target.value })
                                  }
                                  placeholder={
                                    editMethodDraft.icon.startsWith('data:')
                                      ? 'Custom image icon active — paste new icon or URL to replace'
                                      : 'Paste emoji, image, SVG, or URL'
                                  }
                                  className="flex-1 px-3 py-2 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                                />
                                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                                  {['📱', '🏦', '💳', '💸', '💰', '⚡'].map((preset) => (
                                    <button
                                      key={preset}
                                      type="button"
                                      onClick={() =>
                                        setEditMethodDraft({ ...editMethodDraft, icon: preset })
                                      }
                                      className={`w-8 h-8 rounded-lg border text-sm flex items-center justify-center cursor-pointer transition ${
                                        editMethodDraft.icon === preset
                                          ? 'bg-[#F5A623]/20 border-[#F5A623]'
                                          : 'bg-[#14141B] border-[#2A2419] hover:border-[#F5A623]/50'
                                      }`}
                                      title={`Use ${preset}`}
                                    >
                                      {preset}
                                    </button>
                                  ))}
                                  <label className="px-3 py-2 rounded-xl bg-[#14141B] hover:border-[#F5A623] text-[#F5A623] border border-[#F5A623]/40 text-xs font-extrabold cursor-pointer transition whitespace-nowrap">
                                    {isUploadingPaymentIcon ? '...' : '📷 Upload'}
                                    <input
                                      type="file"
                                      accept="image/*"
                                      disabled={isUploadingPaymentIcon}
                                      onChange={(e) =>
                                        handlePaymentIconUpload(e, (val) =>
                                          setEditMethodDraft((prev) =>
                                            prev ? { ...prev, icon: val } : prev
                                          )
                                        )
                                      }
                                      className="sr-only"
                                    />
                                  </label>
                                </div>
                              </div>
                            </div>
                            <div className="sm:col-span-6">
                              <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                                Payment Method Name *
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={60}
                                value={editMethodDraft.name}
                                onChange={(e) =>
                                  setEditMethodDraft({ ...editMethodDraft, name: e.target.value })
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0D12] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                              />
                            </div>
                            <div className="sm:col-span-6">
                              <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                                Account Number / Phone *
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={60}
                                value={editMethodDraft.accountNumber}
                                onChange={(e) =>
                                  setEditMethodDraft({
                                    ...editMethodDraft,
                                    accountNumber: e.target.value,
                                  })
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0D12] border border-[#2A2419] text-white text-xs font-mono focus:border-[#F5A623] focus:outline-none"
                              />
                            </div>
                            <div className="sm:col-span-6">
                              <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                                Account Holder Name *
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={80}
                                value={editMethodDraft.receiver}
                                onChange={(e) =>
                                  setEditMethodDraft({
                                    ...editMethodDraft,
                                    receiver: e.target.value,
                                  })
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0D12] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                              />
                            </div>
                            <div className="sm:col-span-6">
                              <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                                Transfer Note (Optional)
                              </label>
                              <input
                                type="text"
                                maxLength={240}
                                value={editMethodDraft.note}
                                onChange={(e) =>
                                  setEditMethodDraft({ ...editMethodDraft, note: e.target.value })
                                }
                                placeholder="Instructions shown to player"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0D12] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#221E15]">
                            <label className="inline-flex items-center gap-2 text-xs font-bold text-zinc-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editMethodDraft.enabled}
                                onChange={(e) =>
                                  setEditMethodDraft({
                                    ...editMethodDraft,
                                    enabled: e.target.checked,
                                  })
                                }
                                className="accent-[#F5A623]"
                              />
                              <span>Visible to players at checkout</span>
                            </label>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMethodId(null);
                                  setEditMethodDraft(null);
                                }}
                                className="px-4 py-2 rounded-xl bg-[#0D0D12] text-zinc-300 border border-[#2A2419] text-xs font-bold cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={isSavingPayments || isUploadingPaymentIcon}
                                className="px-5 py-2 rounded-xl bg-[#F5A623] hover:bg-[#FFB830] text-black text-xs font-extrabold cursor-pointer disabled:opacity-60"
                              >
                                {isSavingPayments ? 'Saving...' : 'Save Method'}
                              </button>
                            </div>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="w-9 h-9 rounded-xl bg-[#08080C] border border-[#2A2419] flex items-center justify-center overflow-hidden shrink-0">
                                <PaymentIcon
                                  icon={method.icon}
                                  name={method.name}
                                  imgClassName="w-full h-full object-contain p-1"
                                  textClassName="text-lg leading-none"
                                />
                              </span>
                              <h4 className="font-extrabold text-white text-base">{method.name}</h4>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                                  method.enabled
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                    : 'bg-zinc-700/40 text-zinc-400 border border-zinc-600/40'
                                }`}
                              >
                                {method.enabled ? 'Active' : 'Hidden'}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-300 font-mono">
                              Account:{' '}
                              <strong className="text-[#F5A623]">{method.accountNumber}</strong>
                            </p>
                            <p className="text-xs text-zinc-400">
                              Account Holder:{' '}
                              <strong className="text-zinc-200">{method.receiver}</strong>
                              {method.note ? ` · ${method.note}` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            <button
                              type="button"
                              disabled={isSavingPayments}
                              onClick={() => handleTogglePaymentMethodEnabled(method.id)}
                              className="px-3 py-2 rounded-xl bg-[#0D0D12] hover:border-[#F5A623]/50 text-zinc-300 border border-[#2A2419] text-xs font-bold cursor-pointer transition whitespace-nowrap"
                            >
                              {method.enabled ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              type="button"
                              disabled={isSavingPayments}
                              onClick={() => handleStartEditPaymentMethod(method)}
                              className="px-3.5 py-2 rounded-xl bg-[#0D0D12] hover:border-[#F5A623] text-[#F5A623] border border-[#F5A623]/40 text-xs font-extrabold cursor-pointer transition whitespace-nowrap"
                            >
                              ✏️ Edit
                            </button>
                            {paymentMethods.length > 1 && (
                              <button
                                type="button"
                                disabled={isSavingPayments}
                                onClick={() => handleDeletePaymentMethod(method.id)}
                                className="px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 text-xs font-bold cursor-pointer transition whitespace-nowrap"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add New Payment Method Form */}
              <form
                onSubmit={handleAddNewPaymentMethod}
                className="p-5 rounded-2xl bg-[#08080C] border border-[#262118] space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-extrabold text-white">
                    + Add New Payment Method
                  </h4>
                  <span className="text-[11px] text-zinc-400">
                    e.g. Dashen Bank, Abyssinia, Awash, M-Pesa
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-12">
                    <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                      Custom Icon (Paste Emoji, Copied Image, SVG, or Image URL)
                    </label>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-2.5 rounded-xl bg-[#14141B] border border-[#2A2419]">
                      <div className="w-11 h-11 rounded-xl bg-[#0D0D12] border border-[#2A2419] flex items-center justify-center overflow-hidden shrink-0">
                        <PaymentIcon
                          icon={newMethodIcon}
                          name={newMethodName || 'New Payment Method'}
                          imgClassName="w-full h-full object-contain p-1"
                          textClassName="text-xl leading-none"
                        />
                      </div>
                      <input
                        type="text"
                        value={newMethodIcon.startsWith('data:') ? '' : newMethodIcon}
                        onFocus={(e) => e.currentTarget.select()}
                        onPaste={(e) =>
                          handlePaymentIconPaste(e, (val) => setNewMethodIcon(val))
                        }
                        onChange={(e) => setNewMethodIcon(e.target.value)}
                        placeholder={
                          newMethodIcon.startsWith('data:')
                            ? 'Custom image icon active — paste new icon or URL to replace'
                            : 'Paste emoji, image, SVG, or URL'
                        }
                        className="flex-1 px-3 py-2 rounded-xl bg-[#0D0D12] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                      />
                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        {['📱', '🏦', '💳', '💸', '💰', '⚡'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setNewMethodIcon(preset)}
                            className={`w-8 h-8 rounded-lg border text-sm flex items-center justify-center cursor-pointer transition ${
                              newMethodIcon === preset
                                ? 'bg-[#F5A623]/20 border-[#F5A623]'
                                : 'bg-[#0D0D12] border-[#2A2419] hover:border-[#F5A623]/50'
                            }`}
                            title={`Use ${preset}`}
                          >
                            {preset}
                          </button>
                        ))}
                        <label className="px-3 py-2 rounded-xl bg-[#0D0D12] hover:border-[#F5A623] text-[#F5A623] border border-[#F5A623]/40 text-xs font-extrabold cursor-pointer transition whitespace-nowrap">
                          {isUploadingPaymentIcon ? '...' : '📷 Upload'}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={isUploadingPaymentIcon}
                            onChange={(e) =>
                              handlePaymentIconUpload(e, (val) => setNewMethodIcon(val))
                            }
                            className="sr-only"
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                  <div className="sm:col-span-6">
                    <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                      Method Name *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={newMethodName}
                      onChange={(e) => setNewMethodName(e.target.value)}
                      placeholder="e.g. Bank of Abyssinia / M-Pesa"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                      Account Number / Phone *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={newMethodAccount}
                      onChange={(e) => setNewMethodAccount(e.target.value)}
                      placeholder="e.g. 123456789 or 0911..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs font-mono focus:border-[#F5A623] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                      Account Holder Name *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={newMethodReceiver}
                      onChange={(e) => setNewMethodReceiver(e.target.value)}
                      placeholder="Full name on account"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                      Instructions / Note
                    </label>
                    <input
                      type="text"
                      maxLength={240}
                      value={newMethodNote}
                      onChange={(e) => setNewMethodNote(e.target.value)}
                      placeholder="Optional note for players"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSavingPayments || isUploadingPaymentIcon}
                    className="px-6 py-3 rounded-xl bg-[#F5A623] hover:bg-[#FFB830] text-black font-extrabold text-xs uppercase cursor-pointer transition disabled:opacity-60"
                  >
                    {isSavingPayments ? 'Saving...' : '+ Add Payment Method'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* TELEGRAM BOT SETUP TAB */}
        {adminTab === 'telegram' && (
          <div className="space-y-6">
            <div className="bg-[#0D0D12] border border-[#262118] rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#221E15] pb-5">
                <div>
                  <h3 className="text-xl font-extrabold text-white flex items-center gap-2">
                    <span>✈️</span>
                    <span>Client Telegram Account Verification</span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Players verify with their Telegram account before browsing matches and claiming
                    spots.
                  </p>
                </div>
                {telegramBotConfig?.enabled ? (
                  <span className="px-3.5 py-1.5 rounded-xl bg-[#F5A623]/20 border border-[#F5A623]/40 text-[#F5A623] text-xs font-extrabold shrink-0">
                    ✓ Connected: @{telegramBotConfig.botUsername}
                  </span>
                ) : (
                  <span className="px-3.5 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-extrabold shrink-0">
                    Bot Not Connected Yet
                  </span>
                )}
              </div>

              {botSetupError && (
                <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-bold">
                  ⚠️ {botSetupError}
                </div>
              )}

              {botSetupSuccess && (
                <div className="p-3.5 rounded-2xl bg-[#F5A623]/15 border border-[#F5A623]/40 text-[#FFB830] text-xs font-bold">
                  {botSetupSuccess}
                </div>
              )}

              <form onSubmit={handleSaveManualBot} className="space-y-4">
                <div>
                  <label className="text-xs font-bold uppercase text-zinc-300 block mb-1.5">
                    Configure @BotUsername &amp; Numeric Bot ID
                  </label>
                  <p className="text-xs text-zinc-400 mb-3">
                    Enter your Telegram bot username and numeric Bot ID so players can verify their
                    Telegram account before browsing and booking.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={manualBotUsername}
                      onChange={(e) => {
                        setManualBotUsername(e.target.value);
                        setBotSetupError(null);
                      }}
                      placeholder="Bot Username (e.g. AddisMeetUpBot)"
                      className="px-4 py-3 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#2AABEE] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={manualBotId}
                      onChange={(e) => {
                        setManualBotId(e.target.value);
                        setBotSetupError(null);
                      }}
                      placeholder="Numeric Bot ID (e.g. 7123456789)"
                      className="px-4 py-3 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs font-mono focus:border-[#2AABEE] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isConnectingBot}
                      className="px-6 py-3 rounded-xl bg-[#F5A623] hover:bg-[#FFB830] text-black font-extrabold text-xs uppercase cursor-pointer transition disabled:opacity-50"
                    >
                      {isConnectingBot ? 'Saving...' : 'Save Bot Info'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* EDIT MATCH MODAL */}
      {editingMatch && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-backdrop-in">
          <div className="bg-[#0D0D12] border border-[#262118] w-full max-w-2xl rounded-3xl p-6 sm:p-8 space-y-5 max-h-[92vh] overflow-y-auto shadow-2xl animate-modal-in">
            <div className="flex items-start justify-between border-b border-[#221E15] pb-4">
              <div>
                <h3 className="text-xl font-extrabold text-white">Edit Match Details</h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Updates sync immediately to all live match cards.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMatch(null)}
                className="w-8 h-8 rounded-full bg-[#14141B] text-zinc-300 hover:text-white font-bold text-sm flex items-center justify-center cursor-pointer border border-[#2A2419]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Edit Cover Image */}
              <div className="md:col-span-2 space-y-3">
                <label className="text-xs font-bold uppercase text-zinc-400 block">
                  Match Cover Photo
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                  <div className="sm:col-span-5 relative h-36 rounded-2xl overflow-hidden border border-[#2A2419] bg-[#050507]">
                    <img
                      src={editActiveCoverImage}
                      alt={editTitle || 'Match Cover'}
                      className="w-full h-full object-cover"
                    />
                    {editUploadedImagePreview && (
                      <button
                        type="button"
                        onClick={() => setEditUploadedImagePreview(null)}
                        className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-red-600/90 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Reset ✕
                      </button>
                    )}
                  </div>
                  <div className="sm:col-span-7 flex flex-col justify-between gap-2.5">
                    <label className="border-2 border-dashed border-[#2A2419] hover:border-[#F5A623] rounded-2xl p-3 flex flex-col items-center justify-center cursor-pointer transition bg-[#08080C] text-center">
                      <span className="text-xs font-extrabold text-white">
                        📷 Replace Pitch Photo from Device
                      </span>
                      <span className="text-[10px] text-zinc-400 mt-0.5">JPG, PNG, or WebP</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => onFileUpload(e, setEditUploadedImagePreview)}
                        className="sr-only"
                      />
                    </label>
                    <input
                      type="url"
                      value={editUploadedImagePreview ? '' : editCustomImageUrl}
                      onChange={(e) => {
                        setEditUploadedImagePreview(null);
                        setEditCustomImageUrl(e.target.value);
                      }}
                      placeholder="Or paste custom image URL (https://...)"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Match Title *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Sport / Format
                </label>
                <select
                  value={editEventType}
                  onChange={(e) => setEditEventType(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                >
                  {SPORT_FORMAT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                  <option value="__custom__">+ Custom Sport...</option>
                </select>
                {editEventType === '__custom__' && (
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={editCustomSport}
                    onChange={(e) => setEditCustomSport(e.target.value)}
                    placeholder="Enter sport name (e.g. Futsal, Yoga)"
                    className="mt-2 w-full px-3.5 py-2 rounded-xl bg-[#14141B] border border-[#F5A623]/60 text-white text-xs focus:border-[#F5A623] focus:outline-none"
                  />
                )}
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Price per Player (ETB) *
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  required
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none tabular-nums"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Date *
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Time *
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Booking Limit (Max Players) *
                </label>
                <input
                  type="number"
                  min={Math.max(
                    1,
                    (editingMatch.verified_spots || 0) + (editingMatch.pending_spots || 0)
                  )}
                  max={200}
                  required
                  value={editTotalSpots}
                  onChange={(e) => setEditTotalSpots(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none tabular-nums"
                />
                <span className="text-[10px] text-zinc-500 mt-1 block tabular-nums">
                  Active verified/pending spots:{' '}
                  {(editingMatch.verified_spots || 0) + (editingMatch.pending_spots || 0)}
                </span>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Pitch Location *
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Amenities (Comma Separated)
                </label>
                <input
                  type="text"
                  value={editAmenitiesText}
                  onChange={(e) => setEditAmenitiesText(e.target.value)}
                  placeholder="Artificial Turf, Bibs Provided, Water"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-xs font-bold uppercase text-zinc-400 block mb-1">
                  Rules / Info
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#14141B] border border-[#2A2419] text-white text-xs focus:border-[#F5A623] focus:outline-none"
                />
              </div>

              {editError && (
                <div className="md:col-span-2 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-bold">
                  ⚠️ {editError}
                </div>
              )}

              <div className="md:col-span-2 flex justify-end gap-3 pt-2 border-t border-[#221E15]">
                <button
                  type="button"
                  onClick={() => setEditingMatch(null)}
                  className="px-5 py-2.5 rounded-xl bg-[#14141B] hover:border-[#F5A623]/50 text-zinc-300 border border-[#2A2419] text-xs font-bold cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-6 py-2.5 rounded-xl bg-[#F5A623] hover:bg-[#FFB830] text-black font-extrabold text-xs uppercase cursor-pointer transition disabled:opacity-60"
                >
                  {isSavingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};
