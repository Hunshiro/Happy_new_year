export type LocationId =
  | 'clock-tower'
  | 'memory-cafe'
  | 'bakery'
  | 'dream-tower'
  | 'happiness-park'
  | 'wish-station'
  | 'ferris-wheel';

export type PastryId =
  | 'strawberry-cake'
  | 'croissant'
  | 'macaron'
  | 'cupcake';

export type DrinkId =
  | 'hot-chocolate'
  | 'rose-latte'
  | 'matcha-cloud';

export type SkyMood = 'midnight' | 'twilight' | 'aurora';
export type WeatherMode = 'fireflies' | 'snow' | 'sakura';

export type ExperiencePhase =
  | 'loading'
  | 'intro-stars'
  | 'intro-reveal'
  | 'intro-ready'
  | 'explore';

export type CelebrationPhase =
  | 'idle'
  | 'dimming'
  | 'countdown'
  | 'finale'
  | 'complete';

export interface LocationDefinition {
  id: LocationId;
  name: string;
  subtitle: string;
  message: string;
  position: [number, number, number];
  markerHeight: number;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  accent: string;
}

export interface PersonalizationConfig {
  to: string;
  from: string;
  greeting: string;
  customMessage: string;
}

export interface WishEntry {
  id: string;
  text: string;
  createdAt: number;
  origin: [number, number, number];
  color: string;
}

export interface WaterLantern {
  id: string;
  angle: number;
  radius: number;
  createdAt: number;
  color: string;
}

export interface SecretHeartDef {
  id: string;
  position: [number, number, number];
  hint: string;
  note: string;
}
