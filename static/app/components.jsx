/* MikroDash — shell + shared UI components */

/* ---- Logo / wordmark ---- */
function Logo({ size = 26, mark = false, light = false }) {
  const fg = light ? '#fff' : 'var(--text)';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="var(--accent)" />
        <path d="M8 22V10l4.2 6.2L16 10l3.8 6.2L24 10v12" stroke="#fff" strokeWidth="2.4"
          strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="8" cy="22" r="1.7" fill="#fff" />
        <circle cx="24" cy="22" r="1.7" fill="#fff" />
      </svg>
      {!mark && (
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 0, lineHeight: 1 }}>
          <span style={{ fontWeight: 800, fontSize: 17, letterSpacing: '-0.02em', color: fg }}>Mikro</span>
          <span style={{ fontWeight: 800, fontSize: 17, letterSpacing: '-0.02em', color: 'var(--accent)' }}>Dash</span>
        </div>
      )}
    </div>
  );
}

/* ---- status helpers ---- */
const STATUS_META = {
  online: { cls: 'badge-ok', label: 'Online', color: 'var(--ok)' },
  warning: { cls: 'badge-warn', label: 'Warning', color: 'var(--warn)' },
  offline: { cls: 'badge-danger', label: 'Offline', color: 'var(--danger)' },
  unknown: { cls: 'badge-muted', label: 'Unknown', color: 'var(--muted-status)' },
};
function StatusBadge({ status, live = false }) {
  const m = STATUS_META[status] || STATUS_META.unknown;
  return <span className={'badge ' + m.cls}><span className={'dot' + (live && status === 'online' ? ' dot-live' : '')} style={{ color: m.color }}></span>{m.label}</span>;
}
function Dot({ status, size = 8, live = false }) {
  const m = STATUS_META[status] || STATUS_META.unknown;
  return <span className={'dot' + (live ? ' dot-live' : '')} style={{ width: size, height: size, borderRadius: '50%', background: m.color, color: m.color, display: 'inline-block' }}></span>;
}
function ConnPill({ kind, state }) {
  // kind 'API' | 'SNMP'
  const up = state === 'up';
  return (
    <span className={'badge ' + (up ? 'badge-ok' : 'badge-danger')} style={{ fontSize: 11, gap: 4 }}>
      <span className="dot" style={{ background: up ? 'var(--ok)' : 'var(--danger)' }}></span>
      {kind}
    </span>
  );
}

/* ---- Card scaffold ---- */
function Panel({ title, subtitle, icon, actions, children, pad = true, className = '', style = {} }) {
  return (
    <div className={'card ' + className} style={style}>
      {(title || actions) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '13px 16px', borderBottom: '1px solid var(--border-faint)', flexWrap: 'wrap' }}>
          {icon && <span style={{ color: 'var(--text-3)', flexShrink: 0 }}><Icon name={icon} size={16} /></span>}
          <div style={{ minWidth: 0, flex: '1 1 auto' }}>
            <div className="section-title">{title}</div>
            {subtitle && <div className="muted" style={{ fontSize: 12, marginTop: 1 }}>{subtitle}</div>}
          </div>
          {actions && <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>{actions}</div>}
        </div>
      )}
      <div style={{ padding: pad ? 16 : 0 }}>{children}</div>
    </div>
  );
}

/* ---- Empty / micro ---- */
function Stat({ label, value, unit, trend, spark, color, icon }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="row gap-8" style={{ color: 'var(--text-3)' }}>
        {icon && <Icon name={icon} size={15} />}
        <span style={{ fontSize: 12, fontWeight: 600 }}>{label}</span>
      </div>
      <div className="row" style={{ alignItems: 'flex-end', gap: 8 }}>
        <span className="kpi-num metric" style={{ color: color || 'var(--text)' }}>{value}<span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-3)', marginLeft: 2 }}>{unit}</span></span>
        {trend != null && (
          <span style={{ fontSize: 12, fontWeight: 600, color: trend >= 0 ? 'var(--ok)' : 'var(--danger)', display: 'flex', alignItems: 'center', marginBottom: 4 }}>
            <Icon name={trend >= 0 ? 'arrowUp' : 'arrowDown'} size={13} />{Math.abs(trend)}%
          </span>
        )}
      </div>
      {spark}
    </div>
  );
}

