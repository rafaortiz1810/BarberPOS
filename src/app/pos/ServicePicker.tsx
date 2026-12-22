'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, Scissors, Layers, Sparkles, Search, X, Check } from 'lucide-react';

export type PosService = { id: number; name: string; default_price: number };

type CatId = 'HAIRCUT' | 'HAIRCUT_BEARD' | 'OTHER' | 'ALL';

const GOLD = '201, 169, 110';
const BLUE = '92, 155, 224';
const PURPLE = '160, 92, 224';
const GREEN = '92, 184, 138';
const ORANGE = '224, 165, 92';
const RED = '224, 92, 92';

const CATS: { id: CatId; label: string; icon: typeof Scissors; rgb: string }[] = [
  { id: 'HAIRCUT', label: 'Corte', icon: Scissors, rgb: GOLD },
  { id: 'HAIRCUT_BEARD', label: 'Corte + Barba', icon: Layers, rgb: BLUE },
  { id: 'OTHER', label: 'Barba & Otros', icon: Sparkles, rgb: PURPLE },
  { id: 'ALL', label: 'Todos', icon: LayoutGrid, rgb: GOLD },
];
const CAT_RGB: Record<CatId, string> = { HAIRCUT: GOLD, HAIRCUT_BEARD: BLUE, OTHER: PURPLE, ALL: GOLD };

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const money = (n: number) => `$${n.toLocaleString('es-CO')}`;

function categoryOf(name: string): Exclude<CatId, 'ALL'> {
  const n = norm(name);
  if ((n.includes('barba') && n.includes('corte')) || (n.includes('rebaje') && n.includes('corte')) || n.includes('servicio full')) return 'HAIRCUT_BEARD';
  if (n.includes('corte')) return 'HAIRCUT';
  return 'OTHER';
}

function chipsOf(name: string) {
  const n = norm(name);
  const chips: { label: string; rgb: string }[] = [];
  if (n.includes('full')) chips.push({ label: 'Full', rgb: GOLD });
  if (n.includes('barba') && !n.includes('rebaje')) chips.push({ label: 'Barba', rgb: BLUE });
  if (n.includes('rebaje')) chips.push({ label: 'Rebaje', rgb: BLUE });
  if (n.includes('cejas')) chips.push({ label: 'Cejas', rgb: ORANGE });
  if (n.includes('limpieza')) chips.push({ label: 'Facial', rgb: GREEN });
  if (n.includes('caspa')) chips.push({ label: 'Anti-caspa', rgb: GREEN });
  if (n.includes('carbon')) chips.push({ label: 'Carbón', rgb: GOLD });
  if (n.includes('toallas')) chips.push({ label: 'Toallas', rgb: ORANGE });
  if (n.includes('lavado')) chips.push({ label: 'Lavado', rgb: BLUE });
  if (n.includes('cuello') || n.includes('desvellado')) chips.push({ label: 'Contorno', rgb: PURPLE });
  if (n.includes('promo')) chips.push({ label: 'Promo', rgb: RED });
  return chips.slice(0, 3);
}

