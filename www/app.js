/* Market Taps v0.1 - vanilla JS, no dependencies */
'use strict';

/* ---------- config ---------- */
const APP_KEY = 'mt-f8a71c3d9e2b'; // shared app key for the API proxy (MVP protection, not real auth)
const DEFAULT_API = 'https://market-taps-api.weguypower.workers.dev'; // Settings screen can override

/* ---------- platforms ---------- */
const PLATFORMS = [
  {id:'instagram', name:'Instagram', hint:'Caption up to 2200 chars, hook first line, 5-10 hashtags, emojis welcome.'},
  {id:'facebook', name:'Facebook', hint:'Friendly post 1-3 short paragraphs, 3-5 hashtags.'},
  {id:'x', name:'X (Twitter)', hint:'Max 280 chars total, punchy, 1-2 hashtags only.'},
  {id:'pinterest', name:'Pinterest', hint:'Title max 100 chars, keyword-rich description max 500, no hashtags needed but 2-3 ok.'},
  {id:'youtube', name:'YouTube', hint:'Title max 100 chars (searchable), description with keywords + 3-5 hashtags.'},
  {id:'tiktok', name:'TikTok', hint:'Short hooky caption, casual tone, 3-5 trending-style hashtags.'},
  {id:'reddit', name:'Reddit', hint:'Plain honest text, NO hashtags, no salesy tone, community-friendly.'},
  {id:'quora', name:'Quora', hint:'Helpful answer style, informative, soft mention, no hashtags.'},
  {id:'medium', name:'Medium', hint:'Article title + 2-3 paragraph story intro, no hashtags, 5 tags list.'},
  {id:'tumblr', name:'Tumblr', hint:'Casual short post, 5-8 lowercase tags.'},
  {id:'vimeo', name:'Vimeo', hint:'Clean title + 2 sentence description, 3-5 tags.'},
  {id:'dailymotion', name:'Dailymotion', hint:'Title + short description, 3-5 tags.'},
];
const BEST_TIME = {
  instagram:'6-9 PM', facebook:'1-4 PM', x:'9-11 AM', pinterest:'8-11 PM',
  youtube:'2-5 PM', tiktok:'7-10 PM', reddit:'6-8 AM', quora:'8-10 PM',
  medium:'7-9 AM', tumblr:'7-10 PM', vimeo:'10 AM-1 PM', dailymotion:'5-8 PM'
};

/* ---------- tiny store (IndexedDB) ---------- */
const db = {
  _p: null,
  open(){
    if (this._p) return this._p;
    this._p = new Promise((res, rej) => {
      const r = indexedDB.open('market-taps', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('products')) d.createObjectStore('products', {keyPath:'id'});
        if (!d.objectStoreNames.contains('drafts')) d.createObjectStore('drafts', {keyPath:'id'});
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return this._p;
  },
  async tx(store, mode, fn){
    const d = await this.open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode);
      const s = t.objectStore(store);
      const out = fn(s);
      t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
      t.onerror = () => rej(t.error);
    });
  },
  req(r){ return new Promise((res, rej)=>{ r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); },
  async all(store){ const d = await this.open(); return this.req(d.transaction(store).objectStore(store).getAll()); },
  async get(store, id){ const d = await this.open(); return this.req(d.transaction(store).objectStore(store).get(id)); },
  async put(store, v){ const d = await this.open(); return this.req(d.transaction(store,'readwrite').objectStore(store).put(v)); },
  async del(store, id){ const d = await this.open(); return this.req(d.transaction(store,'readwrite').objectStore(store).delete(id)); },
};