/* ============================================================
   Sidebar
   ============================================================ */
const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'routers', label: 'Routers', icon: 'router' },
  { id: 'topology', label: 'Topology', icon: 'topology' },
  { id: 'terminal', label: 'Terminal', icon: 'terminal' },
  { id: 'jobs', label: 'Mass Actions', icon: 'bolt', badge: 'live' },
  { id: 'backups', label: 'Backups', icon: 'backup' },
  { id: 'alerts', label: 'Alerts', icon: 'bell' },
];
const NAV2 = [
  { id: 'access', label: 'Access & Roles', icon: 'shield' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

function Sidebar({ route, go, collapsed, setCollapsed, alertCount }) {
  function item(n) {
    const active = route.page === n.id;
    return (
      <button key={n.id} onClick={() => go(n.id)} title={collapsed ? n.label : ''}
        style={{
          display: 'flex', alignItems: 'center', gap: 11, width: '100%', border: 'none', textAlign: 'left',
          background: active ? 'var(--sidebar-active)' : 'transparent',
          color: active ? '#fff' : 'var(--sidebar-text)',
          padding: collapsed ? '0' : '0 12px', height: 38, borderRadius: 9, cursor: 'pointer',
          fontSize: 13.5, fontWeight: active ? 600 : 500, position: 'relative',
          justifyContent: collapsed ? 'center' : 'flex-start', transition: 'background .12s, color .12s',
        }}
        onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
        onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}>
        {active && <span style={{ position: 'absolute', left: -10, top: 9, bottom: 9, width: 3, borderRadius: 2, background: 'var(--accent)' }}></span>}
        <Icon name={n.icon} size={18} stroke={active ? 2.2 : 2} />
        {!collapsed && <span>{n.label}</span>}
        {!collapsed && n.id === 'alerts' && alertCount > 0 && (
          <span style={{ marginLeft: 'auto', background: 'var(--danger)', color: '#fff', fontSize: 10.5, fontWeight: 700, borderRadius: 99, padding: '1px 7px', minWidth: 18, textAlign: 'center' }}>{alertCount}</span>
        )}
        {!collapsed && n.badge === 'live' && (
          <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, fontWeight: 700, color: 'var(--ok)' }}>
            <span className="dot dot-live" style={{ width: 6, height: 6, borderRadius: 99, background: 'var(--ok)', color: 'var(--ok)' }}></span>
          </span>
        )}
        {collapsed && n.id === 'alerts' && alertCount > 0 && (
          <span style={{ position: 'absolute', top: 6, right: 12, width: 7, height: 7, borderRadius: 99, background: 'var(--danger)' }}></span>
        )}
      </button>
    );
  }
  return (
    <aside style={{
      width: collapsed ? 'var(--sidebar-w-collapsed)' : 'var(--sidebar-w)', background: 'var(--sidebar)',
      display: 'flex', flexDirection: 'column', flexShrink: 0, transition: 'width .2s cubic-bezier(.2,.7,.3,1)',
      borderRight: '1px solid rgba(255,255,255,0.06)', height: '100%', zIndex: 20,
    }}>
      <div style={{ height: 'var(--topbar-h)', display: 'flex', alignItems: 'center', padding: collapsed ? '0' : '0 18px', justifyContent: collapsed ? 'center' : 'flex-start', flexShrink: 0 }}>
        {collapsed ? <Logo mark size={26} /> : <Logo size={26} light />}
      </div>

      <div style={{ padding: collapsed ? '6px 14px' : '6px 16px', display: 'flex', flexDirection: 'column', gap: 3, overflowY: 'auto', flex: 1 }}>
        {!collapsed && <div style={{ color: 'var(--sidebar-text-dim)', fontSize: 10.5, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', padding: '10px 12px 4px' }}>Monitor</div>}
        {NAV.map(item)}
        {!collapsed && <div style={{ color: 'var(--sidebar-text-dim)', fontSize: 10.5, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', padding: '14px 12px 4px' }}>Admin</div>}
        {collapsed && <div style={{ height: 1, background: 'rgba(255,255,255,0.07)', margin: '8px 4px' }}></div>}
        {NAV2.map(item)}
      </div>

      <div style={{ padding: collapsed ? 14 : 16, borderTop: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: collapsed ? 'center' : 'flex-start' }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg,#2A6FDB,#06B6D4)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>AS</div>
          {!collapsed && (
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ color: '#fff', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Adi Saputra</div>
              <div style={{ color: 'var(--sidebar-text-dim)', fontSize: 11.5 }}>NOC · Super Admin</div>
            </div>
          )}
          {!collapsed && <button className="btn btn-icon btn-sm" style={{ background: 'transparent', color: 'var(--sidebar-text-dim)', border: 'none' }} onClick={() => window.MDswal.logout()}><Icon name="logout" size={16} /></button>}
        </div>
      </div>
    </aside>
  );
}

/* ============================================================
   Topbar
   ============================================================ */
function Topbar({ route, go, theme, setTheme, collapsed, setCollapsed, alerts, onBell, backendStatus }) {
  const crumbs = route.crumbs || [];
  const [now, setNow] = useState(new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);
  const utc = now.toISOString().slice(11, 19);
  const unread = alerts.filter(a => !a.read).length;

  return (
    <header style={{
      height: 'var(--topbar-h)', borderBottom: '1px solid var(--border)', background: 'var(--surface)',
      display: 'flex', alignItems: 'center', gap: 14, padding: '0 18px', flexShrink: 0, zIndex: 15,
    }}>
      <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setCollapsed(c => !c)} title="Toggle sidebar">
        <Icon name="chevronsLeft" size={16} style={{ transform: collapsed ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
        {crumbs.map((c, i) => (
          <React.Fragment key={i}>
            {i > 0 && <span style={{ color: 'var(--text-3)' }}><Icon name="chevronRight" size={14} /></span>}
            {c.go ? <button onClick={c.go} style={{ background: 'none', border: 'none', color: 'var(--text-3)', fontSize: 14, fontWeight: 500, padding: 0, cursor: 'pointer' }}>{c.label}</button>
              : <span style={{ fontSize: 14, fontWeight: i === crumbs.length - 1 ? 700 : 500, color: i === crumbs.length - 1 ? 'var(--text)' : 'var(--text-3)', whiteSpace: 'nowrap' }}>{c.label}</span>}
          </React.Fragment>
        ))}
      </div>

      <div className="search" style={{ marginLeft: 'auto', width: 250, maxWidth: '32vw' }}>
        <Icon name="search" />
        <input className="input" placeholder="Search routers, IPs, interfaces…" onFocus={e => e.target.blur() || window.MDswal.search()} readOnly style={{ cursor: 'pointer' }} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--mono)', padding: '0 4px', whiteSpace: 'nowrap' }}>
        <Icon name={backendStatus.status === 'ok' ? 'check' : backendStatus.status === 'loading' ? 'refresh' : 'alert-triangle'} size={12} style={{ color: backendStatus.status === 'ok' ? 'var(--ok)' : backendStatus.status === 'loading' ? 'var(--accent)' : 'var(--danger)' }} />
        <span title={backendStatus.message || ''}>{backendStatus.status === 'ok' ? 'Backend OK' : backendStatus.status === 'loading' ? 'Loading...' : 'Backend Error'}</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: 'var(--text-3)', fontFamily: 'var(--mono)', padding: '0 4px', whiteSpace: 'nowrap' }} className="hide-sm">
        <Icon name="globe" size={14} /> {utc} <span style={{ fontSize: 10, fontWeight: 700 }}>UTC</span>
      </div>

      <button className="btn btn-icon btn-ghost" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} title="Toggle theme">
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
      </button>

      <button className="btn btn-icon btn-ghost" onClick={onBell} title="Alerts" style={{ position: 'relative' }}>
        <Icon name="bell" size={17} />
        {unread > 0 && <span style={{ position: 'absolute', top: 5, right: 6, width: 8, height: 8, borderRadius: 99, background: 'var(--danger)', border: '2px solid var(--surface)' }}></span>}
      </button>

      <button className="btn btn-primary" onClick={() => window.MDswal.addRouter()}>
        <Icon name="plus" size={16} /> <span className="hide-sm">Add router</span>
      </button>
    </header>
  );
}

/* ============================================================
   RouterList
   ============================================================ */
function RouterList({ go }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deletingId, setDeletingId] = useState(null);

  const routers = window.MD.ROUTERS || [];
  const counts = window.MD.counts();

  const filtered = routers.filter(r => {
    const q = search.toLowerCase();
    const matchSearch = !q || r.name.toLowerCase().includes(q) || r.ip.includes(q) || (r.site || '').toLowerCase().includes(q) || (r.group || '').toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchSearch && matchStatus;
  });

  function fmtUptime(min) {
    if (!min) return '—';
    if (min < 60) return min + 'm';
    if (min < 1440) return Math.floor(min / 60) + 'h';
    return Math.floor(min / 1440) + 'd';
  }

  async function handleDelete(router) {
    if (!confirm(`Delete router "${router.name}" (${router.ip})?\nThis action cannot be undone.`)) return;
    setDeletingId(router.id);
    try {
      const res = await fetch('/api/routers/' + router.id, { method: 'DELETE' });
      if (res.ok) {
        // Remove from local MD.ROUTERS
        window.MD.ROUTERS = window.MD.ROUTERS.filter(r => r.id !== router.id);
        // Force re-render
        window.__mikdashRefresh && window.__mikdashRefresh();
      } else {
        alert('Failed to delete router');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
    setDeletingId(null);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div className="page-title">Routers</div>
          <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>
            {filtered.length} of {routers.length} routers
            {counts.offline > 0 && <span style={{ color: 'var(--danger)', marginLeft: 8 }}>· {counts.offline} offline</span>}
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => window.MDswal.addRouter()}>
          <Icon name="plus" size={15} /> Add router
        </button>
      </div>

      {/* filter bar */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <div className="search" style={{ width: 260 }}>
          <Icon name="search" />
          <input className="input" placeholder="Search name, IP, site…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {[['all','All'],['online','Online'],['warning','Warning'],['offline','Offline']].map(([v,lbl]) => (
            <button key={v} className={'btn btn-sm ' + (statusFilter === v ? 'btn-primary' : 'btn-ghost')}
              onClick={() => setStatusFilter(v)}>{lbl}</button>
          ))}
        </div>
      </div>

      {/* table */}
      {filtered.length === 0 ? (
        <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)' }}>
          <Icon name="server" size={32} style={{ opacity: 0.3 }} />
          <div style={{ marginTop: 10 }}>No routers found</div>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => window.MDswal.addRouter()}>
            <Icon name="plus" size={14} /> Add your first router
          </button>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Name / IP','Site / Group','Status','CPU','Memory','Uptime','Model','Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-3)', letterSpacing: '.04em', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(router => (
                <tr key={router.id}
                  style={{ borderBottom: '1px solid var(--border-faint)', cursor: 'pointer', transition: 'background .1s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = ''}
                  onClick={() => go('router', router.id)}>
                  <td style={{ padding: '11px 14px' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text)' }}>{router.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'var(--mono)' }}>{router.ip}</div>
                  </td>
                  <td style={{ padding: '11px 14px' }}>
                    <div style={{ fontSize: 12 }}>{router.site || '—'}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{router.group || '—'}</div>
                  </td>
                  <td style={{ padding: '11px 14px' }}>
                    <StatusBadge status={router.status} live />
                    <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                      <ConnPill kind="API" state={router.api} />
                      <ConnPill kind="SNMP" state={router.snmp} />
                    </div>
                  </td>
                  <td style={{ padding: '11px 14px' }}>
                    <div style={{ fontFamily: 'var(--mono)', fontWeight: 600, color: router.cpu >= 80 ? 'var(--danger)' : router.cpu >= 60 ? 'var(--warn)' : 'var(--text)' }}>
                      {router.cpu}%
                    </div>
                  </td>
                  <td style={{ padding: '11px 14px' }}>
                    <div style={{ fontFamily: 'var(--mono)', fontWeight: 600 }}>{router.mem}%</div>
                  </td>
                  <td style={{ padding: '11px 14px', fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text-3)' }}>
                    {fmtUptime(router.uptimeMin)}
                  </td>
                  <td style={{ padding: '11px 14px' }}>
                    <div style={{ fontSize: 12, fontWeight: 500 }}>{router.model || '—'}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{router.ver || ''}</div>
                  </td>
                  <td style={{ padding: '11px 14px' }} onClick={e => e.stopPropagation()}>
                    <button
                      className="btn btn-icon btn-ghost btn-sm"
                      title="Delete router"
                      style={{ color: 'var(--danger)', opacity: deletingId === router.id ? 0.4 : 1 }}
                      disabled={deletingId === router.id}
                      onClick={() => handleDelete(router)}>
                      <Icon name="trash" size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   AddRouter Swal (modal dialog)
   ============================================================ */
function AddRouterSwal() {
  const [name, setName] = useState('');
  const [ip, setIP] = useState('');
  const [site, setSite] = useState('');
  const [group, setGroup] = useState('');
  const [snmp_community, setSnmpCommunity] = useState('public');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function close() {
    const overlay = document.getElementById('mikdash-add-router-overlay');
    if (overlay) overlay.remove();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!name.trim() || !ip.trim()) {
      setError('Name and IP are required');
      return;
    }
    // Basic IP validation
    const ipRe = /^[\d.]+$/;
    if (!ipRe.test(ip.trim())) {
      setError('Invalid IP address format');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/routers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), ip: ip.trim(), site: site.trim(), group: group.trim(), snmp_community: snmp_community.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add router');
      // Add to local MD.ROUTERS
      window.MD.ROUTERS.push({
        id: String(data.id), name: name.trim(), ip: ip.trim(),
        site: site.trim(), group: group.trim(), status: 'unknown',
        api: 'up', snmp: 'up', cpu: 0, mem: 0, temp: 0,
        uptimeMin: 0, lastSeenMin: 0, ver: '', verMajor: 7,
        trafIn: 0, trafOut: 0, ifCount: 0, ifMonitored: 0,
        ifDown: 0, backupOk: true, lastBackupMin: 0,
        snmp_community: snmp_community.trim(), snmp_version: '2c', snmp_port: 161,
        updatedAt: new Date().toISOString(),
      });
      window.__mikdashRefresh && window.__mikdashRefresh();
      close();
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  return (
    <div id="mikdash-add-router-overlay" style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999,
      display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(2px)',
    }} onClick={e => { if (e.target.id === 'mikdash-add-router-overlay') close(); }}>
      <div style={{
        background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14,
        width: '100%', maxWidth: 480, padding: 0, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
      }}>
        {/* header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>Add Router</div>
          <button className="btn btn-icon btn-ghost btn-sm" onClick={close}><Icon name="x" size={16} /></button>
        </div>
        {/* form */}
        <form onSubmit={handleSubmit} style={{ padding: 20 }}>
          {error && (
            <div style={{ background: 'var(--danger)', color: '#fff', padding: '8px 12px', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
              {error}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 5 }}>Router Name *</label>
              <input className="input" style={{ width: '100%' }} placeholder="e.g. jkt-core-01" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 5 }}>IP Address *</label>
              <input className="input" style={{ width: '100%' }} placeholder="e.g. 192.168.1.1" value={ip} onChange={e => setIP(e.target.value)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 5 }}>Site / Location</label>
                <input className="input" style={{ width: '100%' }} placeholder="e.g. Jakarta" value={site} onChange={e => setSite(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 5 }}>Group</label>
                <input className="input" style={{ width: '100%' }} placeholder="e.g. Core" value={group} onChange={e => setGroup(e.target.value)} />
              </div>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 5 }}>SNMP Community</label>
              <input className="input" style={{ width: '100%' }} placeholder="public" value={snmp_community} onChange={e => setSnmpCommunity(e.target.value)} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
            <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Adding…' : 'Add Router'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================
   MDswal — global modal/window helpers
   ============================================================ */
const MDswal = {
  addRouter() {
    // Remove existing
    const existing = document.getElementById('mikdash-add-router-overlay');
    if (existing) existing.remove();
    // Mount
    const div = document.createElement('div');
    document.body.appendChild(div);
    ReactDOM.render(<AddRouterSwal />, div);
  },
};

window.MDswal = MDswal;

Object.assign(window, { Logo, StatusBadge, Dot, ConnPill, Panel, Stat, Sidebar, Topbar, NAV, STATUS_META, RouterList, AddRouterSwal });
