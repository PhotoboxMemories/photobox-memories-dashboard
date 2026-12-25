// KI-Assistenten (Claude, später ChatGPT) mit dem Dashboard verbinden – Betreiber 24.12.2026.
// - Karte „KI-Assistenten“ unter „Meine Lizenzen“: hinzufügen, verbundene Assistenten, trennen, letzte Zugriffe.
// - Fenster „Erlauben / Ablehnen“: Claude schickt den Kunden auf ?ki=1&client_id=…. Die Anfrage wird höchstens 10 Minuten gemerkt (auch über
//   Anmeldung und Bestätigungs-Mail hinweg), dann fragt das Fenster nach.
// Hier wird nur angezeigt. Alles Wichtige prüft der Server noch einmal selbst (mcp_approve, SQL 202612240001): feste Rückkehr-Adresse,
// frische Anmeldung mit Passwort, kein Einmal-Passwort. Zurückgeleitet wird nur an die Adresse aus der Server-Tabelle, nie an eine aus der Anfrage.
(function (G) {
  const KEY = 'pm.ki', MAX = 10 * 60e3, FIELDS = ['client_id', 'redirect_uri', 'response_type', 'code_challenge', 'code_challenge_method', 'state', 'resource'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const when = t => t ? new Date(t).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '–';
  const forget = () => { try { localStorage.removeItem(KEY); } catch {} };
  const pending = () => { try { const w = JSON.parse(localStorage.getItem(KEY) || 'null'); if (w?.p && Date.now() - w.t < MAX && w.t <= Date.now()) return w.p; } catch {} forget(); return null; };
  let C = null, O = null, timer = null;
  const same = p => { const w = pending(); return !!w && w.state === p.state && w.code_challenge === p.code_challenge; };

  { // gleich beim Laden: Anfrage merken und aus der Adresszeile nehmen
    const sp = new URLSearchParams(location.search);
    if (sp.get('ki') === '1' && top === self) {
      const p = {}; for (const f of FIELDS) if (sp.getAll(f).length === 1 && sp.get(f).length <= 2000) p[f] = sp.get(f);
      if (p.client_id) try { localStorage.setItem(KEY, JSON.stringify({ p, t: Date.now() })); } catch {}
      history.replaceState(null, '', location.pathname + location.hash);
    }
  }

  const CSS = `
  .ki-dlg{position:fixed;inset:0;z-index:140;background:rgba(0,0,0,.6);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto}
  .ki-dlg .card{width:min(500px,100%);margin:auto;display:flex;flex-direction:column;gap:14px}
  .ki-dlg h2{margin:0}.ki-dlg p{margin:0}.ki-dlg ul{margin:6px 0 0;padding-left:20px;line-height:1.5}
  .ki-dlg label.ki-c{display:flex;gap:10px;align-items:flex-start;cursor:pointer;font-weight:600}.ki-dlg label.ki-c input{margin-top:3px;width:18px;height:18px;flex:none}
  .ki-note{background:#FFF3C4;color:#6b4e00;border-radius:12px;padding:12px 14px}
  .ki-list{display:grid;gap:10px;margin-top:8px}.ki-list>div{display:flex;gap:10px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:10px}
  .ki-list>div>div{flex:1;min-width:200px}
  .ki-url{display:block;overflow-wrap:anywhere;user-select:all}`;
  const css = () => { if (!document.getElementById('ki-css')) { const s = document.createElement('style'); s.id = 'ki-css'; s.textContent = CSS; document.head.appendChild(s); } };

  // ---------- Karte ----------
  const ACTIONS = { verbinden: 'Verbunden', trennen: 'Getrennt', ereignisse_auflisten: 'Ereignisse aufgelistet', ereignis_ansehen: 'Ereignis angesehen', fotoboxen_status: 'Fotoboxen angesehen',
    ereignis_anlegen: 'Ereignis angelegt', zeichenthema_anlegen: 'Zeichen-Thema angelegt' };
  const addLink = u => 'https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Photobox%20Memories&connectorUrl=' + encodeURIComponent(u);
  function draw() {
    const el = document.getElementById('kiCard'); if (!el) return; const show = !!O?.ok && (O.clients.length > 0 || O.connections.length > 0); el.classList.toggle('hidden', !show); if (!show) return; css();
    const claude = O.clients.some(c => c.name === 'Claude') && !O.blocked;
    el.innerHTML = `<h2 style="margin:0 0 6px">KI-Assistenten</h2>
      <p class="small muted" style="margin:0 0 12px">Verbinde Claude mit deinem Konto und frage einfach: „Welche Ereignisse habe ich im Mai?“, „Sind alle Fotoboxen online?“ oder „Lege die Hochzeit Anna & Tim am 12. Juni an“.</p>
      ${O.blocked ? '<p class="small">KI-Assistenten sind für dein Konto gesperrt. Bitte melde dich bei Photobox Memories.</p>' : ''}
      ${claude ? `<div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn primary" style="text-decoration:none" href="${esc(addLink(O.resource))}" target="_blank" rel="noopener noreferrer">In Claude hinzufügen</a><button type="button" class="btn" data-ki="copy">Adresse kopieren</button></div>
      <p class="small muted" style="margin:10px 0 0">In Claude auf „Hinzufügen“ und danach auf „Verbinden“ klicken. Dann öffnet sich dieses Dashboard und fragt dich, ob du es erlaubst. In der kostenlosen Fassung von Claude ist eine eigene Verbindung möglich.</p>` : ''}
      ${O.connections.length ? `<h3 style="margin:18px 0 0">Verbundene Assistenten</h3><div class="ki-list">${O.connections.map(c => `<div><div><b translate="no">${esc(c.name)}</b>${c.paused ? ' <span class="badge">pausiert</span>' : ''}<div class="small muted">${c.create ? '<span>Darf ansehen und anlegen</span>' : '<span>Darf nur ansehen</span>'}</div>
        <div class="small muted"><span>Verbunden seit:</span> ${esc(when(c.since))} · <span>Zuletzt benutzt:</span> ${esc(when(c.used))}</div></div><button type="button" class="btn small danger" data-ki="off" data-id="${esc(c.id)}">Trennen</button></div>`).join('')}</div>
        ${O.connections.length > 1 ? '<button type="button" class="btn small danger" style="margin-top:10px" data-ki="alloff">Alle trennen</button>' : ''}` : ''}
      ${O.log.length ? `<details style="margin-top:14px"><summary class="small" style="cursor:pointer">Letzte Zugriffe</summary><div class="ki-list small">${O.log.map(l => `<div><div><span>${esc(ACTIONS[l.action] || l.action)}</span>${l.ok ? '' : ' · <span>nicht geklappt</span>'}</div><span class="muted">${esc(l.name || '')} · ${esc(when(l.at))}</span></div>`).join('')}</div></details>` : ''}
      <p class="small muted" style="margin:14px 0 0">Ein Assistent kann hier nie etwas löschen, bezahlen, Credits ausgeben, Gästefotos sehen oder eine Fotobox steuern. Wenn du dein Passwort änderst, werden alle Assistenten getrennt.</p>`;
  }
  async function load() { const c = C; if (!c) return; try { const { data, error } = await c.sb.rpc('mcp_overview'); if (C !== c) return; O = !error && data?.ok ? data : null; } catch { if (C !== c) return; O = null; } draw(); } // späte Antwort für ein anderes Konto: weg
  document.addEventListener('click', async e => {
    const b = e.target.closest?.('#kiCard [data-ki]'); if (!b || !C) return; const a = b.dataset.ki;
    if (a === 'copy') { try { await navigator.clipboard.writeText(O.resource); C.toast('Adresse kopiert.'); } catch { C.toast(O.resource, 12000); } return; }
    if (a === 'off' || a === 'alloff') {
      b.disabled = true; let ok = false; // rpc() ist kein echtes Promise und hat kein .catch – nur mit await und try
      try { const { data, error } = await C.sb.rpc('mcp_disconnect', a === 'off' ? { p_id: b.dataset.id } : {}); ok = !error && !!data?.ok; } catch {}
      if (!ok) { b.disabled = false; return C.toast('Das Trennen hat nicht geklappt. Bitte versuche es noch einmal.', 5000); }
      C.toast('Getrennt. Der Assistent hat ab sofort keinen Zugriff mehr.', 5000); load();
    }
  });

  // ---------- Fenster „Erlauben / Ablehnen“ ----------
  const ERR = { unbekannt: 'Diese Anfrage kennen wir nicht. Es wurde nichts verbunden.', fremd: 'Vorsicht: Diese Anfrage gehört zu einem fremden Dienst, der sich als Photobox Memories ausgibt. Es wurde nichts verbunden.',
    bald: 'Die Verbindung mit KI-Assistenten ist für dein Konto noch nicht freigegeben.', gesperrt: 'KI-Assistenten sind für dein Konto gesperrt. Bitte melde dich bei Photobox Memories.',
    passwort: 'Bitte lege zuerst ein eigenes Passwort fest und starte die Verbindung dann in Claude noch einmal.', zu_oft: 'Zu viele Versuche. Bitte warte eine Stunde und versuche es dann noch einmal.',
    anmelden: 'Deine Anmeldung ist abgelaufen. Bitte melde dich neu an und starte die Verbindung in Claude noch einmal.', netz: 'Der Server ist gerade nicht erreichbar. Bitte versuche es noch einmal.' };
  function ask(p) {
    const me = C.me, old = document.getElementById('kiDlg'); if (old) { if (old.dataset.uid === String(me.id)) return; old.remove(); } css();
    const o = document.createElement('div'); o.id = 'kiDlg'; o.className = 'ki-dlg'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.dataset.uid = me.id; o.dataset.req = p.code_challenge;
    const k = O?.clients.find(c => c.id === p.client_id && c.redirect === p.redirect_uri), late = 'Die Anfrage ist abgelaufen. Bitte starte die Verbindung in Claude noch einmal.'; let tsId = null, tsTok = '', busy = false, tsReady = null;
    const done = () => { if (same(p)) forget(); }; // nur die eigene Anfrage: In einem anderen Tab kann schon eine neuere warten
    const close = () => { done(); if (tsId !== null) try { turnstile.remove(tsId); } catch {} o.remove(); };
    const stop = m => { o.innerHTML = `<div class="card"><h2>KI-Assistent verbinden</h2><p>${esc(m)}</p><div class="row" style="justify-content:flex-end"><button type="button" class="btn primary" data-a="x">Schließen</button></div></div>`; done(); };
    const back = (q, uri) => { const u = new URL(uri); for (const [a, b] of Object.entries(q)) if (b != null) u.searchParams.set(a, b); done(); location.href = u.href; };
    document.body.appendChild(o);
    o.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'x') close(); else if (a === 'no' && !busy) back({ error: 'access_denied', state: p.state, iss: O.issuer }, k.redirect); else if (a === 'yes') yes(); });
    if (!O) return stop('Die Verbindung mit KI-Assistenten ist gerade nicht verfügbar. Bitte versuche es später noch einmal.');
    if (O.blocked) return stop(ERR.gesperrt);
    if (!O.clients.length) return stop(ERR.bald);
    if (!k || p.response_type !== 'code') return stop(ERR.unbekannt);
    if (p.resource !== O.resource) return stop(ERR.fremd);
    o.innerHTML = `<div class="card"><h2>${esc(k.name)} verbinden?</h2>
      <div><p>Ein KI-Assistent möchte auf dein Photobox-Konto zugreifen:</p><p style="margin-top:6px" translate="no"><b>${esc(k.name)}</b> <span class="muted">(${esc(new URL(k.redirect).host)})</span></p><p class="small muted" style="margin-top:4px"><span>Dein Konto:</span> <span translate="no">${esc(me.email)}</span></p></div>
      <div><b>Darf ansehen</b><ul class="small"><li>Ereignisse mit Name, Datum und wichtigsten Einstellungen</li><li>Zustand deiner Fotoboxen, Drucker und Kameras</li></ul></div>
      <label class="ki-c"><input type="checkbox" data-create checked><span>Darf neue Ereignisse und Zeichen-Themen anlegen</span></label>
      <div><b>Darf nie</b><ul class="small"><li>löschen, bezahlen oder Credits ausgeben</li><li>Gästefotos oder Daten deiner Gäste sehen</li><li>Fotoboxen steuern</li></ul></div>
      <p class="ki-note small">Klicke nur auf „Erlauben“, wenn du die Verbindung gerade selbst gestartet hast. Schicke die Adresse, die danach erscheint, niemandem weiter.</p>
      <p class="small muted">Alles, was der Assistent hier ansieht, zum Beispiel Namen von Ereignissen, wird an seinen Anbieter übertragen.</p>
      <div class="hidden" data-login><label>Bitte gib zur Sicherheit dein Passwort noch einmal ein</label><input type="password" data-pw autocomplete="current-password"><div data-ts style="margin-top:8px"></div></div>
      <p class="msg err hidden" data-m role="alert"></p>
      <div class="row" style="justify-content:space-between;gap:8px"><button type="button" class="btn" data-a="no">Ablehnen</button><button type="button" class="btn primary" data-a="yes">Erlauben</button></div></div>`;
    const $ = s => o.querySelector(s), go = $('[data-a="yes"]'), m = $('[data-m]'), pw = $('[data-pw]'), msg = t => { m.textContent = t; m.classList.toggle('hidden', !t); };
    pw.addEventListener('keydown', e => { if (e.key === 'Enter') yes(); });
    // Schutz gegen Bots wie auf der Anmeldeseite, aber im eigenen Kasten (der dort ist nach der Anmeldung unsichtbar)
    const login = () => { $('[data-login]').classList.remove('hidden'); pw.focus(); tsReady ||= widget(); };
    const widget = async () => {
      try { await C.tsLoad(); if (o.isConnected && window.turnstile) tsId = turnstile.render($('[data-ts]'), { sitekey: C.tsKey, appearance: 'interaction-only', callback: t => { tsTok = t; }, 'expired-callback': () => { tsTok = ''; }, 'error-callback': () => { tsTok = ''; } }); } catch {}
    };
    const token = async () => { await (tsReady ||= widget()); if (tsId === null) await (tsReady = widget()); for (let i = 0; i < 450 && !tsTok && tsId !== null && (i < 60 || $('[data-ts] iframe')?.offsetHeight > 0); i++) await new Promise(r => setTimeout(r, 200)); const t = tsTok; tsTok = ''; if (tsId !== null) try { turnstile.reset(tsId); } catch {} return t || undefined; };
    async function yes() {
      if (busy) return; msg('');
      if (!same(p)) return stop(pending() ? 'In einem anderen Tab ist eine neuere Anfrage offen. Bitte antworte dort.' : late); // sonst: zu alt oder schon beantwortet
      const needPw = !$('[data-login]').classList.contains('hidden'); if (needPw && !pw.value) { msg('Bitte gib dein Passwort ein.'); return pw.focus(); }
      busy = go.disabled = true;
      try {
        if (needPw) { const { error } = await C.sb.auth.signInWithPassword({ email: me.email, password: pw.value, options: { captchaToken: await token() } });
          if (error) { pw.value = ''; pw.focus(); return msg(C.authErr(error.message)); } }
        const { data: s } = await C.sb.auth.getSession(); if (s?.session?.user?.id !== me.id) return stop(ERR.anmelden); // inzwischen ein anderes Konto angemeldet
        const { data: r, error } = await C.sb.rpc('mcp_approve', { p_client: p.client_id, p_redirect: p.redirect_uri, p_challenge: p.code_challenge, p_method: p.code_challenge_method, p_resource: p.resource, p_create: $('[data-create]').checked });
        if (error) return msg(ERR.netz);
        if (r?.ok) { busy = true; pw.value = ''; o.querySelector('.card').innerHTML = `<h2>Erlaubt</h2><p>Du wirst zurück zu deinem Assistenten geleitet …</p><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-a="x">Schließen</button></div>`; return back({ code: r.code, state: p.state, iss: r.iss }, r.redirect); }
        if (r?.error === 'neu_anmelden' && !needPw) return login();
        if (r?.error === 'neu_anmelden') return msg('Die Anmeldung konnte nicht bestätigt werden. Bitte melde dich ab, wieder an und starte die Verbindung in Claude noch einmal.');
        stop(ERR[r?.error] || ERR.netz);
      } catch { msg(ERR.netz); } finally { if (o.isConnected && go.isConnected) { busy = go.disabled = false; } }
    }
  }
  // Muss der Kunde zuerst ein eigenes Passwort festlegen (Einmal-Passwort oder „Passwort vergessen“), wartet das Fenster darauf
  const pwOpen = () => { const r = document.getElementById('reset'); return !!document.getElementById('pwForce') || (!!r && !r.classList.contains('hidden')); };
  const afterPw = fn => { clearInterval(timer); if (!pwOpen()) return fn(); timer = setInterval(() => { if (!pwOpen()) { clearInterval(timer); if (C && pending()) fn(); } }, 500); };
  const gone = req => { const o = document.getElementById('kiDlg'); if (o && (!req || o.dataset.req === req)) o.remove(); };
  addEventListener('storage', e => { if (e.key === KEY && !e.newValue) try { gone(JSON.parse(e.oldValue).p.code_challenge); } catch {} }); // in einem anderen Tab beantwortet
  addEventListener('pageshow', e => { if (e.persisted && !pending()) gone(); });                // mit „Zurück“ wiedergekommen: das Fenster ist erledigt

  G.KiVerbinden = {
    // nach der Anmeldung (pm-ready): ctx = { sb, me, toast, authErr, tsLoad, tsKey }
    async start(ctx) { C = ctx; O = null; await load(); if (C !== ctx) return; const p = pending(); if (p) afterPw(() => { const w = pending(); if (w) ask(w); }); },
    waiting: () => !!pending(), load,
    // abgemeldet: Fenster und Karte weg. Die wartende Anfrage bleibt für die Anmeldung danach (Registrierung, Bestätigungs-Mail) …
    signedOut() { C = O = null; clearInterval(timer); gone(); draw(); },
    forget // … und geht erst weg, wenn jemand sie verwirft oder auf „Abmelden“ klickt
  };
})(window);
