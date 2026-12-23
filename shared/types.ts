export interface OnsenSummary {
  id: string;
  name: string;
  japanese: string;
  region: string;
  prefecture: string;
  category?: '经典名汤' | '山野秘汤';
  qualities: string[];
  summary?: string;
  highlights: string[];
  theme: string;
  survey?: { name: string; prefecture: string; revisitRank?: number };
}

export interface Onsen extends OnsenSummary {
  sourceName?: string;
  analysis?: string;
  access?: string;
  season?: string;
  bath?: string;
  tattoo?: string;
  sources: { label: string; url: string }[];
}

export interface GuideLink {
  label: string;
  url: string;
}

export interface GuideSection {
  summary: string;
  entries: { label: string; text: string }[];
  links: GuideLink[];
}

export interface OnsenDetail extends Onsen {
  trip: {
    quality: string;
    access: string;
    budget: string;
    tattoo: string;
    spring: GuideSection;
    route: GuideSection;
    visit: GuideSection;
    facilities: GuideSection;
  };
}

export interface Catalog {
  items: OnsenSummary[];
  regions: string[];
  qualities: string[];
}
