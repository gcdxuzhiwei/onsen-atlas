import { Controller, Get, Injectable, Module, NotFoundException, OnModuleDestroy, Param } from '@nestjs/common';
import { DatabaseSync } from 'node:sqlite';
import { Catalog, Onsen, OnsenSummary } from '../shared/types';
import { records } from './catalog';
import { withTripGuide } from './trip';

@Injectable()
class OnsenStore implements OnModuleDestroy {
  private readonly db = new DatabaseSync(':memory:');

  constructor() {
    this.db.exec('CREATE TABLE onsen (id TEXT PRIMARY KEY, position INTEGER NOT NULL, summary TEXT NOT NULL, detail TEXT NOT NULL)');
    const insert = this.db.prepare('INSERT INTO onsen VALUES (?, ?, ?, ?)');
    records.forEach((record, position) => {
      const { id, name, japanese, region, prefecture, category, qualities, summary, highlights, theme, survey } = record;
      insert.run(id, position, JSON.stringify({
        id, name, japanese, region, prefecture, category, qualities, summary, highlights, theme, survey,
      } satisfies OnsenSummary), JSON.stringify(record));
    });
  }

  list(): Catalog {
    const items = this.db.prepare('SELECT summary FROM onsen ORDER BY position').all()
      .map((row) => JSON.parse(String(row.summary)) as OnsenSummary);
    return {
      items,
      regions: [...new Set(items.map((item) => item.region))],
      qualities: [...new Set(items.flatMap((item) => item.qualities))],
    };
  }

  get(id: string): Onsen {
    const row = this.db.prepare('SELECT detail FROM onsen WHERE id = ?').get(id);
    if (!row) throw new NotFoundException('该温泉未收录');
    return withTripGuide(JSON.parse(String(row.detail)) as Onsen);
  }

  onModuleDestroy() {
    this.db.close();
  }
}

@Controller('api')
class OnsenController {
  constructor(private readonly store: OnsenStore) {}

  @Get('health')
  health() {
    return { status: 'ok' };
  }

  @Get('onsen')
  list() {
    return this.store.list();
  }

  @Get('onsen/:id')
  get(@Param('id') id: string) {
    return this.store.get(id);
  }
}

@Module({ controllers: [OnsenController], providers: [OnsenStore] })
export class AppModule {}
