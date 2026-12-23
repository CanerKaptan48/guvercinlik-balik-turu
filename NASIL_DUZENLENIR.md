# Site ve Yönetim Paneli Kullanım Rehberi

Ana ziyaretçi sitesi (`index.html`) içinde herhangi bir yönetim butonu görünmez. Tüm düzenlemeler tamamen ayrı olan **`admin.html`** sayfası üzerinden yapılır.

## 1. Yönetim Paneline Giriş

1. Klasör içindeki **`admin.html`** dosyasına çift tıklayın (veya siteniz yayındaysa `https://siteadiniz.com/admin.html` adresine gidin).
2. Yönetici e-posta adresiniz ve şifreniz ile oturum açın. Giriş yaptıktan sonra **Ana Sayfa & İletişim** sekmesinden e-posta veya şifrenizi istediğiniz zaman güncelleyebilirsiniz.

## 2. Ana Siteye (`index.html`) Değişiklikleri Uygulama

* **Aynı sunucu / tarayıcıda anında senkronizasyon:** `admin.html` üzerinde kaydettiğiniz fotoğraf, video, tur ve iletişim güncellemeleri tarayıcı hafızası (`localStorage`) aracılığıyla `index.html` sayfasına otomatik olarak aktarılır.
* **Tüm ziyaretçiler için kalıcı kaydetme (Sunucuya veya Klasöre):**
  * Chrome/Edge masaüstü tarayıcısında üstteki **Dosyaya Doğrudan Kaydet** butonuna tıklayıp klasördeki `site-verileri.js` dosyasını bir kez seçerek doğrudan diske yazabilirsiniz.
  * Mobil cihazlarda veya diğer tarayıcılarda **site-verileri.js İndir** butonuna basıp indirilen dosyayı klasördeki `site-verileri.js` ile değiştirmeniz yeterlidir.
