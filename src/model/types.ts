export type Units = 'F' | 'C';
export type Style = 'light' | 'normal' | 'heavy';
export type Cut = 'w' | 'm'; // which rack the clothes come from: women's/girls' or men's/boys'
export type BagType = 'backpack' | 'carryon' | 'medium' | 'large';
export type Mode = 'plane' | 'car' | 'train';
export type Where = 'bag' | 'day' | 'worn';
export type Group = 'Tops' | 'Bottoms' | 'Dress, swim' | 'Underwear' | 'Coat, shoes' | 'Bathroom' | 'Day bag' | 'Extras';
export type Activity = 'beach' | 'swim' | 'boat' | 'hike' | 'city' | 'dinner' | 'museum' | 'run' | 'work' | 'snow' | 'camp' | 'event';
export type ReminderAt = 'evening' | 'morning' | '3h' | 'none';

export type PersonBag = { opens?: Opens; type: BagType; liters: number };
export type Person = {
  id: string; name: string; age: number; ageOn: string; cut: Cut; color: string;
  top: string; bottom: string; shoe: string; guessed: boolean;
  style: Style; knit?: 'thin' | 'thick'; bag: PersonBag; always?: boolean; // answered the first-trip question
  pins?: Record<string, 'always' | 'never'>; // what they told us outright
  forget?: Record<string, number>; // ignore what we learned about a thing before this moment
  shareWith?: string; gone?: boolean;
};
export type Place = { name: string; country?: string; cc?: string; admin?: string; lat?: number; lon?: number; tz?: string; elev?: number; pop?: number };
/** Temperatures are always kept in Celsius. */
export type Usual = { hi: number; lo: number; rain: number; snow: number; wind: number; years: number; from: 'history' | 'you' };
export type DayWx = { date: string; hi: number; lo: number; rain: number; code: number; wind: number };
export type Stop = {
  id: string; place: Place; nights: number; activities: Activity[];
  usual?: Usual; usualFor?: string; forecast?: { at: number; days: DayWx[]; for: string };
};
export type Reason = { art: string; color?: string; text: string };
export type Item = {
  id: string; pid: string; // pid 'all' = one for everyone
  kind: string; name?: string; custom?: { size: 'small' | 'medium' | 'large'; group: Group };
  qty: number; base: number; rec: number; // base: what we last suggested. rec: before learning
  where: Where; bagId?: string; packed: boolean; important?: boolean; last?: boolean;
  knit?: 'thin' | 'thick'; reasons: Reason[]; unworn?: number; removed?: boolean;
};
export type Opens = 'half' | 'top';
export type Bag = { id: string; opens?: Opens; type: BagType; liters: number; people: string[] };
export type Patch = { id: string; from: Partial<Item>; to: Partial<Item> };
export type Fix = {
  id: string; bagId: string; art: string; color?: string; title: string; done: string; detail?: string;
  patches: Patch[]; bag?: { from: Partial<Bag>; to: Partial<Bag> }; laundry?: boolean;
};
export type Trip = {
  id: string; name?: string; status: 'draft' | 'active' | 'done'; people: string[]; bags: Bag[];
  start?: string; end?: string; leaveTime: string; backTime: string; mode: Mode; overnight: boolean;
  stops: Stop[]; styles: Record<string, Style>; laundry: boolean; shopping: number;
  reminder: ReminderAt; reminderSaved?: string; items: Item[]; fixes: Fix[];
  listed?: string; // fingerprint of the plan the lists were made from
  copied?: boolean; // started from a list someone sent, so we don't second-guess it
  homeward?: boolean;
  nightsSet?: boolean; // someone picked the nights by hand, so we stop sharing them out
  closed?: Record<string, { share: number; how: 'room' | 'just' | 'no' }>; // how each bag closed, by bag id
  dropped?: { pid: string; key: string; rec: number }[]; // left out because of past trips
  missed?: { pid: string; key: string; name?: string }[]; // wished for, but left at home
  reviewed: string[]; made: number; finished?: number;
};
export type State = {
  v: 1; people: Person[]; trips: Trip[]; home?: Place; units: Units;
  installTip?: boolean; savedCopyAt?: number;
};
