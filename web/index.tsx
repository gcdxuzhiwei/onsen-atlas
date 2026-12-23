import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown, ArrowRight, ArrowUpRight, Bookmark, Check, ChevronDown, Droplets,
  Flame, House, MapPin, Search, ShieldCheck, TrainFront, Waves, X,
} from 'lucide-react';
import type { Catalog, GuideSection, OnsenDetail, OnsenSummary } from '../shared/types';
import './style.css';

type Visit = 'saved' | 'visited';
type Visits = Record<string, Visit>;
const storageKey = 'onsen-atlas:visits';
const categories = ['全部温泉', '经典名汤', '山野秘汤', '我的足迹'];
const pageSize = 24;

function locationOf(onsen: OnsenSummary) {
  return onsen.region === onsen.prefecture ? onsen.region : onsen.region + ' · ' + onsen.prefecture;
}

function readVisits(): Visits {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    return value && typeof value === 'object'
      ? Object.fromEntries(Object.entries(value).filter(([, status]) => status === 'saved' || status === 'visited'))
      : {};
  } catch {
    return {};
  }
}

async function load<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(path, { signal });
  if (!response.ok) throw new Error('读取失败');
  return response.json() as Promise<T>;
}

function DetailSection({ title, section, Icon }: {
  title: string;
  section: GuideSection;
  Icon: typeof Droplets;
}) {
  return (
    <details className="trip-section">
      <summary>
        <span className="trip-icon"><Icon size={20} /></span>
        <span className="trip-section-title"><strong>{title}</strong><small>{section.summary}</small></span>
        <ChevronDown className="trip-chevron" size={18} />
      </summary>
      <dl>
        {section.entries.map(({ label, text }) => <div key={label}>
          <dt>{label}</dt><dd>{text}</dd>
        </div>)}
      </dl>
      <div className="trip-links">
        {section.links.map(({ url, label }) => <a key={url} href={url} target="_blank" rel="noreferrer">
          {label}<ArrowUpRight size={14} />
        </a>)}
      </div>
    </details>
  );
}

function Detail({ onsen, close, visit, update }: {
  onsen: OnsenSummary;
  close: () => void;
  visit?: Visit;
  update: (status: Visit) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [detail, setDetail] = useState<OnsenDetail>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => {
    const request = new AbortController();
    load<OnsenDetail>('/api/onsen/' + encodeURIComponent(onsen.id), request.signal)
      .then(setDetail)
      .catch(() => { if (!request.signal.aborted) setFailed(true); });
    return () => request.abort();
  }, [onsen.id, attempt]);

  return (
    <dialog ref={dialog} onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <article className="detail">
        <header className={'detail-header ' + onsen.theme}>
          <button type="button" className="close" title="关闭详情" autoFocus onClick={close}><X size={20} /></button>
          <span className="location"><MapPin size={15} />{locationOf(onsen)}</span>
          <h2>{onsen.name}</h2>
          {onsen.name !== onsen.japanese && <span>{onsen.japanese}</span>}
        </header>
        <div className="detail-content">
          {detail ? <>
            <dl className="trip-summary">
              <div><dt>泉质记录</dt><dd>{detail.trip.quality}</dd></div>
              <div><dt>枢纽耗时</dt><dd>{detail.trip.access}</dd></div>
              <div><dt>停留与预算</dt><dd>{detail.trip.budget}</dd></div>
              <div><dt>纹身政策</dt><dd>{detail.trip.tattoo}</dd></div>
            </dl>
            <div className="trip-sections">
              <DetailSection title="泉质与泡汤指南" section={detail.trip.spring} Icon={Droplets} />
              <DetailSection title="交通实操路线" section={detail.trip.route} Icon={TrainFront} />
              <DetailSection title="纹身规则与适游季节" section={detail.trip.visit} Icon={ShieldCheck} />
              <DetailSection title="必泡汤屋、旅馆与避坑指南" section={detail.trip.facilities} Icon={House} />
            </div>
            <div className="sources">
              <strong>资料来源</strong>
              {detail.survey?.revisitRank && <span>全国再访榜第 {detail.survey.revisitRank} 名</span>}
              {detail.sources.map(({ label, url }) => <a key={url} href={url} target="_blank" rel="noreferrer">{label}<ArrowUpRight size={14} /></a>)}
            </div>
          </> : failed
            ? <div className="detail-state">详情加载失败。 <button className="text-button" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>重试</button></div>
            : <p>正在加载详情…</p>}
        </div>
        <footer className="detail-actions">
          <button className="secondary" onClick={() => update('saved')}><Bookmark size={17} />{visit === 'saved' ? '取消想去' : '想去'}</button>
          <button className="primary" onClick={() => update('visited')}><Check size={17} />{visit === 'visited' ? '已打卡 · 撤销' : '标记已打卡'}</button>
        </footer>
      </article>
    </dialog>
  );
}