function useCountUp(target: number, ms = 520) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const origin = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min((t - start) / ms, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.round(origin + (target - origin) * eased);
      from.current = v;
      setValue(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

type CssVars = React.CSSProperties & Record<`--${string}`, string | number>;

export default function ServicePicker({
  services,
  selectedId,
  onSelect,
  onClear,
}: {
  services: PosService[];
  selectedId: string;
  onSelect: (id: string) => void;
  onClear: () => void;
}) {
  const [cat, setCat] = useState<CatId>('HAIRCUT');
  const [query, setQuery] = useState('');
  const [ripples, setRipples] = useState<{ id: number; sid: number; x: number; y: number }[]>([]);
  const rippleId = useRef(0);

  const enriched = useMemo(() => services.map(s => ({ ...s, cat: categoryOf(s.name) })), [services]);
  const counts = useMemo(() => ({
    HAIRCUT: enriched.filter(s => s.cat === 'HAIRCUT').length,
    HAIRCUT_BEARD: enriched.filter(s => s.cat === 'HAIRCUT_BEARD').length,
    OTHER: enriched.filter(s => s.cat === 'OTHER').length,
    ALL: enriched.length,
  }), [enriched]);

  const q = norm(query.trim());
  const scope: CatId = q ? 'ALL' : cat;
  const visible = useMemo(() => enriched
    .filter(s => (scope === 'ALL' || s.cat === scope) && (!q || norm(s.name).includes(q) || String(s.default_price).includes(q)))
    .sort((a, b) => (a.default_price || Infinity) - (b.default_price || Infinity) || a.name.localeCompare(b.name)),
  [enriched, scope, q]);

  const selected = enriched.find(s => String(s.id) === selectedId);
  const shownPrice = useCountUp(selected?.default_price ?? 0);
  const activeIdx = CATS.findIndex(c => c.id === cat);
  const panelRgb = selected ? CAT_RGB[selected.cat] : CATS[activeIdx].rgb;

  const onMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    el.style.setProperty('--ry', `${(x / r.width - 0.5) * 7}deg`);
    el.style.setProperty('--rx', `${(0.5 - y / r.height) * 7}deg`);
  };
  const onLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    ['--rx', '--ry'].forEach(p => e.currentTarget.style.setProperty(p, '0deg'));
  };
  const pick = (s: PosService, e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const keyboard = e.detail === 0;
    const id = ++rippleId.current;
    setRipples(p => [...p, { id, sid: s.id, x: keyboard ? r.width / 2 : e.clientX - r.left, y: keyboard ? r.height / 2 : e.clientY - r.top }]);
    window.setTimeout(() => setRipples(p => p.filter(x => x.id !== id)), 700);
    onSelect(String(s.id));
  };

  return (
    <div className="cp-panel" style={{ '--cp': panelRgb } as CssVars}>
      <i className="cp-bracket tl" /><i className="cp-bracket tr" /><i className="cp-bracket bl" /><i className="cp-bracket br" />

      <div className="cp-title cp-mono">
        <span className="cp-title-text">{'//'} SELECCIONAR SERVICIO<span className="cp-cursor">_</span></span>
        <span className="cp-status"><span className="cp-dot" />{visible.length}/{services.length} SERVICIOS</span>
      </div>

      <div className="cp-tabs" role="tablist" aria-label="Categorías de servicio">
        <span className="cp-tab-ind" style={{ transform: `translateX(${activeIdx * 100}%)`, '--cp': CATS[activeIdx].rgb } as CssVars} />
        {CATS.map(c => {
          const Icon = c.icon;
          const active = c.id === cat && !q;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`cp-tab${active ? ' active' : ''}`}
              style={{ '--cp': c.rgb } as CssVars}
              onClick={() => { setCat(c.id); setQuery(''); }}
            >
              <Icon size={16} />
              <span>{c.label}</span>
              <small className="cp-mono">{String(counts[c.id]).padStart(2, '0')}</small>
            </button>
          );
        })}
      </div>

      <div className="cp-search">
        <Search size={14} />
        <input
          type="text"
          className="cp-input"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Buscar servicio o precio…"
          aria-label="Buscar servicio"
        />
        {query && (
          <button type="button" className="cp-clear" onClick={() => setQuery('')} aria-label="Limpiar búsqueda"><X size={14} /></button>
        )}
      </div>
      {q && <p className="cp-hint cp-mono">BUSCANDO EN TODAS LAS CATEGORÍAS</p>}

      <div className="cp-grid" key={scope}>
        {visible.length === 0 ? (
          <div className="cp-empty cp-mono"><b>ERROR 404</b><br />SIN COINCIDENCIAS</div>
        ) : visible.map((s, i) => {
          const isSel = String(s.id) === selectedId;
          const chips = chipsOf(s.name);
          return (
            <div key={s.id} className={`cp-card-wrap${isSel ? ' is-selected' : ''}`} style={{ '--cp': CAT_RGB[s.cat], '--i': i } as CssVars}>
              <button
                type="button"
                className={`cp-card${isSel ? ' is-selected' : ''}`}
                aria-pressed={isSel}
                onMouseMove={onMove}
                onMouseLeave={onLeave}
                onClick={e => pick(s, e)}
              >
                <span className="cp-card-inner">
                  <span className="cp-sweep" />
                  {isSel && <span className="cp-check"><Check size={12} strokeWidth={3.5} /></span>}
                  <span className="cp-idx cp-mono"><span>SRV-{String(i + 1).padStart(2, '0')}</span></span>
                  <span className="cp-name">{s.name}</span>
                  <span className="cp-foot">
                    <span className="cp-chips">
                      {chips.map(c => <span key={c.label} className="cp-chip" style={{ '--chip': c.rgb } as CssVars}>{c.label}</span>)}
                    </span>
                    {s.default_price > 0
                      ? <span className="cp-price">{money(s.default_price)}</span>
                      : <span className="cp-price free cp-mono">MONTO LIBRE</span>}
                  </span>
                  {ripples.filter(r => r.sid === s.id).map(r => <span key={r.id} className="cp-ripple" style={{ left: r.x, top: r.y }} />)}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {selected && (
        <div className="cp-readout" key={selected.id}>
          <div style={{ minWidth: 0 }}>
            <p className="cp-readout-label cp-mono">▸ SERVICIO ACTIVO</p>
            <p className="cp-readout-name">{selected.name}</p>
            <button type="button" className="cp-link cp-mono" onClick={onClear}>[ quitar ]</button>
          </div>
          <div className="cp-readout-price">
            {selected.default_price > 0 ? money(shownPrice) : <span className="cp-mono" style={{ fontSize: '0.8rem', letterSpacing: '0.14em' }}>MONTO LIBRE</span>}
          </div>
        </div>
      )}
    </div>
  );
}
