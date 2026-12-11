{
'use strict';
const C = window.BBQ_COPY, AV = window.BBQ_AVATARS || [];
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (t, o) => String(t).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
const COLORS = ['#D95D24','#1F6E78','#C4831D','#6A5B8E','#2E7D5B','#B84A62','#4F6D8F','#8A6A3B'];
const FALLBACK_SCHEDULE = [
  {time:'15:00',text:'全体到达、搭建营地'},{time:'15:30',text:'煮茶、咖啡、下午茶'},
  {time:'15:30–16:30',text:'儿童骑自行车、玩沙、放风筝、球类运动'},{time:'16:30',text:'点炭、开始烧烤'},
  {time:'17:00–17:30',text:'环湖散步、欣赏日落、集体合影'},{time:'17:30–19:00',text:'烧烤晚餐'},
  {time:'19:00–20:00',text:'喝茶、咖啡、烤棉花糖、聊天、桌游'},{time:'20:00–20:30',text:'清理营地、返程'}];
const TABS = [
  ['overview','M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'],
  ['purchase','M6 6h15l-2 8H8L6 3H3M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z'],
  ['gear','M12 3l9 16H3zM12 9v6'],
  ['self','M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2'],
  ['families','M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 8 1 8 5'],
  ['aa','M4 6h16v12H4zM4 10h16M8 15h3'],
  ['schedule','M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z']];

let S = {families:[],categories:[],items:[],expenses:[],settings:[]};
let store = null, ready = false, filter = 'all';
let me = null; try { me = localStorage.getItem('bbq_family_id'); } catch (e) {}
const view = () => (location.hash.slice(1) || 'overview');

/* ---------- helpers ---------- */
const fam = id => S.families.find(f => f.id === id);
const famColor = (f, i) => f?.color || COLORS[(i ?? S.families.indexOf(f)) % COLORS.length];
const setting = k => S.settings.find(s => s.key === k)?.value;
const sortBy = (a, b) => (a.sort ?? 0) - (b.sort ?? 0) || String(a.created_at||'').localeCompare(String(b.created_at||''));
const items = sec => S.items.filter(i => i.section === sec).sort(sortBy);
const cats = sec => S.categories.filter(c => c.section === sec).sort(sortBy);
const nextSort = arr => arr.reduce((m, x) => Math.max(m, x.sort ?? 0), 0) + 1;
function avatarHTML(f, cls = '') {
  const style = f ? ` style="--fc:${esc(famColor(f))}"` : '';
  let inner = '';
  const a = f?.avatar || '';
  if (a.startsWith('data:image/')) inner = `<img alt="" src="${esc(a)}">`;
  else if (a.startsWith('preset:')) inner = (AV.find(x => x.key === a.slice(7)) || AV[0])?.svg || '';
  else if (f) inner = `<b>${esc((f.name || '?').slice(0, 1))}</b>`;
  return `<span class="ava ${cls}"${style}>${inner}</span>`;
}
function toast(msg, opt = {}) {
  const t = $('#toast');
  t.className = 'toast' + (opt.err ? ' err' : '');
  t.innerHTML = `<span></span>${opt.undo ? `<button type="button">${esc(C.buttons.undo)}</button>` : ''}`;
  t.firstChild.textContent = msg;
  if (opt.undo) t.querySelector('button').onclick = () => { t.hidden = true; opt.undo(); };
  t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, opt.undo ? 5000 : 3000);
}
const fail = (e, revert) => { if (revert) { try { revert(); render(); } catch (x) {} } toast(fmt(C.toasts.error, {reason: e?.message || e}), {err: true}); refresh(); };
const itemById = id => S.items.find(i => i.id === id);
const conflictToast = id => { const now = itemById(id); toast(`「${now?.name || '该条目'}」刚被${fam(now?.family_id)?.name || '其他家庭'}改动了，请再看一下`, {err: true}); };
function upsertLocal(table, row) {
  const key = table === 'settings' ? 'key' : 'id';
  const arr = S[table], i = arr.findIndex(x => x[key] === row[key]);
  if (i >= 0) arr[i] = {...arr[i], ...row}; else arr.push(row);
}
function removeLocal(table, id) { S[table] = S[table].filter(x => x.id !== id); }
// Realtime events that arrive while a snapshot is loading are buffered and replayed on top of it.
let buffer = null;
async function refresh() {
  if (!store) return;
  buffer = buffer || [];
  try { S = await store.load(); } catch (e) {}
  finally { const b = buffer || []; buffer = null; b.forEach(applyChange); render(); renderTop(); }
}

/* ---------- sheet (modal) ---------- */
let sheetResolve = null;
function openSheet(html, onMount) {
  if (sheetResolve) { const r = sheetResolve; sheetResolve = null; r(false); }
  const s = $('#sheet');
  s.innerHTML = html; s.hidden = false; $('#sheetBg').hidden = false;
  document.body.style.overflow = 'hidden';
  onMount && onMount(s);
  const f = s.querySelector('input:not([type=file]),select,textarea'); if (f && matchMedia('(min-width:700px)').matches) f.focus();
}
function closeSheet() {
  $('#sheet').hidden = true; $('#sheetBg').hidden = true; $('#sheet').innerHTML = '';
  document.body.style.overflow = '';
  if (sheetResolve) { sheetResolve(false); sheetResolve = null; }
}
function confirmSheet(msg, okText = C.buttons.confirm, danger = false) {
  return new Promise(res => {
    openSheet(`<h2>请确认</h2><p class="sub"></p><div class="acts"><button class="btn" data-x>${esc(C.buttons.cancel)}</button><button class="btn ${danger ? 'dan' : 'pri'}" data-ok>${esc(okText)}</button></div>`, s => {
      s.querySelector('.sub').textContent = msg;
      s.querySelector('[data-ok]').onclick = () => { sheetResolve = null; closeSheet(); res(true); };
    });
    sheetResolve = res;
  });
}
$('#sheetBg').onclick = closeSheet;
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
document.addEventListener('click', e => { if (e.target.closest('[data-x]')) closeSheet(); });

