/* MikroDash — chart engine (SVG, animated, responsive) */
const { useState, useEffect, useRef, useMemo, useCallback } = React;

// hook: measured width
function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(es => { for (const e of es) setW(e.contentRect.width); });
    ro.observe(ref.current);
    setW(ref.current.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

// compact axis label (no long decimals)
function axisLabel(v) {
  if (v >= 1e9) return Math.round(v / 1e9) + 'G';
  if (v >= 1e6) return Math.round(v / 1e6) + 'M';
  if (v >= 1e3) return Math.round(v / 1e3) + 'K';
  return Math.round(v) + '';
}

// smooth monotone-ish path through points [{x,y}]
function smoothPath(pts) {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const t = 0.18;
    const c1x = p1.x + (p2.x - p0.x) * t, c1y = p1.y + (p2.y - p0.y) * t;
    const c2x = p2.x - (p3.x - p1.x) * t, c2y = p2.y - (p3.y - p1.y) * t;
    d += ` C ${c1x},${c1y} ${c2x},${c2y} ${p2.x},${p2.y}`;
  }
  return d;
}

/* ---- Area chart: traffic in/out ---- */
function AreaChart({ series, height = 240, showAxis = true, colorIn = 'var(--c-in)', colorOut = 'var(--c-out)',
  fillOut = true, range = '24h', live = false, compact = false }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const uid = useMemo(() => 'ac' + Math.random().toString(36).slice(2, 8), []);
  const padL = compact ? 0 : (showAxis ? 52 : 8), padR = 8, padT = 12, padB = showAxis ? 24 : 8;
  const W = Math.max(w, 80), H = height;
  const iw = W - padL - padR, ih = H - padT - padB;

  const maxV = useMemo(() => {
    const m = Math.max(...series.flatMap(d => [d.in, d.out]), 1);
    return m * 1.12;
  }, [series]);

  const xs = useCallback(i => padL + (series.length <= 1 ? 0 : i / (series.length - 1) * iw), [series.length, iw, padL]);
  const ys = useCallback(v => padT + ih - (v / maxV) * ih, [ih, maxV, padT]);

  const ptsIn = series.map((d, i) => ({ x: xs(i), y: ys(d.in) }));
  const ptsOut = series.map((d, i) => ({ x: xs(i), y: ys(d.out) }));
  const lineIn = smoothPath(ptsIn);
  const lineOut = smoothPath(ptsOut);
  const areaIn = lineIn + ` L ${xs(series.length - 1)},${padT + ih} L ${xs(0)},${padT + ih} Z`;
  const areaOut = lineOut + ` L ${xs(series.length - 1)},${padT + ih} L ${xs(0)},${padT + ih} Z`;

  const yTicks = useMemo(() => {
    const ticks = [];
    for (let i = 0; i <= 3; i++) ticks.push(maxV * i / 3);
    return ticks;
  }, [maxV]);

  const xLabels = useMemo(() => {
    const map = { '1h': ['-60m', '-45m', '-30m', '-15m', 'now'], '6h': ['-6h', '-4h', '-2h', 'now'],
      '24h': ['-24h', '-18h', '-12h', '-6h', 'now'], '7d': ['Mon', 'Wed', 'Fri', 'Sun'],
      '30d': ['wk1', 'wk2', 'wk3', 'wk4'], 'custom': ['start', '', '', 'end'] };
    return map[range] || map['24h'];
  }, [range]);

  function onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const idx = Math.round((x - padL) / iw * (series.length - 1));
    if (idx >= 0 && idx < series.length) setHover(idx);
  }

  return (
    <div ref={ref} style={{ width: '100%', position: 'relative' }}>
      <svg width={W} height={H} style={{ display: 'block', overflow: 'visible' }}
        onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id={uid + 'gin'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colorIn} stopOpacity="0.30" />
            <stop offset="100%" stopColor={colorIn} stopOpacity="0.01" />
          </linearGradient>
          <linearGradient id={uid + 'gout'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colorOut} stopOpacity="0.20" />
            <stop offset="100%" stopColor={colorOut} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* grid + y axis */}
        {showAxis && yTicks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={ys(t)} y2={ys(t)} stroke="var(--border-faint)" strokeWidth="1" />
            <text x={padL - 8} y={ys(t) + 3} textAnchor="end" fontSize="10" fill="var(--text-3)"
              fontFamily="var(--mono)">{axisLabel(t)}</text>
          </g>
        ))}

        {/* areas */}
        {fillOut && <path d={areaOut} fill={`url(#${uid}gout)`} className={live ? '' : 'area-anim'} />}
        <path d={areaIn} fill={`url(#${uid}gin)`} className={live ? '' : 'area-anim'} />

        {/* lines */}
        {fillOut && <path d={lineOut} fill="none" stroke={colorOut} strokeWidth="2"
          className={live ? '' : 'line-anim'} style={{ strokeDasharray: 2400, strokeDashoffset: 0 }} />}
        <path d={lineIn} fill="none" stroke={colorIn} strokeWidth="2.2"
          className={live ? '' : 'line-anim'} style={{ strokeDasharray: 2400, strokeDashoffset: 0 }} />

        {/* x labels */}
        {showAxis && xLabels.map((lb, i) => (
          <text key={i} x={padL + (i / (xLabels.length - 1)) * iw} y={H - 6}
            textAnchor={i === 0 ? 'start' : i === xLabels.length - 1 ? 'end' : 'middle'}
            fontSize="10" fill="var(--text-3)" fontFamily="var(--mono)">{lb}</text>
        ))}

        {/* live pulse dot at end */}
        {live && ptsIn.length > 0 && (
          <g>
            <circle cx={ptsIn[ptsIn.length - 1].x} cy={ptsIn[ptsIn.length - 1].y} r="3.5" fill={colorIn} />
            <circle cx={ptsIn[ptsIn.length - 1].x} cy={ptsIn[ptsIn.length - 1].y} r="3.5" fill="none" stroke={colorIn}>
              <animate attributeName="r" from="3.5" to="11" dur="1.6s" repeatCount="indefinite" />
              <animate attributeName="opacity" from="0.5" to="0" dur="1.6s" repeatCount="indefinite" />
            </circle>
          </g>
        )}

        {/* hover */}
        {hover != null && (
          <g>
            <line x1={xs(hover)} x2={xs(hover)} y1={padT} y2={padT + ih} stroke="var(--border-strong)" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx={xs(hover)} cy={ys(series[hover].in)} r="4" fill={colorIn} stroke="var(--surface)" strokeWidth="2" />
            {fillOut && <circle cx={xs(hover)} cy={ys(series[hover].out)} r="4" fill={colorOut} stroke="var(--surface)" strokeWidth="2" />}
          </g>
        )}
      </svg>

      {hover != null && (
        <div style={{
          position: 'absolute', left: Math.min(Math.max(xs(hover) - 60, 0), W - 130), top: 4,
          background: 'var(--text)', color: 'var(--text-inv)', borderRadius: 8, padding: '7px 10px',
          fontSize: 11.5, pointerEvents: 'none', boxShadow: 'var(--sh-lg)', minWidth: 110, zIndex: 5,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
            <span style={{ width: 7, height: 7, borderRadius: 2, background: colorIn }}></span>
            <span style={{ opacity: .75 }}>In</span>
            <span className="mono" style={{ marginLeft: 'auto', fontWeight: 600 }}>{window.MD.fmtBps(series[hover].in)}</span>
          </div>
          {fillOut && <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 7, height: 7, borderRadius: 2, background: colorOut }}></span>
            <span style={{ opacity: .75 }}>Out</span>
            <span className="mono" style={{ marginLeft: 'auto', fontWeight: 600 }}>{window.MD.fmtBps(series[hover].out)}</span>
          </div>}
        </div>
      )}
    </div>
  );
}

