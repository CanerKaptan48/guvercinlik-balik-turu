# Caner Kaptan — Bulut Yönetim Paneli & Yayın Rehberi

Bu site **Supabase** (PostgreSQL veritabanı + Storage medya depolama + Auth yönetici girişi) ile entegre çalışır.

## 1. Yönetim Paneli (`/admin` veya `admin.html`)

* Sitenizin sonuna `/admin` yazarak (`https://balikturuguvercinlik.com/admin`) yönetici e-posta adresiniz ve şifrenizle giriş yapabilirsiniz.
* **Galeri & Video:** Telefondan veya bilgisayardan yeni fotoğraf veya video yüklediğinizde dosya otomatik olarak Supabase Storage'a yüklenir ve ziyaretçi sitesinde anında yayınlanır.
* **Turlarımız & Logo / İletişim:** Logo, kapak fotoğrafı, tur programları ve iletişim bilgilerini değiştirdiğinizde tüm ziyaretçiler aynı anda güncel halini görür.
* **Gelen Talepler:** Ziyaretçilerin iletişim formundan bıraktığı talepler **Gelen Talepler** sekmesinde listelenir.

## 2. Domain Bağlama (`balikturuguvercinlik.com` — Natro → Vercel)

1. GitHub deponuzu (`CanerKaptan48/guvercinlik-balik-turu`) Vercel'e **Import** edin (Framework: *Other*, build komutu gerekmez).
2. Vercel proje ayarlarında **Settings → Domains** kısmına `balikturuguvercinlik.com` ve `www.balikturuguvercinlik.com` ekleyin.
3. Natro Müşteri Paneli → **DNS Yönetimi** içinden Vercel'in verdiği `A` (`76.76.21.21`) ve `CNAME` (`cname.vercel-dns.com`) kayıtlarını tanımlayın.
4. Supabase Dashboard → **Authentication → URL Configuration** bölümüne Site URL olarak `https://balikturuguvercinlik.com` ekleyin.
