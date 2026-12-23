import { GuideLink, Onsen, OnsenDetail } from '../shared/types';
import references from './gt2-source-reference.json';
import samples from './gt4-source-reference.json';
import notes from './trip-notes.json';
import research from './trip-research.json';

interface HistoricalSource {
  name: string;
  locality: string;
  temperatureMax?: number;
  phMax?: number;
  quality?: string;
}

interface TripNotes {
  quality?: string;
  spring?: string;
  origin?: string;
  destination?: string;
  access?: string;
  route?: string;
  jr?: string;
  budget?: string;
  tattoo?: string;
  tattooDetail?: string;
  season?: string;
  bath?: string;
  stay?: string;
  caution?: string;
  sources?: GuideLink[];
}

interface HistoricalSample {
  name: string;
  locality: string;
  id: string;
  spring?: string;
  temperature?: number;
  ph?: number;
}

interface ResearchArea {
  name: string;
  url: string;
  quality?: string;
  analysis?: string;
  routes?: string[];
}

interface ResearchBath {
  name: string;
  url: string;
  area?: string;
  price?: number;
  quality?: string;
  official?: boolean;
}

interface ResearchPolicy {
  name: string;
  url: string;
  rule: string;
  price?: number;
  official?: boolean;
}

interface TripResearch {
  areas?: ResearchArea[];
  baths?: ResearchBath[];
  policies?: ResearchPolicy[];
}

const historyByName: Record<string, HistoricalSource[]> = references;
const samplesByName: Record<string, HistoricalSample[]> = samples;
const notesById: Record<string, TripNotes> = notes;
const researchByName: Record<string, TripResearch> = research;
const historySource = {
  label: '产总研 GT-2 温泉与矿泉资料（2005）',
  url: 'https://www.gsj.jp/Map/JP/geothermal_resources.html',
};
const sampleSource = {
  label: '产总研 GT-4 全国地热资料（2009）',
  url: 'https://www.gsj.jp/Map/JP/docs/DGM-GT04_doc.pdf',
};

function tripNotes(onsen: Onsen) {
  return notesById[onsen.id] ?? (onsen.survey && notesById[onsen.survey.prefecture + '/' + onsen.survey.name]);
}

function mapsLink(destination: string, origin?: string) {
  const params = new URLSearchParams({ api: '1', destination, travelmode: 'transit' });
  if (origin) params.set('origin', origin);
  return 'https://www.google.com/maps/dir/?' + params;
}

function searchLink(label: string, place: string, query: string): GuideLink {
  return { label, url: 'https://www.google.com/search?q=' + encodeURIComponent(place + ' ' + query) };
}

function historicalValues(source: HistoricalSource) {
  const values = [];
  if (source.quality) values.push('泉质原表简写 ' + source.quality.replaceAll('_', ''));
  if (source.phMax !== undefined) values.push('pH 上限 ' + source.phMax);
  if (source.temperatureMax !== undefined) values.push('源泉温度上限 ' + source.temperatureMax + ' ℃');
  return values.join(' · ');
}

function uniqueLinks(links: GuideLink[]) {
  return [...new Map(links.map((link) => [link.url, link])).values()];
}

function dayBathPrice(price: number) {
  return new Intl.NumberFormat('en-US').format(price) + ' 日元／成人';
}