/* ---------- family picker ---------- */
function setMe(id) { me = id; try { id ? localStorage.setItem('bbq_family_id', id) : localStorage.removeItem('bbq_family_id'); } catch (e) {} renderTop(); render(); }
function pickFamily(first) {
  return new Promise(res => {
    const list = S.families.sort(sortBy).map(f => `<div class="pick-row"><button class="pick" data-id="${esc(f.id)}" aria-pressed="${f.id === me}">${avatarHTML(f)}<span class="grow"><b>${esc(f.name)}</b><br><small class="sub">${esc(fmt(C.picker.familyMeta, f))}</small></span><span class="pick-go">就是我家</span></button><button class="btn pick-edit" data-editfam="${esc(f.id)}">✎ 改名/人数</button></div>`).join('');
    openSheet(`<h2>${esc(first ? C.picker.title : C.picker.switchTitle)}</h2><p class="sub">${esc(first ? C.picker.subtitle : C.picker.switchSubtitle)} 名字、大人和小孩人数、头像都可以点「✎ 改名/人数」修改。</p>
      <div class="pick-list">${list}</div>
      <div class="acts"><button class="btn ghost" data-new>＋ ${esc(C.buttons.addFamily)}</button><button class="btn" data-x>${esc(C.buttons.browseFirst)}</button></div>`, s => {
      s.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { sheetResolve = null; closeSheet(); setMe(b.dataset.id); res(b.dataset.id);
        const f = fam(b.dataset.id); if (f && /^第[一二三四五六七八九十d]+家$/.test(f.name)) setTimeout(() => familyForm(f, false, '欢迎！先给你家改个名字，填一下大人和小孩人数（大人数决定 AA 分摊）'), 200); });
      s.querySelectorAll('[data-editfam]').forEach(b => b.onclick = () => { sheetResolve = null; closeSheet(); familyForm(fam(b.dataset.editfam), true); res(null); });
      s.querySelector('[data-new]').onclick = () => { sheetResolve = null; closeSheet(); familyForm(null, true); res(null); };
    });
    sheetResolve = () => res(null);
  });
}
async function needMe() { if (me && fam(me)) return me; toast(C.picker.promptBeforeClaim); return pickFamily(true); }
$('#meBtn').onclick = () => ready && pickFamily(false);
function renderTop() {
  const f = fam(me);
  $('#meAva').outerHTML = f ? avatarHTML(f, 'sm').replace('class="ava sm"', 'class="ava sm" id="meAva"') : '<span class="ava sm" id="meAva"></span>';
  $('#meName').textContent = f ? f.name : C.picker.guestLabel;
}

/* ---------- actions ---------- */
async function claim(it, to) {
  const before = it.family_id;
  if (to && before && before !== to) {
    if (!await confirmSheet(fmt(C.confirmations.takeoverItem, {name: it.name, family: fam(before)?.name || ''}), C.buttons.takeover)) return;
  }
  const beforeDone = it.done, id = it.id, name = it.name;
  it.family_id = to; if (!to) it.done = false; render();
  try {
    const row = await store.items.claim(id, to, before ?? null);
    if (!row) { it.family_id = before; it.done = beforeDone; await refresh(); return conflictToast(id); }
    upsertLocal('items', row); render();
    toast(fmt(to ? C.toasts.claimed : C.toasts.unclaimed, {item: name}), {undo: () => claimRaw(id, to, before ?? null)});
  } catch (e) { fail(e, () => { it.family_id = before; it.done = beforeDone; }); }
}
async function claimRaw(id, expected, to) {
  const it = itemById(id); if (!it) return;
  const prev = it.family_id, prevDone = it.done;
  it.family_id = to; if (!to) it.done = false; render();
  try {
    const row = await store.items.claim(id, to, expected);
    if (!row) { await refresh(); return conflictToast(id); }
    upsertLocal('items', row); render();
  } catch (e) { fail(e, () => { it.family_id = prev; it.done = prevDone; }); }
}
async function toggleDone(it) {
  it.done = !it.done; render();
  try { await store.items.update(it.id, {done: it.done}); toast(fmt(it.done ? C.toasts.done : C.toasts.undone, {item: it.name})); } catch (e) { fail(e, () => { it.done = !it.done; }); }
}
async function toggleSelf(it) {
  const id = await needMe(); if (!id) return;
  const had = (it.done_by || []).includes(id), prevBy = it.done_by;
  it.done_by = had ? it.done_by.filter(x => x !== id) : [...(it.done_by || []), id]; render();
  try { const row = await store.items.toggleSelf(it.id, id); upsertLocal('items', row); render(); toast(fmt(had ? C.toasts.selfUndone : C.toasts.selfDone, {item: it.name})); } catch (e) { fail(e, () => { it.done_by = prevBy; }); }
}

