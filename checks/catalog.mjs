import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
require('reflect-metadata');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../dist/server/app.js');
const survey = require('../server/jalan-2027.json');
let app;
let base;

before(async () => {
  app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0, '127.0.0.1');
  base = await app.getUrl();
});

after(async () => { await app?.close(); });

test('健康接口返回就绪状态', async () => {
  const response = await fetch(base + '/api/health');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('图鉴包含筛选选项，列表项与详情对应', async () => {
  const response = await fetch(base + '/api/onsen');
  assert.equal(response.status, 200);
  const catalog = await response.json();
  assert.equal(catalog.items.length, 336);
  assert.ok(catalog.regions.includes('东北'));
  assert.ok(catalog.qualities.includes('硫磺泉'));
  assert.equal(new Set(catalog.items.map(({ id }) => id)).size, catalog.items.length);
  const roster = catalog.items.flatMap(({ survey }) => survey ? [survey] : []);
  assert.equal(roster.length, 335);
  const reportKey = (item) => item.prefecture + '/' + item.name;
  assert.deepEqual(
    roster.map(reportKey).sort(),
    survey.groups.flatMap(({ prefecture, names }) => names.map(({ name }) => reportKey({ name, prefecture }))).sort(),
  );
  assert.deepEqual(roster.flatMap(({ revisitRank }) => revisitRank ? [revisitRank] : []).sort((a, b) => a - b),
    Array.from({ length: 50 }, (_, rank) => rank + 1));
  assert.equal(catalog.items.find(({ id }) => id === 'nikko').survey.name, '日光湯元温泉');
  assert.ok(catalog.items.some(({ id }) => id === 'oirase'));
  for (const { id, name, qualities } of catalog.items) {
    const detailResponse = await fetch(base + '/api/onsen/' + encodeURIComponent(id));
    assert.equal(detailResponse.status, 200);
    const detail = await detailResponse.json();
    assert.equal(detail.name, name);
    assert.deepEqual(detail.qualities, qualities);
    for (const field of ['quality', 'access', 'budget', 'tattoo']) {
      assert.ok(detail.trip[field].trim(), id + ' missing ' + field);
    }
    for (const key of ['spring', 'route', 'visit', 'facilities']) {
      const section = detail.trip[key];
      assert.ok(section.entries.length && section.entries.every(({ label, text }) => label.trim() && text.trim()));
      assert.ok(section.links.length && section.links.every(({ url }) => new URL(url).protocol === 'https:'));
    }
    assert.ok(detail.sources.every(({ url }) => new URL(url).protocol === 'https:'));
    assert.ok(detail.sources.length > 0);
  }
});

test('登别指南区分浴场规则、报价样本与历史源泉记录', async () => {
  const { trip } = await (await fetch(base + '/api/onsen/noboribetsu')).json();
  assert.match(trip.tattoo, /梦元さぎり湯禁止纹身/);
  assert.match(trip.budget, /22,780/);
  assert.ok(trip.spring.entries.some(({ text }) => text.includes('pH 2.2') && text.includes('SAP026')));
  assert.ok(trip.facilities.entries.some(({ text }) => text.includes('没有浴室')));
});

test('未知温泉返回 404', async () => {
  const response = await fetch(base + '/api/onsen/unknown');
  assert.equal(response.status, 404);
});
