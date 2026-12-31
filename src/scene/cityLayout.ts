import { LocationDefinition, SecretHeartDef } from '../types/city';

export const ISLAND_RADIUS = 17.5;
export const PLAZA_RADIUS = 4.65;
export const RING_ROAD_INNER = 4.95;
export const RING_ROAD_OUTER = 7.05;
export const RING_ROAD_CENTER = (RING_ROAD_INNER + RING_ROAD_OUTER) / 2;

export const INTERACTIVE_LOCATIONS: LocationDefinition[] = [
  {
    id: 'clock-tower',
    name: 'The Clock Tower',
    subtitle: 'Heart of the Square',
    message: 'Every second is another opportunity to begin again.',
    position: [0, 0.08, 0],
    markerHeight: 11.4,
    cameraPos: [9.5, 8.2, 11.5],
    cameraTarget: [0, 4.2, 0],
    accent: '#ffd166',
  },
  {
    id: 'memory-cafe',
    name: 'The Memory Cafe',
    subtitle: 'Corner Bistro & Terrace',
    message: 'May the coming year bring you countless beautiful memories.',
    position: [-5.6, 0, 8.6],
    markerHeight: 4.5,
    cameraPos: [-12.2, 6.2, 16.5],
    cameraTarget: [-5.6, 1.4, 8.6],
    accent: '#f59bb8',
  },
  {
    id: 'bakery',
    name: "Vaishnavee's Bakery",
    subtitle: 'Sweetest Corner in Town',
    message:
      'Baked with love just for Vaishnavee — may every day of 2027 be as warm, sweet, and joyful as your smile.',
    position: [3.1, 0, 11.4],
    markerHeight: 5.5,
    cameraPos: [7.8, 5.4, 19.2],
    cameraTarget: [3.1, 1.8, 11.4],
    accent: '#ffcf6e',
  },
  {
    id: 'dream-tower',
    name: 'The Dream Tower',
    subtitle: 'Skyline Spire',
    message: 'Never stop dreaming. Your next chapter could be your best one.',
    position: [-7.6, 0, -7.2],
    markerHeight: 13.8,
    cameraPos: [-15.8, 12.2, 4.2],
    cameraTarget: [-7.6, 5.4, -7.2],
    accent: '#56e0f5',
  },
  {
    id: 'happiness-park',
    name: 'The Happiness Park',
    subtitle: 'Evergreen Garden',
    message: 'May your days be filled with laughter, peace and happiness.',
    position: [7.6, 0, 7.2],
    markerHeight: 6.2,
    cameraPos: [16.5, 7.4, 15.8],
    cameraTarget: [7.6, 1.8, 7.2],
    accent: '#7ce0b5',
  },
  {
    id: 'wish-station',
    name: 'The Wish Station',
    subtitle: 'Lantern Observatory',
    message: 'Send a wish into the midnight sky and watch it glow among the stars.',
    position: [7.6, 0, -7.6],
    markerHeight: 6.8,
    cameraPos: [16.2, 8.6, 1.8],
    cameraTarget: [7.6, 2.2, -7.6],
    accent: '#ffe08a',
  },
  {
    id: 'ferris-wheel',
    name: 'Starlight Ferris Wheel',
    subtitle: 'Harbor Boardwalk Pier',
    message: "You're my favorite view — from the boardwalk and all the way at the top.",
    position: [14.4, 0, 11.8],
    markerHeight: 11.8,
    cameraPos: [25.2, 10.6, 21.6],
    cameraTarget: [14.4, 5.2, 11.8],
    accent: '#f59bb8',
  },
];

export const SECRET_HEARTS: SecretHeartDef[] = [
  {
    id: 'heart-plaza',
    position: [1.9, 0.72, 2.25],
    hint: 'Near the Clock Tower square',
    note: 'Every hour spent with you feels like the best one.',
  },
  {
    id: 'heart-bakery',
    position: [4.85, 0.75, 10.55],
    hint: 'By the bakery garden',
    note: 'Life is simply sweeter with you in it.',
  },
  {
    id: 'heart-cafe',
    position: [-7.05, 0.85, 9.75],
    hint: 'On The Memory Cafe patio',
    note: 'I still smile remembering our favorite little talks.',
  },
  {
    id: 'heart-park',
    position: [8.5, 0.75, 8.85],
    hint: 'By the pond bridge in Happiness Park',
    note: 'Your laugh is my favorite sound in the entire world.',
  },
  {
    id: 'heart-wish',
    position: [9.15, 1.15, -6.4],
    hint: 'On The Wish Station terrace',
    note: 'Every wish I make somehow leads right back to you.',
  },
];

export interface BuildingSpec {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rotY: number;
  kind: 'house' | 'shop' | 'skyscraper';
  texIndex: number;
  roofColor: string;
  hasSpire?: boolean;
  crownColor?: string;
}

