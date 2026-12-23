import { Onsen } from '../shared/types';
import survey from './jalan-2027.json';
import guides from './onsen.json';

const themes: Record<string, string> = {
  北海道: 'blue', 东北: 'jade', 关东甲信越: 'amber', 东海: 'cedar',
  关西北陆: 'plum', 中国四国: 'stone', 九州冲绳: 'cedar',
};

const simplifiedCharacters: Record<string, string> = {
  県: '县', 島: '岛', 馬: '马', 宮: '宫', 葉: '叶', 長: '长', 岡: '冈',
  愛: '爱', 賀: '贺', 庫: '库', 鳥: '鸟', 広: '广', 徳: '德', 児: '儿',
  沖: '冲', 縄: '绳', 栃: '栃', 郷: '乡', 湯: '汤', 瀬: '濑', 渓: '溪',
  飛: '飞', 黒: '黑', 蔵: '藏', 別: '别', 熱: '热', 銀: '银', 後: '后',
  沢: '泽', 頭: '头', 霧: '雾', 浜: '滨', 巻: '卷', 層: '层', 雲: '云',
  鳴: '鸣', 観: '观', 氷: '冰', 鶯: '莺', 薬: '药', 竜: '龙', 鹿: '鹿',
  萬: '万', 間: '间', 緑: '绿', 諏: '诹', 館: '馆', 曽: '曾', 鉱: '矿',
};

function simplify(value: string) {
  return Array.from(value, (character) => simplifiedCharacters[character] ?? character).join('');
}

function surveyKey(prefecture: string, name: string) {
  return prefecture + '/' + name;
}

const surveyed = new Map<string, Onsen>();
for (const group of survey.groups) {
  const prefecture = simplify(group.prefecture);
  for (const { name, revisitRank } of group.names) {
    const key = surveyKey(prefecture, name);
    surveyed.set(key, {
      id: 'jrc-' + prefecture + '-' + name,
      japanese: name,
      name: simplify(name),
      region: group.region,
      prefecture,
      theme: themes[group.region],
      category: revisitRank ? '经典名汤' : undefined,
      qualities: [],
      highlights: [],
      survey: { name, prefecture: group.prefecture, revisitRank },
      sources: [
        { label: 'じゃらん 2027 调查名录', url: survey.url + '#page=' + group.page },
        ...(revisitRank ? [{ label: 'じゃらん 2027 全国再访榜', url: survey.url + '#page=5' }] : []),
      ],
    });
  }
}

const detailed = (guides as Onsen[]).map((guide) => {
  const surveyName = guide.id === 'nikko' ? '日光湯元温泉' : guide.japanese;
  const key = surveyKey(guide.prefecture, surveyName);
  const matching = surveyed.get(key);
  if (!matching) return guide;
  surveyed.delete(key);
  return {
    ...guide,
    region: matching.region,
    survey: matching.survey,
    sources: [...guide.sources, ...matching.sources],
  };
});

export const records = [
  ...detailed,
  ...[...surveyed.values()].sort((left, right) =>
    (left.survey?.revisitRank ?? Infinity) - (right.survey?.revisitRank ?? Infinity) || 0),
];
