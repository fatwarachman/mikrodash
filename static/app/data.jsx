/* MikroDash — mock data + helpers */

// ---- deterministic-ish random ----
function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }

function fmtBps(bps) {
  if (bps >= 1e9) return (bps / 1e9).toFixed(2) + ' Gbps';
  if (bps >= 1e6) return (bps / 1e6).toFixed(1) + ' Mbps';
  if (bps >= 1e3) return (bps / 1e3).toFixed(0) + ' Kbps';
  return Math.round(bps) + ' bps';
}
function fmtBytes(b) {
  if (b >= 1e9) return (b / 1e9).toFixed(1) + ' GB';
  if (b >= 1e6) return (b / 1e6).toFixed(1) + ' MB';
  if (b >= 1e3) return (b / 1e3).toFixed(0) + ' KB';
  return b + ' B';
}
function relTime(min) {
  if (min < 1) return 'just now';
  if (min < 60) return min + 'm ago';
  if (min < 1440) return Math.floor(min / 60) + 'h ago';
  return Math.floor(min / 1440) + 'd ago';
}

// generate a smooth traffic series (returns array of {in, out})
function genSeries(n, base, vol, seed) {
  const r = rng(seed);
  const out = [];
  let vIn = base, vOut = base * 0.55;
  for (let i = 0; i < n; i++) {
    vIn += (r() - 0.48) * vol; vOut += (r() - 0.48) * vol * 0.7;
    vIn = Math.max(base * 0.15, Math.min(base * 2.4, vIn));
    vOut = Math.max(base * 0.08, Math.min(base * 1.6, vOut));
    // add daily-ish wave
    const wave = (Math.sin(i / n * Math.PI * 2 - 1) * 0.3 + 1);
    out.push({ in: vIn * wave, out: vOut * wave });
  }
  return out;
}

const GROUPS = ['Core', 'Edge', 'POP', 'Distribution', 'Customer', 'Backbone'];
const SITES = ['Jakarta', 'Surabaya', 'Bandung', 'Medan', 'Makassar', 'Denpasar', 'Semarang', 'Batam'];

const MODELS = ['CCR2004-1G-12S+2XS', 'CCR1036-12G-4S', 'RB5009UG+S+IN', 'CCR2116-12G-4S+', 'RB4011iGS+RM', 'hEX S', 'CRS354-48G-4S+2Q+'];

function makeRouter(i, r) {
  const site = SITES[i % SITES.length];
  const group = GROUPS[Math.floor(r() * GROUPS.length)];
  const roll = r();
  let status, api, snmp, cpu;
  if (roll > 0.86) { status = 'offline'; api = 'down'; snmp = 'down'; cpu = 0; }
  else if (roll > 0.74) { status = 'warning'; api = r() > 0.5 ? 'down' : 'up'; snmp = api === 'down' ? 'up' : (r() > 0.6 ? 'down' : 'up'); cpu = 72 + Math.floor(r() * 26); }
  else { status = 'online'; api = 'up'; snmp = 'up'; cpu = 4 + Math.floor(r() * 38); }
  const verMajor = r() > 0.78 ? 6 : 7;
  const ver = verMajor === 7 ? '7.' + (10 + Math.floor(r() * 5)) + '.' + Math.floor(r() * 3) : '6.49.' + (5 + Math.floor(r() * 5));
  const oct = 10 + Math.floor(r() * 240);
  return {
    id: 'r' + (i + 1),
    name: site.toLowerCase().slice(0, 3) + '-' + group.toLowerCase().slice(0, 4) + '-' + (String(i + 1).padStart(2, '0')),
    ip: '10.' + (10 + (i % 6)) + '.' + Math.floor(i / 6 + 1) + '.' + oct,
    site, group,
    tags: [group.toLowerCase(), site.toLowerCase()].concat(r() > 0.6 ? ['critical'] : []),
    model: MODELS[Math.floor(r() * MODELS.length)],
    status, api, snmp, cpu,
    mem: 18 + Math.floor(r() * 60),
    temp: 36 + Math.floor(r() * 22),
    uptimeMin: status === 'offline' ? 0 : Math.floor(r() * 60 * 24 * 120) + 60,
    lastSeenMin: status === 'offline' ? Math.floor(r() * 240) + 3 : Math.floor(r() * 2),
    ver, verMajor,
    trafIn: status === 'offline' ? 0 : (0.4 + r() * 9) * 1e9 * (r() > 0.7 ? 0.12 : 1),
    trafOut: status === 'offline' ? 0 : (0.2 + r() * 5) * 1e9 * (r() > 0.7 ? 0.12 : 1),
    seed: i * 97 + 13,
    ifCount: 6 + Math.floor(r() * 18),
    ifMonitored: 3 + Math.floor(r() * 6),
    ifDown: status === 'online' ? (r() > 0.7 ? 1 : 0) : Math.floor(r() * 3),
    backupOk: r() > 0.12,
    lastBackupMin: Math.floor(r() * 60 * 30) + 60,
  };
}