function buildTripGuide(onsen: Onsen, note: TripNotes, found: TripResearch): OnsenDetail['trip'] {
  const prefecture = onsen.survey?.prefecture ?? onsen.prefecture;
  const surveyName = onsen.survey?.name ?? onsen.japanese;
  const key = prefecture + '/' + surveyName;
  const history = historyByName[key] ?? [];
  const sourceSamples = samplesByName[key] ?? [];
  const hasHistory = Boolean(history.length || sourceSamples.length);
  const place = prefecture + ' ' + onsen.japanese;
  const { areas = [], baths = [], policies = [] } = found;
  const springAreas = areas.filter(({ quality, analysis }) => quality || analysis);
  const routeAreas = areas.filter(({ routes }) => routes?.length);
  const springBaths = baths.flatMap((bath) => bath.quality ? [{ ...bath, quality: bath.quality }] : []);
  const qualityArea = springAreas.find(({ quality }) => quality);
  const firstSpringBath = springBaths[0];
  const firstRoute = routeAreas.find(({ routes }) => routes?.some((route) => !route.startsWith('驾车 · '))) ?? routeAreas[0];
  const primaryRoute = firstRoute?.routes?.find((route) => !route.startsWith('驾车 · ')) ?? firstRoute?.routes?.[0];
  const firstPolicy = policies[0];
  const pricedPolicyBaths = policies.flatMap(({ name, price, url, official }) =>
    price === undefined || baths.some((bath) => bath.name === name) ? [] : [{ name, price, url, official }]);
  const recommendedBaths: ResearchBath[] = [...pricedPolicyBaths, ...baths];
  const pricedBath = recommendedBaths.find(({ price }) => price !== undefined);
  const areaLink = ({ name, url }: ResearchArea) => ({
    label: name + (url.startsWith('https://terme.jp/') ? ' · 日本温泉网络' : ' · 资料来源'), url,
  });
  const bathLink = ({ name, url }: ResearchBath) => ({
    label: name + (url.startsWith('https://yuru-to.net/') ? ' · ゆる～と' : ' · 浴场资料'), url,
  });
  const policyLinks = policies.map(({ name, url }) => ({ label: name + ' · 纹身规则', url }));
  const sampleEntries = sourceSamples.map((sample) => ({
    label: '历史样本 · ' + (sample.spring ?? sample.name) + '（' + sample.locality + '）',
    text: [
      sample.ph === undefined ? null : 'pH ' + sample.ph,
      sample.temperature === undefined ? null : '源泉温度 ' + sample.temperature + ' ℃',
      'GT-4 样本 ' + sample.id,
    ].filter(Boolean).join(' · '),
  }));
  const historyEntries = history.map((source) => ({
    label: '历史记录 · ' + source.name + '（' + source.locality + '）',
    text: historicalValues(source),
  }));
  const groupedName = surveyName.split('（')[0];
  const destinations = groupedName.split('・').every((name) => /温泉(?:郷|群)?$/.test(name))
    ? groupedName.split('・') : [groupedName];
  const routeLinks = note.destination
    ? [{ label: '查看公共交通路线', url: mapsLink(note.destination, note.origin) }]
    : destinations.map((name) => ({
      label: destinations.length > 1 ? '查前往' + name + '的路线' : '按出发地查公共交通',
      url: mapsLink(prefecture + ' ' + name, note.origin),
    }));
  const quality = note.quality ?? (onsen.qualities.join('、') || (qualityArea
    ? qualityArea.quality + '（' + qualityArea.name + '）'
    : firstSpringBath ? firstSpringBath.quality + '（' + firstSpringBath.name + '）'
    : hasHistory ? '有历史源泉记录，现用泉质待核实' : '现用泉质待核实'));
  const access = note.access ?? (primaryRoute && firstRoute
    ? (groupedName.includes('・') ? firstRoute.name + ' · ' : '') + primaryRoute
    : '枢纽耗时待核实');
  const budget = note.budget ?? (pricedBath?.price !== undefined
    ? pricedBath.name + ' · 日归 ' + dayBathPrice(pricedBath.price)
    : '日归费用与住宿预算待核实');
  const tattoo = note.tattoo ?? (firstPolicy
    ? firstPolicy.name + ' · ' + firstPolicy.rule : '待核实，请以具体浴场为准');
  const verifiedSpring = [onsen.sourceName, onsen.analysis, note.spring].filter(Boolean).join(' ');

  return {
    quality,
    access,
    budget,
    tattoo,
    spring: {
      summary: hasHistory ? '泉质、源泉与历史分析值' : '泉质、源泉与入浴方式',
      entries: [
        ...(verifiedSpring || (!springAreas.length && !springBaths.length) ? [{ label: '泉质与泡汤', text: verifiedSpring || (
          hasHistory ? '已匹配产总研历史记录。选浴场时看目前使用的源泉及其分析书，再看加水、加温或循环的现场公告。'
            : '现用泉质和注水方式待核实。到访时可查浴场张贴的温泉分析书。') }] : []),
        ...springAreas.map(({ name, quality, analysis }) => ({
          label: name + ' · 泉源资料',
          text: [quality, analysis].filter(Boolean).join(' · '),
        })),
        ...springBaths.map(({ name, quality }) => ({ label: name + ' · 浴场泉质', text: quality })),
        ...sampleEntries,
        ...historyEntries,
        ...(hasHistory ? [{ label: '数字口径', text: 'GT-4 为具体历史样本。GT-2 的 pH 与泉温是分别记录的上限，可能来自不同样本。两种资料都只描述所列源泉。' }] : []),
      ],
      links: uniqueLinks([
        ...springAreas.map(areaLink),
        ...springBaths.map(bathLink),
        ...(history.length ? [historySource] : []),
        ...(sourceSamples.length ? [sampleSource] : []),
        ...(!springAreas.length && !springBaths.length ? [searchLink('查温泉分析书', place, '温泉分析書 泉質 公式')] : []),
      ]),
    },
    route: {
      summary: access,
      entries: [
        ...(note.route || onsen.access || !routeAreas.length ? [{ label: '怎么到达', text: note.route ?? onsen.access ??
          '具体起点和耗时待核实。查车时将目的地设为实际浴场或旅馆，核对末段步行和返程。' }] : []),
        ...routeAreas.map(({ name, routes }) => ({ label: name + ' · 到达路线', text: routes!.join('。') })),
        { label: '车票与接驳', text: note.jr ??
          '看清铁路、路巴和旅馆接驳的运营商及预约规则。持 JR Pass 时逐段确认，出发前同时查末班返程。' },
      ],
      links: uniqueLinks([...routeAreas.map(areaLink), ...routeLinks]),
    },
    visit: {
      summary: tattoo,
      entries: [
        ...(note.tattooDetail || onsen.tattoo || !policies.length ? [{ label: '公开规则与核实情况', text: note.tattooDetail ?? onsen.tattoo ??
          '浴场政策待核实。订房或买票前可告知浴场纹身大小与位置，确认公共池、遮盖贴和包场的规则。' }] : []),
        ...policies.map(({ name, rule }) => ({ label: name, text: rule + '。该规则只适用于这家设施。' })),
        { label: '适游季节', text: note.season ?? onsen.season ??
          '按计划到访月份核对露天浴场和接驳的营业日。冬季优先查交通停运、积雪路段和季节性休馆信息。' },
      ],
      links: uniqueLinks(policyLinks.length ? policyLinks : [searchLink('查浴场公告和纹身规则', place, 'タトゥー 貸切 公式')]),
    },
    facilities: {
      summary: budget,
      entries: [
        ...(note.bath || onsen.bath || !recommendedBaths.length ? [{ label: '汤屋', text: note.bath ?? onsen.bath ??
          '具名汤屋待核实。选定浴场后，核对日归开放时间和最晚收客时间。' }] : []),
        ...recommendedBaths.map(({ name, price, quality, area, official }) => ({
          label: name,
          text: [
            area,
            price === undefined ? '日归费用待核实' : (official ? '官网日归价 ' : '公开日归参考价 ') + dayBathPrice(price),
            quality,
          ].filter(Boolean).join(' · '),
        })),
        { label: '旅馆与预算', text: note.stay ??
          '住宿预算待核实。上列日归票价仅用于泡汤预算。订房时按入住日期、人数和餐食条件看每人总价。' },
        { label: '预订前确认', text: note.caution ??
          '日归客和住客的浴场权限可能不同。需要私汤时确认是独立浴槽、客房内浴槽，还是仅供休息的包间。' },
      ],
      links: uniqueLinks([
        ...recommendedBaths.map(bathLink),
        ...(!recommendedBaths.length ? [searchLink('查日归汤屋与入浴费', place, '日帰り入浴 料金 公式')] : []),
        searchLink('查旅馆与一泊二食', place, '温泉旅館 一泊二食 予約'),
      ]),
    },
  };
}

export function withTripGuide(onsen: Onsen): OnsenDetail {
  const note = tripNotes(onsen) ?? {};
  const key = onsen.survey && onsen.survey.prefecture + '/' + onsen.survey.name;
  const found = (key && researchByName[key]) || {};
  return {
    ...onsen,
    trip: buildTripGuide(onsen, note, found),
    sources: uniqueLinks([...onsen.sources, ...(note.sources ?? [])]),
  };
}