/* ---------- forms ---------- */
function itemForm(sec, it, catId) {
  const cs = cats(sec);
  const famOpts = `<option value="">${esc(C.status.unclaimed)}</option>` + S.families.sort(sortBy).map(f => `<option value="${esc(f.id)}"${it?.family_id === f.id ? ' selected' : ''}>${esc(f.name)}</option>`).join('');
  openSheet(`<h2>${esc(it ? C.forms.editItemTitle : C.forms.addItemTitle)}</h2>
    <form id="f">
    <label class="field"><span>${esc(C.forms.itemNameLabel)}</span><input name="name" required maxlength="60" placeholder="${esc(C.forms.itemNamePlaceholder)}"></label>
    <div class="two"><label class="field"><span>${esc(C.forms.itemQtyLabel)}</span><input name="qty" maxlength="30" placeholder="${esc(C.forms.itemQtyPlaceholder)}"></label>
    <label class="field"><span>${esc(C.forms.categoryLabel)}</span><select name="cat">${cs.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label></div>
    <label class="field"><span>${esc(C.forms.itemNoteLabel)}</span><input name="note" maxlength="80" placeholder="${esc(C.forms.itemNotePlaceholder)}"></label>
    ${sec !== 'self' ? `<label class="field"><span>${esc(C.forms.claimFamilyLabel)}</span><select name="fam">${famOpts}</select></label>` : ''}
    <div class="acts">${it ? `<button type="button" class="btn dan" data-del>${esc(C.buttons.delete)}</button>` : ''}<button type="button" class="btn" data-x>${esc(C.buttons.cancel)}</button><button class="btn pri">${esc(C.buttons.save)}</button></div></form>`, s => {
    const f = s.querySelector('#f');
    f.name.value = it?.name || ''; f.qty.value = it?.qty || ''; f.note.value = it?.note || '';
    f.cat.value = it?.category_id || catId || cs[0]?.id || '';
    if (!it && f.fam && me && fam(me)) f.fam.value = sec === 'gear' || sec === 'purchase' ? me : '';
    f.onsubmit = async e => {
      e.preventDefault();
      const name = f.name.value.trim(); if (!name) return toast(C.forms.validation.itemNameRequired, {err: true});
      const row = {name, qty: f.qty.value.trim() || null, note: f.note.value.trim() || null, category_id: f.cat.value};
      if (f.fam) row.family_id = f.fam.value || null;
      closeSheet();
      try {
        if (it) {
          const {family_id, ...fields} = row, seen = it.family_id ?? null;
          upsertLocal('items', await store.items.update(it.id, fields));
          if (f.fam && (family_id ?? null) !== seen) {
            const moved = await store.items.claim(it.id, family_id ?? null, seen);
            if (!moved) { await refresh(); return conflictToast(it.id); }
            upsertLocal('items', moved);
          }
        }
        else upsertLocal('items', await store.items.add({...row, section: sec, sort: nextSort(items(sec))}));
        render(); toast(C.toasts.saved);
      } catch (er) { fail(er); }
    };
    const d = s.querySelector('[data-del]');
    if (d) d.onclick = async () => {
      if (!await confirmSheet(fmt(C.confirmations.deleteItem, {name: it.name}), C.buttons.delete, true)) return;
      const copy = {...it}; removeLocal('items', it.id); render();
      const restore = () => upsertLocal('items', copy);
      try {
        await store.items.remove(it.id);
        toast(fmt(C.toasts.deleted, {name: it.name}), {undo: async () => { try { const {id, updated_at, ...rest} = copy; upsertLocal('items', await store.items.add(rest)); render(); } catch (e) { fail(e); } }});
      } catch (e) { fail(e, restore); }
    };
  });
}
function catForm(sec, c) {
  openSheet(`<h2>${esc(c ? C.forms.editCategoryTitle : C.forms.addCategoryTitle)}</h2><form id="f">
    <label class="field"><span>${esc(C.forms.categoryNameLabel)}</span><input name="name" required maxlength="30" placeholder="${esc(C.forms.categoryNamePlaceholder)}"></label>
    <div class="acts">${c ? `<button type="button" class="btn dan" data-del>${esc(C.buttons.delete)}</button>` : ''}<button type="button" class="btn" data-x>${esc(C.buttons.cancel)}</button><button class="btn pri">${esc(C.buttons.save)}</button></div></form>`, s => {
    const f = s.querySelector('#f'); f.name.value = c?.name || '';
    f.onsubmit = async e => {
      e.preventDefault(); const name = f.name.value.trim(); if (!name) return toast(C.forms.validation.categoryNameRequired, {err: true});
      closeSheet();
      try { upsertLocal('categories', c ? await store.categories.update(c.id, {name}) : await store.categories.add({section: sec, name, sort: nextSort(S.categories)})); render(); toast(C.toasts.saved); } catch (er) { fail(er); }
    };
    const d = s.querySelector('[data-del]');
    if (d) d.onclick = async () => {
      if (!await confirmSheet(fmt(C.confirmations.deleteCategory, {name: c.name}), C.buttons.delete, true)) return;
      removeLocal('categories', c.id); S.items = S.items.filter(i => i.category_id !== c.id); render();
      try { await store.categories.remove(c.id); toast(fmt(C.toasts.deleted, {name: c.name})); } catch (e) { fail(e); }
    };
  });
}
function compressImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const n = 160, cv = document.createElement('canvas'); cv.width = cv.height = n;
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, n, n);
      ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, n, n);
      URL.revokeObjectURL(url);
      let q = .85, d = cv.toDataURL('image/jpeg', q);
      while (d.length > 40000 && q > .4) { q -= .15; d = cv.toDataURL('image/jpeg', q); }
      d.length > 60000 ? rej(new Error(C.toasts.avatarTooLarge)) : res(d);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('无法读取这张图片，请换一张试试')); };
    img.src = url;
  });
}
function familyForm(f, makeMe, hint) {
  const F = C.families.form;
  let avatar = f?.avatar || 'preset:' + (AV[S.families.length % AV.length]?.key || '1');
  let color = f?.color || COLORS[S.families.length % COLORS.length];
  openSheet(`<h2>${esc(f ? F.editTitle : F.addTitle)}</h2>${hint ? `<p class="sub">${esc(hint)}</p>` : ''}<form id="f">
    <div style="display:flex;gap:14px;align-items:center;margin-top:10px"><span id="pv"></span><div><label class="btn" style="cursor:pointer">📷 ${esc(C.buttons.uploadAvatar)}<input type="file" accept="image/*" id="up" hidden></label><p class="sub" style="margin-top:6px">${esc(F.avatarHint)}</p></div></div>
    <p class="sub" style="margin-top:12px">${esc(C.buttons.pickAvatar)}</p>
    <div class="av-grid">${AV.map(a => `<button type="button" class="av-opt" data-av="preset:${esc(a.key)}" aria-label="${esc(a.name)}">${a.svg}</button>`).join('')}</div>
    <label class="field"><span>${esc(F.nameLabel)}</span><input name="name" required maxlength="20" placeholder="${esc(F.namePlaceholder)}"></label>
    <div class="two"><label class="field"><span>${esc(F.adultsLabel)}</span><input name="adults" type="number" min="1" max="20" inputmode="numeric"></label>
    <label class="field"><span>${esc(F.kidsLabel)}</span><input name="kids" type="number" min="0" max="20" inputmode="numeric"></label></div>
    <p class="sub">${esc(F.colorLabel)}</p><div class="colors">${COLORS.map(c => `<button type="button" class="sw" data-c="${c}" style="background:${c}" aria-label="颜色 ${c}"></button>`).join('')}</div>
    <div class="acts">${f ? `<button type="button" class="btn dan" data-del>${esc(C.buttons.delete)}</button>` : ''}<button type="button" class="btn" data-x>${esc(C.buttons.cancel)}</button><button class="btn pri">${esc(C.buttons.save)}</button></div></form>`, s => {
    const form = s.querySelector('#f');
    form.name.value = f?.name || ''; form.adults.value = f?.adults ?? 2; form.kids.value = f?.kids ?? 1;
    const paint = () => {
      s.querySelector('#pv').innerHTML = avatarHTML({name: form.name.value || '?', avatar, color}, 'lg');
      s.querySelectorAll('[data-av]').forEach(b => b.setAttribute('aria-pressed', b.dataset.av === avatar));
      s.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === color));
    };
    paint();
    s.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { upTok++; saveBtn.disabled = false; saveBtn.textContent = C.buttons.save; avatar = b.dataset.av; paint(); });
    s.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { color = b.dataset.c; paint(); });
    form.name.oninput = paint;
    let upTok = 0;
    const saveBtn = form.querySelector('.btn.pri');
    s.querySelector('#up').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      const tok = ++upTok; saveBtn.disabled = true; saveBtn.textContent = '处理图片中…';
      try { const d = await compressImage(file); if (tok === upTok) { avatar = d; paint(); } }
      catch (er) { if (tok === upTok) toast(er.message, {err: true}); }
      finally { if (tok === upTok) { saveBtn.disabled = false; saveBtn.textContent = C.buttons.save; } e.target.value = ''; }
    };
    form.onsubmit = async e => {
      e.preventDefault();
      const name = form.name.value.trim(), adults = parseInt(form.adults.value, 10), kids = Math.max(0, parseInt(form.kids.value, 10) || 0);
      if (!name) return toast(C.families.validation.nameRequired, {err: true});
      if (!(adults >= 1)) return toast(C.families.validation.adultsMin, {err: true});
      const row = {name, adults, kids, avatar, color};
      closeSheet();
      try {
        const saved = f ? await store.families.update(f.id, row) : await store.families.add({...row, sort: nextSort(S.families)});
        upsertLocal('families', saved);
        if (makeMe || !f && !fam(me)) setMe(saved.id); else { renderTop(); render(); }
        toast(avatar !== f?.avatar && avatar.startsWith('data:') ? C.toasts.avatarUploaded : C.toasts.saved);
      } catch (er) { fail(er); }
    };
    const d = s.querySelector('[data-del]');
    if (d) d.onclick = async () => {
      if (!await confirmSheet(fmt(C.confirmations.deleteFamily, {name: f.name}), C.buttons.delete, true)) return;
      try {
        await store.families.remove(f.id);
        removeLocal('families', f.id); S.items.forEach(i => { if (i.family_id === f.id) { i.family_id = null; i.done = false; } });
        S.expenses = S.expenses.filter(x => x.family_id !== f.id);
        if (me === f.id) setMe(null); else render();
        toast(fmt(C.toasts.deleted, {name: f.name}));
      } catch (e) { fail(e); }
    };
  });
}
function expenseForm(x) {
  const A = C.aa.form;
  openSheet(`<h2>${esc(x ? A.editTitle : A.addTitle)}</h2><form id="f">
    <label class="field"><span>${esc(A.familyLabel)}</span><select name="fam">${S.families.sort(sortBy).map(f => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}</select></label>
    <label class="field"><span>${esc(A.amountLabel)}</span><input name="amount" type="number" step="0.01" min="0.01" inputmode="decimal" placeholder="${esc(A.amountPlaceholder)}"></label>
    <label class="field"><span>${esc(A.noteLabel)}</span><input name="note" maxlength="60" placeholder="${esc(A.notePlaceholder)}"></label>
    <div class="acts">${x ? `<button type="button" class="btn dan" data-del>${esc(C.buttons.delete)}</button>` : ''}<button type="button" class="btn" data-x>${esc(C.buttons.cancel)}</button><button class="btn pri">${esc(C.buttons.save)}</button></div></form>`, s => {
    const form = s.querySelector('#f');
    form.fam.value = x?.family_id || (fam(me) ? me : S.families[0]?.id || '');
    form.amount.value = x?.amount ?? ''; form.note.value = x?.note || '';
    form.onsubmit = async e => {
      e.preventDefault();
      const amount = Math.round(parseFloat(form.amount.value) * 100) / 100;
      if (!form.fam.value) return toast(C.aa.validation.familyRequired, {err: true});
      if (!(amount > 0)) return toast(C.aa.validation.amountInvalid, {err: true});
      const row = {family_id: form.fam.value, amount, note: form.note.value.trim() || null};
      closeSheet();
      try { upsertLocal('expenses', x ? await store.expenses.update(x.id, row) : await store.expenses.add(row)); render(); toast(C.toasts.saved); } catch (er) { fail(er); }
    };
    const d = s.querySelector('[data-del]');
    if (d) d.onclick = async () => {
      if (!await confirmSheet(fmt(C.confirmations.deleteExpense, {amount: Number(x.amount).toFixed(2)}), C.buttons.delete, true)) return;
      const copy = {...x}; removeLocal('expenses', x.id); render();
      try { await store.expenses.remove(x.id); toast(fmt(C.toasts.deleted, {name: '垫付记录'})); } catch (e) { fail(e, () => upsertLocal('expenses', copy)); }
    };
  });
}

