/**
 * ============================================================================
 * GÜVERCİNLİK CANER KAPTAN — KOLAY DÜZENLEME VERİ DOSYASI
 * ============================================================================
 * Bu dosyadaki metinleri, telefon numaralarını, Instagram hesabını, turları,
 * fotoğraf ve video listelerini ister buradan ister site altındaki "Yönetim
 * Paneli" üzerinden kolayca düzenleyebilirsiniz.
 */

window.SITE_VERILERI = {
  // --------------------------------------------------------------------------
  // 1. GENEL FİRMA, İLETİŞİM VE SOSYAL MEDYA BİLGİLERİ
  // --------------------------------------------------------------------------
  firma: {
    ad: "Caner Kaptan",
    altAd: "Güvercinlik Balık Avı & Tekne Turları",
    logoEtiketi: "Güvercinlik Bodrum / Muğla",
    logoGorsel: "assets/images/logo-caner-kaptan.jpg",
    telefonGosterim: "0532 733 57 21",
    telefonHref: "+905327335721",
    whatsappNumara: "905327335721",
    eposta: "canercosar@gmail.com",
    instagramKullanici: "canerkaptan06",
    instagramLink: "https://www.instagram.com/canerkaptan06/",
    adres: "Güvercinlik Bodrum / Muğla",
    calismaSaatleri: "Her Gün • 05:00 – 22:00",
    haritaLink: "https://www.google.com/maps/search/?api=1&query=G%C3%BCvercinlik+Bodrum+Mu%C4%9Fla",
    haritaEmbedUrl: "https://www.google.com/maps?q=Guvercinlik,Bodrum,Mugla&output=embed",
    youtubeLink: "https://www.instagram.com/canerkaptan06/"
  },

  // Yönetim Paneli giriş bilgileri (Panel içindeki Ayarlar alanından güncellenebilir)
  adminEmail: "canercosar@gmail.com",
  adminPassword: "123456",

  // --------------------------------------------------------------------------
  // 2. AÇILIŞ SAYFASI (ANA SAYFA) METİNLERİ
  // --------------------------------------------------------------------------
  hero: {
    rozet: "Güvercinlik Bodrum / Muğla Kalkışlı",
    baslik: "Güvercinlik'in Turkuaz Sularında Unutulmaz Balık & Tekne Turu",
    aciklama:
      "Salih Adası ve Güvercinlik Körfezi'nin en bereketli meralarında olta balıkçılığı, berrak koylarda yüzme molaları ve Caner Kaptan eşliğinde keyifli bir deniz günü sizi bekliyor.",
    gorsel: "assets/images/hero-guvercinlik.jpg",
    istatistikler: [
      { deger: "15+ Yıl", etiket: "Bölge ve Mera Tecrübesi" },
      { deger: "12+ Koy", etiket: "Güvercinlik & Salih Adası Rotası" },
      { deger: "Sonar & GPS", etiket: "Profesyonel Balık Bulucu" },
      { deger: "Özel & Grup", etiket: "Size Uygun Tur Seçenekleri" }
    ]
  },

  // --------------------------------------------------------------------------
  // 3. TURLARIMIZ (Açılır detay konteynerli tur kartları)
  // --------------------------------------------------------------------------
  turlar: [
    {
      id: "sabah-baligi",
      kategori: "Popüler Tur",
      rozetRengi: "ocean",
      baslik: "Sabah Suyu Balık Avı Turu",
      ozet:
        "Gün doğumuyla Güvercinlik Bodrum / Muğla kalkış noktamızdan hareket ederek balıkların en aktif olduğu sabah saatlerinde verimli taşlık meralara ulaşıyoruz.",
      sure: "6 – 7 Saat",
      saat: "05:30 – 12:30",
      kapasite: "En fazla 10 Kişi",
      fiyatNotu: "Kişi başı veya özel tekne seçeneği",
      gorsel: "assets/images/tour-sabah-avi.jpg",
      varsayilanAcik: true,
      detaylar: {
        rota: "Güvercinlik İskelesi → Salih Adası Kuzey Taşları → Derin Mercan Meraları → Körfez İçi Dönüş",
        hedefBaliklar: ["Çipura", "Mercan", "Karagöz", "Sargoz", "Levrek"],
        dahilOlanlar: [
          "Balık bulucu sonar ve GPS ile nokta mera tespiti",
          "İsteğe bağlı olta takımı ve taze yem (mamun, sülünez, karides)",
          "Sabah sıcak çay, kahve ve ikramlar",
          "Canlı balık saklama livarı ve soğutucu dolap"
        ],
        bilgiNotu:
          "İlk kez balığa çıkacak misafirlerimize kaptanımız olta kurulumu ve yem takma konusunda baştan sona destek olur."
      }
    },
    {
      id: "koy-ve-balik",
      kategori: "Aile & Arkadaş Grupları",
      rozetRengi: "turquoise",
      baslik: "Gün Boyu Koy Gezisi & Olta Keyfi",
      ozet:
        "Hem balık tutmak hem de Güvercinlik'in rüzgarsız turkuaz koylarında yüzmek ve teknede dinlenmek isteyenler için dengeli tam gün programı.",
      sure: "7 Saat",
      saat: "10:00 – 17:00",
      kapasite: "1 – 12 Kişi (Özel Tekne)",
      fiyatNotu: "Gruba özel tekne kiralama",
      gorsel: "assets/images/tour-koy-gezi.jpg",
      varsayilanAcik: false,
      detaylar: {
        rota: "Güvercinlik → Alman Koyu → İkiz Adalar → Salih Adası Sakin Koylar",
        hedefBaliklar: ["Çipura", "İzmarit", "Gopez", "Kolyoz", "Karagöz"],
        dahilOlanlar: [
          "3 farklı bakir koyda yüzme ve şnorkel molası",
          "Gölgelik güneşlenme alanı, WC, duş ve ses sistemi",
          "Amatör oltalar ve temel yem desteği",
          "İsteğe bağlı teknede öğle ızgara / balık pişirme imkanı"
        ],
        bilgiNotu:
          "Çocuklu aileler için güvenli güverte korkulukları, can yelekleri ve geniş gölgelik oturma alanı mevcuttur."
      }
    },
    {
      id: "gunbatimi-kalamar",
      kategori: "Akşam Programı",
      rozetRengi: "gold",
      baslik: "Gün Batımı & Kalamar / Gece Avı",
      ozet:
        "Ege'de güneşin batışını deniz üzerinden izleyip akşam suyu ve projektör ışığı eşliğinde kalamar ile gece balık avı deneyimi yaşayın.",
      sure: "5 Saat",
      saat: "17:30 – 22:30",
      kapasite: "En fazla 8 Kişi",
      fiyatNotu: "Mevsime göre planlanır",
      gorsel: "assets/images/tour-gunbatimi.jpg",
      varsayilanAcik: false,
      detaylar: {
        rota: "Güvercinlik Körfezi → Güllük Boğazı Hattı → Sakin Koylar",
        hedefBaliklar: ["Kalamar", "Sübye", "Karagöz", "Mırmır", "Fangri"],
        dahilOlanlar: [
          "Güverte LED projektör aydınlatma ve gece avı hazırlığı",
          "Kalamar zokası ve gece avına uygun takım rehberliği",
          "Gün batımı eşliğinde çay ve atıştırmalık ikramı",
          "Serin akşamlar için rüzgar korumalı branda alanı"
        ],
        bilgiNotu:
          "Özellikle sonbahar, kış ve ilkbahar aylarında akşam suyu kalamar avı oldukça verimli geçmektedir."
      }
    },
    {
      id: "ozel-organizasyon",
      kategori: "Kişiye Özel",
      rozetRengi: "navy",
      baslik: "Özel Grup & Kutlama Tekne Turu",
      ozet:
        "Doğum günü, arkadaş buluşması veya tamamen size özel saatlerde planlanan rota ile sadece grubunuza ayrılmış tekne kiralama hizmeti.",
      sure: "Esnek Süre",
      saat: "Sizin Belirlediğiniz Saat",
      kapasite: "2 – 12 Kişi",
      fiyatNotu: "Rotaya göre özel teklif",
      gorsel: "assets/images/gallery-deck.jpg",
      varsayilanAcik: false,
      detaylar: {
        rota: "Tamamen sizin tercihlerinize göre belirlenen Güvercinlik & Bodrum koyları",
        hedefBaliklar: ["İsteğe Bağlı Balık Avı", "Yüzme & Gezi", "Tut & Pişir"],
        dahilOlanlar: [
          "Size özel kaptan ve tekne kullanım hakkı",
          "Esnek kalkış – dönüş saatleri ve mola süreleri",
          "Mutfak, buzdolabı ve servis ekipmanı kullanımı",
          "Doğum günü / özel gün taleplerine uygun esnek planlama"
        ],
        bilgiNotu:
          "Özel isteklerinizi iletişim formundan veya 0532 733 57 21 numaralı WhatsApp hattımızdan paylaşabilirsiniz."
      }
    }
  ],

  // --------------------------------------------------------------------------
  // 4. MERAK EDİLENLER & TEKNİK BİLGİLENDİRME (Açılır Akordeonlar)
  // --------------------------------------------------------------------------
  bilgiAkordeonlari: [
    {
      baslik: "Tekne donanımı ve güvenlik imkanları nelerdir?",
      icerik:
        "Teknemiz balık bulucu sonar, GPS harita sistemi, canlı balık livarı, tüm yolcular için can yelekleri, ilk yardım çantası, temiz WC, tatlı su duşu, gölgelik tente, mutfak ve telefon şarj üniteleri ile donatılmıştır."
    },
    {
      baslik: "Kendi olta takımımı getirmem gerekir mi?",
      icerik:
        "Dilerseniz kendi özel takımlarınızı getirebilirsiniz; ancak takımı olmayan misafirlerimiz için teknede kullanıma hazır amatör ve orta seviye olta kamışları ile mevsime uygun yem temini sağlanmaktadır."
    },
    {
      baslik: "Güvercinlik bölgesinde hangi mevsimde hangi balıklar çıkar?",
      icerik:
        "Güvercinlik ve Salih Adası çevresi yıl boyunca verimlidir. İlkbahar ve yaz aylarında çipura, mercan, karagöz, kupes ve kolyoz; sonbahar ve kış aylarında ise iri çipura, fangri mercan, levrek ve akşam turlarında kalamar avlanabilmektedir."
    },
    {
      baslik: "Hava muhalefeti olursa turumuz nasıl planlanır?",
      icerik:
        "Güvenlik her zaman önceliğimizdir. Deniz ve rüzgar durumu tur için elverişli değilse size önceden haber vererek turunuzu uygun olan en yakın tarihe ücretsiz erteleriz."
    },
    {
      baslik: "Tur öncesi yanımızda neler getirmeliyiz?",
      icerik:
        "Gündüz turları için şapka, güneş gözlüğü, güneş kremi, havlu ve kaymayan rahat deniz ayakkabısı öneririz. Sabah erken veya akşam turları için deniz esintisine karşı ince bir rüzgarlık almanız konforunuzu artırır."
    }
  ],

  // --------------------------------------------------------------------------
  // 5. GALERİ (FOTOĞRAF & VİDEO)
  // --------------------------------------------------------------------------
  galeri: [
    {
      id: "g-1",
      tur: "video",
      kaynakTipi: "yerel",
      src: "assets/videos/guvercinlik-tur-tanitim.webm",
      kapak: "assets/images/hero-guvercinlik.jpg",
      sure: "00:07",
      baslik: "Güvercinlik Sabah Suyu Turu — Tanıtım Videosu",
      aciklama: "Güvercinlik koyundan açılış ve deniz manzarası. Daha fazla güncel av videosu için Instagram @canerkaptan06 hesabımızı da takip edebilirsiniz.",
      kategori: "Tekne & Rota"
    },
    {
      id: "g-2",
      tur: "foto",
      src: "assets/images/gallery-catch.jpg",
      baslik: "Taze Ege Çipurası ve Mercan Avımız",
      aciklama: "Salih Adası açıklarında sabah suyu avında oltamıza takılan taze çipura ve mercanlar.",
      kategori: "Avlarımız"
    },
    {
      id: "g-3",
      tur: "foto",
      src: "assets/images/tour-koy-gezi.jpg",
      baslik: "Alman Koyu'nda Kristal Berraklık",
      aciklama: "Olta molasında demir attığımız çam ağaçlarıyla çevrili turkuaz koylar.",
      kategori: "Koylar"
    },
    {
      id: "g-4",
      tur: "foto",
      src: "assets/images/tour-sabah-avi.jpg",
      baslik: "Gün Doğumunda Oltalar Suda",
      aciklama: "Sakin sabah denizinde güverte boyunca sıralanmış kamışlarla huzurlu av anı.",
      kategori: "Balık Avı"
    },
    {
      id: "g-5",
      tur: "foto",
      src: "assets/images/gallery-deck.jpg",
      baslik: "Tekne Güvertesinde Çay & Balık Keyfi",
      aciklama: "Gölgelik minderli oturma alanımızda taze demlenmiş çay ve günün avı eşliğinde mola.",
      kategori: "Tekne İçi"
    },
    {
      id: "g-6",
      tur: "foto",
      src: "assets/images/tour-gunbatimi.jpg",
      baslik: "Güvercinlik Körfezi'nde Gün Batımı",
      aciklama: "Akşam suyu ve kalamar turumuzda Ege ufuklarında altın saatler.",
      kategori: "Gün Batımı"
    }
  ]
};
