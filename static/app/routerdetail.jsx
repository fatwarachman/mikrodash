/* MikroDash — Router Detail (tabbed) */
function RouterDetail({ id, go, tab, setTab }) {
  const r = window.MD.ROUTERS.find(x => x.id === id) || window.MD.ROUTERS[0];
  // Fetch real interfaces from API instead of mock data
  const [interfaces, setInterfaces] = useState([]);
  const [interfacesLoading, setInterfacesLoading] = useState(true);
  const backups = useMemo(() => window.MD.makeBackups(r), [r.id]);
  const logs = useMemo(() => window.MD.makeLogs(r), [r.id]);
  const tabs = ['overview', 'interfaces', 'charts', 'backup', 'logs'];

  // Load interfaces from API on mount and when r.id changes
  useEffect(() => {
    async function fetchInterfaces() {
      setInterfacesLoading(true);
      try {
        const res = await fetch(`/api/routers/${r.id}/interfaces`);
        if (res.ok) {
          const data = await res.json();
          // Normalize API response to match mock interface shape
          const normalized = data.map(iface => ({
            id: iface.id,
            name: iface.name,
            type: iface.type || 'ether',
            up: iface.oper_status === 'up',
            monitored: iface.monitor || false,
            important: iface.monitor || false,
            trafIn: iface.in_octet || 0,
            trafOut: iface.out_octet || 0,
            speed: iface.speed || 0,
            mac: iface.mac || '',
            comment: iface.description || '',
            lastChangeMin: iface.last_change || 0,
            errors: iface.in_errors || 0,
            drops: iface.out_discards || 0,
            admin_status: iface.admin_status || 'up',
            oper_status: iface.oper_status || 'down',
            seed: 0,
          }));
          setInterfaces(normalized);
        } else {
          // Fallback to empty list
          setInterfaces([]);
        }
      } catch (err) {
        console.error('Error fetching interfaces:', err);
        setInterfaces([]);
      } finally {
        setInterfacesLoading(false);
      }
    }
    fetchInterfaces();
  }, [r.id]);

  // Add interface handler
  async function handleAddInterface(name, type, speed, comment, monitor) {
    try {
      const res = await fetch(`/api/routers/${r.id}/interfaces`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          type,
          speed: speed ? parseInt(speed, 10) : 0,
          description: comment,
          monitor: monitor || false,
          oper_status: 'down'
        })
      });
      if (res.ok) {
        const data = await res.json();
        // Add new interface to local state
        setInterfaces(prev => [...prev, {
          id: data.id,
          name,
          type: type || 'ether',
          up: false,
          monitored: monitor || false,
          important: monitor || false,
          trafIn: 0,
          trafOut: 0,
          speed: speed ? parseInt(speed, 10) : 0,
          mac: '',
          comment: comment || '',
          lastChangeMin: 0,
          errors: 0,
          drops: 0,
          admin_status: 'up',
          oper_status: 'down',
          seed: 0,
        }]);
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error adding interface:', err);
      return false;
    }
  }

  // Delete interface handler
  async function handleDeleteInterface(ifaceId) {
    if (!confirm('Delete this interface?')) return;
    try {
      const res = await fetch(`/api/interfaces/${ifaceId}`, { method: 'DELETE' });
      if (res.ok) {
        setInterfaces(prev => prev.filter(i => i.id !== ifaceId));
      }
    } catch (err) {
      console.error('Error deleting interface:', err);
    }
  }

  return (
    <div className="page anim-up" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* header */}
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start' }}>
        <div className="row gap-12" style={{ minWidth: 0, flex: '1 1 320px', alignItems: 'flex-start' }}>
          <button className="btn btn-ghost btn-icon" onClick={() => go('routers')} style={{ flexShrink: 0 }}><Icon name="arrowLeft" size={16} /></button>
          <div style={{ width: 46, height: 46, borderRadius: 11, background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', flexShrink: 0 }}>
            <Icon name="router" size={24} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="row gap-10" style={{ flexWrap: 'wrap', alignItems: 'center' }}>
              <h1 style={{ fontSize: 20, fontWeight: 800, whiteSpace: 'nowrap' }}>{r.name}</h1>
              <StatusBadge status={r.status} live={r.status === 'online'} />
            </div>
            <div className="row muted" style={{ fontSize: 12.5, marginTop: 5, flexWrap: 'wrap', gap: '4px 8px', alignItems: 'center' }}>
              <span className="mono">{r.ip}</span><span className="muted">·</span><span>{r.model}</span><span className="muted">·</span><span>RouterOS {r.ver}</span>
              <span style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>{r.tags.map(t => <span key={t} className="tag">{t}</span>)}</span>
            </div>
          </div>
        </div>
        <div className="row gap-8" style={{ flexShrink: 0 }}>
          <button className="btn btn-ghost" onClick={() => go('terminal', r.id)}><Icon name="terminal" size={15} />Terminal</button>
          <button className="btn btn-ghost" onClick={() => window.MDswal.toast('Manual backup queued for ' + r.name)}><Icon name="backup" size={15} />Backup</button>
          <button className="btn btn-primary" onClick={() => window.MDswal.runScript(r.name)}><Icon name="bolt" size={15} />Run script</button>
        </div>
      </div>

      {/* tabs */}
      <div style={{ display: 'flex', gap: 2, borderBottom: '1px solid var(--border)', overflowX: 'auto' }}>
        {tabs.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            border: 'none', background: 'none', padding: '10px 14px', fontSize: 13.5, fontWeight: 600, cursor: 'pointer',
            color: tab === t ? 'var(--text)' : 'var(--text-3)', borderBottom: '2px solid ' + (tab === t ? 'var(--accent)' : 'transparent'),
            marginBottom: -1, textTransform: 'capitalize', whiteSpace: 'nowrap', transition: 'color .12s',
          }}>{t}</button>
        ))}
      </div>

      {tab === 'overview' && <OverviewTab r={r} interfaces={interfaces} go={go} setTab={setTab} />}
      {tab === 'interfaces' && <InterfacesTab r={r} interfaces={interfaces} loading={interfacesLoading} onAddInterface={handleAddInterface} onDeleteInterface={handleDeleteInterface} />}
      {tab === 'charts' && <ChartsTab r={r} interfaces={interfaces} />}
      {tab === 'backup' && <BackupTab r={r} backups={backups} />}
      {tab === 'logs' && <LogsTab r={r} logs={logs} />}
    </div>
  );
}