/* ---------- copy my list ---------- */
function myListText() {
  const f = fam(me); if (!f) return '';
  const T = C.copyTemplate, line = i => fmt(T.itemLine, {check: i.done ? '✅' : '⬜', name: i.name, qty: i.qty ? ' ' + i.qty : '', note: i.note ? `（${i.note}）` : ''});
  const p = items('purchase').filter(i => i.family_id === me), g = items('gear').filter(i => i.family_id === me);
  const sf = items('self').map(i => ({...i, done: (i.done_by || []).includes(me)}));
  const parts = [];
  if (p.length) parts.push(T.sectionPurchase + '\n' + p.map(line).join('\n'));
  if (g.length) parts.push(T.sectionGear + '\n' + g.map(line).join('\n'));
  parts.push(T.sectionSelf + '\n' + sf.map(line).join('\n'));
  return fmt(T.header, {family: f.name, items: (p.length || g.length) ? parts.join('\n\n') : T.emptyItems + '\n\n' + parts.join('\n\n')});
}
function copyMine() {
  if (!fam(me)) { needMe().then(id => { if (id) toast('已选好！再点一次「复制我家清单」'); }); return; }
  const text = myListText();
  let p; try { p = navigator.clipboard.writeText(text); } catch (e) { p = Promise.reject(e); }
  Promise.resolve(p).then(() => toast(C.toasts.copied), () => {
    openSheet(`<h2>${esc(C.buttons.copyMyList)}</h2><p class="sub">${esc(C.toasts.copyFailed)}</p><textarea class="copy field" readonly></textarea><div class="acts"><button class="btn pri" data-x>${esc(C.buttons.close)}</button></div>`, s => {
      const ta = s.querySelector('textarea'); ta.value = text; ta.focus(); ta.select();
    });
  });
}

