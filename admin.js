/**
 * ============================================================================
 * CANER KAPTAN CMS — SUPABASE DESTEKLİ YÖNETİM PANELİ (admin.html)
 * ============================================================================
 */
(function () {
  "use strict";

  const STORAGE_KEY = "guvercinlik_site_verileri_v1";
  const DEFAULT_DATA = structuredClone(window.SITE_VERILERI || {});
  const sbApi = window.SupabaseBaglanti;

  const root = document.getElementById("adminRoot");
  const qs = (sel, el = document) => el.querySelector(sel);
  const qsa = (sel, el = document) => Array.from(el.querySelectorAll(sel));

  let activeTab = "galeri";
  let currentUserEmail = "";
  let cachedData = loadLocalFallback();
  let cachedInquiries = [];
  let toastTimer = null;

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function deepMergeDefaults(defaults, saved) {
    if (!saved || typeof saved !== "object") return structuredClone(defaults);
    return {
      ...structuredClone(defaults),
      ...saved,
      firma: { ...(defaults.firma || {}), ...(saved.firma || {}) },
      hero: { ...(defaults.hero || {}), ...(saved.hero || {}) },
      turlar: Array.isArray(saved.turlar) ? saved.turlar : structuredClone(defaults.turlar || []),
      bilgiAkordeonlari: Array.isArray(saved.bilgiAkordeonlari)
        ? saved.bilgiAkordeonlari
        : structuredClone(defaults.bilgiAkordeonlari || []),
      galeri: Array.isArray(saved.galeri) ? saved.galeri : structuredClone(defaults.galeri || [])
    };
  }

  function loadLocalFallback() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return deepMergeDefaults(DEFAULT_DATA, JSON.parse(raw));
    } catch {}
    return structuredClone(DEFAULT_DATA);
  }

  function getData() {
    return structuredClone(cachedData);
  }

  async function refreshFromCloud() {
    if (!sbApi) return;
    const remote = await sbApi.fetchSiteConfig();
    if (remote) {
      cachedData = deepMergeDefaults(DEFAULT_DATA, remote);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedData));
      } catch {}
    }
    await fetchInquiries();
  }

  async function fetchInquiries() {
    const sb = sbApi?.getClient();
    if (!sb) return;
    try {
      const { data, error } = await sb
        .from("tur_talepleri")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (!error && Array.isArray(data)) {
        cachedInquiries = data;
      }
    } catch {}
  }

  async function commitData(nextData, successMsg = "Veritabanına kaydedildi ✓") {
    const merged = deepMergeDefaults(DEFAULT_DATA, nextData);
    cachedData = merged;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {}

    if (sbApi) {
      const res = await sbApi.saveSiteConfig(merged);
      if (!res.ok) {
        showToast("Bulut kaydı başarısız: " + (res.error || "Yetki hatası"), true);
        return false;
      }
    }
    showToast(successMsg);
    updateKpiStrip();
    return true;
  }

  function compressImageToBlob(file, maxWidth = 1400, quality = 0.84) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Dosya okunamadı."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Görsel okunamadı."));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob(
            (blob) => {
              if (blob) resolve(blob);
              else reject(new Error("Görsel sıkıştırılamadı."));
            },
            "image/jpeg",
            quality
          );
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function uploadImageToSupabase(file, folder, maxWidth = 1400) {
    if (!sbApi) throw new Error("Supabase bağlantısı yok.");
    showToast("Fotoğraf buluta yükleniyor...");
    const blob = await compressImageToBlob(file, maxWidth, 0.84);
    return sbApi.uploadMediaBlob(blob, folder, "jpg", "image/jpeg");
  }

  async function uploadVideoToSupabase(file) {
    if (!sbApi) throw new Error("Supabase bağlantısı yok.");
    if (file.size > 48 * 1024 * 1024) {
      throw new Error("Video dosyası 48 MB'dan küçük olmalıdır (büyük videolar için YouTube/Instagram linki ekleyin).");
    }
    showToast("Video buluta yükleniyor, lütfen bekleyin...");
    const ext = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "");
    return sbApi.uploadMediaBlob(file, "videolar", ext || "mp4", file.type || "video/mp4");
  }

  function downloadJsonBackup() {
    const json = JSON.stringify(getData(), null, 2);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "guvercinlik-yedek.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("JSON yedek dosyası indirildi ✓");
  }

  function showToast(message, isError = false) {
    const toast = qs("#adminToast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.toggle("is-error", isError);
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 3800);
  }

  // --------------------------------------------------------------------------
  // 1. SUPABASE AUTH GİRİŞ EKRANI (ŞİFRE İPUCU YOK)
  // --------------------------------------------------------------------------
  function renderLoginScreen() {
    root.innerHTML = `
      <div class="login-backdrop">
        <div class="login-card">
          <div class="login-brand">
            <div class="login-emblem" aria-hidden="true">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2 20c2 0 3-1 4-1s2 1 4 1 3-1 4-1 2 1 4 1 3-1 4-1" />
                <path d="M4 17l1.5-5h13L20 17" />
                <path d="M12 3v9" />
                <path d="M12 4l6 6h-6" />
              </svg>
            </div>
            <span class="login-pill">Güvercinlik • Tekne &amp; Balık CMS</span>
            <h1>Yönetici Girişi</h1>
            <p>Site içeriklerini ve medyaları yönetmek için oturum açın.</p>
          </div>

          <form class="login-form" id="adminLoginForm" novalidate>
            <div class="admin-field">
              <label for="loginEmail">Yönetici E-posta Adresi</label>
              <input
                id="loginEmail"
                type="email"
                autocomplete="username"
                class="admin-input"
                placeholder="E-posta adresinizi yazın"
                required
              />
            </div>

            <div class="admin-field">
              <label for="loginPassword">Şifre</label>
              <div class="password-wrap">
                <input
                  id="loginPassword"
                  type="password"
                  autocomplete="current-password"
                  class="admin-input"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  class="password-eye"
                  id="togglePwVis"
                  aria-label="Şifreyi Göster veya Gizle"
                >
                  👁
                </button>
              </div>
            </div>

            <div class="login-error" id="loginError" role="alert"></div>

            <button type="submit" class="login-submit" id="loginSubmitBtn">
              Yönetim Paneline Giriş Yap →
            </button>
          </form>

          <div class="login-back-link">
            <a href="index.html">← Ana Ziyaretçi Sitesine Dön</a>
          </div>
        </div>
      </div>
    `;

    const pwInput = qs("#loginPassword");
    qs("#togglePwVis")?.addEventListener("click", () => {
      if (!pwInput) return;
      pwInput.type = pwInput.type === "password" ? "text" : "password";
    });

    qs("#adminLoginForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sb = sbApi?.getClient();
      const err = qs("#loginError");
      const btn = qs("#loginSubmitBtn");
      const emailVal = (qs("#loginEmail")?.value || "").trim();
      const pwVal = (qs("#loginPassword")?.value || "").trim();

      if (!sb) {
        if (err) {
          err.textContent = "Veritabanı bağlantısı kurulamadı. Lütfen internet bağlantınızı kontrol edin.";
          err.classList.add("is-visible");
        }
        return;
      }

      if (btn) {
        btn.disabled = true;
        btn.textContent = "Doğrulanıyor...";
      }

      const { data, error } = await sb.auth.signInWithPassword({
        email: emailVal,
        password: pwVal
      });

      if (btn) {
        btn.disabled = false;
        btn.textContent = "Yönetim Paneline Giriş Yap →";
      }

      if (error || !data?.user || data.user.app_metadata?.role !== "admin") {
        if (data?.user && data.user.app_metadata?.role !== "admin") {
          await sb.auth.signOut();
        }
        if (err) {
          err.textContent = "E-posta adresi veya şifre hatalı. Lütfen kontrol edip tekrar deneyin.";
          err.classList.add("is-visible");
        }
        return;
      }

      currentUserEmail = data.user.email || emailVal;
      await refreshFromCloud();
      renderDashboardShell();
    });
  }

  // --------------------------------------------------------------------------
  // 2. DASHBOARD KABUĞU
  // --------------------------------------------------------------------------
  function renderNavButtonsHtml() {
    const newCount = cachedInquiries.filter((i) => i.durum === "yeni").length;
    const items = [
      { id: "galeri", icon: "📸", label: "Galeri & Video" },
      { id: "turlar", icon: "⚓", label: "Turlarımız" },
      { id: "talepler", icon: "📩", label: newCount ? `Talepler (${newCount})` : "Gelen Talepler" },
      { id: "genel", icon: "🏠", label: "Logo, Ana Sayfa & İletişim" },
      { id: "sss", icon: "❓", label: "SSS & Yedekleme" }
    ];
    return items
      .map(
        (it) => `
      <button type="button" class="cms-tab-btn ${activeTab === it.id ? "is-active" : ""}" data-cms-tab="${it.id}">
        <span class="cms-tab-icon">${it.icon}</span>
        <span>${it.label}</span>
      </button>
    `
      )
      .join("");
  }

  function updateKpiStrip() {
    const kpiEl = qs("#cmsKpiStrip");
    if (!kpiEl) return;
    const data = getData();
    const photoCount = data.galeri.filter((g) => g.tur === "foto").length;
    const videoCount = data.galeri.filter((g) => g.tur === "video").length;
    const igHandle = "@" + (data.firma.instagramKullanici || "canerkaptan06").replace(/^@/, "");
    const newInq = cachedInquiries.filter((i) => i.durum === "yeni").length;

    kpiEl.innerHTML = `
      <div class="kpi-card tone-blue">
        <div class="kpi-icon">📸</div>
        <div class="kpi-meta">
          <strong>${data.galeri.length} Medya</strong>
          <small>${photoCount} Fotoğraf • ${videoCount} Video</small>
        </div>
      </div>

      <div class="kpi-card tone-teal">
        <div class="kpi-icon">⚓</div>
        <div class="kpi-meta">
          <strong>${data.turlar.length} Tur Programı</strong>
          <small>${escapeHtml(data.firma.adres)}</small>
        </div>
      </div>

      <a href="${escapeHtml(data.firma.instagramLink)}" target="_blank" rel="noopener noreferrer" class="kpi-card tone-ig">
        <div class="kpi-icon">▶</div>
        <div class="kpi-meta">
          <strong>${escapeHtml(igHandle)}</strong>
          <small>Instagram Video Vitrin ↗</small>
        </div>
      </a>

      <div class="kpi-card tone-amber">
        <div class="kpi-icon">☁️</div>
        <div class="kpi-meta">
          <strong>Supabase Bağlı ✓</strong>
          <small>${newInq} yeni talep • ${escapeHtml(currentUserEmail)}</small>
        </div>
      </div>
    `;
  }

  function renderDashboardShell() {
    const data = getData();
    root.innerHTML = `
      <div class="cms-shell">
        <aside class="cms-sidebar" aria-label="Yönetim Menüsü">
          <div class="cms-brand">
            <div class="cms-brand-badge" aria-hidden="true" style="overflow:hidden;padding:2px;background:#fff;">
              <img src="${escapeHtml(data.firma.logoGorsel || "assets/images/logo-caner-kaptan.jpg")}" alt="Logo" style="width:100%;height:100%;object-fit:cover;border-radius:10px;" />
            </div>
            <div class="cms-brand-text">
              <strong>Caner Kaptan CMS</strong>
              <small>Bulut Yönetim Paneli</small>
            </div>
          </div>

          <div class="cms-nav">
            <span class="cms-nav-label">İçerik &amp; Veritabanı</span>
            <div id="sidebarTabs">${renderNavButtonsHtml()}</div>
          </div>

          <div class="cms-sidebar-footer">
            <div class="cms-user-chip">
              <span class="cms-avatar">CK</span>
              <div>
                <strong>${escapeHtml(data.firma.ad)}</strong>
                <small>${escapeHtml(currentUserEmail)}</small>
              </div>
            </div>
            <button type="button" class="admin-btn admin-btn-ghost-dark" id="cmsLogoutBtn">
              🚪 Güvenli Çıkış Yap
            </button>
          </div>
        </aside>

        <div class="cms-main">
          <div class="cms-mobile-tabs" id="mobileTabs">${renderNavButtonsHtml()}</div>

          <header class="cms-topbar">
            <div class="cms-topbar-left">
              <h2 id="cmsPageHeading">Galeri &amp; Video Yönetimi</h2>
              <small>Değişiklikler doğrudan Supabase veritabanına kaydedilir ve canlı sitede anında yayınlanır</small>
            </div>
            <div class="cms-topbar-actions">
              <a href="index.html" target="_blank" rel="noopener noreferrer" class="admin-btn admin-btn-violet">
                🌐 Ana Siteyi Gör ↗
              </a>
              <button type="button" class="admin-btn admin-btn-success" id="adminBackupJsonBtn">
                ⬇ Yedek İndir (JSON)
              </button>
              <button type="button" class="admin-btn admin-btn-danger" id="mobileLogoutBtn" style="display:none;">
                Çıkış
              </button>
            </div>
          </header>

          <main class="cms-content">
            <section class="kpi-grid" id="cmsKpiStrip"></section>
            <div id="adminWorkspace"></div>
          </main>
        </div>
      </div>

      <div class="admin-toast" id="adminToast" role="status" aria-live="polite"></div>
    `;

    const mobileLogout = qs("#mobileLogoutBtn");
    if (mobileLogout && window.innerWidth <= 960) {
      mobileLogout.style.display = "inline-flex";
    }

    qs("#adminBackupJsonBtn")?.addEventListener("click", downloadJsonBackup);

    const doLogout = async () => {
      await sbApi?.getClient()?.auth.signOut();
      renderLoginScreen();
    };
    qs("#cmsLogoutBtn")?.addEventListener("click", doLogout);
    qs("#mobileLogoutBtn")?.addEventListener("click", doLogout);

    qsa("[data-cms-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.getAttribute("data-cms-tab") || "galeri";
        qsa("[data-cms-tab]").forEach((b) =>
          b.classList.toggle("is-active", b.getAttribute("data-cms-tab") === activeTab)
        );
        renderActiveSection();
      });
    });

    updateKpiStrip();
    renderActiveSection();
  }

  function renderActiveSection() {
    const heading = qs("#cmsPageHeading");
    const titles = {
      galeri: "Galeri & Video Yönetimi",
      turlar: "Tur Programları Yönetimi",
      talepler: "Gelen Tur & İletişim Talepleri",
      genel: "Logo, Ana Sayfa & İletişim Ayarları",
      sss: "Sıkça Sorulan Sorular & Yedekleme"
    };
    if (heading) heading.textContent = titles[activeTab] || titles.galeri;

    if (activeTab === "galeri") renderGaleriTab();
    else if (activeTab === "turlar") renderTurlarTab();
    else if (activeTab === "talepler") renderTaleplerTab();
    else if (activeTab === "genel") renderGenelTab();
    else renderSssTab();
  }

  // --------------------------------------------------------------------------
  // SEKME 1: GALERİ (BULUT FOTOĞRAF & VİDEO YÜKLEME)
  // --------------------------------------------------------------------------
  function renderGaleriTab() {
    const data = getData();
    const wrap = qs("#adminWorkspace");

    wrap.innerHTML = `
      <div class="admin-list">
        <div class="admin-notice">
          <strong>Bulut Medya Yükleme:</strong> Telefondan veya bilgisayardan seçtiğiniz tüm fotoğraf ve videolar doğrudan Supabase Storage alanına yüklenir ve canlı sitede herkes tarafından anında görüntülenir.
        </div>

        <div class="admin-card">
          <div class="admin-card-head">
            <h3>➕ Yeni Fotoğraf veya Video Ekle</h3>
          </div>
          <form id="newMediaForm" class="admin-grid">
            <div class="admin-field">
              <label for="newMediaType">Medya Türü</label>
              <select id="newMediaType" class="admin-select">
                <option value="foto">Fotoğraf</option>
                <option value="video-yerel">Video Yükle / Dosya (.mp4 / .webm)</option>
                <option value="video-youtube">YouTube Videosu</option>
                <option value="video-instagram">Instagram Videosu (@canerkaptan06)</option>
              </select>
            </div>
            <div class="admin-field">
              <label for="newMediaCat">Kategori Etiketi</label>
              <input id="newMediaCat" type="text" class="admin-input" value="Avlarımız" placeholder="Örn: Avlarımız, Koylar, Tekne" />
            </div>
            <div class="admin-field full">
              <label for="newMediaTitle">Başlık *</label>
              <input id="newMediaTitle" type="text" class="admin-input" placeholder="Örn: Sabah Suyu Çipura Avı" required />
            </div>
            <div class="admin-field full">
              <label for="newMediaSrc">Görsel / Video Linki</label>
              <input id="newMediaSrc" type="text" class="admin-input" placeholder="Dosya seçin veya link yazın" />
            </div>
            <div class="admin-field" id="newMediaFileWrap">
              <label>Cihazdan Fotoğraf Yükle</label>
              <label class="admin-file-label">
                <span>📷 Telefondan / PC'den Fotoğraf Seç</span>
                <input type="file" id="newMediaFile" accept="image/*" />
              </label>
            </div>
            <div class="admin-field" id="newVideoFileWrap" style="display:none;">
              <label>Veya Cihazdan Video Yükle (Max 48 MB)</label>
              <label class="admin-file-label">
                <span>🎬 Video Dosyası Seç (.mp4 / .webm)</span>
                <input type="file" id="newVideoFile" accept="video/mp4,video/webm,video/quicktime" />
              </label>
            </div>
            <div class="admin-field" id="newMediaCoverWrap" style="display:none;">
              <label for="newMediaCover">Video Kapak Görseli</label>
              <input id="newMediaCover" type="text" class="admin-input" value="assets/images/hero-guvercinlik.jpg" />
            </div>
            <div class="admin-field">
              <label for="newMediaDur">Video Süresi (İsteğe Bağlı)</label>
              <input id="newMediaDur" type="text" class="admin-input" placeholder="Örn: 00:35" />
            </div>
            <div class="admin-field full">
              <label for="newMediaDesc">Kısa Açıklama</label>
              <input id="newMediaDesc" type="text" class="admin-input" placeholder="Fotoğraf veya video altında görünecek kısa bilgi" />
            </div>
            <div class="admin-field full" style="flex-direction:row;justify-content:flex-end;">
              <button type="submit" class="admin-btn admin-btn-primary">Galeriye Ekle ve Yayınla</button>
            </div>
          </form>
        </div>

        <div class="admin-card">
          <div class="admin-card-head">
            <h3>🖼️ Mevcut Galeri Öğeleri (${data.galeri.length})</h3>
          </div>
          <div class="admin-list" id="adminGalleryList">
            ${data.galeri
              .map((item, idx) => {
                const isVid = item.tur === "video";
                const previewSrc = isVid ? item.kapak || "assets/images/hero-guvercinlik.jpg" : item.src;
                return `
                <div class="admin-media-item" data-gal-idx="${idx}">
                  <div class="admin-thumb-wrap">
                    <div class="admin-thumb-box">
                      <img class="admin-thumb" src="${escapeHtml(previewSrc)}" alt="${escapeHtml(item.baslik)}" />
                      <span class="media-type-pill ${isVid ? "is-video" : ""}">${isVid ? "VİDEO" : "FOTOĞRAF"}</span>
                    </div>
                    <label class="admin-file-label">
                      <span>📷 ${isVid ? "Kapak Fotoğrafı Seç" : "Fotoğrafı Değiştir"}</span>
                      <input type="file" accept="image/*" data-gal-upload="${idx}" />
                    </label>
                  </div>
                  <div class="admin-grid">
                    <div class="admin-field">
                      <label>Başlık</label>
                      <input type="text" class="admin-input" data-gal-field="baslik" value="${escapeHtml(item.baslik)}" />
                    </div>
                    <div class="admin-field">
                      <label>Kategori</label>
                      <input type="text" class="admin-input" data-gal-field="kategori" value="${escapeHtml(item.kategori)}" />
                    </div>
                    <div class="admin-field full">
                      <label>${isVid ? "Video Kaynağı" : "Fotoğraf Linki"}</label>
                      <input type="text" class="admin-input" data-gal-field="src" value="${escapeHtml(item.src)}" />
                    </div>
                    <div class="admin-field full">
                      <label>Açıklama</label>
                      <input type="text" class="admin-input" data-gal-field="aciklama" value="${escapeHtml(item.aciklama || "")}" />
                    </div>
                    <div class="admin-field full">
                      <div class="admin-item-actions">
                        <button type="button" class="admin-btn admin-btn-primary" data-gal-save="${idx}">Kaydet</button>
                        <button type="button" class="admin-btn" data-gal-move="-1" data-idx="${idx}" ${idx === 0 ? "disabled" : ""}>↑ Yukarı</button>
                        <button type="button" class="admin-btn" data-gal-move="1" data-idx="${idx}" ${idx === data.galeri.length - 1 ? "disabled" : ""}>↓ Aşağı</button>
                        <button type="button" class="admin-btn admin-btn-danger" data-gal-del="${idx}">Sil</button>
                      </div>
                    </div>
                  </div>
                </div>
              `;
              })
              .join("")}
          </div>
        </div>
      </div>
    `;

    const typeSelect = qs("#newMediaType");
    const coverWrap = qs("#newMediaCoverWrap");
    const videoFileWrap = qs("#newVideoFileWrap");
    const photoFileWrap = qs("#newMediaFileWrap");
    const srcInput = qs("#newMediaSrc");

    typeSelect?.addEventListener("change", () => {
      const val = typeSelect.value;
      const isVid = val.startsWith("video");
      if (coverWrap) coverWrap.style.display = isVid ? "flex" : "none";
      if (videoFileWrap) videoFileWrap.style.display = val === "video-yerel" ? "flex" : "none";
      if (photoFileWrap) photoFileWrap.style.display = val === "foto" ? "flex" : "none";

      if (val === "video-instagram" && srcInput) {
        srcInput.placeholder = "https://www.instagram.com/reel/...";
      } else if (val === "video-youtube" && srcInput) {
        srcInput.placeholder = "https://www.youtube.com/watch?v=...";
      } else if (val === "video-yerel" && srcInput) {
        srcInput.placeholder = "Video dosyası seçin veya .mp4 linki girin";
      } else if (srcInput) {
        srcInput.placeholder = "Fotoğraf seçin veya görsel linki yazın";
      }
    });

    qs("#newMediaFile")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const publicUrl = await uploadImageToSupabase(file, "galeri", 1400);
        if (srcInput) srcInput.value = publicUrl;
        showToast("Fotoğraf buluta yüklendi! 'Galeriye Ekle' butonuna basın.");
      } catch (err) {
        showToast(err.message || "Fotoğraf yüklenemedi.", true);
      }
    });

    qs("#newVideoFile")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const publicUrl = await uploadVideoToSupabase(file);
        if (srcInput) srcInput.value = publicUrl;
        showToast("Video buluta yüklendi! 'Galeriye Ekle' butonuna basın.");
      } catch (err) {
        showToast(err.message || "Video yüklenemedi.", true);
      }
    });

    qs("#newMediaForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const current = getData();
      const rawType = typeSelect?.value || "foto";
      const title = qs("#newMediaTitle")?.value.trim() || "Yeni Medya";
      const cat = qs("#newMediaCat")?.value.trim() || "Galeri";
      const desc = qs("#newMediaDesc")?.value.trim() || "";
      const dur = qs("#newMediaDur")?.value.trim() || "";
      const cover = qs("#newMediaCover")?.value.trim() || "assets/images/hero-guvercinlik.jpg";
      const src = srcInput?.value.trim() || "";

      if (!src) {
        showToast("Lütfen önce bir dosya yükleyin veya geçerli bir link girin.", true);
        return;
      }

      const newItem =
        rawType === "foto"
          ? { id: "g-" + Date.now(), tur: "foto", src, baslik: title, aciklama: desc, kategori: cat }
          : {
              id: "g-" + Date.now(),
              tur: "video",
              kaynakTipi: rawType === "video-youtube" ? "youtube" : rawType === "video-instagram" ? "instagram" : "yerel",
              src,
              kapak: cover,
              sure: dur,
              baslik: title,
              aciklama: desc,
              kategori: cat
            };

      current.galeri.unshift(newItem);
      const ok = await commitData(current, "Yeni medya yayınlandı ✓");
      if (ok) renderGaleriTab();
    });

    qsa("[data-gal-upload]", wrap).forEach((input) => {
      input.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        const idx = Number(input.getAttribute("data-gal-upload"));
        if (!file) return;
        try {
          const publicUrl = await uploadImageToSupabase(file, "galeri", 1400);
          const current = getData();
          if (!current.galeri[idx]) return;
          if (current.galeri[idx].tur === "video") {
            current.galeri[idx].kapak = publicUrl;
          } else {
            current.galeri[idx].src = publicUrl;
          }
          await commitData(current, "Yeni fotoğraf buluta yüklendi ve yayınlandı ✓");
          renderGaleriTab();
        } catch (err) {
          showToast(err.message || "Yükleme hatası.", true);
        }
      });
    });

    qsa("[data-gal-save]", wrap).forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-gal-save"));
        const card = btn.closest(".admin-media-item");
        if (!card) return;
        const current = getData();
        const item = current.galeri[idx];
        if (!item) return;

        item.baslik = qs('[data-gal-field="baslik"]', card)?.value.trim() || item.baslik;
        item.kategori = qs('[data-gal-field="kategori"]', card)?.value.trim() || item.kategori;
        item.src = qs('[data-gal-field="src"]', card)?.value.trim() || item.src;
        item.aciklama = qs('[data-gal-field="aciklama"]', card)?.value.trim() || "";
        await commitData(current, "Galeri öğesi güncellendi ✓");
      });
    });

    qsa("[data-gal-move]", wrap).forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-idx"));
        const dir = Number(btn.getAttribute("data-gal-move"));
        const target = idx + dir;
        const current = getData();
        if (target < 0 || target >= current.galeri.length) return;
        [current.galeri[idx], current.galeri[target]] = [current.galeri[target], current.galeri[idx]];
        await commitData(current, "Sıralama güncellendi ✓");
        renderGaleriTab();
      });
    });

    qsa("[data-gal-del]", wrap).forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-gal-del"));
        const current = getData();
        current.galeri.splice(idx, 1);
        await commitData(current, "Galeri öğesi silindi ✓");
        renderGaleriTab();
      });
    });
  }

  // --------------------------------------------------------------------------
  // SEKME 2: TURLARIMIZ
  // --------------------------------------------------------------------------
  function renderTurlarTab() {
    const data = getData();
    const wrap = qs("#adminWorkspace");

    wrap.innerHTML = `
      <div class="admin-list">
        <div class="admin-card">
          <div class="admin-card-head" style="margin-bottom:0;padding-bottom:0;border-bottom:none;">
            <div>
              <h3>⚓ Turlarımız (${data.turlar.length})</h3>
              <small style="color:var(--ink-soft);">Tur fotoğraflarını, saatlerini, rotalarını ve detaylarını düzenleyebilirsiniz.</small>
            </div>
            <button type="button" class="admin-btn admin-btn-primary" id="addNewTourBtn">+ Yeni Tur Ekle</button>
          </div>
        </div>

        ${data.turlar
          .map(
            (tur, idx) => `
          <div class="admin-card">
            <div class="admin-media-item" style="border:none;padding:0;background:transparent;" data-tour-card-idx="${idx}">
              <div class="admin-thumb-wrap">
                <div class="admin-thumb-box">
                  <img class="admin-thumb" src="${escapeHtml(tur.gorsel)}" alt="${escapeHtml(tur.baslik)}" />
                  <span class="media-type-pill">${escapeHtml(tur.kategori)}</span>
                </div>
                <label class="admin-file-label">
                  <span>📷 Tur Fotoğrafı Seç</span>
                  <input type="file" accept="image/*" data-tour-upload="${idx}" />
                </label>
              </div>
              <div class="admin-grid">
                <div class="admin-field">
                  <label>Tur Başlığı</label>
                  <input type="text" class="admin-input" data-t-field="baslik" value="${escapeHtml(tur.baslik)}" />
                </div>
                <div class="admin-field">
                  <label>Üst Etiket</label>
                  <input type="text" class="admin-input" data-t-field="kategori" value="${escapeHtml(tur.kategori)}" />
                </div>
                <div class="admin-field">
                  <label>Süre</label>
                  <input type="text" class="admin-input" data-t-field="sure" value="${escapeHtml(tur.sure)}" />
                </div>
                <div class="admin-field">
                  <label>Saat</label>
                  <input type="text" class="admin-input" data-t-field="saat" value="${escapeHtml(tur.saat)}" />
                </div>
                <div class="admin-field">
                  <label>Kapasite</label>
                  <input type="text" class="admin-input" data-t-field="kapasite" value="${escapeHtml(tur.kapasite)}" />
                </div>
                <div class="admin-field">
                  <label>Görsel Linki</label>
                  <input type="text" class="admin-input" data-t-field="gorsel" value="${escapeHtml(tur.gorsel)}" />
                </div>
                <div class="admin-field full">
                  <label>Kısa Özet</label>
                  <textarea class="admin-textarea" data-t-field="ozet">${escapeHtml(tur.ozet)}</textarea>
                </div>
                <div class="admin-field full">
                  <label>Rota &amp; Duraklar</label>
                  <input type="text" class="admin-input" data-t-field="rota" value="${escapeHtml(tur.detaylar?.rota || "")}" />
                </div>
                <div class="admin-field full">
                  <label>Hedef Balıklar (Virgülle ayırın)</label>
                  <input type="text" class="admin-input" data-t-field="baliklar" value="${escapeHtml((tur.detaylar?.hedefBaliklar || []).join(", "))}" />
                </div>
                <div class="admin-field full">
                  <label>Tura Dahil İmkanlar (Her satıra bir madde)</label>
                  <textarea class="admin-textarea" data-t-field="dahil">${escapeHtml((tur.detaylar?.dahilOlanlar || []).join("\n"))}</textarea>
                </div>
                <div class="admin-field full">
                  <label>Kaptan Notu</label>
                  <input type="text" class="admin-input" data-t-field="not" value="${escapeHtml(tur.detaylar?.bilgiNotu || "")}" />
                </div>
                <div class="admin-field full">
                  <div class="admin-item-actions">
                    <button type="button" class="admin-btn admin-btn-primary" data-tour-save="${idx}">Turu Kaydet</button>
                    <button type="button" class="admin-btn admin-btn-danger" data-tour-del="${idx}">Turu Sil</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    `;

    qs("#addNewTourBtn")?.addEventListener("click", async () => {
      const current = getData();
      current.turlar.push({
        id: "tur-" + Date.now(),
        kategori: "Yeni Tur",
        rozetRengi: "ocean",
        baslik: "Yeni Güvercinlik Tekne Turu",
        ozet: "Tur özet açıklamasını buradan düzenleyebilirsiniz.",
        sure: "6 Saat",
        saat: "08:00 – 14:00",
        kapasite: "1 – 10 Kişi",
        gorsel: "assets/images/tour-koy-gezi.jpg",
        varsayilanAcik: false,
        detaylar: {
          rota: "Güvercinlik İskelesi → Salih Adası → Sakin Koylar",
          hedefBaliklar: ["Çipura", "Mercan", "Karagöz"],
          dahilOlanlar: ["Olta takımı ve yem desteği", "Çay & ikramlar"],
          bilgiNotu: "Detaylı bilgi için 0532 733 57 21 numarasından ulaşabilirsiniz."
        }
      });
      await commitData(current, "Yeni tur eklendi ✓");
      renderTurlarTab();
    });

    qsa("[data-tour-upload]", wrap).forEach((input) => {
      input.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        const idx = Number(input.getAttribute("data-tour-upload"));
        if (!file) return;
        try {
          const publicUrl = await uploadImageToSupabase(file, "turlar", 1400);
          const current = getData();
          if (current.turlar[idx]) {
            current.turlar[idx].gorsel = publicUrl;
            await commitData(current, "Tur fotoğrafı güncellendi ✓");
            renderTurlarTab();
          }
        } catch (err) {
          showToast(err.message || "Fotoğraf yüklenemedi.", true);
        }
      });
    });

    qsa("[data-tour-save]", wrap).forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-tour-save"));
        const card = btn.closest("[data-tour-card-idx]");
        if (!card) return;
        const current = getData();
        const tur = current.turlar[idx];
        if (!tur) return;

        tur.baslik = qs('[data-t-field="baslik"]', card)?.value.trim() || tur.baslik;
        tur.kategori = qs('[data-t-field="kategori"]', card)?.value.trim() || tur.kategori;
        tur.sure = qs('[data-t-field="sure"]', card)?.value.trim() || tur.sure;
        tur.saat = qs('[data-t-field="saat"]', card)?.value.trim() || tur.saat;
        tur.kapasite = qs('[data-t-field="kapasite"]', card)?.value.trim() || tur.kapasite;
        tur.gorsel = qs('[data-t-field="gorsel"]', card)?.value.trim() || tur.gorsel;
        tur.ozet = qs('[data-t-field="ozet"]', card)?.value.trim() || tur.ozet;

        tur.detaylar = tur.detaylar || {};
        tur.detaylar.rota = qs('[data-t-field="rota"]', card)?.value.trim() || "";
        tur.detaylar.hedefBaliklar = (qs('[data-t-field="baliklar"]', card)?.value || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        tur.detaylar.dahilOlanlar = (qs('[data-t-field="dahil"]', card)?.value || "")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        tur.detaylar.bilgiNotu = qs('[data-t-field="not"]', card)?.value.trim() || "";

        await commitData(current, "Tur bilgileri kaydedildi ✓");
      });
    });

    qsa("[data-tour-del]", wrap).forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-tour-del"));
        const current = getData();
        current.turlar.splice(idx, 1);
        await commitData(current, "Tur silindi ✓");
        renderTurlarTab();
      });
    });
  }

  // --------------------------------------------------------------------------
  // SEKME 3: GELEN TALEPLER (TUR & İLETİŞİM FORMU KAYITLARI)
  // --------------------------------------------------------------------------
  async function renderTaleplerTab() {
    await fetchInquiries();
    const wrap = qs("#adminWorkspace");
    const waBase = getData().firma.whatsappNumara || "905327335721";

    wrap.innerHTML = `
      <div class="admin-list">
        <div class="admin-card">
          <div class="admin-card-head" style="margin-bottom:0;padding-bottom:0;border-bottom:none;">
            <div>
              <h3>📩 Gelen Tur &amp; Bilgi Talepleri (${cachedInquiries.length})</h3>
              <small style="color:var(--ink-soft);">Ziyaretçilerin iletişim formundan gönderdiği tüm kayıtlar burada listelenir.</small>
            </div>
            <button type="button" class="admin-btn admin-btn-primary" id="refreshInqBtn">↻ Yenile</button>
          </div>
        </div>

        ${
          cachedInquiries.length === 0
            ? `<div class="admin-card"><p style="margin:0;color:var(--ink-soft);">Henüz form üzerinden gönderilmiş talep bulunmuyor.</p></div>`
            : cachedInquiries
                .map((inq) => {
                  const dateLabel = new Date(inq.created_at).toLocaleString("tr-TR");
                  const isDone = inq.durum !== "yeni";
                  const replyWa = `https://wa.me/${waBase}?text=${encodeURIComponent(
                    `Merhaba ${inq.ad_soyad}, ${inq.tur_adi || "Güvercinlik tekne turu"} talebiniz için dönüş yapıyorum.`
                  )}`;
                  return `
                  <div class="inquiry-card" data-inq-id="${escapeHtml(inq.id)}">
                    <div class="inquiry-top">
                      <div>
                        <strong style="font-size:1.05rem;">${escapeHtml(inq.ad_soyad)}</strong>
                        <small style="display:block;color:var(--ink-soft);">${escapeHtml(dateLabel)}</small>
                      </div>
                      <span class="inquiry-status ${isDone ? "is-done" : ""}">
                        ${isDone ? "İncelendi ✓" : "Yeni Talep"}
                      </span>
                    </div>
                    <div class="inquiry-meta">
                      <span class="inquiry-chip">📞 ${escapeHtml(inq.telefon)}</span>
                      <span class="inquiry-chip">⚓ ${escapeHtml(inq.tur_adi || "-")}</span>
                      <span class="inquiry-chip">📅 ${escapeHtml(inq.tarih || "Belirtilmedi")}</span>
                      <span class="inquiry-chip">👥 ${escapeHtml(inq.kisi_sayisi || 1)} Kişi</span>
                      <span class="inquiry-chip">🎣 ${escapeHtml(inq.olta_yem || "-")}</span>
                    </div>
                    ${
                      inq.mesaj
                        ? `<p style="margin:0;font-size:0.92rem;color:var(--ink);">${escapeHtml(inq.mesaj)}</p>`
                        : ""
                    }
                    <div class="admin-item-actions" style="margin-top:0.2rem;">
                      <a href="tel:${escapeHtml(inq.telefon)}" class="admin-btn admin-btn-primary">📞 Ara</a>
                      <a href="${escapeHtml(replyWa)}" target="_blank" rel="noopener noreferrer" class="admin-btn admin-btn-success">💬 WhatsApp</a>
                      ${
                        !isDone
                          ? `<button type="button" class="admin-btn" data-inq-done="${escapeHtml(inq.id)}">✓ İncelendi</button>`
                          : ""
                      }
                      <button type="button" class="admin-btn admin-btn-danger" data-inq-del="${escapeHtml(inq.id)}">Sil</button>
                    </div>
                  </div>
                `;
                })
                .join("")
        }
      </div>
    `;

    qs("#refreshInqBtn")?.addEventListener("click", renderTaleplerTab);

    qsa("[data-inq-done]", wrap).forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-inq-done");
        const sb = sbApi?.getClient();
        if (!sb || !id) return;
        await sb.from("tur_talepleri").update({ durum: "incelendi" }).eq("id", id);
        showToast("Talep incelendi olarak işaretlendi ✓");
        await renderTaleplerTab();
        updateKpiStrip();
      });
    });

    qsa("[data-inq-del]", wrap).forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-inq-del");
        const sb = sbApi?.getClient();
        if (!sb || !id) return;
        await sb.from("tur_talepleri").delete().eq("id", id);
        showToast("Talep silindi ✓");
        await renderTaleplerTab();
        updateKpiStrip();
      });
    });
  }

  // --------------------------------------------------------------------------
  // SEKME 4: LOGO, ANA SAYFA, İLETİŞİM & ŞİFRE GÜNCELLEME
  // --------------------------------------------------------------------------
  function renderGenelTab() {
    const data = getData();
    const { firma, hero } = data;
    const wrap = qs("#adminWorkspace");

    wrap.innerHTML = `
      <form id="generalSettingsForm" class="admin-list">
        <div class="admin-card">
          <div class="admin-card-head">
            <h3>🎨 Site Logosu</h3>
          </div>
          <div class="admin-media-item" style="border:none;padding:0;background:transparent;">
            <div class="admin-thumb-wrap">
              <div class="admin-thumb-box" style="border-radius:50%;width:130px;height:130px;margin:0 auto;">
                <img class="admin-thumb" id="logoAdminThumb" src="${escapeHtml(firma.logoGorsel || "assets/images/logo-caner-kaptan.jpg")}" alt="Site logosu" style="width:100%;height:100%;aspect-ratio:1/1;border-radius:50%;" />
              </div>
              <label class="admin-file-label">
                <span>📷 Cihazdan Logo Seç</span>
                <input type="file" accept="image/*" id="logoFileUpload" />
              </label>
            </div>
            <div class="admin-grid">
              <div class="admin-field full">
                <label>Logo Görseli Linki</label>
                <input type="text" class="admin-input" id="fLogoImg" value="${escapeHtml(firma.logoGorsel || "assets/images/logo-caner-kaptan.jpg")}" />
              </div>
            </div>
          </div>
        </div>

        <div class="admin-card">
          <div class="admin-card-head">
            <h3>🏠 Açılış Sayfası (Ana Sayfa &amp; Kapak Görseli)</h3>
          </div>
          <div class="admin-media-item" style="border:none;padding:0;background:transparent;">
            <div class="admin-thumb-wrap">
              <div class="admin-thumb-box">
                <img class="admin-thumb" id="heroAdminThumb" src="${escapeHtml(hero.gorsel)}" alt="Ana sayfa kapak" />
                <span class="media-type-pill">KAPAK</span>
              </div>
              <label class="admin-file-label">
                <span>📷 Kapak Fotoğrafı Değiştir</span>
                <input type="file" accept="image/*" id="heroFileUpload" />
              </label>
            </div>
            <div class="admin-grid">
              <div class="admin-field full">
                <label>Kapak Görseli Linki</label>
                <input type="text" class="admin-input" id="fHeroImg" value="${escapeHtml(hero.gorsel)}" />
              </div>
              <div class="admin-field full">
                <label>Üst Rozet Metni</label>
                <input type="text" class="admin-input" id="fHeroBadge" value="${escapeHtml(hero.rozet)}" />
              </div>
              <div class="admin-field full">
                <label>Ana Başlık</label>
                <input type="text" class="admin-input" id="fHeroTitle" value="${escapeHtml(hero.baslik)}" />
              </div>
              <div class="admin-field full">
                <label>Açıklama</label>
                <textarea class="admin-textarea" id="fHeroDesc">${escapeHtml(hero.aciklama)}</textarea>
              </div>
            </div>
          </div>
        </div>

        <div class="admin-card">
          <div class="admin-card-head">
            <h3>📞 İletişim, Konum &amp; Instagram Bilgileri</h3>
          </div>
          <div class="admin-grid">
            <div class="admin-field">
              <label>İşletme / Kaptan Adı</label>
              <input type="text" class="admin-input" id="fAd" value="${escapeHtml(firma.ad)}" />
            </div>
            <div class="admin-field">
              <label>Alt Başlık</label>
              <input type="text" class="admin-input" id="fAltAd" value="${escapeHtml(firma.altAd)}" />
            </div>
            <div class="admin-field">
              <label>Telefon Numarası</label>
              <input type="text" class="admin-input" id="fTel" value="${escapeHtml(firma.telefonGosterim)}" />
            </div>
            <div class="admin-field">
              <label>WhatsApp Numarası (Ülke koduyla, boşluksuz)</label>
              <input type="text" class="admin-input" id="fWa" value="${escapeHtml(firma.whatsappNumara)}" />
            </div>
            <div class="admin-field">
              <label>Site İletişim E-Postası</label>
              <input type="email" class="admin-input" id="fEmail" value="${escapeHtml(firma.eposta)}" />
            </div>
            <div class="admin-field">
              <label>Instagram Kullanıcı Adı</label>
              <input type="text" class="admin-input" id="fIgUser" value="${escapeHtml(firma.instagramKullanici || "canerkaptan06")}" />
            </div>
            <div class="admin-field full">
              <label>Instagram Profil Linki</label>
              <input type="text" class="admin-input" id="fIgLink" value="${escapeHtml(firma.instagramLink || "https://www.instagram.com/canerkaptan06/")}" />
            </div>
            <div class="admin-field">
              <label>Kalkış Noktası</label>
              <input type="text" class="admin-input" id="fAdres" value="${escapeHtml(firma.adres)}" />
            </div>
            <div class="admin-field">
              <label>Çalışma Saatleri</label>
              <input type="text" class="admin-input" id="fSaatler" value="${escapeHtml(firma.calismaSaatleri)}" />
            </div>
          </div>
        </div>

        <div class="admin-card">
          <div class="admin-card-head">
            <h3>🔐 Yönetici Şifresini Güncelle</h3>
          </div>
          <div class="admin-grid">
            <div class="admin-field full">
              <label>Aktif Yönetici Hesabı</label>
              <input type="email" class="admin-input" value="${escapeHtml(currentUserEmail)}" disabled />
            </div>
            <div class="admin-field">
              <label for="fNewPassword">Yeni Güçlü Şifre (Değiştirmek istemiyorsanız boş bırakın)</label>
              <div class="password-wrap">
                <input type="password" class="admin-input" id="fNewPassword" placeholder="En az 8 karakter, harf + rakam + sembol" />
                <button type="button" class="password-eye" id="toggleNewPw" aria-label="Şifreyi Göster veya Gizle">👁</button>
              </div>
              <small id="pwStrengthText" style="color:var(--ink-soft);font-size:0.78rem;"></small>
            </div>
            <div class="admin-field">
              <label for="fNewPasswordConfirm">Yeni Şifre (Tekrar)</label>
              <div class="password-wrap">
                <input type="password" class="admin-input" id="fNewPasswordConfirm" placeholder="Yeni şifreyi tekrar yazın" />
                <button type="button" class="password-eye" id="toggleNewPwConfirm" aria-label="Şifre Tekrarını Göster veya Gizle">👁</button>
              </div>
            </div>
            <div class="admin-field full" style="flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.6rem;">
              <button type="button" class="admin-btn" id="genStrongPwBtn">🎲 Rastgele Güçlü Şifre Öner</button>
              <button type="submit" class="admin-btn admin-btn-primary" style="padding:0.74rem 1.5rem;">
                Tüm Değişiklikleri Kaydet
              </button>
            </div>
          </div>
        </div>
      </form>
    `;

    qs("#logoFileUpload")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const publicUrl = await uploadImageToSupabase(file, "logo", 512);
        const current = getData();
        current.firma.logoGorsel = publicUrl;
        await commitData(current, "Site logosu buluta yüklendi ve yayınlandı ✓");
        const imgInput = qs("#fLogoImg");
        const thumb = qs("#logoAdminThumb");
        if (imgInput) imgInput.value = publicUrl;
        if (thumb) thumb.src = publicUrl;
      } catch (err) {
        showToast(err.message || "Logo yüklenemedi.", true);
      }
    });

    qs("#heroFileUpload")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const publicUrl = await uploadImageToSupabase(file, "hero", 1600);
        const current = getData();
        current.hero.gorsel = publicUrl;
        await commitData(current, "Kapak fotoğrafı buluta yüklendi ve yayınlandı ✓");
        const imgInput = qs("#fHeroImg");
        const thumb = qs("#heroAdminThumb");
        if (imgInput) imgInput.value = publicUrl;
        if (thumb) thumb.src = publicUrl;
      } catch (err) {
        showToast(err.message || "Kapak fotoğrafı yüklenemedi.", true);
      }
    });

    const newPwEl = qs("#fNewPassword");
    const newPwConfirmEl = qs("#fNewPasswordConfirm");
    const strengthEl = qs("#pwStrengthText");

    function evalPasswordStrength(pw) {
      if (!pw) return { ok: true, text: "", color: "var(--ink-soft)" };
      let score = 0;
      if (pw.length >= 8) score++;
      if (pw.length >= 12) score++;
      if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
      if (/\d/.test(pw)) score++;
      if (/[^A-Za-z0-9]/.test(pw)) score++;
      if (pw.length < 8 || score < 3) {
        return {
          ok: false,
          text: "Zayıf — en az 8 karakter, büyük/küçük harf ve rakam/sembol kullanın.",
          color: "#b91c1c"
        };
      }
      if (score >= 4) {
        return { ok: true, text: "Güçlü şifre ✓", color: "#15803d" };
      }
      return { ok: true, text: "Orta düzey şifre (sembol eklerseniz daha güvenli olur).", color: "#b45309" };
    }

    newPwEl?.addEventListener("input", () => {
      const res = evalPasswordStrength(newPwEl.value);
      if (strengthEl) {
        strengthEl.textContent = res.text;
        strengthEl.style.color = res.color;
      }
    });

    qs("#toggleNewPw")?.addEventListener("click", () => {
      if (newPwEl) newPwEl.type = newPwEl.type === "password" ? "text" : "password";
    });
    qs("#toggleNewPwConfirm")?.addEventListener("click", () => {
      if (newPwConfirmEl) newPwConfirmEl.type = newPwConfirmEl.type === "password" ? "text" : "password";
    });

    qs("#genStrongPwBtn")?.addEventListener("click", () => {
      const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
      const lower = "abcdefghijkmnopqrstuvwxyz";
      const digits = "23456789";
      const symbols = "!@#$%*_-";
      const all = upper + lower + digits + symbols;
      const buf = new Uint32Array(14);
      crypto.getRandomValues(buf);
      const chars = [
        upper[buf[0] % upper.length],
        lower[buf[1] % lower.length],
        digits[buf[2] % digits.length],
        symbols[buf[3] % symbols.length]
      ];
      for (let i = 4; i < 14; i++) {
        chars.push(all[buf[i] % all.length]);
      }
      for (let i = chars.length - 1; i > 0; i--) {
        const j = buf[i] % (i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
      }
      const generated = chars.join("");
      if (newPwEl) {
        newPwEl.value = generated;
        newPwEl.type = "text";
        newPwEl.dispatchEvent(new Event("input"));
      }
      if (newPwConfirmEl) {
        newPwConfirmEl.value = generated;
        newPwConfirmEl.type = "text";
      }
      showToast("Güçlü şifre oluşturuldu — lütfen not edip 'Tüm Değişiklikleri Kaydet'e basın.");
    });

    qs("#generalSettingsForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const current = getData();
      const telDisplay = qs("#fTel")?.value.trim() || current.firma.telefonGosterim;
      const digitsOnly = telDisplay.replace(/\D/g, "");
      const autoHref = digitsOnly.startsWith("90")
        ? `+${digitsOnly}`
        : digitsOnly.startsWith("0")
        ? `+9${digitsOnly}`
        : `+90${digitsOnly}`;

      current.hero.gorsel = qs("#fHeroImg")?.value.trim() || current.hero.gorsel;
      current.hero.rozet = qs("#fHeroBadge")?.value.trim() || current.hero.rozet;
      current.hero.baslik = qs("#fHeroTitle")?.value.trim() || current.hero.baslik;
      current.hero.aciklama = qs("#fHeroDesc")?.value.trim() || current.hero.aciklama;

      current.firma.ad = qs("#fAd")?.value.trim() || current.firma.ad;
      current.firma.logoGorsel = qs("#fLogoImg")?.value.trim() || current.firma.logoGorsel;
      current.firma.altAd = qs("#fAltAd")?.value.trim() || current.firma.altAd;
      current.firma.telefonGosterim = telDisplay;
      current.firma.telefonHref = autoHref;
      current.firma.whatsappNumara = (qs("#fWa")?.value.trim() || current.firma.whatsappNumara).replace(/\D/g, "");
      current.firma.eposta = qs("#fEmail")?.value.trim() || current.firma.eposta;
      current.firma.instagramKullanici = (qs("#fIgUser")?.value.trim() || "canerkaptan06").replace(/^@/, "");
      current.firma.instagramLink = qs("#fIgLink")?.value.trim() || `https://www.instagram.com/${current.firma.instagramKullanici}/`;
      current.firma.adres = qs("#fAdres")?.value.trim() || current.firma.adres;
      current.firma.logoEtiketi = current.firma.adres;
      current.firma.calismaSaatleri = qs("#fSaatler")?.value.trim() || current.firma.calismaSaatleri;

      const newPw = qs("#fNewPassword")?.value.trim();
      const newPwConfirm = qs("#fNewPasswordConfirm")?.value.trim();
      if (newPw) {
        const check = evalPasswordStrength(newPw);
        if (!check.ok) {
          showToast("Lütfen daha güçlü bir şifre girin (en az 8 karakter, büyük/küçük harf ve rakam).", true);
          return;
        }
        if (newPw !== newPwConfirm) {
          showToast("Girdiğiniz iki şifre birbiriyle eşleşmiyor.", true);
          return;
        }
        const sb = sbApi?.getClient();
        const { error: pwErr } = await sb.auth.updateUser({ password: newPw });
        if (pwErr) {
          showToast("Şifre güncellenemedi: " + pwErr.message, true);
          return;
        }
      }

      await commitData(current, newPw ? "Bilgiler ve yeni şifre kaydedildi ✓" : "Genel bilgiler kaydedildi ✓");
      const pwEl = qs("#fNewPassword");
      const pwConfEl = qs("#fNewPasswordConfirm");
      if (pwEl) pwEl.value = "";
      if (pwConfEl) pwConfEl.value = "";
      if (strengthEl) strengthEl.textContent = "";
    });
  }

  // --------------------------------------------------------------------------
  // SEKME 5: SSS & YEDEKLEME
  // --------------------------------------------------------------------------
  function renderSssTab() {
    const data = getData();
    const wrap = qs("#adminWorkspace");

    wrap.innerHTML = `
      <div class="admin-list">
        <div class="admin-card">
          <div class="admin-card-head">
            <h3>💾 Veritabanı Yedekleme</h3>
          </div>
          <p style="margin:0 0 1rem;font-size:0.9rem;color:var(--ink-soft);">
            Verileriniz doğrudan Supabase bulut veritabanında saklanır. Dilerseniz buradan JSON yedeği alabilir veya yedeği geri yükleyebilirsiniz.
          </p>
          <div class="admin-item-actions" style="margin-top:0;">
            <button type="button" class="admin-btn admin-btn-success" id="tabExportJsonBtn">📄 JSON Yedek İndir</button>
            <label class="admin-file-label" style="padding:0.56rem 1.05rem;">
              <span>📂 JSON Yedek Yükle</span>
              <input type="file" accept=".json,application/json" id="tabImportJsonInput" />
            </label>
            <button type="button" class="admin-btn admin-btn-danger" id="tabResetBtn">↺ Başlangıç Verilerine Sıfırla</button>
          </div>
        </div>

        <div class="admin-card">
          <div class="admin-card-head">
            <h3>❓ Sıkça Sorulan Sorular (${data.bilgiAkordeonlari.length})</h3>
            <button type="button" class="admin-btn admin-btn-primary" id="addFaqBtn">+ Yeni Soru Ekle</button>
          </div>
          <div class="admin-list">
            ${data.bilgiAkordeonlari
              .map(
                (f, idx) => `
              <div class="admin-card" style="padding:1rem;background:#fbfdff;" data-faq-edit-idx="${idx}">
                <div class="admin-field" style="margin-bottom:0.65rem;">
                  <label>Soru</label>
                  <input type="text" class="admin-input" data-faq-q value="${escapeHtml(f.baslik)}" />
                </div>
                <div class="admin-field">
                  <label>Cevap</label>
                  <textarea class="admin-textarea" data-faq-a>${escapeHtml(f.icerik)}</textarea>
                </div>
                <div class="admin-item-actions">
                  <button type="button" class="admin-btn admin-btn-primary" data-faq-save="${idx}">Kaydet</button>
                  <button type="button" class="admin-btn admin-btn-danger" data-faq-del="${idx}">Sil</button>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      </div>
    `;

    qs("#tabExportJsonBtn")?.addEventListener("click", downloadJsonBackup);

    qs("#tabImportJsonInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          await commitData(parsed, "Yedek veritabanına yüklendi ✓");
          renderSssTab();
        } catch {
          showToast("Geçersiz JSON yedek dosyası.", true);
        }
      };
      reader.readAsText(file);
    });

    qs("#tabResetBtn")?.addEventListener("click", async () => {
      await commitData(DEFAULT_DATA, "Başlangıç verileri veritabanına geri yüklendi ✓");
      renderSssTab();
    });

    qs("#addFaqBtn")?.addEventListener("click", async () => {
      const current = getData();
      current.bilgiAkordeonlari.push({
        baslik: "Yeni Bilgilendirme Başlığı",
        icerik: "Buraya ziyaretçileriniz için bilgilendirme metni yazabilirsiniz."
      });
      await commitData(current, "Yeni soru eklendi ✓");
      renderSssTab();
    });

    qsa("[data-faq-save]", wrap).forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-faq-save"));
        const box = btn.closest("[data-faq-edit-idx]");
        if (!box) return;
        const current = getData();
        if (!current.bilgiAkordeonlari[idx]) return;
        current.bilgiAkordeonlari[idx].baslik = qs("[data-faq-q]", box)?.value.trim() || "";
        current.bilgiAkordeonlari[idx].icerik = qs("[data-faq-a]", box)?.value.trim() || "";
        await commitData(current, "Soru & cevap kaydedildi ✓");
      });
    });

    qsa("[data-faq-del]", wrap).forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-faq-del"));
        const current = getData();
        current.bilgiAkordeonlari.splice(idx, 1);
        await commitData(current, "Soru silindi ✓");
        renderSssTab();
      });
    });
  }

  // Başlangıç oturum kontrolü
  (async function init() {
    const sb = sbApi?.getClient();
    if (sb) {
      try {
        const { data } = await sb.auth.getSession();
        const user = data?.session?.user;
        if (user && user.app_metadata?.role === "admin") {
          currentUserEmail = user.email || "";
          await refreshFromCloud();
          renderDashboardShell();
          return;
        }
      } catch {}
    }
    renderLoginScreen();
  })();
})();