export const CITY_BUILDINGS: BuildingSpec[] = [
  // Background modern skyscrapers (north / northwest / northeast arc for iconic skyline)
  { id: 'sky-1', x: -2.9, z: -12.8, w: 2.6, d: 2.4, h: 11.2, rotY: 0.08, kind: 'skyscraper', texIndex: 0, roofColor: '#16254a', hasSpire: true, crownColor: '#56e0f5' },
  { id: 'sky-2', x: 2.8, z: -13.0, w: 2.4, d: 2.4, h: 9.8, rotY: -0.05, kind: 'skyscraper', texIndex: 1, roofColor: '#231e4d', hasSpire: true, crownColor: '#f59bb8' },
  { id: 'sky-3', x: -11.9, z: -4.2, w: 2.6, d: 2.3, h: 8.8, rotY: 0.25, kind: 'skyscraper', texIndex: 2, roofColor: '#122949', hasSpire: true, crownColor: '#ffd166' },
  { id: 'sky-4', x: -12.4, z: -9.6, w: 2.5, d: 2.2, h: 7.4, rotY: 0.48, kind: 'skyscraper', texIndex: 0, roofColor: '#18244a', crownColor: '#56e0f5' },
  { id: 'sky-5', x: 12.2, z: -4.2, w: 2.4, d: 2.3, h: 8.4, rotY: -0.2, kind: 'skyscraper', texIndex: 2, roofColor: '#142648', hasSpire: true, crownColor: '#66b3ff' },
  { id: 'sky-6', x: 12.2, z: -9.4, w: 2.2, d: 2.2, h: 6.9, rotY: -0.45, kind: 'skyscraper', texIndex: 1, roofColor: '#2a1f4a', crownColor: '#f59bb8' },
  { id: 'sky-7', x: -7.8, z: -13.0, w: 2.2, d: 2.0, h: 7.8, rotY: 0.14, kind: 'skyscraper', texIndex: 2, roofColor: '#17254d', crownColor: '#ffd166' },
  { id: 'sky-8', x: 7.6, z: -13.1, w: 2.1, d: 2.1, h: 7.2, rotY: -0.18, kind: 'skyscraper', texIndex: 0, roofColor: '#14284c', crownColor: '#56e0f5' },

  // Mid-ground residential townhouses & shops (south / west / east cozy neighborhoods)
  // Southwest neighborhood (beside Memory Cafe)
  { id: 'res-1', x: -10.8, z: 5.4, w: 2.2, d: 2.1, h: 3.1, rotY: 0.05, kind: 'house', texIndex: 0, roofColor: '#4c2c4f' },
  { id: 'res-2', x: -10.6, z: 9.2, w: 2.4, d: 2.0, h: 3.9, rotY: 0.18, kind: 'shop', texIndex: 1, roofColor: '#372b59' },
  { id: 'res-3', x: -13.2, z: 2.6, w: 2.0, d: 2.2, h: 2.8, rotY: 0.0, kind: 'house', texIndex: 2, roofColor: '#2a3d5f' },
  { id: 'res-4', x: -2.8, z: 12.1, w: 2.4, d: 1.9, h: 2.9, rotY: 0.04, kind: 'shop', texIndex: 3, roofColor: '#5a324d' },
  { id: 'res-5', x: -7.5, z: 12.6, w: 2.1, d: 1.9, h: 2.5, rotY: -0.06, kind: 'house', texIndex: 0, roofColor: '#3e2d52' },

  // Southeast neighborhood (around Happiness Park & Vaishnavee's Bakery)
  { id: 'res-7', x: 12.6, z: 2.8, w: 2.2, d: 2.0, h: 3.4, rotY: -0.08, kind: 'house', texIndex: 1, roofColor: '#52304b' },
  { id: 'res-8', x: 13.0, z: 7.2, w: 2.0, d: 2.3, h: 2.7, rotY: -0.15, kind: 'house', texIndex: 3, roofColor: '#382a54' },
  { id: 'res-9', x: 10.6, z: 10.6, w: 2.0, d: 1.9, h: 2.3, rotY: -0.4, kind: 'house', texIndex: 0, roofColor: '#412e58' },

  // West & East inner ring cottages
  { id: 'res-10', x: -10.8, z: -1.4, w: 2.0, d: 1.9, h: 3.6, rotY: 0.06, kind: 'shop', texIndex: 3, roofColor: '#4a2e4c' },
  { id: 'res-11', x: 10.4, z: -1.6, w: 2.1, d: 1.9, h: 3.2, rotY: -0.05, kind: 'shop', texIndex: 0, roofColor: '#2e385c' },
  { id: 'res-12', x: -3.2, z: -9.5, w: 2.1, d: 1.9, h: 4.5, rotY: 0.02, kind: 'shop', texIndex: 1, roofColor: '#2b254c' },
  { id: 'res-13', x: 3.0, z: -9.4, w: 2.2, d: 1.9, h: 4.1, rotY: -0.02, kind: 'house', texIndex: 2, roofColor: '#233054' },
  { id: 'res-14', x: -8.6, z: 2.8, w: 1.9, d: 1.8, h: 2.6, rotY: 0.1, kind: 'house', texIndex: 2, roofColor: '#342c54' },
  { id: 'res-15', x: 8.8, z: 2.6, w: 1.9, d: 1.8, h: 2.5, rotY: -0.1, kind: 'house', texIndex: 1, roofColor: '#4b2d4d' },
];

