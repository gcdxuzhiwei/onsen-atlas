import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown, ArrowRight, ArrowUpRight, Bookmark, Check, Compass, Droplets,
  Flame, MapPin, Search, TrainFront, Waves, X,
} from 'lucide-react';
import type { Catalog, Onsen, OnsenSummary } from '../shared/types';
import './style.css';

type Visit = 'saved' | 'visited';
type Visits = Record<string, Visit>;
const storageKey = 'onsen-atlas:visits';
const categories = ['全部温泉', '经典名汤', '山野秘汤', '我的足迹'];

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

function Detail({ onsen, close, visit, update }: {
  onsen: OnsenSummary;
  close: () => void;
  visit?: Visit;
  update: (status: Visit) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [detail, setDetail] = useState<Onsen>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => {
    const request = new AbortController();
    load<Onsen>('/api/onsen/' + encodeURIComponent(onsen.id), request.signal)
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
          <p>{onsen.summary}</p>
          <div className="tags">{onsen.qualities.map((quality) => <span key={quality}>{quality}</span>)}</div>
          {detail ? <>
            <details open>
              <summary><Droplets size={18} />泉质与源泉</summary>
              <p>{detail.sourceName}</p>{detail.analysis && <p>{detail.analysis}</p>}
            </details>
            <details open><summary><TrainFront size={18} />怎么到达</summary><p>{detail.access}</p></details>
            <details><summary><Waves size={18} />浴场与纹身规则</summary><p>{detail.bath}</p><p>{detail.tattoo}</p></details>
            <details><summary><Compass size={18} />适游季节</summary><p>{detail.season}</p></details>
            <div className="sources">
              <strong>资料来源</strong>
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
    const searchFields = [item.name, item.japanese, item.region, item.prefecture, ...item.qualities, ...item.highlights];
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
            <label className="search"><Search size={19} /><input type="search" value={query} placeholder="搜索温泉、地区或泉质" onChange={(event) => setQuery(event.target.value)} /></label>
          </div>
          <div className="filter-box">
            <div className="category-row">
              {categories.map((name) => <button key={name} className={category === name ? 'current' : ''} onClick={() => setCategory(name)}>{name}</button>)}
            </div>
            <div className="filter-row">
              <strong>地区</strong>
              <div className="chips">
                {['', ...(catalog?.regions ?? [])].map((name) => <button key={name} className={region === name ? 'current' : ''} onClick={() => setRegion(name)}>{name || '全部地区'}</button>)}
              </div>
            </div>
            <div className="filter-row">
              <strong>泉质</strong>
              <div className="chips">
                {['', ...(catalog?.qualities ?? [])].map((name) => <button key={name} className={quality === name ? 'current' : ''} onClick={() => setQuality(name)}>{name || '全部泉质'}</button>)}
              </div>
            </div>
          </div>
          <div className="result-bar"><span>{catalog ? <>共找到 <b>{filtered.length}</b> 处温泉</> : failed ? '暂时无法读取图鉴' : '正在加载图鉴…'}</span><button className="text-button" onClick={reset}>重置筛选</button></div>
          {storageFailed && <p className="message">浏览器无法保存打卡，本次记录只在当前页面有效。</p>}
          {failed && <div className="message">图鉴加载失败。 <button className="text-button" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>重试</button></div>}
          {catalog && !filtered.length && <div className="message">{category === '我的足迹' ? '当前条件下没有足迹。打开温泉详情即可收藏或打卡。' : '没有匹配的温泉，试试其他地区或泉质。'}</div>}
          <div className="cards">
            {filtered.map((onsen) => (
              <article key={onsen.id} className="card">
                <div className={'card-cover ' + onsen.theme}>
                  <span className="card-category">{onsen.category}</span>
                  <div className="cover-mark"><Waves size={44} strokeWidth={1} /></div>
                  {visits[onsen.id] && <span className="visit">{visits[onsen.id] === 'visited' ? '已打卡' : '想去'}</span>}
                </div>
                <div className="card-body">
                  <div className="location"><MapPin size={14} />{locationOf(onsen)}</div>
                  <h3><button className="card-title" onClick={() => setSelected(onsen)}>{onsen.name}</button></h3>
                  <div className="tags">{onsen.qualities.map((name) => <span key={name}>{name}</span>)}</div>
                  <p>{onsen.summary}</p>
                  <div className="card-footer">
                    <span>{onsen.highlights.join(' · ')}</span>
                    <button className="detail-link" onClick={() => setSelected(onsen)}>查看详情 <ArrowRight size={16} /></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
      {selected && <Detail key={selected.id} onsen={selected} close={() => setSelected(undefined)}
        visit={visits[selected.id]} update={(status) => updateVisit(selected.id, status)} />}
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
