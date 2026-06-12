/* MikroDash — Web Terminal + Ping + Traceroute */
function TerminalPage({ go, routerId }) {
  const routers = window.MD.ROUTERS.filter(r => r.status !== 'offline');
  const [rid, setRid] = useState(routerId || routers[0].id);
  const [mode, setMode] = useState('terminal');
  const r = window.MD.ROUTERS.find(x => x.id === rid) || routers[0];

  return (
    <div className="page anim-up" style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%' }}>
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 21, fontWeight: 800 }}>Tools</h1>
          <p className="muted" style={{ margin: '3px 0 0', fontSize: 13 }}>Web terminal, ping & traceroute · executed from device · history saved</p>
        </div>
        <div className="row gap-8">
          <select className="input" style={{ width: 'auto', minWidth: 180 }} value={rid} onChange={e => setRid(e.target.value)}>
            {routers.map(x => <option key={x.id} value={x.id}>{x.name} ({x.ip})</option>)}
          </select>
          <div className="seg">
            {[['terminal', 'Terminal'], ['ping', 'Ping'], ['trace', 'Traceroute']].map(([m, l]) => <button key={m} className={mode === m ? 'active' : ''} onClick={() => setMode(m)}>{l}</button>)}
          </div>
        </div>
      </div>

      {mode === 'terminal' && <WebTerminal r={r} key={'t' + rid} />}
      {mode === 'ping' && <PingTool r={r} key={'p' + rid} />}
      {mode === 'trace' && <TraceTool r={r} key={'tr' + rid} />}
    </div>
  );
}