/* ---------- inline SVG icons (no emoji-font dependency) ---------- */
const IC = {
  leaf: '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 4 13c0-4 3-8 9-10 5-1.7 8 .3 8 .3s-1 9-4 13c-2 2.7-4 3.7-6 3.7z"/><path d="M4 21c4-4 7-7 12-10"/></svg>',
  clip: '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4a3 3 0 0 1 6 0"/><path d="M9 11h6M9 15h4"/></svg>',
  pen: '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  camera: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 7l1.5-3h5L16 7"/></svg>',
  spark: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.2 6.2L21 10l-6.8 1.8L12 18l-2.2-6.2L3 10l6.8-1.8z"/></svg>',
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>',
  copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  cone: '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L3 20h18z"/><path d="M12 9v4"/><circle cx="12" cy="16.5" r=".5" fill="currentColor"/></svg>',
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- theme engine ---------- */
const ACCENTS = ['#ff3b30','#ff9500','#30d158','#0a84ff','#bf5af2','#ffd60a'];
function applyTheme(){
  const accent = localStorage.getItem('mt_accent') || '#ff3b30';
  const mode = localStorage.getItem('mt_mode') || 'dark';
  document.documentElement.style.setProperty('--accent', accent);
  document.documentElement.dataset.theme = mode;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = mode === 'light' ? '#f5f6f8' : '#0b0d10';
}
applyTheme();

/* ---------- api ---------- */
function apiBase(){ return (localStorage.getItem('mt_api_base') || DEFAULT_API).replace(/\/$/,''); }
async function apiPost(path, body){
  const base = apiBase();
  if (!base) throw new Error('AI API not connected yet');
  const r = await fetch(base + path, {
    method:'POST',
    headers:{'Content-Type':'application/json','X-App-Key':APP_KEY},
    body: JSON.stringify(body)
  });
  if (!r.ok) {
    let msg = 'API error ' + r.status;
    try { const j = await r.json(); if (j.error) msg = j.error; } catch(e){}
    throw new Error(msg);
  }
  return r.json();
}

async function apiGet(path){
  const base = apiBase();
  if (!base) throw new Error('API not connected yet');
  const r = await fetch(base + path, { headers:{'X-App-Key':APP_KEY} });
  if (!r.ok) {
    let msg = 'API error ' + r.status;
    try { const j = await r.json(); if (j.error) msg = j.error; } catch(e){}
    throw new Error(msg);
  }
  return r.json();
}
function mdLite(t){
  return esc(t)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/^#{1,3}\s*/gm, '')
    .replace(/\n/g, '<br>');
}
function timeAgo(iso){
  const s = (Date.now() - new Date(iso).getTime())/1000;
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s/60) + 'm ago';
  if (s < 86400) return Math.floor(s/3600) + 'h ago';
  return Math.floor(s/86400) + 'd ago';
}

