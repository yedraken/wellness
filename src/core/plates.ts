/** The plates and bars you can find in a gym bag. How each one is drawn is in ui/Plate.tsx. */
export type Tier = 'common' | 'rare' | 'epic' | 'legendary';
export const TIERS: { id: Tier; name: string; odds: number; colour: string; chalk: number }[] = [
  { id: 'common', name: 'Common', odds: 60, colour: '#AEB7BC', chalk: 15 },
  { id: 'rare', name: 'Rare', odds: 27, colour: '#6C9BF2', chalk: 30 },
  { id: 'epic', name: 'Epic', odds: 10, colour: '#C58BFF', chalk: 60 },
  { id: 'legendary', name: 'Legendary', odds: 3, colour: '#F2B807', chalk: 150 },
];
export const tierOf = (id: Tier) => TIERS.find((t) => t.id === id)!;
export interface Item { id: string; name: string; tier: Tier; bar?: boolean; /** What you see edge-on, on the bar: colours from top to bottom, mirrored below the middle. */ edge: string[] }
const p = (tier: Tier, id: string, name: string, edge: string): Item => ({ id, name, tier, edge: edge.split(' ') });
const b = (tier: Tier, id: string, name: string, edge: string): Item => ({ id, name, tier, bar: true, edge: edge.split(' ') });
export const ITEMS: Item[] = [
  p('common', 'iron', 'Old iron', '#4A5359 #5E686E #4A5359'), p('common', 'mint', 'Mint bumper', '#7FD6B4 #5FBF9A'), p('common', 'coral', 'Coral bumper', '#FF8A73 #E96F58'),
  p('common', 'lilac', 'Lilac bumper', '#B9A3F0 #9C84DB'), p('common', 'sky', 'Sky bumper', '#86C8F2 #64AEDD'), p('common', 'stripes', 'Pit lane', '#F4F6F6 #23282C #F4F6F6 #23282C'),
  p('common', 'dots', 'Polka dot', '#F4F6F6 #C8322B #F4F6F6 #C8322B #F4F6F6'), p('common', 'target', 'Bullseye', '#C8322B #F4F6F6 #C8322B #F4F6F6'), p('common', 'wood', 'Garden log', '#7A5230 #C99A62 #A97843'),
  p('common', 'cork', 'Cork', '#D2A679 #BF9163'), p('common', 'checker', 'Chequers', '#1E8A4C #F4F6F6 #1E8A4C #F4F6F6'), p('common', 'sunny', 'Sunny side up', '#F4F6F6 #F2B807'),
  p('common', 'button', 'Coat button', '#8C5A3C #A8714E'), p('common', 'tennis', 'Fuzzy ball', '#D6E84A #F4F6F6 #D6E84A'),
  p('rare', 'orange', 'Orange slice', '#F08A24 #FFD9A0 #F6A84B'), p('rare', 'melon', 'Watermelon', '#1E8A4C #DDF0C8 #E8464E'), p('rare', 'kiwi', 'Kiwi', '#7A5B33 #8CC63E #F2F7D9'), p('rare', 'donut', 'Iced ring', '#C98A4B #F48FB1 #F48FB1'),
  p('rare', 'pizza', 'Cheat meal', '#C98A4B #F2C14E #C8322B #F2C14E'), p('rare', 'cookie', 'Choc chip', '#C99A62 #6B4226 #C99A62 #6B4226'), p('rare', 'vinyl', 'Long player', '#17191B #2E353A #17191B #C8322B'),
  p('rare', 'chrome', 'Chrome', '#F4F6F6 #8A959C #DDE3E6 #6B767D'), p('rare', 'marble', 'Marble', '#F4F1EC #C9C4BC #F4F1EC'), p('rare', 'saw', 'Sawblade', '#8A959C #C3CBD0 #8A959C'), p('rare', 'wheel', 'Bike wheel', '#23282C #C3CBD0 #23282C'),
  p('rare', 'flower', 'Daisy', '#F4F6F6 #F2B807'), p('rare', 'swirl', 'Lollipop', '#F48FB1 #F4F6F6 #F48FB1 #F4F6F6'),
  p('epic', 'moon', 'Full moon', '#D9DDE0 #A9B3B9 #D9DDE0'), p('epic', 'lava', 'Lava', '#2A1512 #FF6A2B #FFC24B'), p('epic', 'ice', 'Deep freeze', '#E8F8FF #7CC7EC #B8E6FA'), p('epic', 'neon', 'Neon', '#14122B #FF4FD8 #14122B #2BE8F5'),
  p('epic', 'planet', 'Blue planet', '#2F7FD6 #3FA65A #2F7FD6'), p('epic', 'compass', 'Compass', '#B07B2C #F4EEDD #C8322B'), p('epic', 'glass', 'Stained glass', '#C8322B #F2B807 #1F55C4 #1E8A4C'), p('epic', 'peacock', 'Peacock', '#0E5C63 #1FA39A #F2B807'),
  p('legendary', 'gold', 'Solid gold', '#8A5A00 #F2B807 #FFF0B0 #D9970A'), p('legendary', 'galaxy', 'Galaxy', '#140B2E #6A3FC8 #F29BE0 #1B1240'), p('legendary', 'eclipse', 'Eclipse', '#FFF3C4 #F2801C #0D0F10'), p('legendary', 'dragon', 'Dragon scale', '#0B3B2A #35C77B #F2B807'),
  b('common', 'barblack', 'Black bar', '#6B767D #3A4247'), b('common', 'barbrass', 'Brass bar', '#D9B45B #A9822F'), b('rare', 'barcopper', 'Copper bar', '#E09A6B #A85F35'), b('rare', 'barcandy', 'Candy cane', '#F4F6F6 #C8322B'),
  b('epic', 'barneon', 'Glow bar', '#7DF9FF #22B8C9'), b('epic', 'barbamboo', 'Bamboo', '#A9C96A #6F9440'), b('legendary', 'barrainbow', 'Rainbow bar', '#C8322B #F2801C #F2B807 #1E8A4C #1F55C4 #8B4FC8'),
];
export const item = (id: string): Item | undefined => ITEMS.find((x) => x.id === id);