const _r = rng(42);
const ROUTERS = Array.from({ length: 48 }, (_, i) => makeRouter(i, _r));
// guarantee a known healthy hero router at index 0
ROUTERS[0] = Object.assign(ROUTERS[0], {
  name: 'jkt-core-01', ip: '10.10.1.1', site: 'Jakarta', group: 'Core', status: 'online', api: 'up', snmp: 'up',
  cpu: 34, mem: 41, temp: 47, ver: '7.14.2', verMajor: 7, model: 'CCR2216-1G-12XS-2XQ',
  trafIn: 8.4e9, trafOut: 4.7e9, ifCount: 18, ifMonitored: 9, ifDown: 1, tags: ['core', 'jakarta', 'critical'],
  uptimeMin: 60 * 24 * 87 + 320, backupOk: true,
});

const IF_TYPES = ['ether', 'sfp', 'sfp-plus', 'qsfp', 'vlan', 'bridge'];
function makeInterfaces(router) {
  const r = rng(router.seed + 7);
  const list = [];
  const n = router.ifCount;
  for (let i = 0; i < n; i++) {
    const t = i < 2 ? 'sfp-plus' : i < n - 4 ? 'ether' : (r() > 0.5 ? 'vlan' : 'sfp');
    const up = router.status === 'offline' ? false : (i < router.ifDown ? false : r() > 0.04);
    const speed = t.includes('qsfp') ? 40e9 : t.includes('sfp-plus') ? 10e9 : t === 'sfp' ? 1e9 : t === 'vlan' ? 0 : 1e9;
    const load = up ? r() : 0;
    list.push({
      id: router.id + '-if' + i,
      name: t === 'vlan' ? 'vlan' + (100 + i) : t.includes('sfp') ? 'sfp-sfpplus' + (i + 1) : 'ether' + (i + 1),
      type: t,
      up,
      monitored: i < router.ifMonitored,
      important: i < 3,
      trafIn: up ? load * speed * (0.05 + r() * 0.5) : 0,
      trafOut: up ? load * speed * (0.03 + r() * 0.35) : 0,
      speed,
      mac: Array.from({ length: 6 }, () => Math.floor(r() * 256).toString(16).padStart(2, '0').toUpperCase()).join(':'),
      comment: i === 0 ? 'uplink-to-upstream' : i === 1 ? 'peering-ix' : i < 4 ? 'to-' + SITES[i % SITES.length].toLowerCase() : (r() > 0.6 ? 'customer-' + (1000 + i) : ''),
      lastChangeMin: Math.floor(r() * 60 * 24 * 40),
      errors: up ? Math.floor(r() * r() * 240) : 0,
      drops: up ? Math.floor(r() * r() * 90) : 0,
      seed: router.seed + i * 31,
    });
  }
  return list;
}

// ---- alerts ----
const ALERT_DEFS = [
  { type: 'offline', icon: 'power', sev: 'danger', text: 'Router went offline' },
  { type: 'online', icon: 'check', sev: 'ok', text: 'Router back online' },
  { type: 'cpu', icon: 'cpu', sev: 'warn', text: 'High CPU usage' },
  { type: 'api', icon: 'slash', sev: 'warn', text: 'API connection down' },
  { type: 'snmp', icon: 'signal', sev: 'warn', text: 'SNMP not responding' },
  { type: 'iface', icon: 'cable', sev: 'danger', text: 'Important interface down' },
  { type: 'backup', icon: 'backup', sev: 'danger', text: 'Backup job failed' },
  { type: 'mass', icon: 'bolt', sev: 'warn', text: 'Mass action partially failed' },
];
function makeAlerts() {
  const r = rng(777); const out = [];
  for (let i = 0; i < 14; i++) {
    const def = ALERT_DEFS[Math.floor(r() * ALERT_DEFS.length)];
    const router = ROUTERS[Math.floor(r() * ROUTERS.length)];
    out.push({ id: 'a' + i, ...def, router: router.name, ip: router.ip, min: Math.floor(r() * 600) + 1, read: r() > 0.5 });
  }
  return out.sort((a, b) => a.min - b.min);
}
const ALERTS = makeAlerts();

