export const COLOR_OPTIONS = [
  '#F97316', '#3B82F6', '#EC4899', '#8B5CF6',
  '#10B981', '#EF4444', '#F59E0B', '#6366F1',
  '#14B8A6', '#E11D48', '#84CC16', '#06B6D4',
  '#A855F7', '#F43F5E', '#0EA5E9', '#22C55E',
  '#FB923C', '#818CF8', '#2DD4BF', '#E879F9',
  '#78716C', '#FACC15', '#4ADE80', '#38BDF8',
];

export const ICON_OPTIONS = [
  { key: 'restaurant', label: 'Food' },
  { key: 'fast-food', label: 'Fast food' },
  { key: 'pizza', label: 'Pizza' },
  { key: 'cafe', label: 'Cafe' },
  { key: 'beer', label: 'Drinks' },
  { key: 'car', label: 'Transport' },
  { key: 'bus', label: 'Bus' },
  { key: 'bicycle', label: 'Bike' },
  { key: 'airplane', label: 'Travel' },
  { key: 'cart', label: 'Shopping' },
  { key: 'bag-handle', label: 'Bags' },
  { key: 'shirt-outline', label: 'Clothes' },
  { key: 'receipt', label: 'Bills' },
  { key: 'flash', label: 'Utilities' },
  { key: 'wifi', label: 'Internet' },
  { key: 'call', label: 'Phone' },
  { key: 'game-controller', label: 'Fun' },
  { key: 'film', label: 'Movies' },
  { key: 'musical-notes', label: 'Music' },
  { key: 'medkit', label: 'Health' },
  { key: 'fitness', label: 'Fitness' },
  { key: 'home', label: 'Home' },
  { key: 'bed', label: 'Rent' },
  { key: 'school', label: 'Education' },
  { key: 'book', label: 'Books' },
  { key: 'gift', label: 'Gifts' },
  { key: 'heart', label: 'Personal' },
  { key: 'paw', label: 'Pets' },
  { key: 'cut', label: 'Salon' },
  { key: 'build', label: 'Repairs' },
  { key: 'card', label: 'Card pay' },
  { key: 'cash', label: 'Cash' },
  { key: 'ellipsis-horizontal', label: 'Other' },
];

export const ICON_MAP = Object.fromEntries(
  ICON_OPTIONS.map((o) => [o.key, o.key])
);
