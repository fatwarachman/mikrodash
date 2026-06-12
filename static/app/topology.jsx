/* MikroDash — Topology / Network Map */
function Topology({ go }) {
  const routers = window.MD.ROUTERS;
  // pick a curated set for the map
  const mapNodes = useMemo(() => {
    const picks = [routers[0], ...routers.slice(1, 12)];
    const cx = 470, cy = 300;
    const layout = [
      { x: cx, y: 90 },          // core top
      { x: cx - 230, y: 200 }, { x: cx + 230, y: 200 },
      { x: cx - 320, y: 360 }, { x: cx - 110, y: 360 }, { x: cx + 110, y: 360 }, { x: cx + 320, y: 360 },
      { x: cx - 380, y: 500 }, { x: cx - 190, y: 510 }, { x: cx + 30, y: 510 }, { x: cx + 240, y: 510 }, { x: cx + 400, y: 500 },
    ];
    return picks.map((r, i) => ({ ...r, x: layout[i] ? layout[i].x : 100 + i * 60, y: layout[i] ? layout[i].y : 120 }));
  }, []);

  const links = useMemo(() => {
    const trafVals = [8.6e9, 5.2e9, 920e6, 3.4e9, 6.1e9, 410e6, 1.8e9, 4.7e9, 260e6, 2.9e9, 7.3e9, 3.1e9];
    return [
      [0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6], [3, 7], [3, 8], [4, 9], [5, 10], [6, 11], [1, 2],
    ].map(([a, b], i) => ({ a, b, traf: trafVals[i], seed: i }));
  }, []);

  const [pos, setPos] = useState(() => Object.fromEntries(mapNodes.map(n => [n.id, { x: n.x, y: n.y }])));
  const [drag, setDrag] = useState(null);
  const [sel, setSel] = useState(null);
  const [tick, setTick] = useState(0);
  const svgRef = useRef(null);

  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 5000); return () => clearInterval(id); }, []);

  function onDown(e, id) {
    const pt = toSvg(e);
    const p = pos[id];
    setDrag({ id, dx: pt.x - p.x, dy: pt.y - p.y, moved: false });
    setSel(id);
  }
  function toSvg(e) {
    const svg = svgRef.current; const r = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    return { x: (e.clientX - r.left) / r.width * vb.width, y: (e.clientY - r.top) / r.height * vb.height };
  }
  function onMove(e) {
    if (!drag) return;
    const pt = toSvg(e);
    setPos(p => ({ ...p, [drag.id]: { x: pt.x - drag.dx, y: pt.y - drag.dy } }));
    setDrag(d => ({ ...d, moved: true }));
  }
  function onUp() { setDrag(null); }

  function autoLayout() {
    setPos(Object.fromEntries(mapNodes.map(n => [n.id, { x: n.x, y: n.y }])));
    window.MDswal.toast('Auto layout applied', 'success');
  }

  const selNode = sel ? mapNodes.find(n => n.id === sel) : null;
  const statusColor = s => s === 'online' ? 'var(--ok)' : s === 'warning' ? 'var(--warn)' : s === 'offline' ? 'var(--danger)' : 'var(--muted-status)';

  return (
    <div className="page anim-up" style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%' }}>
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 21, fontWeight: 800 }}>Network Topology</h1>
          <p className="muted" style={{ margin: '3px 0 0', fontSize: 13 }}>Jakarta Metro · 12 nodes · live link traffic every 5s</p>
        </div>
        <div className="row gap-8">
          <select className="input" style={{ width: 'auto' }} defaultValue="metro"><option value="metro">Jakarta Metro</option><option>Backbone Core</option><option>Surabaya POP</option><option>+ New map…</option></select>
          <button className="btn btn-ghost" onClick={autoLayout}><Icon name="grid" size={15} />Auto layout</button>
          <button className="btn btn-ghost" onClick={() => window.MDswal.info('Embed map', 'Generate an embeddable, read-only HTML widget with a scoped token. Configure expiry and which objects are visible. Interactive but no write actions.')}><Icon name="link" size={15} />Embed</button>
          <button className="btn btn-ghost btn-icon" onClick={() => window.MDswal.info('Add node / link', 'Drag a router from the inventory onto the canvas, then draw a link and bind it to an interface on router A and router B.')}><Icon name="plus" size={16} /></button>
        </div>
      </div>

      <div className="topo-wrap">
        {/* canvas */}
        <div className="card" style={{ padding: 0, overflow: 'hidden', position: 'relative', flex: 1, minHeight: 480, background: 'var(--surface-2)' }}>
          {/* legend */}
          <div style={{ position: 'absolute', top: 12, left: 12, zIndex: 4, display: 'flex', gap: 8, flexWrap: 'wrap', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '7px 10px', boxShadow: 'var(--sh-sm)' }}>
            {[['online', 'Online'], ['warning', 'Warning'], ['offline', 'Offline'], ['unknown', 'Unknown']].map(([s, l]) => (
              <span key={s} className="row gap-6" style={{ fontSize: 11, fontWeight: 600 }}><span style={{ width: 9, height: 9, borderRadius: 99, background: statusColor(s) }}></span>{l}</span>
            ))}
          </div>
          <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 4 }}>
            <span className="badge badge-accent"><span className="dot dot-live" style={{ background: 'var(--accent)', color: 'var(--accent)' }}></span>live 5s</span>
          </div>

          <svg ref={svgRef} viewBox="0 0 940 620" style={{ width: '100%', height: '100%', cursor: drag ? 'grabbing' : 'default' }}
            onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp} onClick={e => { if (e.target === svgRef.current) setSel(null); }}>
            <defs>
              <pattern id="topogrid" width="34" height="34" patternUnits="userSpaceOnUse">
                <path d="M34 0H0V34" fill="none" stroke="var(--border-faint)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="940" height="620" fill="url(#topogrid)" />

            {/* links */}
            {links.map((lk, i) => {
              const A = pos[mapNodes[lk.a].id], B = pos[mapNodes[lk.b].id];
              if (!A || !B) return null;
              const live = (lk.traf * (0.7 + ((tick * (i + 3)) % 10) / 16));
              const both = mapNodes[lk.a].status !== 'offline' && mapNodes[lk.b].status !== 'offline';
              const w = both ? Math.max(1.5, Math.min(7, live / 1.6e9)) : 1.5;
              const util = Math.min(1, live / 8e9);
              const col = !both ? 'var(--muted-status)' : util > 0.8 ? 'var(--danger)' : util > 0.55 ? 'var(--warn)' : 'var(--accent)';
              const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
              return (
                <g key={i}>
                  <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={col} strokeWidth={w} strokeOpacity={both ? 0.85 : 0.35} strokeDasharray={both ? '' : '5 5'} strokeLinecap="round" />
                  {both && <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={col} strokeWidth={w} strokeOpacity="0.9" strokeDasharray="2 14" strokeLinecap="round">
                    <animate attributeName="stroke-dashoffset" from="16" to="0" dur="0.9s" repeatCount="indefinite" />
                  </line>}
                  {both && <g transform={`translate(${mx},${my})`}>
                    <rect x="-30" y="-9" width="60" height="17" rx="8" fill="var(--surface)" stroke="var(--border)" />
                    <text x="0" y="3" textAnchor="middle" fontSize="9.5" fontFamily="var(--mono)" fontWeight="600" fill="var(--text-2)">{window.MD.fmtBps(live).replace('bps', '')}</text>
                  </g>}
                </g>
              );
            })}

            {/* nodes */}
            {mapNodes.map((n, idx) => {
              const p = pos[n.id]; if (!p) return null;
              const c = statusColor(n.status);
              const isSel = sel === n.id;
              const isCore = idx === 0;
              const rad = isCore ? 30 : 25;
              return (
                <g key={n.id} transform={`translate(${p.x},${p.y})`} style={{ cursor: 'grab' }}
                  onMouseDown={e => onDown(e, n.id)}
                  onClick={e => { e.stopPropagation(); if (!drag?.moved) setSel(n.id); }}>
                  {isSel && <circle r={rad + 8} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="4 4"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="12s" repeatCount="indefinite" /></circle>}
                  {n.status === 'online' && <circle r={rad + 3} fill={c} opacity="0.16"><animate attributeName="r" values={`${rad + 3};${rad + 9};${rad + 3}`} dur="3s" repeatCount="indefinite" /></circle>}
                  <circle r={rad} fill="var(--surface)" stroke={c} strokeWidth="2.5" />
                  <g transform="translate(-10,-10)" style={{ color: c, pointerEvents: 'none' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d={isCore ? 'M5 3h14a2 2 0 012 2v4a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zM7 7h.01' : 'M5 14h14a2 2 0 012 2v3a2 2 0 01-2 2H5a2 2 0 01-2-2v-3a2 2 0 012-2zM12 14V9m0 0a3 3 0 110-6'} />
                    </svg>
                  </g>
                  <circle cx={rad - 6} cy={-(rad - 6)} r="5" fill={c} stroke="var(--surface)" strokeWidth="2" />
                  <text y={rad + 16} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--text)">{n.name}</text>
                  <text y={rad + 30} textAnchor="middle" fontSize="9.5" fontFamily="var(--mono)" fill="var(--text-3)">{n.status !== 'offline' ? n.cpu + '% cpu' : 'offline'}</text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* inspector */}
        <div className="topo-side card" style={{ padding: 0, width: 300, flexShrink: 0, overflow: 'auto' }}>
          {!selNode ? (
            <div className="center col gap-10 muted" style={{ padding: 40, textAlign: 'center', height: '100%' }}>
              <Icon name="topology" size={30} />
              <div style={{ fontSize: 13 }}>Click a node to inspect it,<br />or drag to rearrange.</div>
            </div>
          ) : (
            <div className="col" style={{ height: '100%' }}>
              <div style={{ padding: 16, borderBottom: '1px solid var(--border-faint)' }}>
                <div className="row gap-10" style={{ marginBottom: 8 }}>
                  <span style={{ width: 38, height: 38, borderRadius: 9, background: 'var(--surface-2)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: statusColor(selNode.status) }}><Icon name="router" size={20} /></span>
                  <div><div style={{ fontWeight: 700, fontSize: 14 }}>{selNode.name}</div><div className="muted mono" style={{ fontSize: 11.5 }}>{selNode.ip}</div></div>
                </div>
                <StatusBadge status={selNode.status} live={selNode.status === 'online'} />
              </div>
              <div style={{ padding: 16 }} className="col gap-12">
                <div className="kv">
                  <div><span>CPU</span><b className="metric" style={{ color: selNode.cpu >= 75 ? 'var(--warn)' : 'var(--text)' }}>{selNode.status !== 'offline' ? selNode.cpu + '%' : '—'}</b></div>
                  <div><span>Uptime</span><b className="metric">{selNode.status !== 'offline' ? fmtUptime(selNode.uptimeMin) : 'down'}</b></div>
                  <div><span>API</span><b style={{ color: selNode.api === 'up' ? 'var(--ok)' : 'var(--danger)' }}>{selNode.api}</b></div>
                  <div><span>SNMP</span><b style={{ color: selNode.snmp === 'up' ? 'var(--ok)' : 'var(--danger)' }}>{selNode.snmp}</b></div>
                </div>
                <hr className="div" />
                <div className="eyebrow">Quick actions</div>
                <div className="col gap-6">
                  <button className="btn btn-ghost" style={{ justifyContent: 'flex-start' }} onClick={() => go('router', selNode.id)}><Icon name="eye" size={15} />Open router detail</button>
                  <button className="btn btn-ghost" style={{ justifyContent: 'flex-start' }} onClick={() => window.MDswal.runScript(selNode.name)}><Icon name="bolt" size={15} />Push script / command</button>
                  <button className="btn btn-ghost" style={{ justifyContent: 'flex-start' }} onClick={() => go('terminal', selNode.id)}><Icon name="ping" size={15} />Ping / check status</button>
                  <button className="btn btn-ghost" style={{ justifyContent: 'flex-start' }} onClick={async () => { if (await window.MDswal.confirm({ title: 'Disable link interface?', text: 'This disables the uplink interface on ' + selNode.name + '.', confirm: 'Disable', danger: true })) window.MDswal.toast('Interface disabled', 'info'); }}><Icon name="slash" size={15} />Enable / disable link</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

window.Topology = Topology;