// ---- jobs / mass actions ----
const JOB_ACTIONS = ['Backup config', 'Push script', 'Enable interface', 'Disable service', 'Change DNS', 'Update firewall'];
function makeJobs() {
  const r = rng(555); const out = [];
  const states = ['running', 'success', 'success', 'success', 'failed', 'queued'];
  for (let i = 0; i < 8; i++) {
    const total = 5 + Math.floor(r() * 30);
    const st = states[Math.floor(r() * states.length)];
    const done = st === 'queued' ? 0 : st === 'running' ? Math.floor(total * (0.2 + r() * 0.5)) : total;
    const failed = st === 'failed' ? Math.floor(r() * 4) + 1 : (st === 'success' ? (r() > 0.7 ? 1 : 0) : Math.floor(r() * 2));
    out.push({
      id: 'JOB-' + (1042 - i), action: JOB_ACTIONS[Math.floor(r() * JOB_ACTIONS.length)],
      total, done, failed, retry: Math.floor(r() * 3),
      status: st, user: ['noc.adi', 'eng.sari', 'admin.budi'][Math.floor(r() * 3)],
      startMin: i * 23 + Math.floor(r() * 15), durSec: 12 + Math.floor(r() * 600),
      mode: r() > 0.5 ? 'parallel' : 'batch', concurrency: 5,
    });
  }
  return out;
}
const JOBS = makeJobs();

// ---- backups ----
function makeBackups(router) {
  const r = rng(router.seed + 91); const out = [];
  for (let i = 0; i < 5; i++) {
    out.push({
      id: 'bk' + i, ts: i * 1 + (i ? 0 : 0),
      ago: i === 0 ? router.lastBackupMin : router.lastBackupMin + i * 60 * 24,
      size: 28000 + Math.floor(r() * 60000),
      fmt: r() > 0.5 ? '.rsc' : '.backup',
      dest: ['ftp-primary', 's3-archive', 'ftp-dr'][Math.floor(r() * 3)],
      status: i === 0 && !router.backupOk ? 'failed' : 'success',
      changes: i === 0 ? 0 : Math.floor(r() * 24) + 1,
      trigger: r() > 0.4 ? 'scheduled' : 'manual',
    });
  }
  return out;
}

// ---- app logs ----
const LOG_LEVELS = ['INFO', 'INFO', 'INFO', 'WARN', 'ERROR', 'DEBUG'];
function makeLogs(router) {
  const r = rng(router.seed + 3); const out = [];
  const msgs = [
    'SNMP poll completed in 142ms',
    'API session established on :8728',
    'Collected 9 interface metrics',
    'CPU sample: ' + router.cpu + '%',
    'Scheduled backup uploaded to ftp-primary',
    'API auth retry (1/3)',
    'Interface sfp-sfpplus2 changed state to down',
    'Health rule evaluated → ' + router.status,
    'Webhook dispatched: status_change',
    'SNMP timeout, falling back to cached value',
    'Script execution finished (exit 0)',
    'Traffic threshold check passed',
  ];
  for (let i = 0; i < 22; i++) {
    out.push({ lvl: LOG_LEVELS[Math.floor(r() * LOG_LEVELS.length)], min: i * 3 + Math.floor(r() * 3), msg: msgs[Math.floor(r() * msgs.length)] });
  }
  return out;
}

window.MD = {
  ROUTERS, ALERTS, JOBS, GROUPS, SITES,
  makeInterfaces, makeBackups, makeLogs,
  genSeries, fmtBps, fmtBytes, relTime, rng,
  counts() {
    const online = ROUTERS.filter(r => r.status === 'online').length;
    const warning = ROUTERS.filter(r => r.status === 'warning').length;
    const offline = ROUTERS.filter(r => r.status === 'offline').length;
    const apiDown = ROUTERS.filter(r => r.api === 'down').length;
    const snmpDown = ROUTERS.filter(r => r.snmp === 'down').length;
    const highCpu = ROUTERS.filter(r => r.cpu >= 75).length;
    const ifDown = ROUTERS.reduce((s, r) => s + r.ifDown, 0);
    return { total: ROUTERS.length, online, warning, offline, apiDown, snmpDown, highCpu, ifDown };
  },
};
