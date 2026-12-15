const $ = s => document.querySelector(s);
const S = { tok: localStorage.getItem('ad_tok'), acc: localStorage.getItem('ad_acc') || 'drive', stack: [{ id: 'root', n: localStorage.getItem('ad_acc') === 'dbx' ? 'Dropbox' : 'My Drive' }], sort: 'name', q: '', v: 'dash', files: {}, f: { type: '', mod: '0', size: '50' }, lf: { akun: '', status: '', size: '50' }, pg: { t: [''], i: 0 } };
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
    const d = document.createElement('dialog'); document.body.appendChild(d);
    d.innerHTML = `<form method="dialog" novalidate><h2>${esc(title)}</h2>${body}<div class="ft"><button value="ok" class="btn ${o.danger ? 'dg' : ''}" id="okb">${esc(ok)}</button><button value="x" class="btn2">Batal</button></div></form>`;
    const i = d.querySelector('input'), b = d.querySelector('#okb'); if (o.need) { b.disabled = true; i.oninput = () => b.disabled = i.value !== o.need; }
    d.addEventListener('close', () => { let res = null; if (d.returnValue === 'ok') { const els = [...d.querySelectorAll('input,select')], a = els.map(x => x.value); a.n = {}; els.forEach(x => { if (x.name) a.n[x.name] = x.value; }); res = a; } d.remove(); r(res); });
    d.showModal(); if (i) i.focus();
  });
}
function ikon(f) {
  if (f.mimeType.endsWith('folder')) return '<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path fill="#f59e0b" d="M3 6.5A2.5 2.5 0 0 1 5.5 4h4l2 2h7A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/></svg>';
  const e = (String(f.name).indexOf('.') > 0 ? String(f.name).split('.').pop() : '').toLowerCase(), m = f.mimeType || '', has = a => a.indexOf(e) >= 0;
  const t = /pdf/.test(m) || e === 'pdf' ? ['pdf', 'PDF'] : /document|msword|wordprocessing/.test(m) || has(['doc', 'docx', 'odt', 'rtf']) ? ['doc', 'DOC'] : /spreadsheet|excel/.test(m) || has(['xls', 'xlsx', 'csv', 'ods']) ? ['xls', 'XLS'] : /presentation|powerpoint/.test(m) || has(['ppt', 'pptx', 'odp', 'key']) ? ['ppt', 'PPT'] : /^image\//.test(m) || has(['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'heic', 'bmp', 'tiff']) ? ['img', 'IMG'] : /^video\//.test(m) || has(['mp4', 'mov', 'mkv', 'avi', 'webm']) ? ['vid', 'VID'] : /^audio\//.test(m) || has(['mp3', 'wav', 'm4a', 'flac', 'ogg']) ? ['aud', 'AUD'] : /zip|compressed|rar|7z/.test(m) || has(['zip', 'rar', '7z', 'tar', 'gz']) ? ['zip', 'ZIP'] : /^text\//.test(m) || has(['txt', 'md', 'log', 'json', 'xml', 'html', 'css', 'js']) ? ['txt', (e || 'txt').slice(0, 4).toUpperCase()] : ['oth', (e || 'file').slice(0, 4).toUpperCase()];
  return `<span class="fi t-${t[0]}">${esc(t[1])}</span>`;
}
function rows(d) {
  if (!d) return '<div class="sk"></div>'.repeat(6);
  if (d.err) return `<p class="empty">${esc(d.err)}</p>`;
  if (!d.files.length) return '<p class="empty">📂 Tidak ada berkas di sini</p>';
  return d.files.map(f => { S.files[f.id] = f; const fo = f.mimeType.endsWith('folder'); return `<div class="row" data-id="${f.id}"><span>${ikon(f)}</span><span class="nm">${esc(f.name)}${f.shared ? '<span class="sh" title="Sudah dibagikan">Dibagikan</span>' : ''}</span><span class="mut hide">${tgl(f.modifiedTime)}</span><span class="mut hide">${fo ? '—' : fmt(+f.size)}</span>${f.shared && S.v !== 'sampah' ? '<button class="gh mn" data-cp="' + f.id + '" title="Salin tautan" aria-label="Salin tautan">🔗</button>' : '<span></span>'}<button class="gh mn" data-m="${f.id}" aria-label="Aksi">⋯</button></div>`; }).join('');
}
const OPT = (a, v) => a.map(([k, t]) => `<option value="${k}"${String(v) === k ? ' selected' : ''}>${t}</option>`).join('');
const UKR = [['25', '25 / halaman'], ['50', '50 / halaman'], ['100', '100 / halaman']];
const TIPE = [['', 'Semua jenis'], ['folder', 'Folder'], ['pdf', 'PDF'], ['doc', 'Dokumen'], ['sheet', 'Spreadsheet'], ['image', 'Gambar'], ['video', 'Video']];
const WAKTU = [['0', 'Kapan saja'], ['1', '24 jam terakhir'], ['7', '7 hari terakhir'], ['30', '30 hari terakhir'], ['365', '1 tahun terakhir']];
const fbar = () => `<div class="fb"><select data-f="type">${OPT(TIPE, S.f.type)}</select><select data-f="mod">${OPT(WAKTU, S.f.mod)}</select><select data-f="size">${OPT(UKR, S.f.size)}</select></div>`;
const pnav = (i, nx) => `<button class="btn2" data-pg="-1" ${i ? '' : 'disabled'}>‹ Sebelumnya</button><span class="mut">Halaman ${i + 1}</span><button class="btn2" data-pg="1" ${nx ? '' : 'disabled'}>Berikutnya ›</button>`;
function muatList(base) {
  const d = Object.assign({}, base, { sort: S.sort, acc: accNow(), type: S.f.type, mod: S.f.mod, size: S.f.size, page: S.pg.t[S.pg.i] || '' }); S.ld = d;
  swr('c_l_' + JSON.stringify(d), 'list', d, x => { const l = $('#lst'); if (!l) return; l.innerHTML = rows(x); S.nx = x && x.next || ''; $('#pgn').innerHTML = x && x.files ? pnav(S.pg.i, S.nx) : ''; });
}
function jelajah() {
  const st = S.stack, cur = st[st.length - 1];
  $('#view').innerHTML = `<div class="crumb">${st.map((s, i) => `<a data-i="${i}">${esc(s.n)}</a>`).join(' › ')}</div><div class="hd"><h1>${S.q ? 'Hasil: ' + esc(S.q) : esc(cur.n)}</h1><div><select id="srt"><option value="name">Nama</option><option value="date">Terakhir diubah</option></select><button class="btn" data-up>Unggah</button><button id="nf" class="btn2">+ Folder</button></div></div>${fbar()}<div class="card tb" id="lst"></div><div class="pgn" id="pgn"></div>`;
  $('#srt').value = S.sort; muatList({ folder: cur.id, q: S.q });
}
function isiKartu(id, w) {
  swr('c_st_' + w, 'stats', { which: w }, x => {
    const c = $('#' + id); if (!c) return;
    const h = `<div class="ph"><span class="pi">${w === 'drive' ? 'G' : 'D'}</span><b>${w === 'drive' ? 'Google Drive' : 'Dropbox'}</b>`;
    if (!x) { c.innerHTML = h + '</div><div class="sk"></div><div class="sk"></div>'; return; }
    if (x.err) { c.innerHTML = h + `<span class="chip" style="background:#fee2e2;color:#991b1b">Tidak tersedia</span></div><p class="mut" style="margin-bottom:12px">${esc(x.err)}</p>${w === 'dbx' ? '<button class="btn2" data-v="akun">Buka Akun Penyimpanan</button>' : ''}`; return; }
    const p = x.limit ? Math.round(x.usage / x.limit * 100) : 0, n = v => v.toLocaleString('id-ID') + (x.partial ? '+' : '');
    c.innerHTML = h + `<span class="chip">Terhubung</span></div><div class="cnt"><div><span class="mut sm">Berkas</span><b>${n(x.files)}</b></div><div><span class="mut sm">Folder</span><b>${n(x.folders)}</b></div></div><div class="bar"><i class="${p > 95 ? 'hi' : ''}" style="width:${Math.min(p, 100)}%"></i></div><span class="mut">${fmt(x.usage)}${x.limit ? ' dari ' + fmt(x.limit) + ' (' + p + '%)' : ' terpakai'}</span>`;
  });
}
function dash() {
  const kt = id => `<div class="card pad" id="${id}"><div class="sk"></div></div>`;
  $('#view').innerHTML = `<h1>Selamat datang</h1><p class="mut">${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Ringkasan penyimpanan Anda</p><div class="grid2">${kt('pd')}${kt('pb')}</div><h2>Terakhir diubah</h2><div class="card tb" id="rec"></div>`;
  isiKartu('pd', 'drive'); isiKartu('pb', 'dbx');
  swr('c_boot', 'boot', {}, x => { const r = $('#rec'); if (r) r.innerHTML = rows(x && x.recent ? { files: x.recent } : x); });
}
function sampah() {
  $('#view').innerHTML = '<h1>Sampah</h1><p class="mut" style="margin-bottom:16px">Berkas Google Drive yang dihapus masih bisa dipulihkan.</p>' + fbar() + '<div class="card tb" id="lst"></div><div class="pgn" id="pgn"></div>';
  muatList({ trash: 1 });
}
function logv() {
  const o = S.lf;
  $('#view').innerHTML = `<h1>Log Aktivitas</h1><p class="mut" style="margin-bottom:16px">Riwayat aksi yang dilakukan lewat aplikasi.</p><div class="fb"><select data-l="akun">${OPT([['', 'Semua akun'], ['Google Drive', 'Google Drive'], ['Dropbox', 'Dropbox']], o.akun)}</select><select data-l="status">${OPT([['', 'Semua status'], ['Berhasil', 'Berhasil'], ['Gagal', 'Gagal']], o.status)}</select><select data-l="size">${OPT(UKR, o.size)}</select></div><div class="card tb" id="lst"></div><div class="pgn" id="pgn"></div>`;
  const d = Object.assign({}, o, { page: S.pg.t[S.pg.i] || '' });
  swr('c_log_' + JSON.stringify(d), 'log', d, x => {
    const l = $('#lst'); if (!l) return; S.nx = x && x.next || '';
    l.innerHTML = !x ? '<div class="sk"></div>'.repeat(6) : x.err ? `<p class="empty">${esc(x.err)}</p>` : !x.rows.length ? '<p class="empty">Tidak ada aktivitas yang cocok.</p>' :
      x.rows.map(r => `<div class="row" style="cursor:default"><span>${r.Status === 'Berhasil' ? '✅' : '⚠️'}</span><span class="nm" title="${esc(r.Keterangan)}">${esc(r.Aksi)} · ${esc(r['Nama Berkas'])}</span><span class="mut hide">${tgl(r.Waktu)}</span><span class="mut hide">${esc(r.Akun)} · ${esc(r.Status)}</span><span></span></div>`).join('');
    $('#pgn').innerHTML = x && x.rows ? pnav(S.pg.i, S.nx) : '';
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
function muat(keep) { if (!keep) S.pg = { t: [''], i: 0 }; document.querySelectorAll('[data-acc]').forEach(a => a.classList.toggle('on', a.dataset.acc === S.acc)); document.querySelectorAll('[data-v]').forEach(a => a.classList.toggle('on', a.dataset.v === S.v)); ({ dash, jelajah, sampah, akun, log: logv }[S.v] || dash)(); }
async function menu(id) {
  const f = S.files[id], d = document.createElement('dialog'); document.body.appendChild(d);
  d.innerHTML = `<h2>${esc(f.name)}</h2><div class="act">${(S.v === 'sampah' ? [['restore', 'Pulihkan'], ['purge', 'Hapus permanen']] : [['open', 'Buka'], ['share', 'Bagikan'], ['rename', 'Ganti nama'], ['move', 'Pindahkan ke folder…'], ['copy', 'Salin ke folder…'], ['trash', 'Hapus']]).map(a => `<button class="gh ${/trash|purge/.test(a[0]) ? 'red' : ''}" data-a="${a[0]}">${a[1]}</button>`).join('')}</div>`;
  d.addEventListener('close', () => d.remove());
  d.onclick = e => { const a = e.target.dataset && e.target.dataset.a; if (a) { d.close(); aksi(f, a); } else if (e.target === d) d.close(); };
  d.showModal();
}
async function tulis(a, data, msg) {
  const j = await api(a, data);
  if (j.success) { bersih(); toast(msg); } else toast(j.message, 1);
  muat(1);
}
const pesanErr = (m, mode) => /email_not_verified/i.test(m) ? 'Email akun Dropbox Anda belum diverifikasi. Verifikasi dulu di dropbox.com, lalu coba lagi. (' + m + ')' : mode !== 'email' ? 'Tautan belum bisa dibuat. Kemungkinan akun atau organisasi Anda membatasi berbagi publik, atau izin belum lengkap. (' + m + ')' : /Google account|invalid.*(email|sharing)|invalid_member|unable_to_share/i.test(m) ? 'Alamat email ini tidak bisa menerima undangan. Pastikan emailnya benar, atau gunakan opsi tautan. (' + m + ')' : /not_?allowed|insufficient|no_permission|forbidden|403/i.test(m) ? 'Akun Anda tidak punya izin membagikan berkas ini. (' + m + ')' : m;
async function salin(f) {
  let u = f.webViewLink;
  if (!u) { const j = await api('dbxLink', { id: f.id }); if (!j.success || !j.link) return toast(j.message || 'Tautan belum tersedia', 1); u = j.link; }
  try { await navigator.clipboard.writeText(u); toast('Tautan disalin'); } catch (x) { prompt('Salin tautan ini:', u); }
}
function pilihFolder(f, mode) {
  return new Promise(res => {
    const acc = S.acc, st = [{ id: 'root', n: acc === 'dbx' ? 'Dropbox' : 'My Drive' }]; let tok = [''], i = 0, nx = '';
    const d = document.createElement('dialog'); document.body.appendChild(d);
    const draw = async () => {
      const cur = st[st.length - 1];
      d.innerHTML = `<h2>${mode === 'move' ? 'Pindahkan' : 'Salin'} "${esc(f.name)}"</h2><div class="crumb sm">${st.map((s, k) => `<a data-k="${k}">${esc(s.n)}</a>`).join(' › ')}</div><div class="card pk" id="pk"><div class="sk"></div></div><div class="pgn"><button type="button" class="btn2" data-p="-1" ${i ? '' : 'disabled'}>‹</button><button type="button" class="btn2" data-p="1" disabled>›</button></div><div class="ft"><button type="button" class="btn" data-ok="1">${mode === 'move' ? 'Pindahkan ke sini' : 'Salin ke sini'}</button><button type="button" class="btn2" data-x="1">Batal</button></div>`;
      const j = await api('list', { folder: cur.id, q: '', sort: 'name', acc, type: 'folder', mod: '0', size: '50', page: tok[i] || '' }), pk = d.querySelector('#pk'); if (!pk) return;
      if (!j.success) { pk.innerHTML = `<p class="empty">${esc(j.message)}</p>`; return; }
      nx = j.data.next || ''; const nb = d.querySelector('[data-p="1"]'); if (nb) nb.disabled = !nx;
      const fs = j.data.files.filter(x => x.id !== f.id && x.mimeType.endsWith('folder'));
      pk.innerHTML = fs.length ? fs.map(x => `<div class="row" data-go="${x.id}" data-n="${esc(x.name)}"><span>${ikon(x)}</span><span class="nm">${esc(x.name)}</span></div>`).join('') : '<p class="empty">Tidak ada subfolder di sini</p>';
    };
    d.onclick = e => {
      const t = e.target, k = t.closest('[data-k]'), g = t.closest('[data-go]'), p = t.closest('[data-p]');
      if (t.dataset.x) return d.close();
      if (t.dataset.ok) { res(st[st.length - 1].id); return d.close(); }
      if (k) { st.length = +k.dataset.k + 1; tok = ['']; i = 0; return draw(); }
      if (g) { st.push({ id: g.dataset.go, n: g.dataset.n }); tok = ['']; i = 0; return draw(); }
      if (p && !p.disabled) { const n = +p.dataset.p; if (n > 0) tok[i + 1] = nx; i += n; return draw(); }
    };
    d.addEventListener('close', () => { d.remove(); res(null); });
    d.showModal(); draw();
  });
}
async function bagikan(f) {
  const v = await ask(`Bagikan "${f.name}"`, `<label class="sm mut">Cara berbagi</label><select name="mode" onchange="const m=this.value,F=this.form;F.querySelectorAll('.em').forEach(e=>e.hidden=m!=='email');F.querySelector('.hn').textContent={email:'Penerima mendapat undangan lewat email.',view:'Siapa pun dengan tautan dapat melihat.',edit:'Siapa pun dengan tautan dapat mengedit.',off:'Tautan publik dimatikan; orang yang sudah diundang tetap punya akses.'}[m]"><option value="email">Undang lewat email</option><option value="view">Tautan: siapa saja dapat MELIHAT</option><option value="edit">Tautan: siapa saja dapat MENGEDIT</option><option value="off">Matikan tautan publik</option></select><input class="em" name="email" type="email" placeholder="nama@email.com"><select class="em" name="role"><option value="viewer">Penerima: hanya melihat</option><option value="editor">Penerima: dapat mengedit</option></select><p class="hn mut sm">Penerima mendapat undangan lewat email.</p>`, 'Lanjut');
  if (!v) return;
  const m = v.n.mode, em = (v.n.email || '').trim();
  if (m === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return toast('Masukkan alamat email yang valid.', 1);
  toast('Memproses… mohon tunggu');
  const j = m === 'email' ? await api('share', { id: f.id, name: f.name, email: em, role: v.n.role }) : m === 'off' ? await api('unlink', { id: f.id, name: f.name }) : await api('link', { id: f.id, name: f.name, role: m === 'edit' ? 'editor' : 'viewer' });
  bersih(); muat(1);
  if (!j.success) return ask('Tidak berhasil dibagikan', `<p>${esc(pesanErr(j.message, m))}</p>`, 'Tutup');
  if (m === 'off') return toast('Tautan publik dimatikan');
  const url = j.link || f.webViewLink || '';
  toast(m === 'email' ? 'Berhasil dibagikan ke ' + em : 'Tautan berhasil dibuat');
  await ask(m === 'email' ? `Dibagikan ke ${em}` : 'Tautan siap dibagikan', `<p class="mut sm">${m === 'email' ? 'Undangan sudah dikirim. Salin tautan berkas ini jika perlu.' : m === 'edit' ? 'Siapa pun dengan tautan ini dapat mengedit.' : 'Siapa pun dengan tautan ini dapat melihat.'}</p><input readonly value="${esc(url)}" onfocus="this.select()"><button type="button" class="btn" data-u="${esc(url)}" onclick="navigator.clipboard.writeText(this.dataset.u).then(()=>toast('Tautan disalin'),()=>toast('Salin manual dari kolom tautan',1))">Salin tautan</button>`, 'Tutup');
}
async function aksi(f, a) {
  if (a === 'open') return buka(f);
  if (a === 'rename') { const v = await ask('Ganti nama', `<input value="${esc(f.name)}" required>`, 'Simpan'); if (v && v[0].trim()) { const el = document.querySelector(`[data-id="${f.id}"] .nm`); if (el) el.textContent = v[0].trim(); tulis('rename', { id: f.id, name: v[0].trim() }, 'Nama diganti'); } }
  if (a === 'share') { try { return await bagikan(f); } catch (x) { console.error(x); return ask('Terjadi kesalahan', `<p>${esc(x.message || x)}</p>`, 'Tutup'); } }
  if (a === 'move' || a === 'copy') {
    if (a === 'copy' && f.mimeType.endsWith('folder') && S.acc !== 'dbx') return toast('Google Drive tidak mendukung menyalin folder. Gunakan Pindahkan.', 1);
    const dest = await pilihFolder(f, a); if (!dest) return;
    const cur = S.q ? '' : S.stack[S.stack.length - 1].id;
    if (a === 'move' && dest === cur) return toast('Berkas sudah berada di folder ini.', 1);
    toast('Memproses… mohon tunggu');
    return tulis(a, { id: f.id, name: f.name, dest, newName: a === 'copy' && dest === cur ? 'Salinan dari ' + f.name : f.name }, a === 'move' ? 'Berhasil dipindahkan' : 'Berhasil disalin');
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
  if (t.closest('[data-cp]')) return salin(S.files[t.closest('[data-cp]').dataset.cp]);
  if (m) return menu(m.dataset.m);
  if (t.closest('[data-up]')) return $('#fi').click();
  if (r && S.v !== 'sampah' && S.files[r.dataset.id]) { const f = S.files[r.dataset.id]; if (f.mimeType.endsWith('folder')) { S.q = ''; $('#q').value = ''; S.stack.push({ id: f.id, n: f.name }); S.v = 'jelajah'; muat(); } else buka(f); return; }
  if (c) { S.stack = S.stack.slice(0, +c.dataset.i + 1); muat(); return; }
  if (v) { S.v = v.dataset.v; if (S.v === 'jelajah' && !S.q) S.stack = S.stack.slice(0, 1); muat(); }
  if (t.id === 'nf') { const x = await ask('Folder baru', '<input placeholder="Nama folder" required>', 'Buat'); if (x && x[0].trim()) tulis('mkdir', { name: x[0].trim(), folder: S.stack[S.stack.length - 1].id }, 'Folder dibuat'); }
});
document.addEventListener('change', e => { if (e.target.id === 'srt') { S.sort = e.target.value; S.pg = { t: [''], i: 0 }; jelajah(); } });
document.addEventListener('pointerover', e => { // pra-muat folder saat kursor menyentuh: klik terasa instan
  const r = e.target.closest('.row'), f = r && S.files[r.dataset.id]; if (!f || !f.mimeType.endsWith('folder') || r.dataset.pf) return; r.dataset.pf = 1;
  const d = { folder: f.id, q: '', sort: S.sort, acc: S.acc, type: S.f.type, mod: S.f.mod, size: S.f.size, page: '' };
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
document.addEventListener('change', e => { const f = e.target.dataset.f, l = e.target.dataset.l; if (f) { S.f[f] = e.target.value; S.pg = { t: [''], i: 0 }; muat(1); } else if (l) { S.lf[l] = e.target.value; S.pg = { t: [''], i: 0 }; logv(); } });
document.addEventListener('click', e => { const b = e.target.closest('[data-pg]'); if (!b || b.disabled) return; const n = +b.dataset.pg; if (n > 0) S.pg.t[S.pg.i + 1] = S.nx; S.pg.i += n; muat(1); scrollTo({ top: 0 }); });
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