/* ---------- views ---------- */
const empty = (k, btn) => { const e = C.emptyStates[k]; return `<div class="empty"><div class="e">${esc(e.emoji)}</div><b>${esc(e.title)}</b><p class="sub">${esc(e.desc)}</p>${btn || ''}</div>`; };
const progress = (label, n, total, ok) => `<div class="prog"><div class="lbl"><span>${esc(label)}</span><span class="num">${n}/${total}</span></div><div class="bar"><i class="${ok ? 'ok' : ''}" style="width:${total ? Math.round(n / total * 100) : 0}%"></i></div></div>`;

function itemRow(it) {
  const f = fam(it.family_id), mine = me && it.family_id === me;
  let pill;
  if (!f) pill = `<button class="pill" data-claim="${esc(it.id)}">${esc(C.buttons.claim)}</button>`;
  else if (mine) pill = `<button class="pill mine" data-unclaim="${esc(it.id)}"><span>${esc(C.status.mine)} · ${esc(C.buttons.cancel)}</span></button>`;
  else pill = `<button class="pill other" style="--fc:${esc(famColor(f))}" data-claim="${esc(it.id)}">${avatarHTML(f, 'xs')}<span>${esc(f.name)}</span></button>`;
  return `<div class="row${mine ? ' mine' : ''}">
    <button class="chk" data-done="${esc(it.id)}" aria-pressed="${!!it.done}" aria-label="${esc(C.status.done)}" ${f ? '' : 'disabled title="先认领再打勾"'}><span>${it.done ? '✓' : ''}</span></button>
    <button class="it${it.done ? ' done' : ''}" data-edit="${esc(it.id)}"><b>${esc(it.name)}</b>${it.qty ? `<span class="qty">${esc(it.qty)}</span>` : ''}${it.note ? `<small>${esc(it.note)}</small>` : ''}</button>
    ${pill}</div>`;
}
function selfRow(it) {
  const done = (it.done_by || []).filter(id => fam(id));
  const mineDone = me && done.includes(me);
  return `<div class="row${mineDone ? ' mine' : ''}">
    <button class="chk" data-self="${esc(it.id)}" aria-pressed="${!!mineDone}" aria-label="我家已备好"><span>${mineDone ? '✓' : ''}</span></button>
    <button class="it" data-edit="${esc(it.id)}"><b>${esc(it.name)}</b>${it.qty ? `<span class="qty">${esc(it.qty)}</span>` : ''}${it.note ? `<small>${esc(it.note)}</small>` : ''}</button>
    <span class="dots" title="${esc(fmt(C.progress.selfFamilyCount, {n: done.length, total: S.families.length}))}">${done.map(id => avatarHTML(fam(id), 'xs')).join('')}</span></div>`;
}
function listView(sec) {
  const all = items(sec), cs = cats(sec), H = C.sections[sec];
  const pass = it => sec === 'self' ? (filter !== 'pending' || !(it.done_by || []).includes(me)) :
    filter === 'unclaimed' ? !it.family_id : filter === 'mine' ? it.family_id === me : filter === 'pending' ? !it.done : true;
  const fl = sec === 'self' ? ['all', 'pending'] : ['all', 'unclaimed', 'mine', 'pending'];
  if (!fl.includes(filter)) filter = 'all';
  const claimed = all.filter(i => i.family_id).length, done = all.filter(i => i.done).length;
  const myDone = all.filter(i => (i.done_by || []).includes(me)).length;
  const head = `<div class="sec-h"><div><h2>${esc(H.title)}</h2><p class="sub">${esc(H.subtitle)}</p></div></div>
    <div class="card">${sec === 'self' ? progress(fam(me) ? fam(me).name + ' 已备好' : '我家已备好（先选择我家）', myDone, all.length, true)
      : progress(claimed === all.length && all.length ? C.progress.allClaimed : '已认领', claimed, all.length) + progress('已备好', done, all.length, true)}</div>
    <div class="chips" role="group" aria-label="筛选" style="margin-top:12px">${fl.map(k => `<button class="chip" data-filter="${k}" aria-pressed="${filter === k}">${esc(k === 'pending' && sec === 'self' ? '我家未备' : C.filters[k])}</button>`).join('')}</div>`;
  let body = cs.map(c => {
    const its = all.filter(i => i.category_id === c.id), shown = its.filter(pass);
    if (!shown.length && filter !== 'all') return '';
    const cc = its.filter(i => sec === 'self' ? (i.done_by || []).includes(me) : i.family_id).length;
    return `<div class="card"><div class="cat-h"><h3>${esc(c.name)}</h3><span class="cat-meta num">${cc}/${its.length}</span><button class="icon" data-cat="${esc(c.id)}" aria-label="重命名或删除分类">✎</button></div>
      ${shown.length ? shown.map(sec === 'self' ? selfRow : itemRow).join('') : empty('noItems')}
      <div class="add-row"><button class="btn ghost" data-add="${esc(c.id)}">＋ ${esc(C.buttons.addItem)}</button></div></div>`;
  }).join('');
  if (!body.trim()) body = filter === 'unclaimed' ? empty('noUnclaimed') : filter === 'mine' ? empty('noMyItems') : empty('noSearchMatch');
  return head + body + `<div class="add-row" style="margin-top:12px"><button class="btn ghost full" data-newcat="${sec}">＋ ${esc(C.buttons.addCategory)}</button></div>`;
}
function heroSVG() {
  return `<svg class="scene" viewBox="0 0 390 170" role="img" aria-label="日落时分的沙丘与盐湖">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky1)"/><stop offset="1" stop-color="var(--sky2)"/></linearGradient>
  <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE29A"/><stop offset="1" stop-color="#F08A3C"/></linearGradient></defs>
  <rect width="390" height="170" fill="url(#sky)"/>
  <circle cx="300" cy="104" r="44" fill="#FFD27A" opacity=".35"/><circle cx="300" cy="104" r="27" fill="url(#sun)"/>
  <path d="M0 108 C60 92 120 98 170 106 S300 96 390 104 V170 H0Z" fill="var(--dune1)"/>
  <rect x="0" y="118" width="390" height="18" fill="var(--lake)"/>
  <g fill="#fff" opacity=".55"><rect x="262" y="123" width="56" height="2.5" rx="1.2"/><rect x="278" y="129" width="34" height="2" rx="1"/><rect x="70" y="126" width="30" height="2" rx="1"/></g>
  <g fill="#F28AA0"><path d="M120 117 q4-10 2-16 q-1-3 2-4 q3 0 3 3 q-3 6 1 13 q6 2 8 4 h-16z"/><rect x="127" y="117" width="1.2" height="9"/><path d="M146 118 q4-10 2-15 q-1-3 2-4 q3 0 3 3 q-3 6 1 12 q6 2 7 4 h-15z"/><rect x="152" y="118" width="1.2" height="8"/></g>
  <path d="M0 140 C70 128 140 134 210 142 S330 128 390 136 V170 H0Z" fill="var(--dune2)"/>
  <g transform="translate(318 118)"><path d="M0 22 L18 0 L36 22Z" fill="#D95D24"/><path d="M18 0 L18 22 L36 22Z" fill="#A9431A"/><path d="M14 22 L18 13 L22 22Z" fill="#3a210f"/></g>
  <g transform="translate(40 146)"><rect x="0" y="6" width="22" height="5" rx="2" fill="#3a210f"/><path d="M5 6 q6-12 12 0z" fill="#F08A3C"/><path d="M8 6 q3-6 6 0z" fill="#FFE29A"/></g></svg>`;
}
const SAFETY = /急救|灭火|炭灰|冷藏箱/;
function countdown() {
  const ev = setting('event') || {}, d = ev.date || '2026-12-12', [y, m, dd] = d.split('-').map(Number), [h, mi] = (ev.start || '15:00').split(':').map(Number);
  // Abu Dhabi is UTC+4 all year.
  const start = Date.UTC(y, m - 1, dd, h - 4, mi), diff = start - Date.now();
  if (diff <= 0) return diff > -6 * 3600e3 ? ['进行中', '玩得开心'] : ['已结束', '下次再约'];
  const hrs = Math.floor(diff / 3600e3);
  return hrs >= 24 ? [Math.floor(hrs / 24) + ' 天', '距出发'] : [hrs + ' 小时', '距出发'];
}
function overview() {
  const ev = setting('event') || {}, p = items('purchase'), g = items('gear');
  const pc = p.filter(i => i.family_id).length, gc = g.filter(i => i.family_id).length;
  const unclaimed = [...p, ...g].filter(i => !i.family_id);
  const adults = S.families.reduce((s, f) => s + (f.adults || 0), 0), kids = S.families.reduce((s, f) => s + (f.kids || 0), 0);
  const [cdv, cdl] = countdown();
  const mine = fam(me) ? [...p, ...g].filter(i => i.family_id === me) : [];
  const mapUrl = /^https:\/\//.test(ev.mapUrl || '') ? ev.mapUrl : 'https://maps.google.com/?q=Al+Wathba+Lake+Camp';
  return `<section class="hero">${heroSVG()}<div class="hero-txt"><h1>${esc(C.meta.title)}</h1><p>${esc(C.meta.dateTime)}</p></div></section>
  <div class="facts"><div class="fact"><b>${esc(cdv)}</b><span>${esc(cdl)}</span></div>
    <div class="fact"><b class="num">${S.families.length} 家</b><span>${adults} 大 ${kids} 小</span></div>
    <div class="fact"><b>📍</b><a href="${esc(mapUrl)}" target="_blank" rel="noopener">${esc(ev.place || 'Al Wathba Lake Camp')} · 导航</a></div></div>
  <div class="card">${progress('采购已认领', pc, p.length)}${progress('装备已认领', gc, g.length)}${progress('全部已备好', [...p, ...g].filter(i => i.done).length, p.length + g.length, true)}</div>
  ${unclaimed.length ? (() => { const up = p.filter(i => !i.family_id).length, ug = g.filter(i => !i.family_id).length, safety = g.filter(i => !i.family_id && SAFETY.test(i.name));
    return `<div class="card warnbox"><b>还有 ${unclaimed.length} 项没人认领</b>${safety.length ? `<p class="safety">⚠️ 安全必备还没人带：${safety.map(i => esc(i.name)).join('、')}</p>` : ''}<p class="sub">${unclaimed.slice(0, 8).map(i => esc(i.name)).join('、')}${unclaimed.length > 8 ? ' 等' : ''}</p><div class="add-row">${up ? `<a class="btn pri" href="#purchase" data-go="purchase">认领采购 ${up} 项</a>` : ''}${ug ? `<a class="btn ${up ? '' : 'pri'}" href="#gear" data-go="gear">认领装备 ${ug} 项</a>` : ''}</div></div>`; })() : `<div class="card"><b>${esc(C.progress.allClaimed)}</b></div>`}
  <div class="sec"><div class="sec-h"><div><h2>${esc(C.overview.myTasksTitle)}</h2><p class="sub">${esc(C.overview.myTasksHint)}</p></div><button class="btn" data-copy>📋 ${esc(C.buttons.copyMyList)}</button></div>
    <div class="card">${!fam(me) ? `<div class="empty"><b>${esc(C.picker.promptBeforeClaim)}</b><div class="add-row" style="justify-content:center"><button class="btn pri" data-pick>选择我家</button></div></div>` : mine.length ? mine.map(itemRow).join('') : empty('noMyItems')}</div></div>
  <div class="sec"><div class="sec-h"><h2>${esc(C.overview.familyCardsTitle)}</h2></div>${familyGrid()}</div>
  <div class="sec"><div class="sec-h"><h2>${esc(C.overview.remindersTitle)}</h2></div><div class="card"><ul class="lst rem">${C.reminders.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div></div>
  <p class="sub" style="text-align:center;margin:28px 0">${esc(C.meta.footerNote)}</p>`;
}
function familyGrid() {
  const all = [...items('purchase'), ...items('gear')];
  return `<div class="fam-grid">${S.families.sort(sortBy).map(f => {
    const its = all.filter(i => i.family_id === f.id), d = its.filter(i => i.done).length;
    return `<button class="card fam${f.id === me ? ' me-card' : ''}" style="--fc:${esc(famColor(f))}" data-fam="${esc(f.id)}">${avatarHTML(f, 'lg')}<b>${esc(f.name)}</b><small>${esc(fmt(C.picker.familyMeta, f))} · 认领 ${its.length} 项 · 已备 ${d}</small><span class="edit-hint">✎ 点击修改名字/人数/头像</span></button>`;
  }).join('')}</div>`;
}
function familiesView() {
  return `<div class="sec"><div class="sec-h"><div><h2>${esc(C.families.title)}</h2><p class="sub">${esc(C.families.subtitle)}</p></div><button class="btn pri" data-newfam>＋ ${esc(C.buttons.addFamily)}</button></div>
  ${S.families.length ? familyGrid() : empty('noFamilies')}</div>`;
}
function settle() {
  // All money math in integer fils so shares, balances and transfers add up exactly.
  const fs = S.families.sort(sortBy), fils = v => Math.round(Number(v || 0) * 100);
  const totalF = S.expenses.filter(x => fam(x.family_id)).reduce((s, x) => s + fils(x.amount), 0);
  const adults = fs.reduce((s, f) => s + (f.adults || 0), 0);
  const base = adults ? Math.floor(totalF / adults) : 0;
  let rem = adults ? totalF - base * adults : 0;
  const rows = fs.map(f => {
    const a = f.adults || 0, extra = Math.min(rem, a); rem -= extra;
    const shareF = base * a + extra, paidF = S.expenses.filter(x => x.family_id === f.id).reduce((s, x) => s + fils(x.amount), 0);
    return {f, paid: paidF / 100, share: shareF / 100, netF: paidF - shareF, net: (paidF - shareF) / 100};
  });
  const cred = rows.filter(r => r.netF > 0).map(r => ({f: r.f, n: r.netF})).sort((a, b) => b.n - a.n);
  const debt = rows.filter(r => r.netF < 0).map(r => ({f: r.f, n: -r.netF})).sort((a, b) => b.n - a.n);
  const tr = []; let i = 0, j = 0;
  while (i < debt.length && j < cred.length) { const a = Math.min(debt[i].n, cred[j].n); tr.push({from: debt[i].f, to: cred[j].f, amt: a / 100}); debt[i].n -= a; cred[j].n -= a; if (!debt[i].n) i++; if (!cred[j].n) j++; }
  return {total: totalF / 100, adults, per: adults ? totalF / adults / 100 : 0, rows, tr};
}
function aaView() {
  const A = C.aa, s = settle(), m = v => v.toFixed(2);
  const xs = [...S.expenses].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  return `<div class="sec"><div class="sec-h"><div><h2>${esc(A.title)}</h2><p class="sub">${esc(A.explanation)}</p></div></div>
  <div class="kv"><div class="fact"><b class="num">${m(s.total)}</b><span>${esc(A.summary.totalSpent)}</span></div><div class="fact"><b class="num">${s.adults}</b><span>${esc(A.summary.totalAdults)}</span></div><div class="fact"><b class="num">${m(s.per)}</b><span>${esc(A.summary.perAdult)}</span></div></div>
  <div class="card" style="margin-top:12px"><ul class="lst">${s.rows.map(r => `<li>${avatarHTML(r.f, 'sm')}<span class="grow"><b>${esc(r.f.name)}</b><br><small class="sub">${r.f.adults} 位大人 · ${esc(fmt(A.summary.familyPaid, {amount: m(r.paid)}))} · ${esc(fmt(A.summary.familyShouldPay, {amount: m(r.share)}))}</small></span><b class="num ${r.net > 0 ? 'pos' : r.net < 0 ? 'neg' : ''}">${r.net > 0 ? '+' + m(r.net) : r.net < 0 ? m(r.net) : esc(A.summary.netSettled)}</b></li>`).join('')}</ul></div></div>
  <div class="sec"><h3>${esc(A.transfersTitle)}</h3><div class="card" style="margin-top:10px">${s.total ? (s.tr.length ? `<p class="sub">${esc(A.transfersSubtitle)}</p><ul class="lst">${s.tr.map(t => `<li>${avatarHTML(t.from, 'xs')}<span class="grow">${esc(fmt(A.transferLine, {from: t.from.name, to: t.to.name}))}</span><b class="num">${m(t.amt)} AED</b></li>`).join('')}</ul>` : `<p>${esc(A.allSettled)}</p>`) : `<p class="sub">记录垫付后自动生成转账建议</p>`}</div></div>
  <div class="sec"><div class="sec-h"><h3>${esc(A.expensesTitle)}</h3><button class="btn pri" data-newexp>＋ ${esc(C.buttons.addExpense)}</button></div>
  <div class="card">${xs.length ? `<ul class="lst">${xs.map(x => { const f = fam(x.family_id); return `<li>${avatarHTML(f, 'sm')}<span class="grow"><b>${esc(f?.name || '')}</b><br><small class="sub">${esc(x.note || '—')}</small></span><b class="num">${m(Number(x.amount))}</b><button class="icon" data-exp="${esc(x.id)}" aria-label="编辑">✎</button></li>`; }).join('')}</ul>` : empty('noExpenses', `<button class="btn pri" data-newexp>${esc(C.buttons.addExpense)}</button>`)}</div></div>
  <p class="sub">预计费用：肉类及海鲜 AED 250–400 · 蔬菜主食水果零食 130–200 · 燃料调料消耗品 100–160 · 茶咖啡饮料 100–150，合计约 AED 580–910。小孩不计费；各家已有装备及个人用品不计费；新购可重复使用的装备请先在群里确认费用及归属。</p>`;
}
// Minutes since midnight Abu Dhabi time if today is the event day, else null.
function schedNow(ev) {
  const d = new Date(Date.now() + 4 * 3600e3), day = d.toISOString().slice(0, 10);
  return day === (ev.date || '2026-12-12') ? d.getUTCHours() * 60 + d.getUTCMinutes() : null;
}
function slotIndex(sc, now) {
  if (now == null) return -1;
  const mins = t => { const m = String(t).match(/(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : null; };
  let idx = -1; sc.forEach((r, i) => { const t = mins(r.time); if (t != null && t <= now) idx = i; });
  const last = sc[sc.length - 1], end = last && mins(String(last.time).split(/[–-]/)[1] || '');
  return end != null && now > end ? -1 : idx;
}
function scheduleView() {
  const sc = Array.isArray(setting('schedule')) ? setting('schedule') : FALLBACK_SCHEDULE, ev = setting('event') || {};
  const now = schedNow(ev);
  return `<div class="sec"><div class="sec-h"><div><h2>${esc(C.schedule.title)}</h2><p class="sub">${esc(C.meta.dateTime)} · ${esc(ev.place || 'Al Wathba Lake Camp')}</p></div></div>
  <div class="card"><ul class="lst sched">${sc.map((r, i) => `<li class="${i === slotIndex(sc, now) ? 'now' : ''}"><span class="t">${esc(r.time)}</span><span class="grow">${esc(r.text)}</span></li>`).join('')}</ul></div></div>
  <div class="sec"><h3>${esc(C.overview.remindersTitle)}</h3><div class="card" style="margin-top:10px"><ul class="lst rem">${C.reminders.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div></div>`;
}
function render() {
  if (!ready) return;
  const v = view(), y = scrollY;
  const html = v === 'purchase' || v === 'gear' || v === 'self' ? listView(v) : v === 'families' ? familiesView() : v === 'aa' ? aaView() : v === 'schedule' ? scheduleView() : overview();
  $('#view').innerHTML = html;
  scrollTo(0, y);
  document.querySelectorAll('.tabs a').forEach(a => a.setAttribute('aria-current', a.dataset.v === v ? 'page' : 'false'));
}
$('#tabs').innerHTML = TABS.map(([k, d]) => `<a href="#${k}" data-v="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>${esc(C.tabs.short[k])}</a>`).join('');
addEventListener('hashchange', () => { filter = 'all'; render(); scrollTo(0, 0); });

/* ---------- event delegation ---------- */
$('#view').addEventListener('click', async e => {
  const b = e.target.closest('button,a[data-go]'); if (!b) return;
  const d = b.dataset, it = id => S.items.find(i => i.id === id);
  if (d.claim) { const id = await needMe(); if (id) claim(it(d.claim), id); }
  else if (d.unclaim) { const x = it(d.unclaim); if (await confirmSheet(fmt(C.confirmations.unclaimItem, {name: x.name}), C.buttons.unclaim)) claim(x, null); }
  else if (d.done) toggleDone(it(d.done));
  else if (d.self) toggleSelf(it(d.self));
  else if (d.edit) { const x = it(d.edit); itemForm(x.section, x); }
  else if (d.add) { const c = S.categories.find(c => c.id === d.add); itemForm(c.section, null, c.id); }
  else if (d.cat) { const c = S.categories.find(c => c.id === d.cat); catForm(c.section, c); }
  else if (d.newcat) catForm(d.newcat);
  else if (d.filter) { filter = d.filter; render(); }
  else if (d.fam) familyForm(fam(d.fam));
  else if ('newfam' in d) familyForm(null);
  else if ('newexp' in d) { if (!S.families.length) return toast(C.emptyStates.noFamilies.title); expenseForm(null); }
  else if (d.exp) expenseForm(S.expenses.find(x => x.id === d.exp));
  else if ('copy' in d) copyMine();
  else if ('pick' in d) pickFamily(true);
  else if (d.go) { e.preventDefault(); location.hash = d.go; setTimeout(() => { filter = 'unclaimed'; render(); }); }
});

/* ---------- boot ---------- */
function onChange(ev) { if (buffer) buffer.push(ev); else applyChange(ev); }
function applyChange({table, type, row, old}) {
  if (type === 'DELETE') { if (table === 'settings') S.settings = S.settings.filter(s => s.key !== old?.key); else removeLocal(table, old?.id); }
  else {
    if (table === 'items' && type === 'UPDATE' && row.family_id && row.family_id !== me) {
      const prev = S.items.find(i => i.id === row.id);
      if (prev && prev.family_id !== row.family_id && prev.family_id === me) toast(fmt(C.toasts.someoneElseClaimed, {item: row.name, family: fam(row.family_id)?.name || ''}));
    }
    upsertLocal(table, row);
  }
  if (table === 'families') renderTop();
  clearTimeout(onChange.h); onChange.h = setTimeout(render, 60);
}
async function boot() {
  const cfg = window.BBQ_CONFIG;
  const timer = setTimeout(() => { if (!ready) $('#loading').innerHTML = '<p>连接有点慢…请检查网络，或稍后刷新页面。</p>'; }, 10000);
  try {
    if (!window.supabase || !window.BBQStore) throw new Error('脚本加载失败，请刷新页面');
    store = BBQStore.create(cfg);
    let wasOffline = false;
    store.onStatus(st => {
      const dot = $('#live'); dot.className = 'dot' + (st === 'live' ? ' live' : st === 'offline' ? ' off' : '');
      dot.title = C.status[st] || st;
      $('#offline').hidden = st !== 'offline';
      if (st === 'offline') wasOffline = true;
      if (st === 'live' && wasOffline) { wasOffline = false; refresh().then(() => toast(C.toasts.reconnected)); }
    });
    buffer = [];
    store.subscribe(onChange);
    try { S = await store.load(); } catch (e) { buffer = null; throw e; }
    const b = buffer; buffer = null; b.forEach(applyChange);
    ready = true; clearTimeout(timer);
    if (me && !fam(me)) setMe(null);
    renderTop(); render();
    if (!fam(me)) setTimeout(() => { if ($('#sheet').hidden && !fam(me)) pickFamily(true); }, 400);
    setInterval(() => { if (view() === 'overview' && $('#sheet').hidden) render(); }, 60000);
  } catch (e) {
    clearTimeout(timer);
    $('#loading').innerHTML = '';
    const p = document.createElement('p'); p.textContent = '加载失败：' + e.message; $('#loading').append(p);
  }
}
addEventListener('online', () => refresh());
boot();
}
