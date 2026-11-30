(() => {
  const $ = (s) => document.querySelector(s);
  const grid = $('#booksGrid'); let books = [], activeCategory = 'all', favoritesOnly = false;
  const favorites = new Set(JSON.parse(localStorage.getItem('ik-favorites') || '[]'));
  const configured = window.SUPABASE_CONFIGURED && window.supabase;
  const db = configured ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY) : null;
  const esc = (v='') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function downloadUrl(url) {
  if (!url) return '#';
  const link = new URL(url);
  link.searchParams.set('download', '');
  return link.toString();
}
  const toast = (m) => { const t=$('#toast'); t.textContent=m; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),2600); };
  const placeholder='assets/book-placeholder.svg';
  function renderCategories(){ const cats=[...new Set(books.map(b=>b.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr')); $('#categoryChips').innerHTML='<button class="chip '+(activeCategory==='all'?'active':'')+'" data-category="all">Tüm kitaplar</button>'+cats.map(c=>`<button class="chip ${activeCategory===c?'active':''}" data-category="${esc(c)}">${esc(c)}</button>`).join(''); }
  function render(){ const q=$('#searchInput').value.trim().toLocaleLowerCase('tr'); const shown=books.filter(b=>(!favoritesOnly||favorites.has(b.id))&&(activeCategory==='all'||b.category===activeCategory)&&(!q||[b.title,b.author,b.description,b.category].join(' ').toLocaleLowerCase('tr').includes(q)));
    $('#booksCount').textContent=`${shown.length} kitap gösteriliyor`; $('#booksHeading').textContent=favoritesOnly?'Favorilerim':'Kitaplık';
    grid.innerHTML=shown.length?shown.map(b=>`<article class="book-card"><button class="favorite-btn ${favorites.has(b.id)?'is-favorite':''}" data-fav="${b.id}" aria-label="Favorilere ekle">${favorites.has(b.id)?'♥':'♡'}</button><button class="cover-button" data-detail="${b.id}"><img class="book-cover" src="${esc(b.cover_url||placeholder)}" alt="${esc(b.title)} kapağı" onerror="this.src='${placeholder}'"></button><div class="book-info"><span class="book-category">${esc(b.category||'Genel')}</span><h3>${esc(b.title)}</h3><p class="book-author">${esc(b.author||'Yazar belirtilmemiş')}</p><p class="book-description">${esc(b.description||'')}</p><div class="book-actions"><a class="button button-primary button-small" href="reader.html?id=${encodeURIComponent(b.id)}">Oku</a><a class="button button-outline button-small" href="${esc(downloadUrl(b.pdf_url))}"':'aria-disabled="true"'}>İndir</a></div></div></article>`).join(''):'<div class="empty-state"><strong>Henüz kitap bulunamadı.</strong><p>Arama veya kategori seçimini değiştirebilirsiniz.</p></div>';
  }
  async function load(){ if(!db){ grid.innerHTML='<div class="setup-notice"><strong>Kütüphane kuruluma hazır.</strong><p>Kitapları görüntülemek için önce <code>js/config.js</code> dosyasına Supabase Project URL ve anon key bilgilerini ekleyin; ardından Supabase SQL kurulumunu uygulayın.</p></div>'; $('#booksCount').textContent='Supabase bağlantısı bekleniyor'; return; }
    const {data,error}=await db.from('books').select('*').eq('published',true).order('featured',{ascending:false}).order('created_at',{ascending:false});
    if(error){grid.innerHTML=`<div class="empty-state">Kitaplar yüklenemedi: ${esc(error.message)}</div>`;return;} books=data||[];renderCategories();render(); }
  $('#categoryChips').addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(!b)return;activeCategory=b.dataset.category;renderCategories();render();});
  $('#searchInput').addEventListener('input',render);
  $('#favoritesToggle').addEventListener('click',()=>{favoritesOnly=!favoritesOnly;$('#favoritesToggle').classList.toggle('selected',favoritesOnly);render();document.querySelector('#kitaplar').scrollIntoView({behavior:'smooth'});});
  grid.addEventListener('click',e=>{const f=e.target.closest('[data-fav]');if(f){const id=f.dataset.fav;favorites.has(id)?favorites.delete(id):favorites.add(id);localStorage.setItem('ik-favorites',JSON.stringify([...favorites]));render();return;}const d=e.target.closest('[data-detail]');if(d)openDetail(d.dataset.detail);});
  function openDetail(id){const b=books.find(x=>x.id===id);if(!b)return;$('#detailContent').innerHTML=`<div class="detail-layout"><img src="${esc(b.cover_url||placeholder)}" alt="" onerror="this.src='${placeholder}'"><div><span class="book-category">${esc(b.category||'Genel')}</span><h2>${esc(b.title)}</h2><p class="book-author">${esc(b.author||'')}</p><p>${esc(b.description||'Açıklama eklenmemiş.')}</p><div class="book-actions"><a class="button button-primary" href="reader.html?id=${encodeURIComponent(b.id)}">Kitabı oku</a><a class="button button-outline" href="${esc(downloadUrl(b.pdf_url))}">PDF indir</a></div></div></div>`;$('#detailModal').classList.add('open');$('#detailModal').setAttribute('aria-hidden','false');}
  $('#detailModal').addEventListener('click',e=>{if(e.target.matches('[data-close]')){$('#detailModal').classList.remove('open');$('#detailModal').setAttribute('aria-hidden','true');}});
  $('#themeToggle').addEventListener('click',()=>{document.body.classList.toggle('dark');localStorage.setItem('ik-dark',document.body.classList.contains('dark')?'1':'0');}); if(localStorage.getItem('ik-dark')==='1')document.body.classList.add('dark');
  load();
})();