const PROMPT = (r) => `[admin@${r.name}] > `;
function WebTerminal({ r }) {
  const [lines, setLines] = useState(() => ([
    { t: 'sys', c: `MikroDash web terminal — connected to ${r.name} (${r.ip}) via API :8728` },
    { t: 'sys', c: `RouterOS ${r.ver}  ·  session encrypted  ·  type "help" for demo commands` },
  ]));
  const [val, setVal] = useState('');
  const [hist, setHist] = useState(['/interface print', '/system resource print', '/ip address print']);
  const [hi, setHi] = useState(-1);
  const bodyRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight; }, [lines]);

  function respond(cmd) {
    const c = cmd.trim();
    if (!c) return [];
    if (c === 'help') return [{ t: 'out', c: 'Demo commands: /interface print · /system resource print · /ip address print · /ping · clear' }];
    if (c === 'clear') { setTimeout(() => setLines([]), 0); return []; }
    if (c.startsWith('/interface print')) return [{ t: 'out', c:
`Flags: D - dynamic, X - disabled, R - running
 #   NAME              TYPE      ACTUAL-MTU  L2MTU  MAX-L2MTU
 0 R sfp-sfpplus1      ether          1500   1580      4074
 1 R sfp-sfpplus2      ether          1500   1580      4074
 2 R ether3            ether          1500   1580      4074
 3 X ether4            ether          1500   1580      4074
 4 R bridge            bridge         1500   1580` }];
    if (c.startsWith('/system resource')) return [{ t: 'out', c:
`               uptime: ${fmtUptime(r.uptimeMin)}
              version: ${r.ver} (stable)
           cpu-load: ${r.cpu}%
   free-memory: ${(512 - r.mem * 4)}MiB
  total-memory: 512MiB
     board-name: ${r.model}
       cpu-count: 4` }];
    if (c.startsWith('/ip address')) return [{ t: 'out', c:
`Flags: X - disabled, I - invalid, D - dynamic
 #   ADDRESS            NETWORK         INTERFACE
 0   ${r.ip}/24      ${r.ip.split('.').slice(0,3).join('.')}.0   bridge
 1   172.16.0.1/30      172.16.0.0      sfp-sfpplus1` }];
    return [{ t: 'err', c: `bad command name "${c.split(' ')[0]}" (line 1 column 1)` }];
  }

  function submit() {
    const cmd = val;
    if (!cmd.trim()) return;
    setLines(l => [...l, { t: 'cmd', c: cmd }]);
    setHist(h => [cmd, ...h].slice(0, 30)); setHi(-1);
    const out = respond(cmd);
    setVal('');
    if (out.length) setTimeout(() => setLines(l => [...l, ...out]), 120);
  }
  function onKey(e) {
    if (e.key === 'Enter') submit();
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(i => { const n = Math.min(i + 1, hist.length - 1); setVal(hist[n] || ''); return n; }); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setHi(i => { const n = Math.max(i - 1, -1); setVal(n === -1 ? '' : hist[n]); return n; }); }
  }

  return (
    <div className="term-grid">
      <div className="card term" onClick={() => inputRef.current?.focus()}>
        <div className="term-head">
          <span className="row gap-6"><span style={{ width: 10, height: 10, borderRadius: 99, background: '#ff5f57' }}></span><span style={{ width: 10, height: 10, borderRadius: 99, background: '#febc2e' }}></span><span style={{ width: 10, height: 10, borderRadius: 99, background: '#28c840' }}></span></span>
          <span className="mono" style={{ fontSize: 12, color: 'var(--text-3)' }}>admin@{r.name} — :8728</span>
          <span className="badge badge-ok" style={{ marginLeft: 'auto', fontSize: 10 }}><span className="dot dot-live" style={{ background: 'var(--ok)', color: 'var(--ok)' }}></span>connected</span>
        </div>
        <div className="term-body" ref={bodyRef}>
          {lines.map((l, i) => (
            <div key={i} className="term-line">
              {l.t === 'cmd' && <span><span style={{ color: '#5fb3ff' }}>{PROMPT(r)}</span><span style={{ color: '#e8edf2' }}>{l.c}</span></span>}
              {l.t === 'out' && <pre className="term-out">{l.c}</pre>}
              {l.t === 'sys' && <span style={{ color: '#6b7989' }}>{l.c}</span>}
              {l.t === 'err' && <span style={{ color: '#ff8d8d' }}>{l.c}</span>}
            </div>
          ))}
          <div className="term-line row" style={{ alignItems: 'center' }}>
            <span style={{ color: '#5fb3ff', whiteSpace: 'pre' }}>{PROMPT(r)}</span>
            <input ref={inputRef} className="term-input" value={val} onChange={e => setVal(e.target.value)} onKeyDown={onKey} autoFocus spellCheck={false} />
          </div>
        </div>
      </div>

      <Panel title="Command history" icon="history" subtitle="Saved per router · with user & time">
        <div className="col gap-6">
          {hist.slice(0, 12).map((h, i) => (
            <div key={i} className="row gap-8 toprow" style={{ padding: '7px 8px', borderRadius: 8, cursor: 'pointer' }} onClick={() => { setVal(h); inputRef.current?.focus(); }}>
              <Icon name="chevronRight" size={13} style={{ color: 'var(--text-3)' }} />
              <span className="mono" style={{ fontSize: 11.5, flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h}</span>
              <span className="muted" style={{ fontSize: 10.5 }}>{i + 1}m</span>
            </div>
          ))}
        </div>
        <hr className="div" style={{ margin: '12px 0' }} />
        <div className="muted" style={{ fontSize: 11.5, display: 'flex', gap: 6 }}><Icon name="shield" size={14} />Access: super admin, admin, NOC · permissions: open terminal, send command.</div>
      </Panel>
    </div>
  );
}

function PingTool({ r }) {
  const [host, setHost] = useState('8.8.8.8');
  const [out, setOut] = useState([]);
  const [running, setRunning] = useState(false);
  const timer = useRef(null);

  function start() {
    if (running) { clearInterval(timer.current); setRunning(false); return; }
    setOut([]); setRunning(true);
    let n = 0;
    timer.current = setInterval(() => {
      n++;
      const lost = Math.random() < 0.06;
      const ms = (8 + Math.random() * 26).toFixed(1);
      setOut(o => [...o, lost
        ? { lost: true, c: `request timed out` }
        : { c: `64 byte ping reply from ${host}: ttl=57 time=${ms}ms`, ms: +ms }]);
      if (n >= 8) { clearInterval(timer.current); setRunning(false); }
    }, 520);
  }
  useEffect(() => () => clearInterval(timer.current), []);
  const got = out.filter(o => !o.lost);
  const avg = got.length ? (got.reduce((s, o) => s + o.ms, 0) / got.length).toFixed(1) : '—';

  return (
    <ToolShell r={r} icon="ping" title="Ping from device"
      controls={<>
        <div className="search" style={{ flex: 1 }}><Icon name="target" /><input className="input" value={host} onChange={e => setHost(e.target.value)} placeholder="host or IP" /></div>
        <button className={'btn ' + (running ? 'btn-danger' : 'btn-primary')} onClick={start}><Icon name={running ? 'stop' : 'play'} size={14} />{running ? 'Stop' : 'Ping'}</button>
      </>}
      stats={[['Sent', out.length], ['Received', got.length], ['Loss', out.length ? Math.round((out.length - got.length) / out.length * 100) + '%' : '0%'], ['Avg', avg + (avg !== '—' ? 'ms' : '')]]}>
      {out.length === 0 && !running && <div className="muted center" style={{ padding: 30 }}>Enter a target and start ping from {r.name}.</div>}
      {out.map((o, i) => <div key={i} className="term-line mono" style={{ color: o.lost ? '#ff8d8d' : '#cfe3ff' }}>{o.c}</div>)}
      {running && <div className="term-line mono" style={{ color: '#6b7989' }}>pinging from {r.ip}…</div>}
    </ToolShell>
  );
}

