# İslam Kitapları — GitHub Pages + Supabase

Türkçe, mobil uyumlu dijital kitap kütüphanesi. Ziyaretçiler yayınlanmış kitapları arayabilir, kategorilere göre filtreleyebilir, favorilerine ekleyebilir, PDF'leri site içinde okuyabilir ve indirebilir. Yönetici paneli üzerinden kitap ve kapak yüklenebilir; kayıtlar düzenlenebilir, taslakta tutulabilir veya silinebilir.

## Dosyalar

- `index.html` — kitaplık ana sayfası
- `admin.html` — yönetici girişi ve kitap yönetimi
- `reader.html` — PDF okuyucu
- `js/config.js` — Supabase bağlantı ayarları
- `supabase-setup.sql` — veritabanı, RLS ve Storage kuralları

## 1. Supabase kurulumu

1. Supabase'te yeni bir proje oluşturun.
2. **SQL Editor** bölümünü açıp `supabase-setup.sql` dosyasının tamamını çalıştırın.
3. **Authentication → Users** bölümünden yönetici için e-posta/şifre hesabı oluşturun.
4. Oluşan kullanıcının UUID değerini kopyalayın. SQL Editor'de şu komutu kendi UUID'nizle çalıştırın:

   ```sql
   insert into public.admin_users (user_id) values ('AUTH_USER_UUID_BURAYA');
   ```

5. **Project Settings → API** bölümünden Project URL ve `anon` / publishable public key değerlerini alın.
6. `js/config.js` dosyasında `SUPABASE_PROJECT_URL_BURAYA` ve `SUPABASE_ANON_PUBLIC_KEY_BURAYA` alanlarını değiştirin.

**Güvenlik:** `service_role`, secret veya benzeri gizli anahtarları HTML/JS dosyalarına kesinlikle koymayın. Tarayıcıda yalnızca anon/publishable public key kullanılır. Admin yetkisi `admin_users` tablosu ve RLS ile kontrol edilir. `admin.html` adresinin bilinmesi tek başına yönetim yetkisi vermez.

## 2. GitHub Pages yayını

1. Bu klasördeki dosyaları GitHub deponuzun kök dizinine yükleyin.
2. Depoda **Settings → Pages** bölümüne gidin.
3. **Deploy from a branch** seçin; `main` dalını ve `/ (root)` klasörünü seçip kaydedin.
4. GitHub Pages yayını tamamlandığında `https://islamkitaplari.github.io/` adresini açın.

## 3. Kitap ekleme

1. `https://islamkitaplari.github.io/admin.html` adresini açın.
2. Supabase'te oluşturduğunuz admin e-posta ve şifresiyle giriş yapın.
3. Başlık, yazar, kategori ve kısa açıklamayı doldurun.
4. Kapak görselini ve PDF dosyasını seçin. PDF zorunludur; kapak isteğe bağlıdır.
5. **Öne çıkar** ve **Yayında** seçeneklerini ayarlayıp kaydedin.

Yayında olmayan kitaplar ziyaretçilere görünmez. Ziyaretçiler yalnızca yayınlanmış kitapları okuyup indirebilir. Favoriler ziyaretçinin kendi tarayıcısında saklanır.

## 4. Dosya boyutları ve notlar

Başlangıç SQL'i PDF için 50 MB, kapak için 10 MB sınırı tanımlar. Supabase projenizin planı ve Storage ayarları daha düşük limit uygulayabilir; yükleme sorunu yaşarsanız Supabase Storage plan/limitlerini kontrol edin. PDF okuyucu tarayıcının yerleşik PDF görüntüleyicisini kullanır; tarayıcı PDF görüntülemeyi desteklemiyorsa indirme bağlantısını kullanın.

## 5. Güvenlik kontrol listesi

- `js/config.js` içinde yalnızca public anon/publishable key bulunmalı.
- `service_role` veya secret key hiçbir zaman GitHub'a yüklenmemeli.
- Yönetici hesabı `admin_users` tablosuna yalnızca güvenilir UUID ile eklenmeli.
- SQL'deki RLS politikaları kapatılmamalı.
- Admin hesabında güçlü ve benzersiz şifre kullanılmalı.