/* ---------- ui helpers ---------- */
const $view = document.getElementById('view');
function toast(msg, ms=2200){
  const t = document.getElementById('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(()=> t.hidden = true, ms);
}
function go(route){ location.hash = '#/' + route; }
function platName(id){ const p = PLATFORMS.find(p=>p.id===id); return p ? p.name : id; }

const drawer = document.getElementById('drawer');
const scrim = document.getElementById('scrim');
function setDrawer(open){
  drawer.classList.toggle('open', open);
  drawer.setAttribute('aria-hidden', String(!open));
  scrim.hidden = !open;
}
document.getElementById('drawerBtn').onclick = () => setDrawer(true);
document.getElementById('drawerClose').onclick = () => setDrawer(false);
scrim.onclick = () => setDrawer(false);
drawer.querySelectorAll('[data-route]').forEach(b => b.onclick = () => { setDrawer(false); go(b.dataset.route); });
document.querySelectorAll('#tabbar .tab').forEach(b => b.onclick = () => go(b.dataset.route));
/* right-swipe opens drawer (his preference) */
let tx0 = null;
document.addEventListener('touchstart', e => { tx0 = e.touches[0].clientX; }, {passive:true});
document.addEventListener('touchend', e => {
  if (tx0 === null) return;
  const dx = e.changedTouches[0].clientX - tx0; tx0 = null;
  if (dx < -70 && Math.abs(e.changedTouches[0].clientY) >= 0) setDrawer(true);
}, {passive:true});

/* ---------- views ---------- */
async function viewHome(){
  const [products, drafts] = await Promise.all([db.all('products'), db.all('drafts')]);
  const draftN = drafts.filter(d=>d.status==='draft').length;
  const apprN = drafts.filter(d=>d.status==='approved').length;
  $view.innerHTML = `
    <h1>Dashboard</h1>
    <div class="sub">Your listings + content studio. Draft-first: nothing posts automatically.</div>
    <div class="grid2">
      <div class="stat"><div class="n">${products.length}</div><div class="l"><span class="dot g"></span>Listings</div></div>
      <div class="stat"><div class="n">${draftN}</div><div class="l"><span class="dot y"></span>Drafts waiting</div></div>
      <div class="stat"><div class="n">${apprN}</div><div class="l"><span class="dot g"></span>Ready to post</div></div>
      <div class="stat"><div class="n">${apiBase()? 'On':'Off'}</div><div class="l"><span class="dot ${apiBase()?'g':'r'}"></span>AI engine</div></div>
    </div>
    <div class="card link-card" data-go="leads">
      <h2>Leads &amp; price watch</h2>
      <div class="note" style="margin:0">Buyer messages and competitor prices, watched automatically. Tap to open.</div>
    </div>
    <div style="height:14px"></div>
    <div class="card">
      <h2>Quick actions</h2>
      <div class="btn-row">
        <button class="btn small" data-go="listings">+ Add product</button>
        <button class="btn small ghost" data-go="create">Generate content</button>
        <button class="btn small ghost" data-go="queue">Posting queue</button>
      </div>
    </div>
    <div class="card">
      <h2>How it works</h2>
      <div class="kv"><span>1. Add a product with photo + price</span><span style="color:var(--accent)">${IC.camera}</span></div>
      <div class="kv"><span>2. AI writes titles, captions, hashtags per platform</span><span style="color:var(--accent)">${IC.spark}</span></div>
      <div class="kv"><span>3. You review drafts, approve what you like</span><span style="color:var(--green)">${IC.check}</span></div>
      <div class="kv" style="border:none"><span>4. Copy approved text and post at best times</span><span style="color:var(--dim)">${IC.copy}</span></div>
      <div class="note">Auto-publishing needs each platform's paid/limited API. v1 keeps it safe: copy &amp; post yourself, auto-post comes in a later version with your OK.</div>
    </div>`;
}

async function viewListings(){
  const products = (await db.all('products')).sort((a,b)=>b.created-a.created);
  let html = `<h1>Listings</h1><div class="sub">Products you sell. Each one can become posts for 12 platforms.</div>
    <button class="btn block" id="addBtn">+ Add product</button>
    <div id="addForm" hidden>
      <div class="card">
        <label>Photo</label>
        <input type="file" id="pPhoto" accept="image/*">
        <label>Name</label><input id="pName" placeholder="e.g. Lucky Bamboo">
        <label>Price (&#8377;)</label><input id="pPrice" type="number" inputmode="numeric" placeholder="199">
        <label>Details (size, quality, delivery...)</label><textarea id="pDesc" placeholder="Healthy indoor plant, 30cm, pot included. Delivery in Adoor."></textarea>
        <button class="btn block" id="saveBtn">Save product</button>
      </div>
    </div>
    <div style="height:14px"></div>`;
  if (!products.length) {
    html += `<div class="empty"><span class="big" style="color:var(--dim)">${IC.leaf}</span>No products yet.<br>Add your first one above.</div>`;
  } else {
    html += products.map(p => `
      <div class="card prod">
        ${p.photo ? `<img src="${esc(p.photo)}" alt="">` : `<img alt="" src="assets/icon.svg" style="padding:12px">`}
        <div style="flex:1;min-width:0">
          <div class="t">${esc(p.name)}</div>
          <div class="p">&#8377;${esc(p.price || '')}</div>
          <div class="d">${esc(p.desc || '')}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          <button class="btn small" data-gen="${p.id}">Create</button>
          <button class="btn small ghost" data-del="${p.id}">Delete</button>
        </div>
      </div>`).join('');
  }
  $view.innerHTML = html;
  document.getElementById('addBtn').onclick = () => {
    const f = document.getElementById('addForm'); f.hidden = !f.hidden;
    if (!f.hidden) document.getElementById('pName').focus();
  };
  document.getElementById('saveBtn').onclick = saveProduct;
  $view.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!confirm('Delete this product?')) return;
    await db.del('products', b.dataset.del); toast('Deleted'); viewListings();
  });
  $view.querySelectorAll('[data-gen]').forEach(b => b.onclick = () => {
    sessionStorage.setItem('mt_gen_product', b.dataset.gen); go('create');
  });
}