function App() {
  const [catalog, setCatalog] = useState<Catalog>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [category, setCategory] = useState(categories[0]);
  const [region, setRegion] = useState('');
  const [quality, setQuality] = useState('');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(pageSize);
  const [selected, setSelected] = useState<OnsenSummary>();
  const [visits, setVisits] = useState(readVisits);
  const [storageFailed, setStorageFailed] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    load<Catalog>('/api/onsen', request.signal).then(setCatalog)
      .catch(() => { if (!request.signal.aborted) setFailed(true); });
    return () => request.abort();
  }, [attempt]);

  function reset() {
    setCategory(categories[0]);
    setRegion('');
    setQuality('');
    setQuery('');
    setVisible(pageSize);
  }

  function updateVisit(id: string, status: Visit) {
    const next = { ...visits };
    if (next[id] === status) delete next[id];
    else next[id] = status;
    setVisits(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageFailed(false);
    } catch {
      setStorageFailed(true);
    }
  }

  const items = catalog?.items ?? [];
  const keyword = query.trim().toLocaleLowerCase();
  const filtered = items.filter((item) => {
    const matchesCategory = category === '全部温泉'
      || (category === '我的足迹' ? Boolean(visits[item.id]) : item.category === category);
    const searchFields = [item.name, item.japanese, item.region, item.prefecture, item.survey?.name ?? '',
      item.survey?.prefecture ?? '', ...item.qualities, ...item.highlights];
    return matchesCategory && (!region || item.region === region) && (!quality || item.qualities.includes(quality))
      && searchFields.some((value) => value.toLocaleLowerCase().includes(keyword));
  });

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <a href="./" className="brand"><span className="brand-icon"><Flame size={21} /></span>日本温泉手帐</a>
          <a className="header-link" href="#catalog" onClick={() => { reset(); setCategory('我的足迹'); }}><Bookmark size={17} /> 我的足迹</a>
        </div>
      </header>
      <main className="shell">
        <section className="hero">
          <div className="hero-copy">
            <div className="hero-label"><Waves size={19} /> 日本温泉指南</div>
            <h1>选汤图鉴</h1>
            <p>循着泉质与四季，找到想去的那一汤。</p>
            <a href="#catalog">开始选汤 <ArrowDown size={16} /></a>
          </div>
        </section>
        <section className="catalog" id="catalog">
          <div className="catalog-heading">
            <h2>探索温泉</h2>
            <label className="search"><Search size={19} /><input type="search" value={query} placeholder="搜索温泉、地区或泉质" onChange={(event) => { setQuery(event.target.value); setVisible(pageSize); }} /></label>
          </div>
          <div className="filter-box">
            <div className="category-row">
              {categories.map((name) => <button key={name} className={category === name ? 'current' : ''} onClick={() => { setCategory(name); setVisible(pageSize); }}>{name}</button>)}
            </div>
            <div className="filter-row">
              <strong>地区</strong>
              <div className="chips">
                {['', ...(catalog?.regions ?? [])].map((name) => <button key={name} className={region === name ? 'current' : ''} onClick={() => { setRegion(name); setVisible(pageSize); }}>{name || '全部地区'}</button>)}
              </div>
            </div>
            <div className="filter-row">
              <strong>泉质</strong>
              <div className="chips">
                {['', ...(catalog?.qualities ?? [])].map((name) => <button key={name} className={quality === name ? 'current' : ''} onClick={() => { setQuality(name); setVisible(pageSize); }}>{name || '全部泉质'}</button>)}
              </div>
            </div>
          </div>
          <div className="result-bar"><span>{catalog ? <>共找到 <b>{filtered.length}</b> 处温泉</> : failed ? '暂时无法读取图鉴' : '正在加载图鉴…'}</span><button className="text-button" onClick={reset}>重置筛选</button></div>
          {storageFailed && <p className="message">浏览器无法保存打卡，本次记录只在当前页面有效。</p>}
          {failed && <div className="message">图鉴加载失败。 <button className="text-button" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>重试</button></div>}
          {catalog && !filtered.length && <div className="message">{category === '我的足迹' ? '当前条件下没有足迹。打开温泉详情即可收藏或打卡。' : '没有匹配的温泉，试试其他地区或泉质。'}</div>}
          <div className="cards">
            {filtered.slice(0, visible).map((onsen) => (
              <article key={onsen.id} className="card">
                <div className={'card-cover ' + onsen.theme}>
                  {onsen.category && <span className="card-category">{onsen.category}</span>}
                  <div className="cover-mark"><Waves size={44} strokeWidth={1} /></div>
                  {visits[onsen.id] && <span className="visit">{visits[onsen.id] === 'visited' ? '已打卡' : '想去'}</span>}
                </div>
                <div className="card-body">
                  <div className="location"><MapPin size={14} />{locationOf(onsen)}</div>
                  <h3><button className="card-title" onClick={() => setSelected(onsen)}>{onsen.name}</button></h3>
                  {onsen.qualities.length > 0 && <div className="tags">{onsen.qualities.map((name) => <span key={name}>{name}</span>)}</div>}
                  {onsen.summary && <p>{onsen.summary}</p>}
                  <div className="card-footer">
                    <span>{onsen.highlights.join(' · ') || (onsen.survey?.revisitRank ? '全国再访榜第 ' + onsen.survey.revisitRank + ' 名' : '')}</span>
                    <button className="detail-link" onClick={() => setSelected(onsen)}>查看详情 <ArrowRight size={16} /></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {filtered.length > visible && <div className="load-more">
            <button className="secondary" onClick={() => setVisible(visible + pageSize)}>加载更多 <ArrowDown size={16} /></button>
          </div>}
        </section>
      </main>
      {selected && <Detail key={selected.id} onsen={selected} close={() => setSelected(undefined)}
        visit={visits[selected.id]} update={(status) => updateVisit(selected.id, status)} />}
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