/* ---------- Overview ---------- */
function OverviewTab({ r, interfaces, go, setTab }) {
  const dual = (
    <div className="row gap-8">
      <ConnPill kind="API" state={r.api} /><ConnPill kind="SNMP" state={r.snmp} />
    </div>
  );
  const issues = [];
  if (r.api === 'down' && r.snmp === 'up') issues.push('API unreachable — showing SNMP data only');
  if (r.snmp === 'down' && r.api === 'up') issues.push('SNMP not responding — showing API data only');
  if (r.cpu >= 75) issues.push('CPU sustained above 75%');
  if (r.ifDown > 0) issues.push(r.ifDown + ' monitored interface' + (r.ifDown > 1 ? 's' : '') + ' down');
  if (!r.backupOk) issues.push('Last scheduled backup failed');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {issues.length > 0 && (
        <div className="card" style={{ padding: '12px 16px', borderColor: r.status === 'offline' ? 'var(--danger)' : 'var(--warn)', background: r.status === 'offline' ? 'var(--danger-soft)' : 'var(--warn-soft)', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <span style={{ color: r.status === 'offline' ? 'var(--danger)' : 'var(--warn)', marginTop: 1 }}><Icon name="alert" size={18} /></span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, color: r.status === 'offline' ? 'var(--danger)' : 'var(--warn)' }}>Health issues detected</div>
            <ul style={{ margin: '4px 0 0', paddingLeft: 16, fontSize: 12.5, color: 'var(--text-2)' }}>{issues.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </div>
        </div>
      )}

      <div className="ov-grid">
        {/* system resource */}
        <Panel title="System resource" icon="chip">
          <div className="row" style={{ justifyContent: 'space-around', gap: 8, flexWrap: 'wrap' }}>
            <div className="center col gap-4"><Gauge value={r.status === 'offline' ? 0 : r.cpu} label="CPU" size={108} /></div>
            <div className="center col gap-4"><Gauge value={r.status === 'offline' ? 0 : r.mem} label="MEMORY" size={108} /></div>
            <div className="center col" style={{ gap: 2 }}>
              <div className="metric" style={{ fontSize: 26, fontWeight: 800, color: r.temp >= 55 ? 'var(--warn)' : 'var(--text)' }}>{r.status === 'offline' ? '—' : r.temp + '°'}</div>
              <div className="muted" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.5px' }}>TEMP</div>
            </div>
          </div>
          <hr className="div" style={{ margin: '14px 0' }} />
          <div className="kv">
            <div><span>Uptime</span><b className="metric">{r.status === 'offline' ? 'down' : fmtUptime(r.uptimeMin)}</b></div>
            <div><span>Board</span><b>{r.model.slice(0, 20)}</b></div>
            <div><span>RouterOS</span><b className="mono">{r.ver}</b></div>
            <div><span>Last seen</span><b>{window.MD.relTime(r.lastSeenMin)}</b></div>
          </div>
        </Panel>

        {/* connectivity */}
        <Panel title="Connectivity & sources" icon="wifi">
          <div className="col gap-12">
            {[['API', r.api, ':8728 / :8729', 'command'], ['SNMP', r.snmp, 'v2c · community ••••', 'signal']].map(([k, st, sub, ic]) => (
              <div key={k} className="row gap-12" style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-faint)' }}>
                <span style={{ width: 34, height: 34, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', background: st === 'up' ? 'var(--ok-soft)' : 'var(--danger-soft)', color: st === 'up' ? 'var(--ok)' : 'var(--danger)' }}><Icon name={ic} size={17} /></span>
                <div style={{ flex: 1 }}>
                  <div className="row gap-8"><span style={{ fontWeight: 700, fontSize: 13 }}>{k}</span><StatusBadge status={st === 'up' ? 'online' : 'offline'} /></div>
                  <div className="muted mono" style={{ fontSize: 11, marginTop: 1 }}>{sub}</div>
                </div>
                <span className="metric muted" style={{ fontSize: 12 }}>{st === 'up' ? (12 + (r.seed % 80)) + 'ms' : 'timeout'}</span>
              </div>
            ))}
            <div className="muted" style={{ fontSize: 11.5, display: 'flex', gap: 6, alignItems: 'center' }}>
              <Icon name="info" size={13} style={{ flexShrink: 0 }} />Router is online if <b style={{ color: 'var(--text-2)' }}>API or SNMP</b> responds.
            </div>
          </div>
        </Panel>

        {/* interfaces summary */}
        <Panel title="Interfaces" icon="cable" actions={<button className="btn btn-ghost btn-sm" onClick={() => setTab('interfaces')}>Manage</button>}>
          <div className="row gap-16" style={{ marginBottom: 12 }}>
            <div><div className="kpi-num metric" style={{ fontSize: 24 }}>{interfaces.filter(i => i.up).length}</div><div className="muted" style={{ fontSize: 11 }}>up</div></div>
            <div><div className="kpi-num metric" style={{ fontSize: 24, color: r.ifDown ? 'var(--danger)' : 'var(--text)' }}>{interfaces.filter(i => !i.up).length}</div><div className="muted" style={{ fontSize: 11 }}>down</div></div>
            <div><div className="kpi-num metric" style={{ fontSize: 24, color: 'var(--accent)' }}>{interfaces.filter(i => i.monitored).length}</div><div className="muted" style={{ fontSize: 11 }}>monitored</div></div>
          </div>
          <div className="col" style={{ gap: 2 }}>
            {interfaces.filter(i => i.monitored).slice(0, 5).map(i => (
              <div key={i.id} className="row gap-8" style={{ padding: '5px 0', fontSize: 12.5 }}>
                <Dot status={i.up ? 'online' : 'offline'} size={7} />
                <span className="mono" style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.name}</span>
                {i.important && <span className="tag" style={{ fontSize: 10, flexShrink: 0 }}>important</span>}
                <span className="metric muted" style={{ fontSize: 11.5, whiteSpace: 'nowrap', flexShrink: 0 }}>{i.up ? window.MD.fmtBps(i.trafIn) : 'down'}</span>
              </div>
            ))}
          </div>
        </Panel>

        {/* live traffic */}
        <Panel title="Traffic — last hour" icon="activity" className="ov-span" actions={<span className="badge badge-accent"><span className="dot dot-live" style={{ background: 'var(--accent)', color: 'var(--accent)' }}></span>live</span>}>
          <LiveTraffic seed={r.seed} base={Math.max(r.trafIn, 1e8)} vol={r.trafIn * 0.12 + 2e7} points={60} range="1h" height={200} />
        </Panel>
      </div>
    </div>
  );
}

