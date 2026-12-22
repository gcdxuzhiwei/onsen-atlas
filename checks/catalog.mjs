import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
require('reflect-metadata');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../dist/server/app.js');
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
  assert.ok(catalog.items.length >= 6);
  assert.ok(catalog.regions.includes('东北'));
  assert.ok(catalog.qualities.includes('硫磺泉'));
  assert.equal(new Set(catalog.items.map(({ id }) => id)).size, catalog.items.length);
  for (const { id, name, qualities } of catalog.items) {
    const detailResponse = await fetch(base + '/api/onsen/' + id);
    assert.equal(detailResponse.status, 200);
    const detail = await detailResponse.json();
    assert.equal(detail.name, name);
    assert.deepEqual(detail.qualities, qualities);
    assert.ok(detail.sources.every(({ url }) => new URL(url).protocol === 'https:'));
    assert.ok(detail.sources.length > 0);
  }
});

test('未知温泉返回 404', async () => {
  const response = await fetch(base + '/api/onsen/unknown');
  assert.equal(response.status, 404);
});
