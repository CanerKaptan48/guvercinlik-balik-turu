/**
 * ============================================================================
 * CANER KAPTAN CMS — BAĞIMSIZ YÖNETİM PANELİ (admin.html)
 * ============================================================================
 */
(function () {
  "use strict";

  const STORAGE_KEY = "guvercinlik_site_verileri_v1";
  const SESSION_AUTH_KEY = "guvercinlik_cms_auth_v2";
  const DEFAULT_DATA = structuredClone(window.SITE_VERILERI || {});

  const root = document.getElementById("adminRoot");
  const qs = (sel, el = document) => el.querySelector(sel);
  const qsa = (sel, el = document) => Array.from(el.querySelectorAll(sel));

  let fileHandle = null;
  let activeTab = "galeri";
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

  function getData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return deepMergeDefaults(DEFAULT_DATA, JSON.parse(raw));
    } catch {}
    return structuredClone(DEFAULT_DATA);
  }

  function buildSiteVerileriJsContent(dataObj) {
    return `/**\n * Güvercinlik Caner Kaptan — Yönetim Panelinden Kaydedilmiş Site Verileri\n */\nwindow.SITE_VERILERI = ${JSON.stringify(
      dataObj,
      null,
      2
    )};\n`;
  }

  async function writeDirectToDisk(dataObj) {
    if (!fileHandle) return false;
    try {
      const writable = await fileHandle.createWritable();
      await writable.write(buildSiteVerileriJsContent(dataObj));
      await writable.close();
      return true;
    } catch {
      fileHandle = null;
      return false;
    }
  }

  async function commitData(nextData, successMsg = "Değişiklikler ana siteye kaydedildi ✓") {
    const merged = deepMergeDefaults(DEFAULT_DATA, nextData);
    let storageOk = true;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {
      storageOk = false;
    }

    const diskOk = await writeDirectToDisk(merged);

    if (diskOk && storageOk) {
      showToast(`${successMsg} (site-verileri.js dosyasına da yazıldı ✓)`);
    } else if (storageOk) {
      showToast(successMsg);
    } else if (diskOk) {
      showToast("site-verileri.js dosyasına doğrudan yazıldı ✓");
    } else {
      showToast(
        "Tarayıcı depolama alanı doldu! Büyük fotoğrafları azaltın veya 'site-verileri.js İndir' kullanın.",
        true
      );
    }
    updateKpiStrip();
  }

  function resetAllData() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    writeDirectToDisk(DEFAULT_DATA);
    showToast("Tüm içerik başlangıç haline sıfırlandı ✓");
  }

  function compressImageFile(file, maxWidth = 1200, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Dosya okunamadı."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Görsel yüklenemedi."));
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
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function downloadTextFile(filename, text, mime = "application/javascript;charset=utf-8") {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportSiteVerileriJs() {
    downloadTextFile("site-verileri.js", buildSiteVerileriJsContent(getData()));
    showToast("site-verileri.js dosyası indirildi ✓");
  }

  function isAuthenticated() {
    try {
      return sessionStorage.getItem(SESSION_AUTH_KEY) === "1";
    } catch {
      return false;
    }
  }

  function setAuthenticated(val) {
    try {
      if (val) sessionStorage.setItem(SESSION_AUTH_KEY, "1");
      else sessionStorage.removeItem(SESSION_AUTH_KEY);
    } catch {}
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
  // 1. YÖNETİCİ GİRİŞ EKRANI (E-POSTA + ŞİFRE, ŞİFRE İPUCU YOK)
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

            <button type="submit" class="login-submit">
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

    qs("#adminLoginForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = getData();
      const emailVal = (qs("#loginEmail")?.value || "").trim().toLowerCase();
      const pwVal = (qs("#loginPassword")?.value || "").trim();

      const expectedEmail = String(data.adminEmail || data.firma?.eposta || "canercosar@gmail.com")
        .trim()
        .toLowerCase();
      const expectedPw = String(data.adminPassword || "123456");

      if (emailVal === expectedEmail && pwVal === expectedPw) {
        setAuthenticated(true);
        renderDashboardShell();
      } else {
        const err = qs("#loginError");
        if (err) {
          err.textContent = "E-posta adresi veya şifre hatalı. Lütfen kontrol edip tekrar deneyin.";
          err.classList.add("is-visible");
        }
      }
    });
  }

  // --------------------------------------------------------------------------
  // 2. ANA DASHBOARD KABUĞU
  // --------------------------------------------------------------------------
  function renderNavButtonsHtml() {
    const items = [
      { id: "galeri", icon: "📸", label: "Galeri & Video" },
      { id: "turlar", icon: "⚓", label: "Turlarımız" },
      { id: "genel", icon: "🏠", label: "Ana Sayfa & İletişim" },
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
    const syncText = fileHandle ? "Dosyaya Bağlı ✓" : "Senkron Aktif ✓";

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
        <div class="kpi-icon">⚡</div>
        <div class="kpi-meta">
          <strong>${syncText}</strong>
          <small>${escapeHtml(data.adminEmail || data.firma.eposta)}</small>
        </div>
      </div>
    `;
  }

  function renderDashboardShell() {
    const data = getData();
    const adminMail = data.adminEmail || data.firma?.eposta || "canercosar@gmail.com";
    const supportsDirect = typeof window.showOpenFilePicker === "function";

    root.innerHTML = `
      <div class="cms-shell">
        <aside class="cms-sidebar" aria-label="Yönetim Menüsü">
          <div class="cms-brand">
            <div class="cms-brand-badge" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2 20c2 0 3-1 4-1s2 1 4 1 3-1 4-1 2 1 4 1 3-1 4-1" />
                <path d="M4 17l1.5-5h13L20 17" />
                <path d="M12 3v9" />
                <path d="M12 4l6 6h-6" />
              </svg>
            </div>
            <div class="cms-brand-text">
              <strong>Caner Kaptan CMS</strong>
              <small>Güvercinlik Yönetim</small>
            </div>
          </div>

          <div class="cms-nav">
            <span class="cms-nav-label">İçerik Yönetimi</span>
            <div id="sidebarTabs">${renderNavButtonsHtml()}</div>
          </div>

          <div class="cms-sidebar-footer">
            <div class="cms-user-chip">
              <span class="cms-avatar">CK</span>
              <div>
                <strong>${escapeHtml(data.firma.ad)}</strong>
                <small>${escapeHtml(adminMail)}</small>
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
              <small>Yaptığınız tüm değişiklikler ana siteyle senkronize edilir</small>
            </div>
            <div class="cms-topbar-actions">
              <a href="index.html" target="_blank" rel="noopener noreferrer" class="admin-btn admin-btn-violet">
                🌐 Ana Siteyi Gör ↗
              </a>
              ${
                supportsDirect
                  ? `<button type="button" class="admin-btn admin-btn-primary" id="adminDirectWriteBtn">💾 Dosyaya Kaydet</button>`
                  : ""
              }
              <button type="button" class="admin-btn admin-btn-success" id="adminExportJsBtn">
                ⬇ site-verileri.js İndir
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

    qs("#adminExportJsBtn")?.addEventListener("click", exportSiteVerileriJs);
    qs("#adminDirectWriteBtn")?.addEventListener("click", connectAndWriteDirectFile);

    const doLogout = () => {
      setAuthenticated(false);
      renderLoginScreen();
    };
    qs("#cmsLogoutBtn")?.addEventListener("click", doLogout);
    qs("#mobileLogoutBtn")?.addEventListener("click", doLogout);

    function bindTabClicks() {
      qsa("[data-cms-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.getAttribute("data-cms-tab") || "galeri";
          qsa("[data-cms-tab]").forEach((b) =>
            b.classList.toggle("is-active", b.getAttribute("data-cms-tab") === activeTab)
          );
          renderActiveSection();
        });
      });
    }

    bindTabClicks();
    updateKpiStrip();
    renderActiveSection();
  }

  function renderActiveSection() {
    const heading = qs("#cmsPageHeading");
    const titles = {
      galeri: "Galeri & Video Yönetimi",
      turlar: "Tur Programları Yönetimi",
      genel: "Ana Sayfa, İletişim & Hesap Ayarları",
      sss: "Sıkça Sorulan Sorular & Yedekleme"
    };
    if (heading) heading.textContent = titles[activeTab] || titles.galeri;

    if (activeTab === "galeri") renderGaleriTab();
    else if (activeTab === "turlar") renderTurlarTab();
    else if (activeTab === "genel") renderGenelTab();
    else renderSssTab();
  }

  // --------------------------------------------------------------------------
  // SEKME 1: GALERİ
  // --------------------------------------------------------------------------
  function renderGaleriTab() {
    const data = getData();
    const wrap = qs("#adminWorkspace");

    wrap.innerHTML = `
      <div class="admin-list">
        <div class="admin-notice">
          <strong>Fotoğraf &amp; Video Yönetimi:</strong> Telefonunuzdan veya bilgisayarınızdan yeni fotoğraf seçerek mevcut kareleri değiştirebilir, üst kısımdan yeni fotoğraf, MP4/WebM, YouTube veya <strong>@canerkaptan06</strong> Instagram videosu ekleyebilirsiniz.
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
                <option value="video-yerel">Video Dosyası (.mp4 / .webm yolu)</option>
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
              <label for="newMediaSrc">Görsel / Video Linki veya Dosya Yolu</label>
              <input id="newMediaSrc" type="text" class="admin-input" placeholder="Fotoğraf seçin ya da link/dosya yolu yazın" />
            </div>
            <div class="admin-field">
              <label>Cihazdan Fotoğraf Yükle</label>
              <label class="admin-file-label">
                <span>📷 Telefondan / PC'den Fotoğraf Seç</span>
                <input type="file" id="newMediaFile" accept="image/*" />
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
              <button type="submit" class="admin-btn admin-btn-primary">Galeriye Ekle</button>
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
                      <label>${isVid ? "Video Kaynağı (Dosya yolu / YouTube / Instagram linki)" : "Fotoğraf Yolu / Verisi"}</label>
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
    const srcInput = qs("#newMediaSrc");
    typeSelect?.addEventListener("change", () => {
      const val = typeSelect.value;
      const isVid = val.startsWith("video");
      if (coverWrap) coverWrap.style.display = isVid ? "flex" : "none";
      if (val === "video-instagram" && srcInput) {
        srcInput.placeholder = "https://www.instagram.com/reel/... veya /canerkaptan06/";
      } else if (val === "video-youtube" && srcInput) {
        srcInput.placeholder = "https://www.youtube.com/watch?v=...";
      } else if (val === "video-yerel" && srcInput) {
        srcInput.placeholder = "assets/videos/yeni-video.mp4";
      } else if (srcInput) {
        srcInput.placeholder = "Fotoğraf seçin ya da assets/images/... yazın";
      }
    });

    let pendingCompressedSrc = "";
    qs("#newMediaFile")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        pendingCompressedSrc = await compressImageFile(file);
        if (srcInput) srcInput.value = "(Cihazdan seçilen fotoğraf hazır)";
        showToast("Fotoğraf yüklendi, 'Galeriye Ekle' butonuna basın.");
      } catch (err) {
        showToast(err.message, true);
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
      const src = pendingCompressedSrc || (srcInput?.value.trim() || "");

      if (!src || src === "(Cihazdan seçilen fotoğraf hazır)") {
        showToast("Lütfen bir fotoğraf seçin veya geçerli bir link girin.", true);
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
      await commitData(current, "Yeni medya galeriye eklendi ✓");
      renderGaleriTab();
    });

    qsa("[data-gal-upload]", wrap).forEach((input) => {
      input.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        const idx = Number(input.getAttribute("data-gal-upload"));
        if (!file) return;
        try {
          const dataUrl = await compressImageFile(file);
          const current = getData();
          if (!current.galeri[idx]) return;
          if (current.galeri[idx].tur === "video") {
            current.galeri[idx].kapak = dataUrl;
          } else {
            current.galeri[idx].src = dataUrl;
          }
          await commitData(current, "Fotoğraf güncellendi ✓");
          renderGaleriTab();
        } catch (err) {
          showToast(err.message, true);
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
                  <label>Görsel Yolu</label>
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
          const dataUrl = await compressImageFile(file);
          const current = getData();
          if (current.turlar[idx]) {
            current.turlar[idx].gorsel = dataUrl;
            await commitData(current, "Tur fotoğrafı güncellendi ✓");
            renderTurlarTab();
          }
        } catch (err) {
          showToast(err.message, true);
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
  // SEKME 3: ANA SAYFA, İLETİŞİM & YÖNETİCİ HESAP AYARLARI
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
                <label>Logo Görseli Yolu / Linki</label>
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
                <label>Kapak Görseli Yolu</label>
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
            <h3>🔐 Yönetici Hesap Bilgileri</h3>
          </div>
          <div class="admin-grid">
            <div class="admin-field">
              <label>Yönetici Giriş E-Postası</label>
              <input type="email" class="admin-input" id="fAdminEmail" value="${escapeHtml(data.adminEmail || firma.eposta)}" />
            </div>
            <div class="admin-field">
              <label>Yönetici Giriş Şifresi</label>
              <input type="password" class="admin-input" id="fAdminPassword" value="${escapeHtml(data.adminPassword || "")}" placeholder="Yeni şifre belirleyin" />
            </div>
          </div>
          <div style="margin-top:1.15rem;display:flex;justify-content:flex-end;">
            <button type="submit" class="admin-btn admin-btn-primary" style="padding:0.74rem 1.5rem;">
              Tüm Değişiklikleri Kaydet
            </button>
          </div>
        </div>
      </form>
    `;

    qs("#logoFileUpload")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await compressImageFile(file, 512, 0.88);
        const current = getData();
        current.firma.logoGorsel = dataUrl;
        await commitData(current, "Site logosu güncellendi ✓");
        const imgInput = qs("#fLogoImg");
        const thumb = qs("#logoAdminThumb");
        if (imgInput) imgInput.value = dataUrl;
        if (thumb) thumb.src = dataUrl;
      } catch (err) {
        showToast(err.message, true);
      }
    });

    qs("#heroFileUpload")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await compressImageFile(file, 1600, 0.84);
        const current = getData();
        current.hero.gorsel = dataUrl;
        await commitData(current, "Ana sayfa kapak fotoğrafı güncellendi ✓");
        const imgInput = qs("#fHeroImg");
        const thumb = qs("#heroAdminThumb");
        if (imgInput) imgInput.value = dataUrl;
        if (thumb) thumb.src = dataUrl;
      } catch (err) {
        showToast(err.message, true);
      }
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

      current.adminEmail = qs("#fAdminEmail")?.value.trim() || current.adminEmail;
      const newPw = qs("#fAdminPassword")?.value.trim();
      if (newPw) current.adminPassword = newPw;

      await commitData(current, "Genel bilgiler ve yönetici ayarları kaydedildi ✓");
    });
  }

  // --------------------------------------------------------------------------
  // SEKME 4: SSS & YEDEKLEME
  // --------------------------------------------------------------------------
  function renderSssTab() {
    const data = getData();
    const wrap = qs("#adminWorkspace");

    wrap.innerHTML = `
      <div class="admin-list">
        <div class="admin-card">
          <div class="admin-card-head">
            <h3>💾 Yayınlama, Doğrudan Dosyaya Yazma &amp; Yedekleme</h3>
          </div>
          <p style="margin:0 0 1rem;font-size:0.9rem;color:var(--ink-soft);">
            Bilgisayarınızda çalışıyorsanız <strong>"Dosyaya Kaydet"</strong> ile klasördeki <code>site-verileri.js</code> dosyasını bir kez seçip tüm değişiklikleri doğrudan diske yazabilirsiniz.
            Telefon veya farklı cihazdan kullanıyorsanız <strong>"site-verileri.js İndir"</strong> ile yeni dosyayı indirip mevcut dosyanın üzerine kaydedebilirsiniz.
          </p>
          <div class="admin-item-actions" style="margin-top:0;">
            ${
              typeof window.showOpenFilePicker === "function"
                ? `<button type="button" class="admin-btn admin-btn-primary" id="tabDirectWriteBtn">💾 site-verileri.js Dosyasına Bağlan &amp; Kaydet</button>`
                : ""
            }
            <button type="button" class="admin-btn admin-btn-success" id="tabExportJsBtn">⬇ site-verileri.js İndir</button>
            <button type="button" class="admin-btn" id="tabExportJsonBtn">📄 JSON Yedek İndir</button>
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

    qs("#tabDirectWriteBtn")?.addEventListener("click", connectAndWriteDirectFile);
    qs("#tabExportJsBtn")?.addEventListener("click", exportSiteVerileriJs);
    qs("#tabExportJsonBtn")?.addEventListener("click", () => {
      const json = JSON.stringify(getData(), null, 2);
      downloadTextFile("guvercinlik-yedek.json", json, "application/json;charset=utf-8");
      showToast("JSON yedek dosyası indirildi ✓");
    });

    qs("#tabImportJsonInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          await commitData(parsed, "Yedek başarıyla yüklendi ✓");
          renderSssTab();
        } catch {
          showToast("Geçersiz JSON yedek dosyası.", true);
        }
      };
      reader.readAsText(file);
    });

    qs("#tabResetBtn")?.addEventListener("click", () => {
      resetAllData();
      updateKpiStrip();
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

  async function connectAndWriteDirectFile() {
    if (typeof window.showOpenFilePicker !== "function") {
      exportSiteVerileriJs();
      return;
    }
    try {
      if (!fileHandle) {
        const [picked] = await window.showOpenFilePicker({
          multiple: false,
          types: [
            {
              description: "JavaScript Veri Dosyası (site-verileri.js)",
              accept: { "application/javascript": [".js"] }
            }
          ]
        });
        fileHandle = picked;
      }
      const ok = await writeDirectToDisk(getData());
      if (ok) {
        updateKpiStrip();
        showToast("site-verileri.js dosyasına doğrudan kaydedildi ✓");
      } else {
        showToast("Dosyaya yazma izni alınamadı, lütfen site-verileri.js dosyasını seçin.", true);
      }
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("Dosya seçimi tamamlanamadı.", true);
      }
    }
  }

  // Başlat
  if (isAuthenticated()) {
    renderDashboardShell();
  } else {
    renderLoginScreen();
  }
})();