function TraceTool({ r }) {
  const [host, setHost] = useState('1.1.1.1');
  const [out, setOut] = useState([]);
  const [running, setRunning] = useState(false);
  const timer = useRef(null);
  const hops = ['10.10.1.1', '172.16.0.1', '103.94.12.1', '218.100.44.9', '202.40.16.2', '1.1.1.1'];

  function start() {
    if (running) return;
    setOut([]); setRunning(true);
    let n = 0;
    timer.current = setInterval(() => {
      const ip = hops[n] || (Math.floor(Math.random() * 223) + 1) + '.' + Math.floor(Math.random() * 255) + '.0.1';
      const t = (n * 6 + 4 + Math.random() * 9).toFixed(1);
      setOut(o => [...o, { hop: n + 1, ip, t }]);
      n++;
      if (n >= hops.length) { clearInterval(timer.current); setRunning(false); }
    }, 480);
  }
  useEffect(() => () => clearInterval(timer.current), []);

  return (
    <ToolShell r={r} icon="route" title="Traceroute from device"
      controls={<>
        <div className="search" style={{ flex: 1 }}><Icon name="target" /><input className="input" value={host} onChange={e => setHost(e.target.value)} placeholder="host or IP" /></div>
        <button className="btn btn-primary" onClick={start} disabled={running}><Icon name="play" size={14} />Trace</button>
      </>}
      stats={[['Hops', out.length], ['Target', host], ['Status', running ? 'tracing…' : out.length ? 'complete' : 'idle']]}>
      {out.length === 0 && !running && <div className="muted center" style={{ padding: 30 }}>Trace the path from {r.name} to a destination.</div>}
      {out.map((o, i) => (
        <div key={i} className="term-line mono row gap-12" style={{ color: '#cfe3ff' }}>
          <span style={{ color: '#6b7989', width: 24 }}>{String(o.hop).padStart(2, ' ')}</span>
          <span style={{ width: 130 }}>{o.ip}</span>
          <span style={{ color: '#8fd6a8' }}>{o.t} ms</span>
        </div>
      ))}
      {running && <div className="term-line mono" style={{ color: '#6b7989' }}>resolving next hop…</div>}
    </ToolShell>
  );
}

function ToolShell({ r, icon, title, controls, stats, children }) {
  return (
    <div className="term-grid">
      <div className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: 12, borderBottom: '1px solid var(--border-faint)', display: 'flex', gap: 8, alignItems: 'center' }}>{controls}</div>
        <div className="term-body" style={{ flex: 1 }}>{children}</div>
      </div>
      <Panel title={title} icon={icon} subtitle={'Source: ' + r.name + ' · ' + r.ip}>
        <div className="col gap-10">
          {stats.map(([l, v], i) => (
            <div key={i} className="row" style={{ justifyContent: 'space-between' }}>
              <span className="muted" style={{ fontSize: 12.5 }}>{l}</span>
              <span className="metric" style={{ fontWeight: 700, fontSize: 13 }}>{v}</span>
            </div>
          ))}
        </div>
        <hr className="div" style={{ margin: '12px 0' }} />
        <div className="muted" style={{ fontSize: 11.5, display: 'flex', gap: 6 }}><Icon name="history" size={14} />Output and history are stored: tool, target, time, user, source router.</div>
      </Panel>
    </div>
  );
}

window.TerminalPage = TerminalPage;
