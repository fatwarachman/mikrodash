/* MikroDash — Dashboard (NOC) */

function KpiCard({ label, value, unit, icon, color, soft, spark, foot, onClick }) {
  return (
    <div className="card kpi-card" onClick={onClick} style={{ padding: 16, cursor: onClick ? 'pointer' : 'default', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', borderWidth: "1px" }}>
      <div className="row" style={{ justifyContent: 'center', marginBottom: 10, gap: 8 }}>
        <span style={{ width: 30, height: 30, borderRadius: 8, background: soft, color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name={icon} size={16} /></span>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-2)' }}>{label}</span>
      </div>
      <div className="row" style={{ gap: 6, alignItems: "flex-end", justifyContent: 'center' }}>
        <span className="kpi-num metric">{value}</span>
        {unit && <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-3)', marginBottom: 3, whiteSpace: 'nowrap' }}>{unit}</span>}
      </div>
      <div style={{ marginTop: 8, display: 'flex', justifyContent: 'center' }}>{foot}</div>
      {spark && <div style={{ marginTop: 'auto', paddingTop: 10, marginLeft: -4, marginRight: -4, marginBottom: -4, alignSelf: 'stretch' }}>{spark}</div>}
    </div>);

}

function Dashboard({ go }) {
  const c = window.MD.counts();
  const routers = window.MD.ROUTERS;
  const [range, setRange] = useState('1h');

  const topTraffic = useMemo(() => [...routers].filter((r) => r.status !== 'offline').sort((a, b) => b.trafIn + b.trafOut - (a.trafIn + a.trafOut)).slice(0, 6), [routers]);
  const highCpu = useMemo(() => [...routers].filter((r) => r.cpu >= 60).sort((a, b) => b.cpu - a.cpu).slice(0, 6), [routers]);
  const maxTraf = topTraffic[0] ? topTraffic[0].trafIn + topTraffic[0].trafOut : 1;
  const recentAlerts = window.MD.ALERTS.slice(0, 6);
  const activeJobs = window.MD.JOBS.filter((j) => j.status === 'running' || j.status === 'queued').slice(0, 3);
  const avail = 99.92;

  const spark = (seed, color) => <Sparkline data={window.MD.genSeries(20, 1, 0.4, seed).map((d) => d.in)} w={92} h={34} color={color} />;

  return (
    <div className="page anim-up" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* greeting row */}
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 21, fontWeight: 800 }}>NOC Operations</h1>
          <p className="muted" style={{ margin: '3px 0 0', fontSize: 13 }}>Live view across {c.total} MikroTik routers · polling every 60s</p>
        </div>
        <div className="row gap-8">
          <span className="badge badge-ok" style={{ height: 32, padding: '0 12px' }}><span className="dot dot-live" style={{ background: 'var(--ok)', color: 'var(--ok)' }}></span>Collector healthy</span>
          <button className="btn btn-ghost" onClick={() => window.MDswal.toast('Refreshed all metrics', 'success')}><Icon name="refresh" size={15} />Refresh</button>
        </div>
      </div>

      {/* KPI row */}
      <div className="kpi-grid">
        <KpiCard label="Routers online" value={c.online} unit={'/ ' + c.total} icon="check" color="var(--ok)" soft="var(--ok-soft)"
        onClick={() => go('routers')}
        foot={<div className="row gap-6" style={{ fontSize: 12 }}><span style={{ color: 'var(--ok)', fontWeight: 600 }}>{(c.online / c.total * 100).toFixed(0)}% up</span><span className="muted">· {avail}% avail</span></div>}
        spark={<Sparkline data={[c.online - 3, c.online - 1, c.online - 2, c.online, c.online - 1, c.online].map(Number)} w={188} h={30} color="var(--ok)" />} />
        <KpiCard label="Offline" value={c.offline} icon="power" color="var(--danger)" soft="var(--danger-soft)"
        onClick={() => go('routers')}
        foot={<div className="row gap-6" style={{ fontSize: 12 }}><span className="badge badge-warn" style={{ fontSize: 11 }}>{c.warning} warning</span></div>} />
        <KpiCard label="High CPU" value={c.highCpu} icon="cpu" color="var(--warn)" soft="var(--warn-soft)"
        foot={<span className="muted" style={{ fontSize: 12 }}>≥ 75% sustained</span>}
        spark={<Sparkline data={window.MD.genSeries(18, 1, 0.4, 31).map((d) => d.in)} w={188} h={30} color="var(--warn)" />} />
        <KpiCard label="API / SNMP issues" value={c.apiDown + c.snmpDown} icon="slash" color="var(--accent)" soft="var(--accent-soft)"
        foot={<div className="row gap-6" style={{ fontSize: 11.5 }}><span className="badge badge-danger" style={{ fontSize: 10.5 }}>API {c.apiDown}</span><span className="badge badge-warn" style={{ fontSize: 10.5 }}>SNMP {c.snmpDown}</span></div>} />
        <KpiCard label="Interfaces down" value={c.ifDown} icon="cable" color="var(--danger)" soft="var(--danger-soft)"
        foot={<span className="muted" style={{ fontSize: 12 }}>across {c.warning + c.offline} routers</span>} />
      </div>

      {/* main grid */}
      <div className="dash-main">
        {/* aggregate traffic */}
        <Panel title="Aggregate traffic" icon="activity" pad={false}
        subtitle="Sum of monitored interfaces"
        actions={
        <div className="seg">
              {['1h', '6h', '24h', '7d', '30d'].map((r) => <button key={r} className={range === r ? 'active' : ''} onClick={() => setRange(r)}>{r}</button>)}
            </div>
        }>
          <div style={{ padding: '14px 16px 6px' }}>
            <div className="row gap-24" style={{ marginBottom: 18, flexWrap: 'wrap' }}>
              <div>
                <div className="row gap-6" style={{ fontSize: 12, color: 'var(--text-3)' }}><span style={{ width: 9, height: 9, borderRadius: 3, background: 'var(--c-in)' }}></span>Ingress</div>
                <div className="metric" style={{ fontSize: 22, fontWeight: 800, marginTop: 2, whiteSpace: 'nowrap' }}>42.7 <span style={{ fontSize: 13, color: 'var(--text-3)' }}>Gbps</span></div>
              </div>
              <div>
                <div className="row gap-6" style={{ fontSize: 12, color: 'var(--text-3)' }}><span style={{ width: 9, height: 9, borderRadius: 3, background: 'var(--c-out)' }}></span>Egress</div>
                <div className="metric" style={{ fontSize: 22, fontWeight: 800, marginTop: 2, whiteSpace: 'nowrap' }}>27.3 <span style={{ fontSize: 13, color: 'var(--text-3)' }}>Gbps</span></div>
              </div>
              <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                <div style={{ fontSize: 12, color: 'var(--text-3)' }}>95th percentile</div>
                <div className="metric" style={{ fontSize: 16, fontWeight: 700, marginTop: 4, whiteSpace: 'nowrap' }}>51.2 Gbps</div>
              </div>
            </div>
            <LiveTraffic seed={5} base={4e10} vol={3e9} points={range === '1h' ? 60 : 80} range={range} height={232} />
          </div>
        </Panel>

        {/* status donut */}
        <Panel title="Fleet health" icon="shield">
          <div className="center" style={{ position: 'relative', marginBottom: 8 }}>
            <Donut size={150} thickness={17} segments={[
            { value: c.online, color: 'var(--ok)' },
            { value: c.warning, color: 'var(--warn)' },
            { value: c.offline, color: 'var(--danger)' }]
            } />
            <div style={{ position: 'absolute', textAlign: 'center' }}>
              <div className="metric" style={{ fontSize: 30, fontWeight: 800, lineHeight: 1 }}>{(c.online / c.total * 100).toFixed(0)}%</div>
              <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>healthy</div>
            </div>
          </div>
          <div className="col gap-8" style={{ marginTop: 4 }}>
            {[['Online', c.online, 'var(--ok)'], ['Warning', c.warning, 'var(--warn)'], ['Offline', c.offline, 'var(--danger)']].map(([l, v, col]) =>
            <div key={l} className="row" style={{ justifyContent: 'space-between' }}>
                <span className="row gap-8" style={{ fontSize: 12.5 }}><span style={{ width: 8, height: 8, borderRadius: 99, background: col }}></span>{l}</span>
                <span className="metric" style={{ fontWeight: 700 }}>{v}</span>
              </div>
            )}
          </div>
          <hr className="div" style={{ margin: '14px 0' }} />
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div><div className="muted" style={{ fontSize: 11.5 }}>Availability (30d)</div><div className="metric" style={{ fontSize: 16, fontWeight: 700, color: 'var(--ok)' }}>{avail}%</div></div>
            <div style={{ textAlign: 'right' }}><div className="muted" style={{ fontSize: 11.5 }}>MTTR</div><div className="metric" style={{ fontSize: 16, fontWeight: 700 }}>8m 12s</div></div>
          </div>
        </Panel>
      </div>

      {/* lower grid */}
      <div className="dash-lower">
        {/* top traffic */}
        <Panel title="Top traffic per router" icon="arrowUp" actions={<button className="btn btn-ghost btn-sm" onClick={() => go('routers')}>View all<Icon name="arrowRight" size={14} /></button>}>
          <div className="col" style={{ gap: 2 }}>
            {topTraffic.map((r, i) => {
              const total = r.trafIn + r.trafOut;
              return (
                <div key={r.id} className="row gap-12 toprow" onClick={() => go('router', r.id)}
                style={{ padding: '8px 8px', borderRadius: 9, cursor: 'pointer' }}>
                  <span className="muted metric" style={{ width: 16, fontSize: 12, textAlign: 'right' }}>{i + 1}</span>
                  <Dot status={r.status} live={r.status === 'online'} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="row gap-8"><span style={{ fontWeight: 600, fontSize: 13 }}>{r.name}</span><span className="tag mono">{r.group}</span></div>
                    <div className="muted mono" style={{ fontSize: 11, marginTop: 1 }}>{r.ip}</div>
                  </div>
                  <div style={{ width: 130 }}><Bar value={total} max={maxTraf} color="var(--accent)" /></div>
                  <span className="metric" style={{ width: 92, textAlign: 'right', fontWeight: 600, fontSize: 12.5 }}>{window.MD.fmtBps(total)}</span>
                </div>);

            })}
          </div>
        </Panel>

        {/* high cpu */}
        <Panel title="High CPU" icon="cpu" actions={<span className="badge badge-warn" style={{ fontSize: 11 }}>{highCpu.length} flagged</span>}>
          <div className="col" style={{ gap: 2 }}>
            {highCpu.map((r) =>
            <div key={r.id} className="row gap-12 toprow" onClick={() => go('router', r.id)} style={{ padding: '8px', borderRadius: 9, cursor: 'pointer' }}>
                <Dot status={r.status} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{r.name}</div>
                  <div className="muted mono" style={{ fontSize: 11 }}>{r.model.slice(0, 18)}</div>
                </div>
                <div style={{ width: 90 }}><Bar value={r.cpu} max={100} color={r.cpu >= 85 ? 'var(--danger)' : 'var(--warn)'} /></div>
                <span className="metric" style={{ width: 42, textAlign: 'right', fontWeight: 700, color: r.cpu >= 85 ? 'var(--danger)' : 'var(--warn)' }}>{r.cpu}%</span>
              </div>
            )}
          </div>
        </Panel>

        {/* alerts feed */}
        <Panel title="Recent alerts" icon="bell" actions={<button className="btn btn-ghost btn-sm" onClick={() => go('alerts')}>All</button>}>
          <div className="col" style={{ gap: 1 }}>
            {recentAlerts.map((a) =>
            <div key={a.id} className="row gap-10 toprow" style={{ padding: '8px', borderRadius: 9 }}>
                <span style={{ width: 28, height: 28, borderRadius: 7, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: a.sev === 'danger' ? 'var(--danger-soft)' : a.sev === 'warn' ? 'var(--warn-soft)' : 'var(--ok-soft)',
                color: a.sev === 'danger' ? 'var(--danger)' : a.sev === 'warn' ? 'var(--warn)' : 'var(--ok)' }}><Icon name={a.icon} size={14} /></span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 500 }}>{a.text}</div>
                  <div className="muted mono" style={{ fontSize: 11 }}>{a.router}</div>
                </div>
                <span className="muted" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>{window.MD.relTime(a.min)}</span>
              </div>
            )}
          </div>
        </Panel>
      </div>
    </div>);

}

window.Dashboard = Dashboard;