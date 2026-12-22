export interface OnsenSummary {
  id: string;
  name: string;
  japanese: string;
  region: string;
  prefecture: string;
  category: '经典名汤' | '山野秘汤';
  qualities: string[];
  summary: string;
  highlights: string[];
  theme: string;
}

export interface Onsen extends OnsenSummary {
  sourceName: string;
  analysis?: string;
  access: string;
  season: string;
  bath: string;
  tattoo: string;
  sources: { label: string; url: string }[];
}

export interface Catalog {
  items: OnsenSummary[];
  regions: string[];
  qualities: string[];
}