export interface LampSpec {
  id: string;
  x: number;
  z: number;
  y?: number;
}

export const STREET_LAMPS: LampSpec[] = (() => {
  const lamps: LampSpec[] = [];
  // 8 lamps framing the central square plaza
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    lamps.push({
      id: `plaza-lamp-${i}`,
      x: Math.cos(a) * 4.3,
      z: Math.sin(a) * 4.3,
      y: 0.08,
    });
  }
  // 10 lamps along the outer curb of the ring road
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.18;
    const x = Math.cos(a) * 7.45;
    const z = Math.sin(a) * 7.45;
    // Skip right on cardinal roads
    if (Math.abs(x) < 1.35 || Math.abs(z) < 1.35) continue;
    lamps.push({
      id: `ring-lamp-${i}`,
      x,
      z,
      y: 0,
    });
  }
  // 4 scenic lamps near key landmarks
  lamps.push(
    { id: 'cafe-lamp', x: -3.8, z: 8.4, y: 0 },
    { id: 'park-lamp', x: 5.3, z: 9.0, y: 0 },
    { id: 'wish-lamp', x: 5.2, z: -8.6, y: 0 },
    { id: 'dream-lamp', x: -5.3, z: -8.2, y: 0 },
  );
  return lamps;
})();

export interface TreeSpec {
  x: number;
  z: number;
  scale: number;
  pine: boolean;
  tint: string;
}

export const CITY_TREES: TreeSpec[] = [
  // Happiness Park lush cluster
  { x: 5.4, z: 5.4, scale: 0.92, pine: true, tint: '#1f6f63' },
  { x: 10.2, z: 5.0, scale: 1.05, pine: false, tint: '#f28fb0' }, // sakura blossom!
  { x: 10.4, z: 8.5, scale: 0.88, pine: true, tint: '#287a6a' },
  { x: 5.2, z: 10.4, scale: 0.95, pine: false, tint: '#2f8a74' },
  { x: 8.0, z: 11.4, scale: 0.85, pine: true, tint: '#236e61' },
  { x: 6.2, z: 12.6, scale: 0.9, pine: false, tint: '#f49cb8' },

  // Memory Cafe courtyard
  { x: -3.0, z: 8.2, scale: 0.78, pine: false, tint: '#f59bb8' },
  { x: -8.4, z: 7.4, scale: 0.86, pine: true, tint: '#22695e' },
  { x: -5.2, z: 13.4, scale: 0.9, pine: true, tint: '#2a7364' },

  // Wish Station garden
  { x: 5.0, z: -6.0, scale: 0.8, pine: false, tint: '#469c92' },
  { x: 10.2, z: -6.6, scale: 0.94, pine: false, tint: '#f59bb8' },
  { x: 10.2, z: -10.8, scale: 0.86, pine: true, tint: '#1f695d' },

  // Dream Tower plaza greenery
  { x: -5.2, z: -6.2, scale: 0.82, pine: true, tint: '#1e6e68' },
  { x: -9.8, z: -6.6, scale: 0.92, pine: false, tint: '#3f8c96' },
  { x: -5.4, z: -10.4, scale: 0.88, pine: true, tint: '#257369' },

  // Perimeter scenic ring framing the diorama
  { x: -14.2, z: 5.8, scale: 0.95, pine: true, tint: '#1b5f5c' },
  { x: -14.8, z: 0.0, scale: 0.84, pine: false, tint: '#f295b5' },
  { x: -14.4, z: -6.2, scale: 0.92, pine: true, tint: '#246c62' },
  { x: 14.5, z: -1.8, scale: 0.88, pine: true, tint: '#1f665e' },
  { x: 14.6, z: 4.8, scale: 0.92, pine: false, tint: '#f08db0' },
  { x: 0.0, z: 14.6, scale: 0.95, pine: true, tint: '#267365' },
  { x: -10.2, z: 12.6, scale: 0.82, pine: false, tint: '#348578' },
  { x: 12.4, z: 10.6, scale: 0.78, pine: true, tint: '#236e60' },
  { x: -0.2, z: -15.0, scale: 0.92, pine: true, tint: '#1d5b5b' },
  { x: -5.4, z: -14.8, scale: 0.85, pine: false, tint: '#3e8490' },
  { x: 5.4, z: -14.8, scale: 0.85, pine: true, tint: '#22655d' },
];
