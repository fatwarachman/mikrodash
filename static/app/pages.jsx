/* MikroDash — secondary pages: Jobs, Backups, Alerts, Access, Settings */

/* ---------- Mass Actions / Jobs ---------- */
function JobsPage({ go }) {
  const jobs = window.MD.JOBS;
  const [sel, setSel] = useState(jobs.find(j => j.status === 'running')?.id || jobs[0].id);
  const job = jobs.find(j => j.id === sel);
  const statusBadge = s => s === 'running' ? <span className="badge badge-accent"><span className="dot dot-live" style={{ background: 'var(--accent)', color: 'var(--accent)' }}></span>running</span>
    : s === 'success' ? <span className="badge badge-ok"><span className="dot"></span>success</span>
    : s === 'failed' ? <span className="badge badge-danger"><span className="dot"></span>failed</span>
    : <span className="badge badge-muted"><span className="dot"></span>queued</span>;

  const perRouter = useMemo(() => {
    const r = window.MD.rng(job.id.length * 31 + job.total);
    return window.MD.ROUTERS.slice(0, job.total).map((rt, i) => {
      let st = i < job.done - job.failed ? 'success' : i < job.done ? 'failed' : job.status === 'running' && i === job.done ? 'running' : 'queued';
      return { name: rt.name, ip: rt.ip, status: st, retry: st === 'failed' ? 3 : st === 'success' ? Math.floor(r() * 2) : 0, ms: st === 'success' ? Math.floor(r() * 1800) + 200 : 0 };
    });
  }, [sel]);

  return (
    <div className="page anim-up col gap-16">
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div><h1 style={{ fontSize: 21, fontWeight: 800 }}>Mass Actions</h1><p className="muted" style={{ margin: '3px 0 0', fontSize: 13 }}>Async jobs · max 5 concurrent · auto-retry 3× · safe-confirm on destructive actions</p></div>
        <div className="row gap-8">
          <button className="btn btn-ghost" onClick={() => window.MDswal.toast('Backup queued for 24 routers')}><Icon name="backup" size={15} />Mass backup</button>
          <button className="btn btn-primary" onClick={async () => { if (await window.MDswal.dangerMass('Push script to fleet', 24)) window.MDswal.toast('Job JOB-1043 started · 24 routers'); }}><Icon name="bolt" size={15} />New mass action</button>
        </div>
      </div>

      <div className="jobs-grid">
        <Panel title="Jobs" icon="layers" pad={false}>
          <div className="col">
            {jobs.map(j => (
              <div key={j.id} onClick={() => setSel(j.id)} className="job-row" style={{ padding: '13px 14px', borderBottom: '1px solid var(--border-faint)', cursor: 'pointer', background: sel === j.id ? 'var(--surface-hover)' : 'transparent', borderLeft: '3px solid ' + (sel === j.id ? 'var(--accent)' : 'transparent') }}>
                <div className="row" style={{ justifyContent: 'space-between', gap: 8, marginBottom: 7 }}>
                  <span style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, minWidth: 0 }}>{j.action}</span>
                  <span style={{ flexShrink: 0 }}>{statusBadge(j.status)}</span>
                </div>
                <div className="muted" style={{ fontSize: 11.5, marginBottom: 9, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  <span className="mono">{j.id}</span> · {j.user} · {window.MD.relTime(j.startMin)} · {j.mode}
                </div>
                <Bar value={j.done} max={j.total} color={j.failed ? 'var(--warn)' : j.status === 'success' ? 'var(--ok)' : 'var(--accent)'} />
                <div className="row gap-8" style={{ fontSize: 11, marginTop: 7, whiteSpace: 'nowrap' }}>
                  <span className="muted">{j.done}/{j.total} done</span>{j.failed > 0 && <span style={{ color: 'var(--danger)' }}>· {j.failed} failed</span>}
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title={job.action} icon="bolt" subtitle={job.id + ' · ' + job.mode + ' · concurrency ' + job.concurrency}
          actions={job.status === 'running' ? <button className="btn btn-danger btn-sm" onClick={async () => { if (await window.MDswal.confirm({ title: 'Stop job?', text: 'In-flight routers finish; queued routers are cancelled.', confirm: 'Stop job', danger: true })) window.MDswal.toast('Job stopped', 'info'); }}><Icon name="stop" size={13} />Stop</button> : <button className="btn btn-ghost btn-sm" onClick={() => window.MDswal.toast('Re-running failed routers')}><Icon name="refresh" size={13} />Retry failed</button>}>
          <div className="row gap-16" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
            {[['Targets', job.total, 'var(--text)'], ['Done', job.done - job.failed, 'var(--ok)'], ['Failed', job.failed, 'var(--danger)'], ['Queued', job.total - job.done, 'var(--text-3)']].map(([l, v, col]) => (
              <div key={l}><div className="kpi-num metric" style={{ fontSize: 22, color: col }}>{v}</div><div className="muted" style={{ fontSize: 11 }}>{l}</div></div>
            ))}
          </div>
          <div className="card" style={{ padding: 0, overflow: 'hidden', boxShadow: 'none' }}>
            <table className="tbl"><thead><tr><th>Router</th><th style={{ width: 100 }}>Status</th><th style={{ width: 70 }}>Retry</th><th style={{ width: 90 }}>Duration</th><th style={{ width: 50 }}></th></tr></thead>
              <tbody>{perRouter.map((p, i) => (
                <tr key={i}>
                  <td><div><span style={{ fontWeight: 600 }}>{p.name}</span><div className="muted mono" style={{ fontSize: 11 }}>{p.ip}</div></div></td>
                  <td>{statusBadge(p.status)}</td>
                  <td className="metric muted">{p.retry > 0 ? p.retry + '×' : '—'}</td>
                  <td className="metric muted" style={{ fontSize: 12 }}>{p.ms ? (p.ms / 1000).toFixed(1) + 's' : '—'}</td>
                  <td><button className="btn btn-ghost btn-icon btn-sm" onClick={() => window.MDswal.info('Per-router log', '<pre style="text-align:left;font-size:12px">> connect ' + p.ip + ':8728\n> auth ok\n> upload script (412B)\n> run... ' + (p.status === 'failed' ? 'ERR: timeout after 3 retries' : 'ok exit 0') + '\n> cleanup</pre>')}><Icon name="fileText" size={14} /></button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}

/* ---------- Backups (global) ---------- */
function BackupsPage({ go }) {
  const routers = window.MD.ROUTERS.slice(0, 20);
  const ok = window.MD.ROUTERS.filter(r => r.backupOk).length;
  const failed = window.MD.ROUTERS.length - ok;
  return (
    <div className="page anim-up col gap-16">
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div><h1 style={{ fontSize: 21, fontWeight: 800 }}>Backups</h1><p className="muted" style={{ margin: '3px 0 0', fontSize: 13 }}>.rsc + .backup · multi-destination FTP/storage · 90-day retention · version history</p></div>
        <div className="row gap-8"><button className="btn btn-ghost" onClick={() => window.MDswal.info('Backup schedule', 'Global schedule with per-group/router overrides. Custom cron-style timing. Uploads to multiple destinations.')}><Icon name="clock" size={15} />Schedule</button><button className="btn btn-primary" onClick={() => window.MDswal.toast('Mass backup queued')}><Icon name="backup" size={15} />Back up all</button></div>
      </div>
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
        {[['Protected routers', ok, 'check', 'var(--ok)', 'var(--ok-soft)'], ['Last run failed', failed, 'alert', 'var(--danger)', 'var(--danger-soft)'], ['Destinations', 3, 'database', 'var(--accent)', 'var(--accent-soft)'], ['Storage used', '4.2 GB', 'folder', 'var(--text-2)', 'var(--surface-hover)']].map(([l, v, ic, c, s]) => (
          <div key={l} className="card" style={{ padding: 16 }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}><span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-2)' }}>{l}</span><span style={{ width: 30, height: 30, borderRadius: 8, background: s, color: c, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={ic} size={16} /></span></div>
            <div className="kpi-num metric">{v}</div>
          </div>
        ))}
      </div>
      <Panel title="Per-router backup status" icon="server" pad={false}>
        <div style={{ overflowX: 'auto' }}><table className="tbl">
          <thead><tr><th>Router</th><th style={{ width: 120 }}>Last backup</th><th style={{ width: 100 }}>Status</th><th style={{ width: 90 }}>Format</th><th style={{ width: 140 }}>Destination</th><th style={{ width: 90 }}>Versions</th><th style={{ width: 60 }}></th></tr></thead>
          <tbody>{routers.map(r => (
            <tr key={r.id} onClick={() => go('router', r.id)}>
              <td><div className="row gap-8"><Dot status={r.backupOk ? 'online' : 'offline'} size={7} /><span style={{ fontWeight: 600 }}>{r.name}</span></div></td>
              <td className="muted" style={{ fontSize: 12 }}>{window.MD.relTime(r.lastBackupMin)}</td>
              <td>{r.backupOk ? <span className="badge badge-ok"><span className="dot"></span>success</span> : <span className="badge badge-danger"><span className="dot"></span>failed</span>}</td>
              <td><span className="tag mono" style={{ fontSize: 10.5 }}>{r.seed % 2 ? '.rsc' : '.backup'}</span></td>
              <td className="muted mono" style={{ fontSize: 11.5 }}>ftp-primary</td>
              <td className="metric muted">5</td>
              <td><button className="btn btn-ghost btn-icon btn-sm" onClick={e => { e.stopPropagation(); go('router', r.id); }}><Icon name="arrowRight" size={14} /></button></td>
            </tr>
          ))}</tbody>
        </table></div>
      </Panel>
    </div>
  );
}

/* ---------- Alerts ---------- */
function AlertsPage() {
  const [alerts, setAlerts] = useState(window.MD.ALERTS);
  const [f, setF] = useState('all');
  const rows = alerts.filter(a => f === 'all' || a.sev === f);
  return (
    <div className="page anim-up col gap-16">
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div><h1 style={{ fontSize: 21, fontWeight: 800 }}>Alerts</h1><p className="muted" style={{ margin: '3px 0 0', fontSize: 13 }}>In-app · Telegram · email · cooldown per alert type</p></div>
        <div className="row gap-8">
          <div className="seg">{['all', 'danger', 'warn', 'ok'].map(x => <button key={x} className={f === x ? 'active' : ''} onClick={() => setF(x)} style={{ textTransform: 'capitalize' }}>{x === 'danger' ? 'Critical' : x === 'warn' ? 'Warning' : x === 'ok' ? 'Resolved' : 'All'}</button>)}</div>
          <button className="btn btn-ghost" onClick={() => { setAlerts(a => a.map(x => ({ ...x, read: true }))); window.MDswal.toast('All marked read'); }}><Icon name="check" size={15} />Mark all read</button>
        </div>
      </div>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {rows.map((a, i) => (
          <div key={a.id} className="row gap-12" style={{ padding: '13px 16px', borderBottom: i < rows.length - 1 ? '1px solid var(--border-faint)' : 'none', background: a.read ? 'transparent' : 'var(--surface-2)' }}>
            <span style={{ width: 34, height: 34, borderRadius: 8, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: a.sev === 'danger' ? 'var(--danger-soft)' : a.sev === 'warn' ? 'var(--warn-soft)' : 'var(--ok-soft)', color: a.sev === 'danger' ? 'var(--danger)' : a.sev === 'warn' ? 'var(--warn)' : 'var(--ok)' }}><Icon name={a.icon} size={16} /></span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="row gap-8"><span style={{ fontWeight: 600, fontSize: 13.5 }}>{a.text}</span>{!a.read && <span style={{ width: 7, height: 7, borderRadius: 99, background: 'var(--accent)' }}></span>}</div>
              <div className="muted" style={{ fontSize: 12, marginTop: 1 }}><span className="mono">{a.router}</span> · {a.ip}</div>
            </div>
            <div className="row gap-8" style={{ flexShrink: 0 }}>
              <span className="muted" style={{ fontSize: 12 }}>{window.MD.relTime(a.min)}</span>
              <span className="row gap-4 muted" style={{ fontSize: 11 }}><Icon name="send" size={12} />telegram · email</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Access & Roles ---------- */
function AccessPage() {
  const roles = [
    { name: 'Super Admin', users: 2, color: 'var(--danger)', perms: 'Full access · all groups · destructive actions · settings' },
    { name: 'Admin', users: 3, color: 'var(--accent)', perms: 'Manage routers, users, backups · view all groups' },
    { name: 'NOC', users: 8, color: 'var(--ok)', perms: 'Monitor, terminal, run script, ping/trace · assigned groups' },
    { name: 'Engineer', users: 5, color: 'var(--warn)', perms: 'Monitor, mass action, backup · assigned groups' },
    { name: 'Helpdesk', users: 6, color: 'var(--c-cpu)', perms: 'Read-only monitoring · status & charts' },
  ];
  const matrix = ['Monitoring', 'Run script', 'Mass action', 'Terminal', 'Backup', 'Manage users', 'Settings'];
  const grid = { 'Super Admin': [1,1,1,1,1,1,1], 'Admin': [1,1,1,1,1,1,0], 'NOC': [1,1,0,1,1,0,0], 'Engineer': [1,1,1,0,1,0,0], 'Helpdesk': [1,0,0,0,0,0,0] };
  return (
    <div className="page anim-up col gap-16">
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div><h1 style={{ fontSize: 21, fontWeight: 800 }}>Access & Roles</h1><p className="muted" style={{ margin: '3px 0 0', fontSize: 13 }}>Role-based + granular permissions · per group restriction · audit log</p></div>
        <button className="btn btn-primary" onClick={() => window.MDswal.info('Add user', 'Create a local user, assign a role and the router groups they can access.')}><Icon name="plus" size={15} />Add user</button>
      </div>
      <div className="access-grid">
        <div className="col gap-10">
          {roles.map(r => (
            <div key={r.name} className="card" style={{ padding: 14 }}>
              <div className="row gap-10" style={{ marginBottom: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: 99, background: r.color }}></span>
                <span style={{ fontWeight: 700, fontSize: 13.5 }}>{r.name}</span>
                <span className="badge badge-muted" style={{ marginLeft: 'auto' }}><Icon name="users" size={11} />{r.users}</span>
              </div>
              <p className="muted" style={{ fontSize: 12, margin: 0 }}>{r.perms}</p>
            </div>
          ))}
        </div>
        <Panel title="Permission matrix" icon="shield" pad={false}>
          <div style={{ overflowX: 'auto' }}><table className="tbl">
            <thead><tr><th>Permission</th>{roles.map(r => <th key={r.name} style={{ textAlign: 'center', width: 90 }}>{r.name.split(' ')[0]}</th>)}</tr></thead>
            <tbody>{matrix.map((m, i) => (
              <tr key={m} style={{ cursor: 'default' }}><td style={{ fontWeight: 600 }}>{m}</td>
                {roles.map(r => <td key={r.name} style={{ textAlign: 'center' }}>{grid[r.name][i] ? <span style={{ color: 'var(--ok)' }}><Icon name="check" size={15} /></span> : <span className="muted"><Icon name="x" size={13} /></span>}</td>)}
              </tr>
            ))}</tbody>
          </table></div>
        </Panel>
      </div>
      <Panel title="Audit log" icon="history" subtitle="Recent privileged actions">
        <div className="col gap-2">
          {[['eng.sari', 'executed script on jkt-core-01', 4], ['admin.budi', 'changed permission for NOC group', 22], ['noc.adi', 'ran mass backup (24 routers)', 51], ['admin.budi', 'updated router credential · sby-edge-04', 73], ['noc.dwi', 'opened terminal on bdg-pop-07', 95]].map(([u, act, m], i) => (
            <div key={i} className="row gap-12 logline" style={{ padding: '8px 0' }}>
              <span className="mono muted" style={{ fontSize: 11.5, width: 60 }}>{window.MD.relTime(m)}</span>
              <span style={{ fontWeight: 600, fontSize: 12.5, width: 100 }}>{u}</span>
              <span className="dim" style={{ fontSize: 12.5 }}>{act}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/* ---------- Settings ---------- */
function SettingsPage({ theme, setTheme }) {
  return (
    <div className="page anim-up col gap-16">
      <div><h1 style={{ fontSize: 21, fontWeight: 800 }}>Settings</h1><p className="muted" style={{ margin: '3px 0 0', fontSize: 13 }}>Branding, polling, retention, integrations & API keys</p></div>
      <div className="settings-grid">
        <Panel title="Branding" icon="edit">
          <div className="col gap-12">
            <Field label="Application name" value="MikroDash" />
            <Field label="Company" value="Nusantara NOC" />
            <div><label className="fld-l">Theme</label><div className="seg" style={{ marginTop: 4 }}>{['light', 'dark'].map(t => <button key={t} className={theme === t ? 'active' : ''} onClick={() => setTheme(t)} style={{ textTransform: 'capitalize' }}>{t}</button>)}</div></div>
            <Field label="Accent color" value="#2A6FDB" swatch />
          </div>
        </Panel>
        <Panel title="Monitoring" icon="activity">
          <div className="col gap-12">
            <Field label="Polling interval" value="60 seconds" />
            <Field label="Raw traffic retention" value="60 days" />
            <Field label="5-min aggregate retention" value="6 months" />
            <Field label="Default timezone" value="UTC" />
          </div>
        </Panel>
        <Panel title="REST API keys" icon="command" actions={<button className="btn btn-ghost btn-sm" onClick={() => window.MDswal.info('New API key', 'Scope by action, group and specific routers. Returns JSON or embeddable HTML widgets for charts & topology.')}><Icon name="plus" size={13} />New</button>}>
          <div className="col gap-8">
            {[['noc-readonly', 'read · all groups', 'var(--ok)'], ['grafana-embed', 'metrics · embed', 'var(--accent)'], ['automation-bot', 'action · Edge group', 'var(--warn)']].map(([k, s, c]) => (
              <div key={k} className="row gap-10" style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid var(--border-faint)', background: 'var(--surface-2)' }}>
                <Icon name="command" size={15} style={{ color: c }} />
                <div style={{ flex: 1 }}><div className="mono" style={{ fontSize: 12.5, fontWeight: 600 }}>{k}</div><div className="muted" style={{ fontSize: 11 }}>{s}</div></div>
                <span className="mono muted" style={{ fontSize: 11 }}>mkd_••••{k.length}f2</span>
                <button className="btn btn-ghost btn-icon btn-sm" onClick={() => window.MDswal.toast('Key copied')}><Icon name="copy" size={13} /></button>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Webhooks" icon="send">
          <div className="col gap-10">
            <div className="row gap-10" style={{ padding: '10px 12px', borderRadius: 9, border: '1px solid var(--border-faint)', background: 'var(--surface-2)' }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: 'var(--ok)' }}></span>
              <div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 12.5 }}>router.status_change</div><div className="muted mono" style={{ fontSize: 11 }}>https://hooks.internal/mikrodash</div></div>
              <span className="badge badge-ok" style={{ fontSize: 10 }}>active</span>
            </div>
            <p className="muted" style={{ fontSize: 11.5, margin: 0 }}>Payload: router name, IP, old → new status, time, group, detection source (SNMP/API).</p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
function Field({ label, value, swatch }) {
  return <div><label className="fld-l">{label}</label><div className="row gap-8" style={{ marginTop: 4 }}>{swatch && <span style={{ width: 30, height: 30, borderRadius: 7, background: value, border: '1px solid var(--border)' }}></span>}<input className="input" defaultValue={value} /></div></div>;
}

Object.assign(window, { JobsPage, BackupsPage, AlertsPage, AccessPage, SettingsPage });
