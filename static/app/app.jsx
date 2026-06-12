/* MikroDash — app shell + routing (with real API data) */
function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('md-theme') || 'light');
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('md-collapsed') === '1');
  const [route, setRoute] = useState(() => {
    try { return JSON.parse(localStorage.getItem('md-route')) || { page: 'dashboard' }; } catch { return { page: 'dashboard' }; }
  });
  const [detailTab, setDetailTab] = useState('overview');
  const [backendStatus, setBackendStatus] = useState({ status: 'loading' });
  const [dataVersion, setDataVersion] = useState(0); // triggers re-render when API data loads

  // Force re-render when external code modifies MD.ROUTERS (e.g. after add/delete)
  window.__mikdashRefresh = () => setDataVersion(v => v + 1);

  // Fetch backend status
  useEffect(() => {
    fetch('/api/status')
      .then(res => res.json())
      .then(data => setBackendStatus(data))
      .catch(err => setBackendStatus({ status: 'error', message: err.message }));
  }, []);

  // Fetch real data from API and replace mock data
  useEffect(() => {
    Promise.all([
      fetch('/api/routers').then(r => r.json()),
      fetch('/api/alerts').then(r => r.json())
    ]).then(([routers, alerts]) => {
      // Normalize router IDs to string for frontend compatibility
      const normalizedRouters = routers.map(r => ({
        ...r,
        id: String(r.id),
        tags: r.tags ? r.tags.split(',') : [],
        backupOk: r.backupOk || false,
      }));

      // Replace mock data with real API data
      window.MD.ROUTERS = normalizedRouters;
      window.MD.ALERTS = alerts.map(a => ({
        ...a,
        id: String(a.id),
        read: a.read || false,
      }));

      // Redefine counts() to use real data
      window.MD.counts = function() {
        const R = window.MD.ROUTERS;
        const online = R.filter(r => r.status === 'online').length;
        const warning = R.filter(r => r.status === 'warning').length;
        const offline = R.filter(r => r.status === 'offline').length;
        const apiDown = R.filter(r => r.api === 'down').length;
        const snmpDown = R.filter(r => r.snmp === 'down').length;
        const highCpu = R.filter(r => r.cpu >= 75).length;
        const ifDown = R.reduce((s, r) => s + (r.ifDown || 0), 0);
        return { total: R.length, online, warning, offline, apiDown, snmpDown, highCpu, ifDown };
      };

      // Trigger re-render with real data
      setDataVersion(v => v + 1);
    }).catch(err => {
      console.error('Failed to load API data:', err);
    });
  }, []);

  useEffect(() => { document.documentElement.setAttribute('data-theme', theme); localStorage.setItem('md-theme', theme); }, [theme]);
  useEffect(() => { localStorage.setItem('md-collapsed', collapsed ? '1' : '0'); }, [collapsed]);
  useEffect(() => { localStorage.setItem('md-route', JSON.stringify(route)); }, [route]);

  const go = useCallback((page, arg) => {
    if (page === 'router') { setDetailTab('overview'); setRoute({ page: 'router', id: arg }); }
    else if (page === 'terminal') setRoute({ page: 'terminal', id: arg });
    else setRoute({ page });
    const m = document.querySelector('.main-scroll'); if (m) m.scrollTop = 0;
  }, []);

  const alerts = window.MD.ALERTS;
  const unread = alerts.filter(a => !a.read).length;

  // breadcrumbs
  const crumbs = useMemo(() => {
    const base = { dashboard: 'Dashboard', routers: 'Routers', topology: 'Topology', terminal: 'Tools', jobs: 'Mass Actions', backups: 'Backups', alerts: 'Alerts', access: 'Access & Roles', settings: 'Settings' };
    if (route.page === 'router') {
      const r = window.MD.ROUTERS.find(x => x.id === route.id);
      return [{ label: 'Routers', go: () => go('routers') }, { label: r ? r.name : 'Router' }];
    }
    return [{ label: base[route.page] || 'Dashboard' }];
  }, [route, dataVersion]); // re-compute when data changes

  function onBell() { go('alerts'); }

  let content;
  switch (route.page) {
    case 'dashboard': content = <Dashboard go={go} />; break;
    case 'routers': content = <RouterList go={go} />; break;
    case 'router': content = <RouterDetail id={route.id} go={go} tab={detailTab} setTab={setDetailTab} />; break;
    case 'topology': content = <Topology go={go} />; break;
    case 'terminal': content = <TerminalPage go={go} routerId={route.id} />; break;
    case 'jobs': content = <JobsPage go={go} />; break;
    case 'backups': content = <BackupsPage go={go} />; break;
    case 'alerts': content = <AlertsPage />; break;
    case 'access': content = <AccessPage />; break;
    case 'settings': content = <SettingsPage theme={theme} setTheme={setTheme} />; break;
    default: content = <Dashboard go={go} />;
  }

  const fullHeight = route.page === 'topology' || route.page === 'terminal';

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      <Sidebar route={route} go={go} collapsed={collapsed} setCollapsed={setCollapsed} alertCount={unread} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100%' }}>
        <Topbar route={{ ...route, crumbs }} go={go} theme={theme} setTheme={setTheme} collapsed={collapsed} setCollapsed={setCollapsed} alerts={alerts} onBell={onBell} backendStatus={backendStatus} />
        <main className="main-scroll" style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: 22 }}>
          <div style={{ maxWidth: 1440, margin: '0 auto', height: fullHeight ? '100%' : 'auto', display: fullHeight ? 'flex' : 'block', flexDirection: 'column' }}>
            {content}
          </div>
        </main>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);