/* ---------- Interfaces ---------- */
function InterfacesTab({ r, interfaces, loading, onAddInterface, onDeleteInterface }) {
  const [q, setQ] = useState('');
  const [typeF, setTypeF] = useState('all');
  const [sel, setSel] = useState(new Set());
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('ether');
  const [newSpeed, setNewSpeed] = useState('');
  const [newComment, setNewComment] = useState('');
  const [newMonitor, setNewMonitor] = useState(false);
  const [adding, setAdding] = useState(false);

  const rows = interfaces.filter(i => (typeF === 'all' || i.type === typeF || (typeF === 'sfp' && i.type.includes('sfp'))) && (!q || i.name.includes(q) || (i.comment || '').includes(q)));
  function toggle(id) { setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; }); }

  async function submitAdd() {
    if (!newName.trim()) return;
    setAdding(true);
    const ok = await onAddInterface(newName.trim(), newType, newSpeed, newComment, newMonitor);
    setAdding(false);
    if (ok) {
      setShowAdd(false);
      setNewName(''); setNewType('ether'); setNewSpeed(''); setNewComment(''); setNewMonitor(false);
    }
  }

  if (loading) {
    return <div className="center muted" style={{ padding: 40 }}><Icon name="loader" size={24} style={{ animation: 'spin 1s linear infinite' }} /> Loading interfaces…</div>;
  }

  return (
    <div className="col gap-12">
      <div className="card" style={{ padding: 10, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <div className="search" style={{ flex: 1, minWidth: 180 }}><Icon name="search" /><input className="input" placeholder="Search interface or comment…" value={q} onChange={e => setQ(e.target.value)} /></div>
        <div className="seg">{['all', 'ether', 'sfp', 'vlan'].map(t => <button key={t} className={typeF === t ? 'active' : ''} onClick={() => setTypeF(t)} style={{ textTransform: 'uppercase', fontSize: 11 }}>{t}</button>)}</div>
        <button className="btn btn-ghost btn-icon" onClick={() => window.MDswal.info('Column chooser', 'Toggle: name, status, traffic in/out, rate, last change, type, comment, errors/drops, MAC, monitored.')}><Icon name="columns" size={16} /></button>
        <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}><Icon name="plus" size={14} />Add interface</button>
      </div>

      {/* Add Interface Modal */}
      {showAdd && (
        <div className="card anim-in" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14, borderColor: 'var(--accent)', background: 'var(--accent-soft)' }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>Add Interface</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="col gap-4">
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)' }}>Name *</label>
              <input className="input" placeholder="ether1" value={newName} onChange={e => setNewName(e.target.value)} />
            </div>
            <div className="col gap-4">
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)' }}>Type</label>
              <select className="input" value={newType} onChange={e => setNewType(e.target.value)}>
                <option value="ether">Ethernet</option>
                <option value="sfp">SFP</option>
                <option value="sfp-plus">SFP+</option>
                <option value="vlan">VLAN</option>
                <option value="bridge">Bridge</option>
                <option value="wlan">Wireless</option>
              </select>
            </div>
            <div className="col gap-4">
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)' }}>Speed (bps)</label>
              <input className="input" type="number" placeholder="1000000000 (1 Gbps)" value={newSpeed} onChange={e => setNewSpeed(e.target.value)} />
            </div>
            <div className="col gap-4">
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)' }}>Comment</label>
              <input className="input" placeholder="Description" value={newComment} onChange={e => setNewComment(e.target.value)} />
            </div>
          </div>
          <div className="row gap-8" style={{ alignItems: 'center' }}>
            <label style={{ fontSize: 13, cursor: 'pointer' }}>
              <input type="checkbox" checked={newMonitor} onChange={e => setNewMonitor(e.target.checked)} style={{ marginRight: 6 }} />Monitor this interface
            </label>
          </div>
          <div className="row gap-8" style={{ justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => { setShowAdd(false); setNewName(''); setNewType('ether'); setNewSpeed(''); setNewComment(''); setNewMonitor(false); }}>Cancel</button>
            <button className="btn btn-primary btn-sm" disabled={adding || !newName.trim()} onClick={submitAdd}>{adding ? 'Adding…' : 'Add interface'}</button>
          </div>
        </div>
      )}

      {sel.size > 0 && (
        <div className="card anim-in" style={{ padding: '10px 14px', display: 'flex', gap: 8, alignItems: 'center', borderColor: 'var(--accent)', background: 'var(--accent-soft)' }}>
          <span style={{ fontWeight: 600, fontSize: 13 }}>{sel.size} interfaces</span><div style={{ flex: 1 }}></div>
          <button className="btn btn-subtle btn-sm" onClick={() => window.MDswal.toast('Enabled ' + sel.size + ' interfaces')}><Icon name="check" size={14} />Enable</button>
          <button className="btn btn-subtle btn-sm" onClick={async () => { if (await window.MDswal.confirm({ title: 'Disable ' + sel.size + ' interfaces?', text: 'This may disrupt traffic on ' + r.name + '.', confirm: 'Disable', danger: true })) window.MDswal.toast('Disabled ' + sel.size + ' interfaces', 'info'); }}><Icon name="slash" size={14} />Disable</button>
          <button className="btn btn-subtle btn-sm" onClick={() => window.MDswal.info('Set comment', 'Apply a comment to all selected interfaces.')}><Icon name="edit" size={14} />Comment</button>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setSel(new Set())}><Icon name="x" size={14} /></button>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead><tr>
              <th style={{ width: 40 }}><input type="checkbox" checked={sel.size === rows.length && rows.length > 0} onChange={() => setSel(sel.size === rows.length ? new Set() : new Set(rows.map(r => r.id)))} /></th>
              <th>Interface</th><th style={{ width: 90 }}>Status</th><th style={{ width: 80 }}>Type</th>
              <th style={{ width: 150 }}>Traffic in / out</th><th style={{ width: 90 }}>Rate</th>
              <th>Comment</th><th style={{ width: 100 }}>Err / Drop</th><th style={{ width: 110 }}>Last change</th>
              <th style={{ width: 44 }}></th>
            </tr></thead>
            <tbody>
              {rows.length === 0 && !loading && (
                <tr><td colSpan={10} className="center muted" style={{ padding: 30 }}>No interfaces found. Click "Add interface" to add one.</td></tr>
              )}
              {rows.map(i => (
                <tr key={i.id} onClick={() => toggle(i.id)}>
                  <td onClick={e => e.stopPropagation()}><input type="checkbox" checked={sel.has(i.id)} onChange={() => toggle(i.id)} /></td>
                  <td><div className="row gap-8"><Icon name={i.type === 'vlan' ? 'layers' : i.type.includes('sfp') ? 'zap' : 'cable'} size={14} style={{ color: 'var(--text-3)' }} /><span className="mono" style={{ fontWeight: 600 }}>{i.name}</span>{i.important && <span className="tag" style={{ fontSize: 10 }}>important</span>}{i.monitored && <span className="badge badge-accent" style={{ fontSize: 9.5, padding: '1px 6px' }}>mon</span>}</div></td>
                  <td>{i.up ? <span className="badge badge-ok"><span className="dot"></span>up</span> : <span className="badge badge-danger"><span className="dot"></span>down</span>}</td>
                  <td><span className="tag mono" style={{ fontSize: 10.5 }}>{i.type}</span></td>
                  <td>{i.up ? <div className="col" style={{ gap: 3 }}>
                    <span className="metric" style={{ fontSize: 11.5 }}><span style={{ color: 'var(--c-in)' }}>↓</span> {window.MD.fmtBps(i.trafIn)}</span>
                    <span className="metric" style={{ fontSize: 11.5 }}><span style={{ color: 'var(--c-out)' }}>↑</span> {window.MD.fmtBps(i.trafOut)}</span>
                  </div> : <span className="muted">—</span>}</td>
                  <td className="metric muted" style={{ fontSize: 11.5 }}>{i.speed ? window.MD.fmtBps(i.speed).replace('bps', '') : 'auto'}</td>
                  <td className="muted mono" style={{ fontSize: 11.5 }}>{i.comment || '—'}</td>
                  <td>{i.up ? <span className="metric" style={{ fontSize: 11.5, color: (i.errors + i.drops) > 100 ? 'var(--warn)' : 'var(--text-3)' }}>{i.errors} / {i.drops}</span> : <span className="muted">—</span>}</td>
                  <td className="muted" style={{ fontSize: 11.5 }}>{window.MD.relTime(i.lastChangeMin)}</td>
                  <td onClick={e => e.stopPropagation()}>
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={() => onDeleteInterface(i.id)} style={{ color: 'var(--danger)' }}><Icon name="trash" size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ---------- Charts ---------- */
function ChartsTab({ r, interfaces }) {
  const [range, setRange] = useState('24h');
  const monitored = interfaces.filter(i => i.monitored).slice(0, 4);
  return (
    <div className="col gap-16">
      <Panel title="Total traffic" icon="activity" pad={false}
        actions={<div className="seg">{['1h', '6h', '24h', '7d', '30d', 'custom'].map(x => <button key={x} className={range === x ? 'active' : ''} onClick={() => setRange(x)}>{x}</button>)}</div>}>
        <div style={{ padding: '14px 16px' }}>
          <LiveTraffic seed={r.seed + 1} base={Math.max(r.trafIn, 1e8)} vol={r.trafIn * 0.12 + 2e7} points={range === '1h' ? 60 : 90} range={range} height={300} />
        </div>
      </Panel>
      <div className="charts-grid">
        {monitored.map(i => (
          <Panel key={i.id} title={i.name} subtitle={i.comment || i.type} icon="cable" pad={false}>
            <div style={{ padding: '12px 14px' }}>
              <AreaChart series={window.MD.genSeries(60, Math.max(i.trafIn, 5e7), i.trafIn * 0.15 + 1e7, i.seed)} range={range} height={150} />
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}

/* ---------- Backup ---------- */
function BackupTab({ r, backups }) {
  const [a, setA] = useState(0); const [b, setB] = useState(1);
  return (
    <div className="bk-grid">
      <Panel title="Backup history" icon="history" subtitle="Showing last 5 versions · 90-day retention"
        actions={<button className="btn btn-primary btn-sm" onClick={() => window.MDswal.toast('Manual backup queued')}><Icon name="backup" size={14} />Back up now</button>}>
        <div className="col gap-8">
          {backups.map((bk, i) => (
            <div key={bk.id} className="row gap-12" style={{ padding: '11px 12px', borderRadius: 10, border: '1px solid var(--border-faint)', background: 'var(--surface-2)' }}>
              <span style={{ width: 34, height: 34, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', background: bk.status === 'failed' ? 'var(--danger-soft)' : 'var(--accent-soft)', color: bk.status === 'failed' ? 'var(--danger)' : 'var(--accent)' }}><Icon name={bk.status === 'failed' ? 'alert' : 'fileText'} size={16} /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="row gap-8"><span style={{ fontWeight: 600, fontSize: 13 }}>{r.name}{bk.fmt}</span><span className="tag mono" style={{ fontSize: 10 }}>{bk.fmt}</span>{i === 0 && bk.status !== 'failed' && <span className="badge badge-ok" style={{ fontSize: 10 }}>latest</span>}{bk.status === 'failed' && <span className="badge badge-danger" style={{ fontSize: 10 }}>failed</span>}</div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>{window.MD.relTime(bk.ago)} · {window.MD.fmtBytes(bk.size)} · {bk.trigger} · {bk.dest}{bk.changes > 0 && ' · ' + bk.changes + ' changes'}</div>
              </div>
              <button className="btn btn-ghost btn-sm btn-icon" onClick={() => window.MDswal.toast('Downloading ' + bk.fmt)}><Icon name="download" size={14} /></button>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Diff between versions" icon="layers">
        <div className="row gap-8" style={{ marginBottom: 12 }}>
          <select className="input" value={a} onChange={e => setA(+e.target.value)}>{backups.map((bk, i) => <option key={i} value={i}>{window.MD.relTime(bk.ago)} ({bk.fmt})</option>)}</select>
          <span className="muted"><Icon name="arrowRight" size={14} /></span>
          <select className="input" value={b} onChange={e => setB(+e.target.value)}>{backups.map((bk, i) => <option key={i} value={i}>{window.MD.relTime(bk.ago)} ({bk.fmt})</option>)}</select>
        </div>
        <pre className="diff">
{`  /ip firewall filter
- add chain=forward action=drop comment="old-rule"
+ add chain=forward action=accept comment="allow-mgmt" \\
+     src-address=10.10.0.0/16
  /ip address
- add address=192.168.88.1/24 interface=ether1
+ add address=10.10.1.1/24 interface=ether1 comment="mgmt"
  /system ntp client
+ set enabled=yes servers=id.pool.ntp.org
  /interface bridge port
  add bridge=bridge interface=ether3`}
        </pre>
        <div className="row gap-16" style={{ marginTop: 10, fontSize: 12 }}>
          <span style={{ color: 'var(--ok)' }}>+ 4 added</span><span style={{ color: 'var(--danger)' }}>− 3 removed</span><span className="muted">2 unchanged</span>
        </div>
      </Panel>
    </div>
  );
}

/* ---------- Logs ---------- */
function LogsTab({ r, logs }) {
  const [lvl, setLvl] = useState('all');
  const rows = logs.filter(l => lvl === 'all' || l.lvl === lvl);
  const col = { INFO: 'var(--accent)', WARN: 'var(--warn)', ERROR: 'var(--danger)', DEBUG: 'var(--text-3)' };
  return (
    <Panel title="Application logs" icon="fileText" subtitle="MikroDash collector & job logs for this router"
      actions={<div className="seg">{['all', 'INFO', 'WARN', 'ERROR'].map(l => <button key={l} className={lvl === l ? 'active' : ''} onClick={() => setLvl(l)} style={{ fontSize: 11 }}>{l}</button>)}</div>}>
      <div className="logbox">
        {rows.map((l, i) => (
          <div key={i} className="row gap-12 logline">
            <span className="mono muted" style={{ fontSize: 11.5, width: 64, flexShrink: 0 }}>{window.MD.relTime(l.min)}</span>
            <span className="mono" style={{ fontSize: 10.5, fontWeight: 700, width: 48, color: col[l.lvl], flexShrink: 0 }}>{l.lvl}</span>
            <span className="mono" style={{ fontSize: 12, color: 'var(--text-2)' }}>{l.msg}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

window.RouterDetail = RouterDetail;
