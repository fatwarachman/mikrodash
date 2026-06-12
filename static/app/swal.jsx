/* MikroDash — SweetAlert2 wrappers (all confirmations & toasts) */
const SW = () => window.Swal;

const baseClasses = {
  popup: 'md-swal', title: 'md-swal-title', htmlContainer: 'md-swal-text',
  confirmButton: 'md-swal-confirm', cancelButton: 'md-swal-cancel',
};

function toast(title, icon = 'success') {
  SW().fire({
    toast: true, position: 'bottom-end', icon, title, showConfirmButton: false,
    timer: 2600, timerProgressBar: true, customClass: { popup: 'md-swal-toast', title: 'md-swal-title' },
  });
}

const MDswal = {
  toast,
  async confirm({ title, text, confirm = 'Confirm', danger = false, icon = 'warning', html }) {
    const res = await SW().fire({
      title, text, html, icon, showCancelButton: true, confirmButtonText: confirm, cancelButtonText: 'Cancel',
      reverseButtons: true, focusCancel: true,
      customClass: { ...baseClasses, confirmButton: 'md-swal-confirm' + (danger ? ' danger' : '') },
    });
    return res.isConfirmed;
  },

  async addRouter() {
    const res = await SW().fire({
      title: 'Add MikroTik router',
      html: `<div style="text-align:left;display:flex;flex-direction:column;gap:10px;margin-top:4px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div><label class="swl">Name</label><input id="sw-name" class="swal2-input swl-in" placeholder="jkt-edge-09" style="margin:0"></div>
          <div><label class="swl">IP address</label><input id="sw-ip" class="swal2-input swl-in" placeholder="10.10.2.40" style="margin:0"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px">
          <div><label class="swl">API port</label><input id="sw-port" class="swal2-input swl-in" value="8728" style="margin:0"></div>
          <div><label class="swl">Username</label><input id="sw-user" class="swal2-input swl-in" placeholder="admin" style="margin:0"></div>
          <div><label class="swl">Password</label><input id="sw-pass" type="password" class="swal2-input swl-in" placeholder="••••••" style="margin:0"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div><label class="swl">SNMP community</label><input id="sw-snmp" class="swal2-input swl-in" placeholder="public" style="margin:0"></div>
          <div><label class="swl">Group</label><input id="sw-group" class="swal2-input swl-in" placeholder="Edge" style="margin:0"></div>
        </div>
        <div style="font-size:12px;color:var(--text-3);display:flex;gap:6px;align-items:center;margin-top:2px">
          <span style="width:6px;height:6px;border-radius:50%;background:var(--accent)"></span>
          Interfaces will be auto-fetched after the router connects — you pick which to monitor.
        </div>
      </div>`,
      showCancelButton: true, confirmButtonText: 'Connect & add', cancelButtonText: 'Cancel', reverseButtons: true,
      width: 560, customClass: baseClasses,
      didOpen: () => { document.getElementById('sw-name')?.focus(); },
      preConfirm: () => {
        const name = document.getElementById('sw-name').value.trim();
        const ip = document.getElementById('sw-ip').value.trim();
        if (!name || !ip) { SW().showValidationMessage('Name and IP are required'); return false; }
        return { name, ip };
      },
    });
    if (res.isConfirmed) {
      SW().fire({ title: 'Connecting…', html: 'Probing API :8728 and SNMP v2c…', allowOutsideClick: false, customClass: baseClasses, didOpen: () => SW().showLoading() });
      await new Promise(r => setTimeout(r, 1400));
      toast(`Router “${res.value.name}” added · 14 interfaces fetched`);
    }
  },

  async search() {
    await SW().fire({
      title: 'Quick search', input: 'text', inputPlaceholder: 'Type a router name, IP or interface…',
      showConfirmButton: false, customClass: baseClasses,
      footer: '<span style="font-size:12px;color:var(--text-3)">Try “jkt-core-01”, “10.10.1.1”, or “sfp-sfpplus2”</span>',
    });
  },

  async logout() {
    if (await this.confirm({ title: 'Sign out?', text: 'You will be returned to the login screen.', confirm: 'Sign out', icon: 'question' }))
      toast('Signed out (demo)', 'info');
  },

  async runScript(routerName) {
    const ok = await this.confirm({
      title: 'Execute on ' + routerName + '?',
      html: `<div style="text-align:left;font-size:13px;color:var(--text-2)">The script is uploaded, run once, then <b>deleted from the router</b>. Full output is stored in the execution log.</div>`,
      confirm: 'Run script', icon: 'question',
    });
    if (ok) {
      SW().fire({ title: 'Executing…', html: 'Uploading & running on ' + routerName, allowOutsideClick: false, customClass: baseClasses, didOpen: () => SW().showLoading() });
      await new Promise(r => setTimeout(r, 1500));
      SW().fire({ title: 'Done', html: '<pre style="text-align:left;font-size:12px;background:var(--surface-2);border:1px solid var(--border);border-radius:8px;padding:10px;overflow:auto;max-height:200px;color:var(--text-2)">> script uploaded (412 B)\n> running...\n  flags: X - disabled\n  0  name="ether1" ... ok\n> exit code 0\n> script removed from router</pre>', icon: 'success', customClass: baseClasses, confirmButtonText: 'Close' });
    }
  },

  async dangerMass(action, count) {
    return this.confirm({
      title: action + '?',
      html: `<div style="text-align:left;font-size:13px;color:var(--text-2)">This is a <b style="color:var(--danger)">destructive mass action</b> targeting <b>${count} routers</b>. Max 5 concurrent · auto-retry 3×.<br><br>Type the action to confirm in the next step in production.</div>`,
      confirm: 'Run on ' + count + ' routers', danger: true, icon: 'warning',
    });
  },

  info(title, html) { SW().fire({ title, html, icon: 'info', customClass: baseClasses, confirmButtonText: 'Got it' }); },
};

window.MDswal = MDswal;

// inject small label styles for swal inputs
const _s = document.createElement('style');
_s.textContent = `.swl{display:block;font-size:11px;font-weight:600;color:var(--text-3);margin:0 0 4px 2px}
.swl-in{height:36px!important;font-size:13px!important;border-radius:7px!important;border:1px solid var(--border)!important;background:var(--surface)!important;color:var(--text)!important;box-shadow:none!important;width:100%!important;font-family:var(--font)!important}
.swl-in:focus{border-color:var(--accent)!important;box-shadow:0 0 0 3px var(--accent-ring)!important}
.swal2-validation-message{background:var(--danger-soft)!important;color:var(--danger)!important;border-radius:7px}`;
document.head.appendChild(_s);
