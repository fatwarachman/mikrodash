/* MikroDash — Router List */
function RouterList({ go }) {
  const all = window.MD.ROUTERS;
  const [q, setQ] = useState('');
  const [statusF, setStatusF] = useState('all');
  const [groupF, setGroupF] = useState('all');
  const [sort, setSort] = useState({ k: 'name', dir: 1 });
  const [sel, setSel] = useState(new Set());
  const [deletingId, setDeletingId] = useState(null);

  // Delete router handler
  async function handleDelete(e, router) {
    e.stopPropagation();
    if (!confirm(`Delete router "${router.name}" (${router.ip})?`)) return;
    setDeletingId(router.id);
    try {
      const res = await fetch('/api/routers/' + router.id, { method: 'DELETE' });
      if (res.ok) {
        window.MD.ROUTERS = window.MD.ROUTERS.filter(r => r.id !== router.id);
        window.__mikdashRefresh && window.__mikdashRefresh();
      } else {
        alert('Gagal menghapus router');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
    setDeletingId(null);
  }

  const rows = useMemo(() => {
    let r = all.filter(x =>
      (statusF === 'all' || x.status === statusF) &&
      (groupF === 'all' || x.group === groupF) &&
      (!q || x.name.includes(q.toLowerCase()) || x.ip.includes(q) || x.group.toLowerCase().includes(q.toLowerCase())));
    r = [...r].sort((a, b) => {
      let A = a[sort.k], B = b[sort.k];
      if (typeof A === 'string') return A.localeCompare(B) * sort.dir;
      return (A - B) * sort.dir;
    });
    return r;
  }, [all, q, statusF, groupF, sort]);

  const c = window.MD.counts();
  function toggleSort(k) { setSort(s => s.k === k ? { k, dir: -s.dir } : { k, dir: 1 }); }
  function toggleSel(id) { setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; }); }
  function toggleAll() { setSel(s => s.size === rows.length ? new Set() : new Set(rows.map(r => r.id))); }

  const Th = ({ k, children, w }) => (
    <th onClick={() => toggleSort(k)} style={{ cursor: 'pointer', width: w, userSelect: 'none' }}>
      <span className="row gap-4" style={{ color: sort.k === k ? 'var(--text)' : undefined }}>{children}
        {sort.k === k && <Icon name={sort.dir > 0 ? 'chevronDown' : 'chevronRight'} size={12} style={{ transform: sort.dir > 0 ? '' : 'rotate(-90deg)' }} />}</span>
    </th>
  );

  return (
    <div className="page anim-up" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 21, fontWeight: 800 }}>Routers</h1>
          <p className="muted" style={{ margin: '3px 0 0', fontSize: 13 }}>{c.total} devices · {c.online} online · {c.warning} warning · {c.offline} offline</p>
        </div>
        <div className="row gap-8">
          <button className="btn btn-ghost" onClick={() => window.MDswal.info('Import CSV', 'Bulk-add routers from a CSV with columns: name, IP, API port, username, password, SNMP community, group, note, tags.')}><Icon name="upload" size={15} />Import CSV</button>
          <button className="btn btn-primary" onClick={() => window.MDswal.addRouter()}><Icon name="plus" size={16} />Add router</button>
        </div>
      </div>

      {/* filter bar */}
      <div className="card" style={{ padding: 10, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <div className="search" style={{ flex: 1, minWidth: 200 }}>
          <Icon name="search" />
          <input className="input" placeholder="Search name, IP, group…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <div className="seg">
          {['all', 'online', 'warning', 'offline'].map(s => <button key={s} className={statusF === s ? 'active' : ''} onClick={() => setStatusF(s)} style={{ textTransform: 'capitalize' }}>{s}</button>)}
        </div>
        <select className="input" style={{ width: 'auto', minWidth: 120 }} value={groupF} onChange={e => setGroupF(e.target.value)}>
          <option value="all">All groups</option>
          {window.MD.GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        <button className="btn btn-ghost btn-icon" title="Columns" onClick={() => window.MDswal.info('Column chooser', 'Toggle visible columns: Name, IP, Status, API, SNMP, CPU, Uptime, Group, Last seen, Version, Model, Tags.')}><Icon name="columns" size={16} /></button>
      </div>

      {/* bulk bar */}
      {sel.size > 0 && (
        <div className="card anim-in" style={{ padding: '10px 14px', display: 'flex', gap: 10, alignItems: 'center', borderColor: 'var(--accent)', background: 'var(--accent-soft)' }}>
          <span style={{ fontWeight: 600, fontSize: 13 }}>{sel.size} selected</span>
          <div style={{ flex: 1 }}></div>
          <button className="btn btn-subtle btn-sm" onClick={() => window.MDswal.toast('Queued backup for ' + sel.size + ' routers')}><Icon name="backup" size={14} />Backup</button>
          <button className="btn btn-subtle btn-sm" onClick={() => go('jobs')}><Icon name="bolt" size={14} />Push script</button>
          <button className="btn btn-subtle btn-sm" onClick={() => window.MDswal.info('Bulk monitored interfaces', 'Set which interfaces are monitored across all selected routers at once.')}><Icon name="cable" size={14} />Set monitored</button>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setSel(new Set())}><Icon name="x" size={14} /></button>
        </div>
      )}

      {/* table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: 40 }}><input type="checkbox" checked={sel.size === rows.length && rows.length > 0} onChange={toggleAll} onClick={e => e.stopPropagation()} /></th>
                <Th k="name">Router</Th>
                <Th k="ip" w={130}>IP address</Th>
                <Th k="status" w={110}>Status</Th>
                <th style={{ width: 120 }}>API / SNMP</th>
                <Th k="cpu" w={120}>CPU</Th>
                <Th k="uptimeMin" w={110}>Uptime</Th>
                <Th k="group" w={110}>Group</Th>
                <Th k="lastSeenMin" w={100}>Last seen</Th>
                <Th k="ver" w={90}>Version</Th>
                <th style={{ width: 44 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} onClick={() => go('router', r.id)}>
                  <td onClick={e => { e.stopPropagation(); toggleSel(r.id); }}><input type="checkbox" checked={sel.has(r.id)} readOnly /></td>
                  <td>
                    <div className="row gap-10">
                      <Dot status={r.status} live={r.status === 'online'} />
                      <div>
                        <div style={{ fontWeight: 600 }}>{r.name}</div>
                        <div className="muted" style={{ fontSize: 11 }}>{r.site} · {r.model.slice(0, 16)}</div>
                      </div>
                    </div>
                  </td>
                  <td className="mono" style={{ fontSize: 12.5 }}>{r.ip}</td>
                  <td><StatusBadge status={r.status} live={r.status === 'online'} /></td>
                  <td>
                    <div className="row gap-4">
                      <span className="tt" title={'API ' + r.api}><span style={{ width: 9, height: 9, borderRadius: 3, display: 'inline-block', background: r.api === 'up' ? 'var(--ok)' : 'var(--danger)' }}></span></span>
                      <span style={{ fontSize: 10, color: 'var(--text-3)', marginRight: 4 }}>API</span>
                      <span className="tt" title={'SNMP ' + r.snmp}><span style={{ width: 9, height: 9, borderRadius: 3, display: 'inline-block', background: r.snmp === 'up' ? 'var(--ok)' : 'var(--danger)' }}></span></span>
                      <span style={{ fontSize: 10, color: 'var(--text-3)' }}>SNMP</span>
                    </div>
                  </td>
                  <td>
                    {r.status === 'offline' ? <span className="muted">—</span> :
                      <div className="row gap-8"><div style={{ width: 54 }}><Bar value={r.cpu} max={100} color={r.cpu >= 85 ? 'var(--danger)' : r.cpu >= 70 ? 'var(--warn)' : 'var(--accent)'} /></div><span className="metric" style={{ fontSize: 12.5, fontWeight: 600, width: 32 }}>{r.cpu}%</span></div>}
                  </td>
                  <td className="metric" style={{ fontSize: 12.5 }}>{r.status === 'offline' ? <span className="muted">down</span> : fmtUptime(r.uptimeMin)}</td>
                  <td><span className="tag">{r.group}</span></td>
                  <td className="muted" style={{ fontSize: 12 }}>{window.MD.relTime(r.lastSeenMin)}</td>
                  <td className="mono" style={{ fontSize: 12 }}><span className={'badge ' + (r.verMajor === 6 ? 'badge-muted' : 'badge-accent')} style={{ fontSize: 10.5 }}>v{r.ver}</span></td>
                  <td onClick={e => e.stopPropagation()} style={{ display: 'flex', gap: 4 }}>
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={() => go('router', r.id)}><Icon name="more" size={15} /></button>
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={(e) => handleDelete(e, r)} style={{ color: 'var(--danger)', opacity: deletingId === r.id ? 0.5 : 1 }} disabled={deletingId === r.id}><Icon name="trash" size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <div className="center muted" style={{ padding: 40, flexDirection: 'column', gap: 8 }}><Icon name="search" size={24} /><span>No routers match your filters</span></div>}
      </div>
    </div>
  );
}

function fmtUptime(min) {
  if (min <= 0) return '—';
  const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60);
  if (d > 0) return d + 'd ' + h + 'h';
  return h + 'h ' + (min % 60) + 'm';
}

Object.assign(window, { RouterList, fmtUptime });