/* ---- Live traffic wrapper: appends points on an interval ---- */
function LiveTraffic(props) {
  const { seed = 1, base = 3e9, vol = 4e8, points = 60, range = '24h', ...rest } = props;
  const [series, setSeries] = useState(() => window.MD.genSeries(points, base, vol, seed));
  useEffect(() => {
    if (range !== '1h' && range !== '6h') return; // only live for short ranges
    const id = setInterval(() => {
      setSeries(prev => {
        const last = prev[prev.length - 1];
        const r = Math.random();
        const nIn = Math.max(base * 0.15, Math.min(base * 2.4, last.in + (r - 0.48) * vol));
        const nOut = Math.max(base * 0.08, Math.min(base * 1.6, last.out + (Math.random() - 0.48) * vol * 0.7));
        return [...prev.slice(1), { in: nIn, out: nOut }];
      });
    }, 1500);
    return () => clearInterval(id);
  }, [range, base, vol]);
  useEffect(() => { setSeries(window.MD.genSeries(points, base, vol, seed)); }, [range, seed, points, base, vol]);
  return <AreaChart series={series} range={range} live={range === '1h' || range === '6h'} {...rest} />;
}

/* ---- Sparkline ---- */
function Sparkline({ data, w = 96, h = 30, color = 'var(--accent)', fill = true, strokeW = 1.6 }) {
  const uid = useMemo(() => 'sp' + Math.random().toString(36).slice(2, 7), []);
  const max = Math.max(...data, 1), min = Math.min(...data, 0);
  const rng = max - min || 1;
  const pts = data.map((v, i) => ({ x: i / (data.length - 1) * (w - 2) + 1, y: h - 3 - (v - min) / rng * (h - 6) }));
  const line = smoothPath(pts);
  const area = line + ` L ${w - 1},${h} L 1,${h} Z`;
  return (
    <svg width={w} height={h} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <linearGradient id={uid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#${uid})`} />}
      <path d={line} fill="none" stroke={color} strokeWidth={strokeW} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ---- Radial gauge (CPU / utilization) ---- */
function Gauge({ value, size = 120, label = 'CPU', sub = '', thickness = 9 }) {
  const r = (size - thickness) / 2 - 2;
  const cx = size / 2, cy = size / 2;
  const start = 135, sweep = 270;
  const frac = Math.max(0, Math.min(100, value)) / 100;
  const col = value >= 85 ? 'var(--danger)' : value >= 70 ? 'var(--warn)' : 'var(--accent)';
  const polar = (deg) => { const a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  function arc(a0, a1) {
    const [x0, y0] = polar(a0), [x1, y1] = polar(a1);
    const large = (a1 - a0) > 180 ? 1 : 0;
    return `M ${x0},${y0} A ${r},${r} 0 ${large} 1 ${x1},${y1}`;
  }
  return (
    <svg width={size} height={size} style={{ display: 'block' }}>
      <path d={arc(start, start + sweep)} fill="none" stroke="var(--border)" strokeWidth={thickness} strokeLinecap="round" />
      <path d={arc(start, start + sweep * frac)} fill="none" stroke={col} strokeWidth={thickness} strokeLinecap="round"
        style={{ transition: 'all .6s cubic-bezier(.2,.7,.3,1)' }} />
      <text x={cx} y={cy - 2} textAnchor="middle" fontSize={size * 0.26} fontWeight="800" fill="var(--text)"
        fontFamily="var(--mono)">{Math.round(value)}<tspan fontSize={size * 0.12} fontWeight="600" fill="var(--text-3)">%</tspan></text>
      <text x={cx} y={cy + size * 0.16} textAnchor="middle" fontSize={size * 0.1} fontWeight="600" fill="var(--text-3)"
        letterSpacing="0.5">{label}</text>
    </svg>
  );
}

/* ---- Donut for status split ---- */
function Donut({ segments, size = 132, thickness = 16, center }) {
  const r = (size - thickness) / 2;
  const cx = size / 2, cy = size / 2;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const circ = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg width={size} height={size} style={{ display: 'block', transform: 'rotate(-90deg)' }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--border-faint)" strokeWidth={thickness} />
      {segments.map((s, i) => {
        const len = s.value / total * circ;
        const el = (
          <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth={thickness}
            strokeDasharray={`${len} ${circ - len}`} strokeDashoffset={-acc} strokeLinecap="butt"
            style={{ transition: 'stroke-dasharray .6s ease' }} />
        );
        acc += len;
        return el;
      })}
      {center}
    </svg>
  );
}

/* ---- Mini horizontal bar ---- */
function Bar({ value, max, color = 'var(--accent)', h = 6, track = 'var(--border-faint)' }) {
  return (
    <div style={{ background: track, borderRadius: 99, height: h, width: '100%', overflow: 'hidden' }}>
      <div style={{ width: Math.max(2, Math.min(100, value / max * 100)) + '%', height: '100%', background: color,
        borderRadius: 99, transition: 'width .6s cubic-bezier(.2,.7,.3,1)' }}></div>
    </div>
  );
}

Object.assign(window, { useWidth, smoothPath, AreaChart, LiveTraffic, Sparkline, Gauge, Donut, Bar });
