const $ = s => document.querySelector(s);
const S = { tok: localStorage.getItem('ad_tok'), acc: localStorage.getItem('ad_acc') || 'drive', stack: [{ id: 'root', n: localStorage.getItem('ad_acc') === 'dbx' ? 'Dropbox' : 'My Drive' }], sort: 'name', q: '', v: 'dash', files: {} };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = b => !b ? '—' : b > 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.ceil(b / 1e3) + ' KB';
const accNow = () => ['dash', 'sampah', 'log', 'akun'].includes(S.v) ? 'drive' : S.acc;
const tgl = t => !t ? '—' : new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
function toast(m, err) { const t = $('#toast'); t.textContent = m; t.className = err ? 'err show' : 'show'; setTimeout(() => t.className = '', 2800); }
const fly = {};
function api(a, d) { // POST text/plain (anti-CORS preflight); request baca kembar digabung
  const read = a === 'boot' || a === 'list', k = a + accNow() + JSON.stringify(d || {});
  if (read && fly[k]) return fly[k];
  const p = fetch(APP_CONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: a, token: S.tok, data: Object.assign({ acc: accNow() }, d || {}) }) })
    .then(r => r.json()).then(j => { if (j.expired) keluar(); return j; }).catch(() => ({ success: false, message: 'Gagal terhubung. Periksa koneksi internet.' })).finally(() => delete fly[k]);
  if (read) fly[k] = p; return p;
}
async function swr(key, a, d, draw) { // tampil cache lokal seketika, segarkan di latar
  let c = null; try { c = JSON.parse(localStorage.getItem(key)); } catch (e) {}
  draw(c);
  const j = await api(a, d);
  if (!j.success) { if (!c) draw({ err: j.message }); return; }
  if (JSON.stringify(j.data) !== JSON.stringify(c)) { try { localStorage.setItem(key, JSON.stringify(j.data)); } catch (e) {} draw(j.data); }
}
const bersih = () => Object.keys(localStorage).filter(k => k.startsWith('c_')).forEach(k => localStorage.removeItem(k));
function ask(title, body, ok, o = {}) {
  return new Promise(r => {
    const d = $('#dlg');
    d.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2>${body}<div class="ft"><button value="ok" class="btn ${o.danger ? 'dg' : ''}" id="okb">${esc(ok)}</button><button value="x" class="btn2">Batal</button></div></form>`;
    const i = d.querySelector('input'); if (o.need) { $('#okb').disabled = true; i.oninput = () => $('#okb').disabled = i.value !== o.need; }
    d.onclose = () => r(d.returnValue === 'ok' ? [...d.querySelectorAll('input,select')].map(x => x.value) : null);
    d.showModal(); if (i) i.focus();
  });
}
function rows(d) {
  if (!d) return '<div class="sk"></div>'.repeat(6);
  if (d.err) return `<p class="empty">${esc(d.err)}</p>`;
  if (!d.files.length) return '<p class="empty">📂 Tidak ada berkas di sini</p>';
  return d.files.map(f => { S.files[f.id] = f; const fo = f.mimeType.endsWith('folder'); return `<div class="row" data-id="${f.id}"><span>${fo ? '📁' : '📄'}</span><span class="nm">${esc(f.name)}</span><span class="mut hide">${tgl(f.modifiedTime)}</span><span class="mut hide">${fo ? '—' : fmt(+f.size)}</span><button class="gh mn" data-m="${f.id}" aria-label="Aksi">⋯</button></div>`; }).join('');
}
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && lagi(e.target)), { rootMargin: '300px' });
const lanjut = x => x && x.next ? `<div class="more"><button class="btn2" id="more" data-n="${esc(x.next)}">Muat lebih banyak</button></div>` : '';
async function lagi(b) {
  if (b.disabled) return; b.disabled = true; b.textContent = 'Memuat…';
  const j = await api('list', Object.assign({}, S.ld, { page: b.dataset.n })), w = b.parentElement;
  if (!j.success) { b.disabled = false; b.textContent = 'Coba lagi'; return toast(j.message, 1); }
  if (j.data.files.length) w.insertAdjacentHTML('beforebegin', rows(j.data));
  if (j.data.next) { b.dataset.n = j.data.next; b.disabled = false; b.textContent = 'Muat lebih banyak'; io.unobserve(b); io.observe(b); } else w.remove();
}
function jelajah() {
  const st = S.stack, cur = st[st.length - 1];
  $('#view').innerHTML = `<div class="crumb">${st.map((s, i) => `<a data-i="${i}">${esc(s.n)}</a>`).join(' › ')}</div><div class="hd"><h1>${S.q ? 'Hasil: ' + esc(S.q) : esc(cur.n)}</h1><div><select id="srt"><option value="name">Nama</option><option value="date">Terakhir diubah</option></select><button class="btn" data-up>Unggah</button><button id="nf" class="btn2">+ Folder</button></div></div><div class="card tb" id="lst"></div>`;
  $('#srt').value = S.sort;
  const d = { folder: cur.id, q: S.q, sort: S.sort, acc: S.acc }; S.ld = d;
  swr('c_l_' + JSON.stringify(d), 'list', d, x => { const l = $('#lst'); if (!l) return; l.innerHTML = rows(x) + lanjut(x); const m = $('#more'); if (m) io.observe(m); });
}
function dash() {
  $('#view').innerHTML = '<h1>Selamat datang</h1><p class="mut">Ringkasan Google Drive Anda</p><div class="card pad" id="stor" style="margin-top:16px"></div><h2>Terakhir diubah</h2><div class="card tb" id="rec"></div>';
  swr('c_boot', 'boot', {}, x => {
    if (!$('#stor')) return;
    if (!x || x.err) { $('#stor').innerHTML = x ? '<p class="mut">Ringkasan belum bisa dimuat.</p>' : '<div class="sk"></div>'; $('#rec').innerHTML = rows(x); return; }
    const p = x.limit ? Math.round(x.usage / x.limit * 100) : 0;
    $('#stor').innerHTML = `<b style="color:var(--tx)">Google Drive</b><div class="bar"><i class="${p > 95 ? 'hi' : ''}" style="width:${p}%"></i></div><span class="mut">${fmt(x.usage)} terpakai${x.limit ? ' dari ' + fmt(x.limit) + ' (' + p + '%)' : ''}</span>`;
    $('#rec').innerHTML = rows({ files: x.recent });
  });
}
function sampah() {
  $('#view').innerHTML = '<h1>Sampah</h1><p class="mut">Berkas Google Drive yang dihapus masih bisa dipulihkan.</p><div class="card tb" id="lst" style="margin-top:16px"></div>';
  swr('c_trash', 'trashList', {}, x => { const l = $('#lst'); if (l) l.innerHTML = rows(x); });
}
function logv() {
  $('#view').innerHTML = '<h1>Log Aktivitas</h1><p class="mut">50 aksi terakhir yang dilakukan lewat aplikasi.</p><div class="card tb" id="lst" style="margin-top:16px"></div>';
  swr('c_log', 'log', {}, x => {
    const l = $('#lst'); if (!l) return;
    l.innerHTML = !x ? '<div class="sk"></div>'.repeat(6) : x.err ? `<p class="empty">${esc(x.err)}</p>` : !x.length ? '<p class="empty">Belum ada aktivitas.</p>' :
      x.map(r => `<div class="row" style="cursor:default"><span>${r.Status === 'Berhasil' ? '✅' : '⚠️'}</span><span class="nm" title="${esc(r.Keterangan)}">${esc(r.Aksi)} · ${esc(r['Nama Berkas'])}</span><span class="mut hide">${tgl(r.Waktu)}</span><span class="mut hide">${esc(r.Akun)} · ${esc(r.Status)}</span><span></span></div>`).join('');
  });
}
function akun() { setTimeout(dbxKartu, 0);
  $('#view').innerHTML = '<h1>Akun Penyimpanan</h1><p class="mut">Kelola layanan penyimpanan yang terhubung.</p><div class="card pad" id="stor" style="margin-top:16px"></div><div class="card pad" id="dbx" style="margin-top:16px"><div class="sk"></div></div>';
  swr('c_boot', 'boot', {}, x => { const s = $('#stor'); if (!s || !x || x.err) return; const p = x.limit ? Math.round(x.usage / x.limit * 100) : 0;
    s.innerHTML = `<b style="color:var(--tx)">Google Drive</b> <span class="chip">Terhubung</span><div class="bar"><i class="${p > 95 ? 'hi' : ''}" style="width:${p}%"></i></div><span class="mut">${fmt(x.usage)} terpakai${x.limit ? ' dari ' + fmt(x.limit) : ''}</span>`; });
}
$('#fi').addEventListener('change', async e => {
  const fs = [...e.target.files], folder = S.stack[S.stack.length - 1].id; let ok = 0;
  for (let i = 0; i < fs.length; i++) {
    const f = fs[i]; if (f.size > 20e6) { toast(f.name + ' lebih dari 20 MB, dilewati.', 1); continue; }
    toast(`Mengunggah ${i + 1}/${fs.length}: ${f.name}`);
    const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(f); });
    const j = await api('upload', { folder, name: f.name, type: f.type, b64 }); j.success ? ok++ : toast(j.message, 1);
  }
  e.target.value = ''; if (ok) { bersih(); toast(ok + ' berkas terunggah'); muat(); }
});
function muat() { document.querySelectorAll('[data-acc]').forEach(a => a.classList.toggle('on', a.dataset.acc === S.acc)); document.querySelectorAll('[data-v]').forEach(a => a.classList.toggle('on', a.dataset.v === S.v)); ({ dash, jelajah, sampah, akun, log: logv }[S.v] || dash)(); }
async function menu(id) {
  const f = S.files[id], d = $('#dlg');
  d.innerHTML = `<h2>${esc(f.name)}</h2><div class="act">${(S.v === 'sampah' ? [['restore', 'Pulihkan'], ['purge', 'Hapus permanen']] : [['open', 'Buka'], ['share', 'Bagikan'], ['rename', 'Ganti nama'], ['trash', 'Hapus']]).map(a => `<button class="gh ${/trash|purge/.test(a[0]) ? 'red' : ''}" data-a="${a[0]}">${a[1]}</button>`).join('')}</div>`;
  d.onclose = null; d.onclick = e => { const a = e.target.dataset && e.target.dataset.a; if (a) { d.close(); aksi(f, a); } else if (e.target === d) d.close(); }; d.showModal();
}
async function tulis(a, data, msg) {
  const j = await api(a, data);
  if (j.success) { bersih(); toast(msg); } else toast(j.message, 1);
  muat();
}
async function aksi(f, a) {
  if (a === 'open') return buka(f);
  if (a === 'rename') { const v = await ask('Ganti nama', `<input value="${esc(f.name)}" required>`, 'Simpan'); if (v && v[0].trim()) { const el = document.querySelector(`[data-id="${f.id}"] .nm`); if (el) el.textContent = v[0].trim(); tulis('rename', { id: f.id, name: v[0].trim() }, 'Nama diganti'); } }
  if (a === 'share') {
    const v = await ask(`Bagikan "${f.name}"`, '<input type="email" placeholder="nama@email.com" required><select><option value="viewer">Viewer</option><option value="editor">Editor</option></select>', 'Lanjut'); if (!v || !v[0]) return;
    if (await ask('Konfirmasi berbagi', `<p>Bagikan ke <b>${esc(v[0])}</b> sebagai ${esc(v[1])}?</p>`, 'Ya, bagikan')) tulis('share', { id: f.id, name: f.name, email: v[0], role: v[1] }, 'Berhasil dibagikan');
  }
  if (a === 'restore') return tulis('restore', { id: f.id, name: f.name }, 'Berkas dipulihkan');
  if (a === 'purge') { if (!await ask('Hapus permanen?', '<p>Tindakan ini tidak dapat dibatalkan.</p><p>Ketik <b>DELETE</b> untuk melanjutkan.</p><input placeholder="DELETE">', 'Hapus permanen', { danger: 1, need: 'DELETE' })) return; return tulis('purge', { id: f.id, name: f.name }, 'Dihapus permanen'); }
  if (a === 'trash') {
    if (!await ask(`Pindahkan "${f.name}" ke Sampah?`, '<p>Berkas Google Drive masih bisa dipulihkan dari Sampah.</p>', 'Lanjut', { danger: 1 })) return;
    if (!await ask('Konfirmasi penghapusan', '<p>Ketik <b>DELETE</b> untuk melanjutkan.</p><input placeholder="DELETE">', 'Hapus', { danger: 1, need: 'DELETE' })) return;
    const el = document.querySelector(`[data-id="${f.id}"]`); if (el) el.remove();
    tulis('trash', { id: f.id, name: f.name }, 'Dipindahkan ke Sampah');
  }
}
document.addEventListener('click', async e => {
  const t = e.target, m = t.closest('[data-m]'), r = t.closest('.row'), c = t.closest('[data-i]'), v = t.closest('[data-v]');
  if (m) return menu(m.dataset.m);
  if (t.closest('[data-up]')) return $('#fi').click();
  if (r && S.v !== 'sampah' && S.files[r.dataset.id]) { const f = S.files[r.dataset.id]; if (f.mimeType.endsWith('folder')) { S.q = ''; $('#q').value = ''; S.stack.push({ id: f.id, n: f.name }); S.v = 'jelajah'; muat(); } else buka(f); return; }
  if (c) { S.stack = S.stack.slice(0, +c.dataset.i + 1); muat(); return; }
  if (v) { S.v = v.dataset.v; if (S.v === 'jelajah' && !S.q) S.stack = S.stack.slice(0, 1); muat(); }
  if (t.id === 'nf') { const x = await ask('Folder baru', '<input placeholder="Nama folder" required>', 'Buat'); if (x && x[0].trim()) tulis('mkdir', { name: x[0].trim(), folder: S.stack[S.stack.length - 1].id }, 'Folder dibuat'); }
});
document.addEventListener('change', e => { if (e.target.id === 'srt') { S.sort = e.target.value; jelajah(); } });
document.addEventListener('pointerover', e => { // pra-muat folder saat kursor menyentuh: klik terasa instan
  const r = e.target.closest('.row'), f = r && S.files[r.dataset.id]; if (!f || !f.mimeType.endsWith('folder') || r.dataset.pf) return; r.dataset.pf = 1;
  const d = { folder: f.id, q: '', sort: S.sort, acc: S.acc };
  api('list', d).then(j => { if (j.success) try { localStorage.setItem('c_l_' + JSON.stringify(d), JSON.stringify(j.data)); } catch (x) {} });
});
let tm; $('#q').addEventListener('input', e => { clearTimeout(tm); tm = setTimeout(() => { S.q = e.target.value.trim(); S.v = 'jelajah'; muat(); }, 350); });
function keluar() { localStorage.clear(); S.tok = null; location.reload(); }
$('#out').onclick = $('#out2').onclick = keluar;
function tampil() { $('#login').hidden = true; $('#app').hidden = false; $('#bn').hidden = false; muat();
  const kode = sessionStorage.getItem('dbx_code');
  if (kode) { sessionStorage.removeItem('dbx_code'); S.v = 'akun'; muat(); toast('Menghubungkan Dropbox…'); api('dbxConnect', { code: kode, redirect: location.origin + location.pathname }).then(j => { toast(j.success ? 'Dropbox terhubung' : j.message, !j.success); bersih(); muat(); }); }
}
async function mulai() {
  if (S.tok) return tampil();
  $('#login').hidden = false;
  const c = await fetch(APP_CONFIG.GAS_URL + '?action=config').then(r => r.json()).catch(() => ({}));
  if (!c.clientId) { $('#lgmsg').textContent = 'GAS_URL atau GOOGLE_CLIENT_ID belum diisi dengan benar.'; return; }
  const w = setInterval(() => {
    if (!window.google || !google.accounts) return; clearInterval(w);
    google.accounts.id.initialize({ client_id: c.clientId, callback: async r => { const j = await api('login', { idToken: r.credential }); if (j.success) { S.tok = j.token; localStorage.setItem('ad_tok', j.token); tampil(); } else $('#lgmsg').textContent = j.message; } });
    google.accounts.id.renderButton($('#gbtn'), { theme: 'filled_blue', size: 'large', text: 'signin_with', width: 280 });
  }, 150);
}
document.addEventListener('click', e => { if (e.target.id === 'more') lagi(e.target); });
function buka(f) {
  if (f.webViewLink) return window.open(f.webViewLink, '_blank', 'noopener');
  const w = window.open('', '_blank'); api('dbxOpen', { id: f.id }).then(j => { if (j.success && w) w.location = j.link; else { if (w) w.close(); toast(j.message || 'Gagal membuka berkas', 1); } });
}
async function dbxKartu() {
  const j = await api('dbxInfo'), c = $('#dbx'), h = '<b style="color:var(--tx)">Dropbox</b> '; if (!c) return;
  if (!j.success) { c.innerHTML = h + `<span class="chip" style="background:#fee2e2;color:#991b1b">Perlu dihubungkan ulang</span><p class="mut" style="margin:8px 0 12px">${esc(j.message)}</p><button class="btn" data-dbx="connect">Hubungkan ulang</button>`; return; }
  const d = j.data;
  if (!d.connected) { c.innerHTML = h + `<span class="chip">Belum terhubung</span><p class="mut" style="margin:8px 0 12px">${d.ready ? 'Masuk ke akun Dropbox Anda untuk memberi izin.' : 'Isi DBX_APP_KEY dan DBX_APP_SECRET di Script Properties terlebih dahulu.'}</p><button class="btn" data-dbx="connect" ${d.ready ? '' : 'disabled'}>Hubungkan Dropbox</button>`; return; }
  const p = d.limit ? Math.round(d.usage / d.limit * 100) : 0;
  c.innerHTML = h + `<span class="chip">Terhubung</span> <span class="mut sm">${esc(d.email)}</span><div class="bar"><i class="${p > 95 ? 'hi' : ''}" style="width:${p}%"></i></div><span class="mut">${fmt(d.usage)} dari ${fmt(d.limit)} (${p}%)</span><div style="margin-top:12px"><button class="btn2" data-dbx="out">Putuskan koneksi</button></div>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-dbx]'), a = e.target.closest('[data-acc]');
  if (a) { S.acc = a.dataset.acc; localStorage.setItem('ad_acc', S.acc); S.stack = [{ id: 'root', n: S.acc === 'dbx' ? 'Dropbox' : 'My Drive' }]; S.q = ''; $('#q').value = ''; S.v = 'jelajah'; muat(); return; }
  if (!b) return;
  if (b.dataset.dbx === 'connect') { const st = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('dbx_state', st); const j = await api('dbxUrl', { redirect: location.origin + location.pathname, state: st }); j.success ? location.href = j.url : toast(j.message, 1); }
  else if (await ask('Putuskan Dropbox?', '<p>Token Dropbox dihapus dari server. Berkas Anda tidak terpengaruh.</p>', 'Putuskan', { danger: 1 })) {
    const j = await api('dbxDisconnect'); toast(j.success ? 'Dropbox diputuskan' : j.message, !j.success);
    if (S.acc === 'dbx') { S.acc = 'drive'; localStorage.setItem('ad_acc', 'drive'); S.stack = [{ id: 'root', n: 'My Drive' }]; } bersih(); muat();
  }
});
(function () { const p = new URLSearchParams(location.search), c = p.get('code'), st = p.get('state'); if (c && st) { if (st === sessionStorage.getItem('dbx_state')) sessionStorage.setItem('dbx_code', c); history.replaceState(null, '', location.pathname); } })();
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('./sw.js'));
mulai();
