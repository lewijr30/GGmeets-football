import type { Booking, MatchEvent, PaymentAccountInfo, UserProfile } from '../types.ts';

export const DEFAULT_PAYMENT_METHODS: PaymentAccountInfo[] = [
  {
    id: 'telebirr',
    name: 'Telebirr',
    icon: '📱',
    accountNumber: '0911 234 567',
    receiver: 'Lewi Mastewal',
    note: 'Add your full name in the Telebirr transfer remarks.',
    enabled: true,
  },
  {
    id: 'cbe',
    name: 'CBE / CBE Birr',
    icon: '🏦',
    accountNumber: '1000 1234 56789',
    receiver: 'Lewi Mastewal',
    note: 'Commercial Bank of Ethiopia (CBE Birr / Mobile Banking)',
    enabled: true,
  },
];

export const SPORT_FORMAT_OPTIONS: string[] = [
  '5-a-side',
  '7-a-side',
  'Full Field',
  'Volleyball',
  'Basketball',
  'Padel / Tennis',
  'Badminton',
  'Table Tennis',
  'Running',
];

export const DEFAULT_GAMES: MatchEvent[] = [];

export const DEFAULT_BOOKINGS: Booking[] = [];

export const DEFAULT_PROFILE: UserProfile = {
  name: '',
  phone: '',
  neighborhood: 'Addis Ababa',
  avatar: 'https://images.unsplash.com/photo-1518091043644-c1d4457512c6?w=200',
  rating: 5.0,
};