async function saveProduct(){
  const name = document.getElementById('pName').value.trim();
  const price = document.getElementById('pPrice').value.trim();
  const desc = document.getElementById('pDesc').value.trim();
  const file = document.getElementById('pPhoto').files[0];
  if (!name) { toast('Name is needed'); return; }
  let photo = '';
  if (file) {
    try { photo = await shrinkImage(file); } catch(e){ toast('Photo could not be read'); return; }
  }
  await db.put('products', {id: uid(), name, price, desc, photo, created: Date.now()});
  toast('Saved'); viewListings();
}

function shrinkImage(file){
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const max = 800;
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

async function viewCreate(){
  const products = (await db.all('products')).sort((a,b)=>b.created-a.created);
  if (!products.length) {
    $view.innerHTML = `<h1>Create content</h1><div class="empty"><span class="big" style="color:var(--dim)">${IC.pen}</span>Add a product first.</div>
      <button class="btn block" data-go="listings">Go to Listings</button>`;
    return;
  }
  const pre = sessionStorage.getItem('mt_gen_product'); sessionStorage.removeItem('mt_gen_product');
  $view.innerHTML = `
    <h1>Create content</h1>
    <div class="sub">AI writes titles, descriptions and hashtags per platform. You review before anything is used.</div>
    <label>Product</label>
    <select id="cProd">${products.map(p=>`<option value="${p.id}" ${p.id===pre?'selected':''}>${esc(p.name)} - &#8377;${esc(p.price||'')}</option>`).join('')}</select>
    <label>Platforms</label>
    <div class="chips" id="cPlats">
      ${PLATFORMS.map((p,i)=>`<button class="chip ${i<4?'on':''}" data-p="${p.id}">${p.name}</button>`).join('')}
    </div>
    <button class="btn block" id="genBtn">Generate drafts</button>
    <div id="genOut" style="margin-top:16px"></div>`;
  $view.querySelectorAll('#cPlats .chip').forEach(c => c.onclick = () => c.classList.toggle('on'));
  document.getElementById('genBtn').onclick = generate;
}

async function generate(){
  const btn = document.getElementById('genBtn');
  const prodId = document.getElementById('cProd').value;
  const plats = [...$view.querySelectorAll('#cPlats .chip.on')].map(c=>c.dataset.p);
  if (!plats.length) { toast('Pick at least one platform'); return; }
  const product = await db.get('products', prodId);
  const out = document.getElementById('genOut');
  btn.disabled = true;
  out.innerHTML = `<div class="card"><span class="spin"></span>AI is writing for ${plats.length} platform${plats.length>1?'s':''}...</div>`;
  try {
    const specs = plats.map(id => ({id, name: platName(id), hint: PLATFORMS.find(p=>p.id===id).hint}));
    const r = await apiPost('/api/generate', {
      product: {name: product.name, price: product.price, desc: product.desc},
      platforms: specs
    });
    const items = (r && r.items) || [];
    if (!items.length) throw new Error('AI returned nothing usable');
    out.innerHTML = items.map(it => draftCard(it, product)).join('') +
      `<button class="btn block" id="saveAll">Save all as drafts</button>`;
    bindDraftCards(items, product, out);
  } catch (e) {
    out.innerHTML = `<div class="card"><span class="pill error">AI offline</span>
      <div style="margin-top:8px;font-size:14px">${esc(e.message)}</div>
      <div class="note">The AI engine connects through a free server. If this keeps failing, check Settings &gt; AI API.</div></div>`;
  }
  btn.disabled = false;
}

function draftCard(it, product){
  const text = [it.title, '', it.description].filter(x=>x!==undefined && x!==null).join('\n');
  return `<div class="card" data-item="${esc(it.platform)}">
    <span class="draft-plat">${esc(platName(it.platform))}</span>
    <div class="draft-out" contenteditable="true" data-f="text">${esc(text)}</div>
    ${it.hashtags ? `<div class="tags" contenteditable="true" data-f="tags">${esc(it.hashtags)}</div>` : ''}
    <div class="btn-row">
      <button class="btn small ghost" data-copy>Copy</button>
      <button class="btn small" data-save>Save draft</button>
    </div>
  </div>`;
}

function bindDraftCards(items, product, out){
  out.querySelectorAll('[data-item]').forEach(card => {
    const pid = card.dataset.item;
    const getText = () => card.querySelector('[data-f="text"]').innerText.trim();
    const getTags = () => { const t = card.querySelector('[data-f="tags"]'); return t ? t.innerText.trim() : ''; };
    card.querySelector('[data-copy]').onclick = async () => {
      const full = getText() + (getTags() ? '\n\n' + getTags() : '');
      await navigator.clipboard.writeText(full).catch(()=>{});
      toast('Copied');
    };
    card.querySelector('[data-save]').onclick = async () => {
      await db.put('drafts', {id: uid(), productId: product.id, productName: product.name,
        platform: pid, text: getText(), tags: getTags(), status:'draft', created: Date.now()});
      toast('Draft saved'); card.querySelector('[data-save]').disabled = true;
    };
  });
  const all = document.getElementById('saveAll');
  if (all) all.onclick = async () => {
    for (const card of out.querySelectorAll('[data-item]')) {
      await db.put('drafts', {id: uid(), productId: product.id, productName: product.name,
        platform: card.dataset.item,
        text: card.querySelector('[data-f="text"]').innerText.trim(),
        tags: (card.querySelector('[data-f="tags"]')||{innerText:''}).innerText.trim(),
        status:'draft', created: Date.now()});
    }
    toast('All saved as drafts'); go('queue');
  };
}

async function viewQueue(){
  const drafts = (await db.all('drafts')).sort((a,b)=>b.created-a.created);
  let html = `<h1>Queue</h1><div class="sub">Review drafts, approve, then copy &amp; post at the best time. Nothing auto-posts.</div>`;
  if (!drafts.length) {
    html += `<div class="empty"><span class="big" style="color:var(--dim)">${IC.clip}</span>No drafts yet.<br>Generate content from a product.</div>
      <button class="btn block" data-go="create">Create content</button>`;
  } else {
    html += drafts.map(d => `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <span class="draft-plat">${esc(platName(d.platform))}</span>
          <span class="pill ${d.status}">${d.status === 'draft' ? 'DRAFT' : d.status === 'approved' ? 'APPROVED' : 'ARCHIVED'}</span>
        </div>
        <div style="font-size:12.5px;color:var(--dim);margin-top:4px">${esc(d.productName)} &middot; best time: ${BEST_TIME[d.platform] || 'any'}</div>
        <div class="draft-out">${esc(d.text)}</div>
        ${d.tags ? `<div class="tags">${esc(d.tags)}</div>` : ''}
        <div class="btn-row">
          <button class="btn small ghost" data-copy="${d.id}">Copy</button>
          ${d.status === 'draft' ? `<button class="btn small" data-ok="${d.id}">Approve</button>` : ''}
          ${d.status !== 'archived' ? `<button class="btn small ghost" data-arch="${d.id}">Archive</button>` : ''}
        </div>
      </div>`).join('');
  }
  $view.innerHTML = html;
  $view.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => {
    const d = await db.get('drafts', b.dataset.copy);
    await navigator.clipboard.writeText(d.text + (d.tags ? '\n\n' + d.tags : '')).catch(()=>{});
    toast('Copied - paste it in ' + platName(d.platform));
  });
  $view.querySelectorAll('[data-ok]').forEach(b => b.onclick = async () => {
    const d = await db.get('drafts', b.dataset.ok); d.status = 'approved';
    await db.put('drafts', d); toast('Approved'); viewQueue();
  });
  $view.querySelectorAll('[data-arch]').forEach(b => b.onclick = async () => {
    const d = await db.get('drafts', b.dataset.arch); d.status = 'archived';
    await db.put('drafts', d); toast('Archived'); viewQueue();
  });
}

/* ---------- assistant ---------- */
const chatHist = [];
async function viewAssistant(){
  $view.innerHTML = `
    <h1>AI Assistant</h1>
    <div class="sub">Ask in English, Malayalam, Hindi - any language. Marketing help, ideas, captions.</div>
    <div class="chat-log" id="chatLog"></div>
    <div class="chat-bar">
      <input id="chatIn" placeholder="Type a message..." autocomplete="off">
      <button class="btn" id="chatSend" style="padding:12px 16px">Send</button>
    </div>`;
  const log = document.getElementById('chatLog');
  const render = () => {
    log.innerHTML = chatHist.filter(m=>m.role!=='system').map(m =>
      `<div class="msg ${m.role==='user'?'user':'ai'}">${mdLite(m.content)}</div>`).join('');
    log.scrollTop = log.scrollHeight;
  };
  render();
  if (!chatHist.length) {
    chatHist.push({role:'assistant', content:'Hi! I am your marketing assistant. Ask me anything - captions, hashtags, sales ideas. Malayalam-ilum chodikkam!'});
    render();
  }
  const send = async () => {
    const inp = document.getElementById('chatIn');
    const text = inp.value.trim(); if (!text) return;
    inp.value = '';
    chatHist.push({role:'user', content:text}); render();
    const t = document.createElement('div'); t.className = 'typing'; t.textContent = 'typing...';
    log.appendChild(t);
    try {
      const r = await apiPost('/api/chat', {messages: chatHist.slice(-12)});
      t.remove();
      const reply = (r && r.reply) || 'No reply';
      chatHist.push({role:'assistant', content: reply}); render();
    } catch(e) {
      t.remove();
      chatHist.push({role:'assistant', content: 'AI engine is offline right now (' + e.message + '). Try again in a bit.'}); render();
    }
  };
  document.getElementById('chatSend').onclick = send;
  document.getElementById('chatIn').addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
}

/* ---------- themes ---------- */
function viewThemes(){
  const curA = localStorage.getItem('mt_accent') || '#ff3b30';
  const curM = localStorage.getItem('mt_mode') || 'dark';
  $view.innerHTML = `
    <h1>Themes</h1><div class="sub">Make it yours. Saved on this device.</div>
    <div class="card">
      <h2>Accent colour</h2>
      <div class="swatch-row">
        ${ACCENTS.map(a=>`<button class="swatch ${a===curA?'on':''}" style="background:${a}" data-a="${a}">${a===curA?'&#10003;':''}</button>`).join('')}
      </div>
      <label>Custom colour</label>
      <input type="color" id="customA" value="${curA}" style="height:48px;padding:4px">
    </div>
    <div class="card">
      <h2>Mode</h2>
      <div class="seg">
        <button data-m="dark" class="${curM==='dark'?'on':''}">Dark</button>
        <button data-m="light" class="${curM==='light'?'on':''}">Light</button>
      </div>
    </div>`;
  $view.querySelectorAll('.swatch').forEach(s => s.onclick = () => {
    localStorage.setItem('mt_accent', s.dataset.a); applyTheme(); viewThemes();
  });
  document.getElementById('customA').oninput = e => {
    localStorage.setItem('mt_accent', e.target.value); applyTheme();
  };
  $view.querySelectorAll('.seg button').forEach(b => b.onclick = () => {
    localStorage.setItem('mt_mode', b.dataset.m); applyTheme(); viewThemes();
  });
}

/* ---------- placeholders (honest) ---------- */
function viewSoon(title, what){
  $view.innerHTML = `<h1>${title}</h1>
    <div class="empty"><span class="big" style="color:var(--yellow)">${IC.cone}</span>
    <strong>Coming in v2</strong><br><br>${what}<br><br>
    <span style="font-size:13px">Built only after this MVP earns your OK. Rewards stay as in-app credits - no cash prizes (keeps it legal).</span></div>`;
}

/* ---------- settings ---------- */
async function viewSettings(){
  $view.innerHTML = `
    <h1>Settings &amp; data</h1>
    <div class="card">
      <h2>AI API</h2>
      <div class="kv"><span>Status</span><span>${apiBase() ? 'Connected' : 'Not set'}</span></div>
      <div class="kv" style="border:none"><span>Endpoint</span><span style="word-break:break-all;max-width:60%">${esc(apiBase() || '(none)')}</span></div>
      <label>Override endpoint (advanced)</label>
      <input id="apiIn" value="${esc(localStorage.getItem('mt_api_base') || DEFAULT_API)}" placeholder="https://....workers.dev">
      <div class="btn-row"><button class="btn small" id="apiSave">Save</button></div>
    </div>
    <div class="card">
      <h2>Data</h2>
      <div class="kv"><span>Where your data lives</span><span>On this device</span></div>
      <div class="kv" style="border:none"><span>Cloud sync</span><span>v2</span></div>
      <div class="btn-row">
        <button class="btn small ghost" id="exportBtn">Export data (JSON)</button>
        <button class="btn small ghost" id="wipeBtn">Erase all data</button>
      </div>
    </div>
    <div class="card">
      <h2>About</h2>
      <div class="kv"><span>App</span><span>Market Taps v0.1 MVP</span></div>
      <div class="kv"><span>Cost to run</span><span>&#8377;0 (free tiers)</span></div>
      <div class="kv" style="border:none"><span>Publishing</span><span>Draft-first, manual posting</span></div>
      <div class="note">Your products and drafts stay on your phone. AI requests go through a private free server (Groq free tier). No account needed in v1.</div>
    </div>`;
  document.getElementById('apiSave').onclick = () => {
    localStorage.setItem('mt_api_base', document.getElementById('apiIn').value.trim());
    toast('Saved'); viewSettings();
  };
  document.getElementById('exportBtn').onclick = async () => {
    const data = {products: await db.all('products'), drafts: await db.all('drafts')};
    const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'market-taps-backup.json'; a.click();
    toast('Exported');
  };
  document.getElementById('wipeBtn').onclick = async () => {
    if (!confirm('Erase ALL products and drafts on this device?')) return;
    for (const p of await db.all('products')) await db.del('products', p.id);
    for (const d of await db.all('drafts')) await db.del('drafts', d.id);
    toast('Erased'); go('home');
  };
}

/* ---------- leads & price watch (automation lane: report-only) ---------- */
function watchLocal(){ try { return JSON.parse(localStorage.getItem('mt_watch_items') || '[]'); } catch(e){ return []; } }
function watchLocalSet(items){ localStorage.setItem('mt_watch_items', JSON.stringify(items)); }

async function viewLeads(){
  $view.innerHTML = `<h1>Leads &amp; Watch</h1><div class="sub">Automatic eyes on your sales. Report-only: it never replies or posts for you.</div>
    <div class="card"><div class="note">Loading...</div></div>`;
  let leads = [], items = [], err = null;
  try {
    const [l, w] = await Promise.all([apiGet('/api/leads'), apiGet('/api/watch')]);
    leads = l.leads || []; items = w.items || [];
  } catch(e){ err = e.message; }

  const statusDot = st => st === 'ok' ? 'g' : (st === 'no-price' ? 'y' : 'r');
  const statusLabel = st => ({ok:'watching', 'no-price':'no price found', blocked:'site blocked bot', error:'fetch error'}[st] || st || 'not checked yet');
  const changeHtml = it => {
    if (!it.change) return '';
    if (it.change === 'down') return ` <span class="chg down">&#9660; price dropped</span>`;
    if (it.change === 'up') return ` <span class="chg up">&#9650; price up</span>`;
    return ` <span class="chg new">first price captured</span>`;
  };

  $view.innerHTML = `
    <h1>Leads &amp; Watch</h1>
    <div class="sub">Automatic eyes on your sales. Report-only: it never replies, never posts.</div>
    ${err ? `<div class="card"><div class="note"><span class="dot r"></span> ${esc(err)}</div></div>` : ''}

    <div class="card">
      <h2>Buyer leads <span class="count-pill">${leads.length}</span></h2>
      ${leads.length ? leads.map(l => `
        <div class="lead-item">
          <div class="lead-top"><span class="badge-src">${esc(l.source)}</span><span class="lead-time">${timeAgo(l.at)}</span></div>
          <div class="lead-title">${esc(l.title)}</div>
          ${l.body ? `<div class="lead-body">${esc(l.body)}</div>` : ''}
          ${l.link ? `<a class="btn small ghost" href="${esc(l.link)}" target="_blank" rel="noopener">Open conversation</a>` : ''}
        </div>`).join('') :
        `<div class="note">No buyer leads yet. When a buyer messages you on Marketplace, the email notification lands here automatically - you still reply yourself.</div>`}
    </div>

    <div class="card">
      <h2>Competitor price watch <span class="count-pill">${items.length}/20</span></h2>
      <div class="note" style="margin-top:0">Add public product pages (competitors or your own listings). The cloud checks them hourly and flags price changes. No login, public pages only.</div>
      <div id="watchAdd">
        <input id="wLabel" placeholder="Label (e.g. Rival bamboo price)">
        <input id="wUrl" placeholder="https://... public product page" inputmode="url">
        <button class="btn small block" id="wAddBtn">+ Add watch</button>
      </div>
      <div style="height:10px"></div>
      ${items.length ? items.map(it => `
        <div class="watch-item">
          <div class="kv">
            <span><span class="dot ${statusDot(it.last && it.last.status)}"></span> <strong>${esc(it.label || it.url)}</strong></span>
            <button class="mini-del" data-del="${esc(it.id)}" aria-label="Remove">&times;</button>
          </div>
          <div class="watch-meta">
            ${it.last && it.last.status === 'ok'
              ? `<span class="watch-price">${it.last.currency === 'INR' ? '₹' : esc(it.last.currency || '') + ' '}${esc(it.last.price)}</span>${changeHtml(it)} <span class="lead-time">${timeAgo(it.last.at)}</span>`
              : `<span class="lead-time">${statusLabel(it.last && it.last.status)}</span>`}
          </div>
          <a class="watch-url" href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.url.slice(0, 60))}${it.url.length > 60 ? '…' : ''}</a>
        </div>`).join('') :
        `<div class="note">Nothing watched yet. Add your first page above.</div>`}
      <button class="btn small ghost block" id="wCheckBtn">Check now</button>
    </div>`;

  const syncItems = async (list) => {
    watchLocalSet(list.map(({id,label,url}) => ({id,label,url})));
    await apiPost('/api/watch/items', { items: list.map(({id,label,url}) => ({id,label,url})) });
  };

  document.getElementById('wAddBtn').onclick = async () => {
    const label = document.getElementById('wLabel').value.trim();
    const url = document.getElementById('wUrl').value.trim();
    if (!url) { toast('Paste a public page link'); return; }
    try { new URL(url); } catch(e){ toast('That link looks wrong'); return; }
    const list = [...items.map(({id,label,url}) => ({id,label,url})), { id: uid(), label: label || url.slice(0, 40), url }];
    try { await syncItems(list); toast('Watch added - first check runs within the hour'); viewLeads(); }
    catch(e){ toast(e.message); }
  };
  document.getElementById('wCheckBtn').onclick = async (ev) => {
    ev.target.disabled = true; ev.target.textContent = 'Checking...';
    try { await apiPost('/api/watch/check', {}); viewLeads(); }
    catch(e){ toast(e.message); ev.target.disabled = false; ev.target.textContent = 'Check now'; }
  };
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    const list = items.filter(it => it.id !== b.dataset.del).map(({id,label,url}) => ({id,label,url}));
    try { await syncItems(list); toast('Removed'); viewLeads(); }
    catch(e){ toast(e.message); }
  });
}

/* ---------- router ---------- */
const ROUTES = {
  home: viewHome, listings: viewListings, create: viewCreate, queue: viewQueue,
  assistant: viewAssistant, themes: viewThemes, leads: viewLeads,
  rewards: () => viewSoon('Rewards', 'Spin wheel + mystery box: earn credits by inviting friends and posting daily. Server-side fair draws, rewards = credits only.'),
  referrals: () => viewSoon('Referrals', 'Your personal invite link. Friends join, you both get credits - the Manus-style growth loop.'),
  settings: viewSettings,
};
async function route(){
  const r = (location.hash.replace(/^#\//,'') || 'home').split('?')[0];
  const fn = ROUTES[r] || viewHome;
  document.querySelectorAll('#tabbar .tab').forEach(t => t.classList.toggle('active', t.dataset.route === r));
  await fn();
  $view.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
}
window.addEventListener('hashchange', route);
route();
