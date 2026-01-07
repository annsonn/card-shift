export interface Card {
  id: string; // e.g., OP01-001
  name: string;
  type: string; // Leader, Character, Event, Stage
  rarity: string; // L, C, UC, R, SR, SEC
  colors: string[];
  setId: string;
  setName: string;
  imageUrl: string;
  power?: string;
  attribute?: string; // Slash, Strike, etc.
}

export interface CardSet {
  id: string; // e.g., OP01
  name: string;
  type: 'BOOSTER' | 'STARTER' | 'OTHER';
}

export type StyleMode = 'original' | 'manga_ink_anime_color' | 'monochrome_manga';

export interface GenerationRequest {
  cardId: string;
  targetCharacter: string;
  targetSeries: string;
  styleMode: StyleMode;
}

export interface GeneratedLayers {
  uiBlob: Blob;
  characterBlob: Blob;
  backgroundBlob: Blob;
  previewUrl: string;
  timestamp: number;
}
