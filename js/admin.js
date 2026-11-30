
(() => {
  const $ = s => document.querySelector(s);
  const configured = window.SUPABASE_CONFIGURED && window.supabase;

  const login = $('#loginPanel');
  const dash = $('#dashboard');
  const form = $('#bookForm');

  const WORKER_URL =
    'https://islamkitaplari-upload.awsbedrockaccount.workers.dev';

  const PUBLIC_R2_URL =
    'https://pub-1118c666d2fe4c808a0b30281257a2d8.r2.dev';

  let db = null;
  let editing = null;

  const esc = v => String(v || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

  const say = (el, msg, bad = false) => {
    el.textContent = msg;
    el.classList.toggle('error', bad);
  };

  const toast = m => {
    const t = $('#toast');
    t.textContent = m;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2600);
  };

  if (!configured) {
    $('#loginError').textContent =
      'Önce js/config.js Supabase ayarlarını kontrol edin.';
    $('#loginForm button').disabled = true;
    return;
  }

  db = window.supabase.createClient(
    window.SUPABASE_URL,
    window.SUPABASE_ANON_KEY
  );

  // Güncel yönetici oturumunu al
  async function getAccessToken() {
    const { data, error } = await db.auth.getSession();

    if (error || !data.session) {
      throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.');
    }

    return data.session.access_token;
  }

  // Worker'a yönetici doğrulamalı istek gönder
  async function workerRequest(path, options = {}) {
    const token = await getAccessToken();

    const response = await fetch(`${WORKER_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
      }
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.error || `Worker hatası: ${response.status}`);
    }

    return result;
  }

  // Yönetici oturumunu ve yetkisini kontrol et
  async function checkSession() {
    const { data: { session } } = await db.auth.getSession();

    if (session) {
      const { data, error } = await db
        .from('admin_users')
        .select('user_id')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (data && !error) {
        login.classList.add('hidden');
        dash.classList.remove('hidden');
        loadBooks();
        return;
      }

      await db.auth.signOut();
    }

    login.classList.remove('hidden');
    dash.classList.add('hidden');
  }

  // Giriş
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();

    const fd = new FormData(e.currentTarget);

    const { error } = await db.auth.signInWithPassword({
      email: fd.get('email'),
      password: fd.get('password')
    });

    if (error) {
      say(
        $('#loginError'),
        'Giriş başarısız. E-posta ve şifrenizi kontrol edin.',
        true
      );
      return;
    }

    await checkSession();
  });

  // Çıkış
  $('#logoutBtn').addEventListener('click', async () => {
    await db.auth.signOut();
    location.reload();
  });

  $('#refreshBtn').addEventListener('click', loadBooks);

  // Kitapları listele
  async function loadBooks() {
    const list = $('#adminBooksList');

    list.innerHTML = '<p class="muted">Yükleniyor…</p>';

    const { data, error } = await db
      .from('books')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      list.textContent = 'Kitaplar yüklenemedi: ' + error.message;
      return;
    }

    if (!data.length) {
      list.innerHTML = '<p class="muted">Henüz kitap eklenmemiş.</p>';
      return;
    }

    list.innerHTML = data.map(b => `
      <article class="admin-book">
        <img src="${esc(b.cover_url || 'assets/book-placeholder.svg')}" alt="">
        <div class="admin-book-copy">
          <strong>${esc(b.title)}</strong>
          <small>${esc(b.author)} · ${esc(b.category)}</small>
          <span class="status ${b.published ? 'published' : 'draft'}">
            ${b.published ? 'Yayında' : 'Taslak'}
            ${b.featured ? ' · Öne çıkan' : ''}
          </span>
        </div>
        <div class="admin-book-actions">
          <button class="button button-outline button-small"
            data-edit="${esc(b.id)}">Düzenle</button>
          <button class="button button-danger button-small"
            data-delete="${esc(b.id)}">Sil</button>
        </div>
      </article>
    `).join('');
  }

  // Düzenleme ve silme işlemleri
  $('#adminBooksList').addEventListener('click', async e => {
    const edit = e.target.closest('[data-edit]');

    if (edit) {
      const { data, error } = await db
        .from('books')
        .select('*')
        .eq('id', edit.dataset.edit)
        .single();

      if (error || !data) {
        toast('Kitap bilgileri alınamadı.');
        return;
      }

      editing = data;

      form.elements.id.value = data.id;
      form.elements.title.value = data.title;
      form.elements.author.value = data.author || '';
      form.elements.category.value = data.category || '';
      form.elements.description.value = data.description || '';
      form.elements.featured.checked = !!data.featured;
      form.elements.published.checked = !!data.published;

      $('#formTitle').textContent = 'Kitabı düzenle';
      $('#saveBookBtn').textContent = 'Değişiklikleri kaydet';
      $('#cancelEditBtn').classList.remove('hidden');

      form.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const del = e.target.closest('[data-delete]');

    if (del && confirm('Bu kitabı ve dosyalarını silmek istediğinizden emin misiniz?')) {
      try {
        const { data: book, error: findError } = await db
          .from('books')
          .select('*')
          .eq('id', del.dataset.delete)
          .single();

        if (findError || !book) {
          throw new Error('Kitap bulunamadı.');
        }

        // Yalnızca bu R2 alanına ait dosyaları sil
        for (const fileUrl of [book.pdf_url, book.cover_url]) {
          if (!fileUrl || !fileUrl.startsWith(PUBLIC_R2_URL + '/')) {
            continue;
          }

          const key = decodeURIComponent(
            new URL(fileUrl).pathname.slice(1)
          );

          await workerRequest(
            `/delete?key=${encodeURIComponent(key)}`,
            { method: 'DELETE' }
          );
        }

        const { error } = await db
          .from('books')
          .delete()
          .eq('id', book.id);

        if (error) throw error;

        toast('Kitap ve R2 dosyaları silindi.');
        loadBooks();

      } catch (err) {
        toast('Silme başarısız: ' + err.message);
      }
    }
  });

  // Formu sıfırla
  $('#cancelEditBtn').addEventListener('click', resetForm);

  function resetForm() {
    editing = null;
    form.reset();
    form.elements.id.value = '';
    form.elements.published.checked = true;

    $('#formTitle').textContent = 'Yeni kitap ekle';
    $('#saveBookBtn').textContent = 'Kitabı kaydet';
    $('#cancelEditBtn').classList.add('hidden');

    say($('#formMessage'), '');
  }

  // Dosyayı doğrudan R2'ye yükle
  async function upload(file, type) {
    if (!file || !file.size) return null;

    const result = await workerRequest(
      `/upload?type=${type}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': file.type,
          'X-File-Name': encodeURIComponent(file.name)
        },
        body: file
      }
    );

    if (!result.url) {
      throw new Error('R2 yükleme adresi alınamadı.');
    }

    return result.url;
  }

  // Kitap kaydetme
  form.addEventListener('submit', async e => {
    e.preventDefault();

    const btn = $('#saveBookBtn');
    btn.disabled = true;

    say($('#formMessage'), 'Kaydediliyor…');

    try {
      const fd = new FormData(form);

      let cover_url = editing?.cover_url || null;
      let pdf_url = editing?.pdf_url || null;

      const cover = fd.get('cover');
      const pdf = fd.get('pdf');

      if (cover?.size) {
        say($('#formMessage'), 'Kapak görseli yükleniyor…');
        cover_url = await upload(cover, 'cover');
      }

      if (pdf?.size) {
        say($('#formMessage'), 'PDF dosyası R2’ye yükleniyor…');
        pdf_url = await upload(pdf, 'book');
      }

      if (!pdf_url) {
        throw new Error('Kitap için bir PDF dosyası seçmelisiniz.');
      }

      const row = {
        title: fd.get('title').trim(),
        author: fd.get('author').trim(),
        category: fd.get('category').trim(),
        description: fd.get('description').trim(),
        cover_url,
        pdf_url,
        featured: form.elements.featured.checked,
        published: form.elements.published.checked
      };

      let result;

      if (editing) {
        result = await db
          .from('books')
          .update(row)
          .eq('id', editing.id);
      } else {
        result = await db
          .from('books')
          .insert(row);
      }

      if (result.error) throw result.error;

      toast(editing ? 'Kitap güncellendi.' : 'Kitap eklendi.');

      resetForm();
      loadBooks();

    } catch (err) {
      say(
        $('#formMessage'),
        err.message || 'İşlem tamamlanamadı.',
        true
      );
    } finally {
      btn.disabled = false;
    }
  });

  db.auth.onAuthStateChange(() => {});
  checkSession();
})();
