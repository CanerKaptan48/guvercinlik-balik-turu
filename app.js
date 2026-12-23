/**
 * ============================================================================
 * GÜVERCİNLİK CANER KAPTAN — ETKİLEŞİM, CANLI VERİ VE SAYFA MANTIĞI
 * ============================================================================
 */
(function () {
  "use strict";

  const STORAGE_KEY = "guvercinlik_site_verileri_v1";
  const DEFAULT_DATA = structuredClone(window.SITE_VERILERI || {});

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

  function loadInitialData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return deepMergeDefaults(DEFAULT_DATA, JSON.parse(raw));
      }
    } catch {
      // Bozuk veya erişilemeyen storage durumunda varsayılana dön
    }
    return structuredClone(DEFAULT_DATA);
  }

  let veri = loadInitialData();

  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getYoutubeEmbedUrl(url) {
    try {
      const parsed = new URL(url);
      let videoId = "";
      if (parsed.hostname.includes("youtu.be")) {
        videoId = parsed.pathname.slice(1);
      } else if (parsed.pathname.includes("/shorts/")) {
        videoId = parsed.pathname.split("/shorts/")[1].split("/")[0];
      } else {
        videoId = parsed.searchParams.get("v") || "";
      }
      return videoId
        ? `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`
        : url;
    } catch {
      return url;
    }
  }

  // --------------------------------------------------------------------------
  // 1. GENEL FİRMA VERİLERİNİ SAYFAYA UYGULA
  // --------------------------------------------------------------------------
  function applyFirmaConfig() {
    const { firma, hero } = veri;
    const whatsappHref = `https://wa.me/${firma.whatsappNumara}?text=${encodeURIComponent(
      "Merhaba Caner Kaptan, Güvercinlik tekne ve balık avı turu hakkında bilgi almak istiyorum."
    )}`;
    const igHandleRaw = (firma.instagramKullanici || "canerkaptan06").replace(/^@/, "");
    const igHandle = "@" + igHandleRaw;
    const igHref = firma.instagramLink || `https://www.instagram.com/${igHandleRaw}/`;

    qsa('[data-config="firma-ad"]').forEach((el) => (el.textContent = firma.ad));
    qsa('[data-config="firma-alt"]').forEach((el) => (el.textContent = firma.altAd));
    qsa('[data-config="logo-etiket"]').forEach((el) => (el.textContent = firma.logoEtiketi));
    qsa('[data-config="telefon"]').forEach((el) => (el.textContent = firma.telefonGosterim));
    qsa('[data-config="eposta"]').forEach((el) => (el.textContent = firma.eposta));
    qsa('[data-config="adres"]').forEach((el) => (el.textContent = firma.adres));
    qsa('[data-config="saatler"]').forEach((el) => (el.textContent = firma.calismaSaatleri));
    qsa('[data-config="instagram-handle"]').forEach((el) => (el.textContent = igHandle));
    if (firma.logoGorsel) {
      qsa('[data-config="logo-gorsel"]').forEach((el) => el.setAttribute("src", firma.logoGorsel));
    }

    qsa("[data-whatsapp-link]").forEach((el) => el.setAttribute("href", whatsappHref));
    qsa("[data-phone-link]").forEach((el) => el.setAttribute("href", `tel:${firma.telefonHref}`));
    qsa("[data-email-link]").forEach((el) => el.setAttribute("href", `mailto:${firma.eposta}`));
    qsa("[data-instagram-link]").forEach((el) => el.setAttribute("href", igHref));
    qsa("[data-map-link]").forEach((el) => el.setAttribute("href", firma.haritaLink));

    const loadMapBtn = qs("#loadMapEmbedBtn");
    const mapPreviewCard = qs("#mapPreviewCard");
    if (loadMapBtn && mapPreviewCard && firma.haritaEmbedUrl && !loadMapBtn.dataset.bound) {
      loadMapBtn.dataset.bound = "1";
      loadMapBtn.addEventListener("click", () => {
        const iframe = document.createElement("iframe");
        iframe.title = "Güvercinlik Bodrum Muğla Konum Haritası";
        iframe.loading = "lazy";
        iframe.referrerPolicy = "no-referrer-when-downgrade";
        iframe.src = firma.haritaEmbedUrl;
        mapPreviewCard.replaceWith(iframe);
      });
    }

    if (hero) {
      const heroImg = qs("#heroImage");
      if (heroImg && hero.gorsel) heroImg.src = hero.gorsel;
      const heroBadge = qs("#heroBadge");
      if (heroBadge) heroBadge.textContent = hero.rozet;
      const heroTitle = qs("#heroTitle");
      if (heroTitle) heroTitle.textContent = hero.baslik;
      const heroDesc = qs("#heroDesc");
      if (heroDesc) heroDesc.textContent = hero.aciklama;

      const statsEl = qs("#heroStats");
      if (statsEl && Array.isArray(hero.istatistikler)) {
        statsEl.innerHTML = hero.istatistikler
          .map(
            (item) => `
            <div>
              <div class="hero-stat-val">${escapeHtml(item.deger)}</div>
              <div class="hero-stat-label">${escapeHtml(item.etiket)}</div>
            </div>
          `
          )
          .join("");
      }
    }

    const yearEl = qs("#currentYear");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  // --------------------------------------------------------------------------
  // 2. TURLARIMIZ & AÇILIR DETAY KONTEYNERLERİ
  // --------------------------------------------------------------------------
  function renderTours() {
    const toursGrid = qs("#toursGrid");
    const tourSelect = qs("#tourSelect");
    if (!toursGrid || !Array.isArray(veri.turlar)) return;

    toursGrid.innerHTML = veri.turlar
      .map((tur) => {
        const isOpen = Boolean(tur.varsayilanAcik);
        const panelId = `tour-panel-${escapeHtml(tur.id)}`;
        const d = tur.detaylar || {};

        return `
        <article class="tour-card is-revealed ${isOpen ? "is-expanded" : ""}" data-tour-id="${escapeHtml(tur.id)}" data-reveal>
          <div class="tour-media">
            <img src="${escapeHtml(tur.gorsel)}" alt="${escapeHtml(tur.baslik)}" loading="lazy" />
            <span class="tour-badge" data-tone="${escapeHtml(tur.rozetRengi || "ocean")}">
              ${escapeHtml(tur.kategori)}
            </span>
          </div>

          <div class="tour-body">
            <h3 class="tour-title">${escapeHtml(tur.baslik)}</h3>
            <p class="tour-summary">${escapeHtml(tur.ozet)}</p>

            <div class="tour-meta-row">
              <span class="meta-chip">⏱ ${escapeHtml(tur.sure)}</span>
              <span class="meta-chip">🕒 ${escapeHtml(tur.saat)}</span>
              <span class="meta-chip">👥 ${escapeHtml(tur.kapasite)}</span>
            </div>

            <div class="tour-actions">
              <button
                type="button"
                class="tour-expand-btn"
                aria-expanded="${isOpen ? "true" : "false"}"
                aria-controls="${panelId}"
                data-tour-toggle
              >
                <span data-toggle-label>${isOpen ? "Detayları Gizle" : "Detayları Aç"}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              <a
                href="#iletisim"
                class="btn btn-sm btn-primary"
                data-select-tour="${escapeHtml(tur.baslik)}"
              >
                Bilgi Al
              </a>
            </div>

            <div class="expand-panel" id="${panelId}" aria-hidden="${isOpen ? "false" : "true"}">
              <div class="expand-inner">
                <div class="tour-details-content">
                  <div>
                    <h4 class="detail-block-title">Rota &amp; Duraklar</h4>
                    <p class="detail-text">${escapeHtml(d.rota)}</p>
                  </div>

                  <div>
                    <h4 class="detail-block-title">Hedeflenen Türler / Aktivite</h4>
                    <div class="fish-tags">
                      ${(d.hedefBaliklar || [])
                        .map((b) => `<span class="fish-tag">${escapeHtml(b)}</span>`)
                        .join("")}
                    </div>
                  </div>

                  <div>
                    <h4 class="detail-block-title">Tura Dahil İmkanlar</h4>
                    <ul class="included-list">
                      ${(d.dahilOlanlar || [])
                        .map((m) => `<li>${escapeHtml(m)}</li>`)
                        .join("")}
                    </ul>
                  </div>

                  ${
                    d.bilgiNotu
                      ? `<div class="tour-note"><strong>Kaptan Notu:</strong> ${escapeHtml(d.bilgiNotu)}</div>`
                      : ""
                  }
                </div>
              </div>
            </div>
          </div>
        </article>
      `;
      })
      .join("");

    if (tourSelect) {
      tourSelect.innerHTML = veri.turlar
        .map((tur) => `<option value="${escapeHtml(tur.baslik)}">${escapeHtml(tur.baslik)}</option>`)
        .join("");
    }

    qsa("[data-tour-toggle]", toursGrid).forEach((btn) => {
      btn.addEventListener("click", () => {
        const card = btn.closest(".tour-card");
        const panel = card ? qs(".expand-panel", card) : null;
        const label = qs("[data-toggle-label]", btn);
        if (!card || !panel) return;

        const nowOpen = !card.classList.contains("is-expanded");
        card.classList.toggle("is-expanded", nowOpen);
        btn.setAttribute("aria-expanded", String(nowOpen));
        panel.setAttribute("aria-hidden", String(!nowOpen));
        if (label) label.textContent = nowOpen ? "Detayları Gizle" : "Detayları Aç";
      });
    });

    qsa("[data-select-tour]", toursGrid).forEach((link) => {
      link.addEventListener("click", () => {
        const chosen = link.getAttribute("data-select-tour");
        if (tourSelect && chosen) tourSelect.value = chosen;
      });
    });
  }

  // --------------------------------------------------------------------------
  // 2B. MERA & MEVSİMLİK BALIK REHBERİ SEKMELERİ
  // --------------------------------------------------------------------------
  function setupGuideTabs() {
    const tabs = qsa("[data-guide-tab]");
    const panels = qsa("[data-guide-panel]");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.getAttribute("data-guide-tab");
        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
        panels.forEach((p) => {
          p.classList.toggle("is-active", p.getAttribute("data-guide-panel") === target);
        });
      });
    });
  }

  // --------------------------------------------------------------------------
  // 3. MERAK EDİLENLER (AÇILIR AKORDEON BİLGİLENDİRME)
  // --------------------------------------------------------------------------
  function renderFaq() {
    const faqList = qs("#faqList");
    const toggleAllBtn = qs("#toggleAllFaqBtn");
    if (!faqList || !Array.isArray(veri.bilgiAkordeonlari)) return;

    faqList.innerHTML = veri.bilgiAkordeonlari
      .map(
        (item, idx) => `
        <div class="faq-item ${idx === 0 ? "is-open" : ""}">
          <button
            type="button"
            class="faq-trigger"
            aria-expanded="${idx === 0 ? "true" : "false"}"
            aria-controls="faq-panel-${idx}"
          >
            <span>${escapeHtml(item.baslik)}</span>
            <span class="faq-icon" aria-hidden="true">+</span>
          </button>
          <div class="expand-panel" id="faq-panel-${idx}" aria-hidden="${idx === 0 ? "false" : "true"}">
            <div class="expand-inner">
              <div class="faq-answer">${escapeHtml(item.icerik)}</div>
            </div>
          </div>
        </div>
      `
      )
      .join("");

    const items = qsa(".faq-item", faqList);

    function setFaqState(item, open) {
      const trigger = qs(".faq-trigger", item);
      const panel = qs(".expand-panel", item);
      item.classList.toggle("is-open", open);
      if (trigger) trigger.setAttribute("aria-expanded", String(open));
      if (panel) panel.setAttribute("aria-hidden", String(!open));
    }

    function syncToggleAllLabel() {
      if (!toggleAllBtn) return;
      const allOpen = items.length > 0 && items.every((i) => i.classList.contains("is-open"));
      toggleAllBtn.textContent = allOpen ? "Tüm Bilgileri Kapat" : "Tüm Bilgileri Aç";
    }

    items.forEach((item) => {
      const trigger = qs(".faq-trigger", item);
      if (!trigger) return;
      trigger.addEventListener("click", () => {
        const nextOpen = !item.classList.contains("is-open");
        setFaqState(item, nextOpen);
        syncToggleAllLabel();
      });
    });

    if (toggleAllBtn) {
      syncToggleAllLabel();
      if (!toggleAllBtn.dataset.bound) {
        toggleAllBtn.dataset.bound = "1";
        toggleAllBtn.addEventListener("click", () => {
          const currentItems = qsa(".faq-item", faqList);
          const allOpen = currentItems.length > 0 && currentItems.every((i) => i.classList.contains("is-open"));
          currentItems.forEach((item) => setFaqState(item, !allOpen));
          syncToggleAllLabel();
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // 4. GALERİ (FOTOĞRAF & VİDEO & INSTAGRAM) + LIGHTBOX OYNATICI
  // --------------------------------------------------------------------------
  let activeFilter = "hepsi";
  let filteredGallery = [];
  let activeLightboxIndex = 0;

  function renderGallery() {
    const grid = qs("#galleryGrid");
    const filterButtons = qsa("#galleryFilters .filter-btn");
    if (!grid || !Array.isArray(veri.galeri)) return;

    const totalCount = veri.galeri.length;
    const photoCount = veri.galeri.filter((g) => g.tur === "foto").length;
    const videoCount = veri.galeri.filter((g) => g.tur === "video").length;

    filterButtons.forEach((btn) => {
      const f = btn.getAttribute("data-filter");
      if (f === "hepsi") btn.textContent = `Tümü (${totalCount})`;
      if (f === "foto") btn.textContent = `Fotoğraflar (${photoCount})`;
      if (f === "video") btn.textContent = `Videolar (${videoCount})`;
    });

    filteredGallery =
      activeFilter === "hepsi"
        ? veri.galeri
        : veri.galeri.filter((item) => item.tur === activeFilter);

    grid.innerHTML = filteredGallery
      .map((item, idx) => {
        const isVideo = item.tur === "video";
        const thumb = isVideo ? item.kapak || "assets/images/hero-guvercinlik.jpg" : item.src;
        const isIg = item.kaynakTipi === "instagram";

        return `
        <button
          type="button"
          class="gallery-card is-revealed"
          data-gallery-index="${idx}"
          aria-label="${escapeHtml(item.baslik)} ${isVideo ? "(Videoyu Oynat)" : "(Fotoğrafı Büyüt)"}"
        >
          <img src="${escapeHtml(thumb)}" alt="${escapeHtml(item.baslik)}" loading="lazy" />

          ${
            isVideo
              ? `
              <span class="video-badge-pill">▶ ${isIg ? "INSTAGRAM" : "VİDEO"}${item.sure ? " • " + escapeHtml(item.sure) : ""}</span>
              <span class="video-play-circle" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="8,5 19,12 8,19" />
                </svg>
              </span>
            `
              : ""
          }

          <span class="gallery-caption">
            <span class="gallery-cat">${escapeHtml(item.kategori)}</span>
            <span class="gallery-title">${escapeHtml(item.baslik)}</span>
          </span>
        </button>
      `;
      })
      .join("");

    qsa(".gallery-card", grid).forEach((card) => {
      card.addEventListener("click", () => {
        const idx = Number(card.getAttribute("data-gallery-index"));
        openLightbox(idx);
      });
    });
  }

  function setupGalleryFilters() {
    const filterButtons = qsa("#galleryFilters .filter-btn");
    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.getAttribute("data-filter") || "hepsi";
        filterButtons.forEach((b) => {
          const selected = b === btn;
          b.classList.toggle("is-active", selected);
          b.setAttribute("aria-selected", String(selected));
        });
        renderGallery();
      });
    });
  }

  function renderLightboxItem() {
    const mediaWrap = qs("#lightboxMediaWrap");
    const titleEl = qs("#lightboxTitle");
    const descEl = qs("#lightboxDesc");
    const prevBtn = qs("#lightboxPrev");
    const nextBtn = qs("#lightboxNext");
    const item = filteredGallery[activeLightboxIndex];
    if (!mediaWrap || !item) return;

    mediaWrap.innerHTML = "";
    if (titleEl) titleEl.textContent = item.baslik || "";
    if (descEl) descEl.textContent = item.aciklama || "";

    if (item.tur === "video") {
      if (item.kaynakTipi === "youtube") {
        const iframe = document.createElement("iframe");
        iframe.src = getYoutubeEmbedUrl(item.src);
        iframe.title = item.baslik || "Video";
        iframe.allow =
          "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
        iframe.allowFullscreen = true;
        mediaWrap.appendChild(iframe);
      } else if (item.kaynakTipi === "instagram") {
        const card = document.createElement("div");
        card.className = "instagram-modal-card";
        card.innerHTML = `
          ${item.kapak ? `<img src="${escapeHtml(item.kapak)}" alt="${escapeHtml(item.baslik)}" />` : ""}
          <p style="margin:0;color:rgba(255,255,255,0.88);">Bu video Instagram (@${escapeHtml((veri.firma.instagramKullanici || "canerkaptan06").replace(/^@/, ""))}) üzerinde yayınlanmaktadır.</p>
          <a href="${escapeHtml(item.src)}" target="_blank" rel="noopener noreferrer" class="btn btn-instagram">
            Instagram'da Videoyu İzle ↗
          </a>
        `;
        mediaWrap.appendChild(card);
      } else {
        const video = document.createElement("video");
        video.src = item.src;
        if (item.kapak) video.poster = item.kapak;
        video.controls = true;
        video.autoplay = true;
        video.muted = true;
        video.playsInline = true;
        mediaWrap.appendChild(video);
        video.play().catch(() => {});
      }
    } else {
      const img = document.createElement("img");
      img.src = item.src;
      img.alt = item.baslik || "Galeri fotoğrafı";
      mediaWrap.appendChild(img);
    }

    const showNav = filteredGallery.length > 1;
    if (prevBtn) prevBtn.style.display = showNav ? "grid" : "none";
    if (nextBtn) nextBtn.style.display = showNav ? "grid" : "none";
  }

  function openLightbox(index) {
    const lightbox = qs("#mediaLightbox");
    if (!lightbox || !filteredGallery.length) return;
    activeLightboxIndex = (index + filteredGallery.length) % filteredGallery.length;
    renderLightboxItem();
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    const lightbox = qs("#mediaLightbox");
    const mediaWrap = qs("#lightboxMediaWrap");
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    if (mediaWrap) mediaWrap.innerHTML = "";
    document.body.style.overflow = "";
  }

  function setupLightbox() {
    const lightbox = qs("#mediaLightbox");
    const closeBtn = qs("#lightboxClose");
    const prevBtn = qs("#lightboxPrev");
    const nextBtn = qs("#lightboxNext");
    if (!lightbox) return;

    closeBtn?.addEventListener("click", closeLightbox);
    prevBtn?.addEventListener("click", () => {
      activeLightboxIndex =
        (activeLightboxIndex - 1 + filteredGallery.length) % filteredGallery.length;
      renderLightboxItem();
    });
    nextBtn?.addEventListener("click", () => {
      activeLightboxIndex = (activeLightboxIndex + 1) % filteredGallery.length;
      renderLightboxItem();
    });

    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") prevBtn?.click();
      if (e.key === "ArrowRight") nextBtn?.click();
    });
  }

  // --------------------------------------------------------------------------
  // 5. KAYDIRMA İLE AÇILAN BÖLÜMLER & AKTİF MENÜ TAKİBİ
  // --------------------------------------------------------------------------
  function setupScrollBehaviors() {
    const header = qs("#siteHeader");
    const topBtn = qs("#scrollTopBtn");
    const navItems = qsa("[data-nav]");
    const sections = qsa("[data-section]");

    const revealTargets = qsa(".reveal-section, [data-reveal]");
    if ("IntersectionObserver" in window) {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
      );
      revealTargets.forEach((el) => revealObserver.observe(el));
    } else {
      revealTargets.forEach((el) => el.classList.add("is-revealed"));
    }

    if ("IntersectionObserver" in window && sections.length) {
      const spyObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = entry.target.getAttribute("data-section");
            navItems.forEach((link) => {
              link.classList.toggle("is-active", link.getAttribute("data-nav") === id);
            });
          });
        },
        { rootMargin: "-35% 0px -50% 0px", threshold: 0 }
      );
      sections.forEach((sec) => spyObserver.observe(sec));
    }

    function onScroll() {
      const y = window.scrollY || window.pageYOffset;
      header?.classList.toggle("is-scrolled", y > 40);
      topBtn?.classList.toggle("is-visible", y > 480);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    topBtn?.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // --------------------------------------------------------------------------
  // 6. MOBİL ÇEKMECE MENÜ
  // --------------------------------------------------------------------------
  function setupMobileDrawer() {
    const toggle = qs("#navToggle");
    const drawer = qs("#mobileDrawer");
    const closeBtn = qs("#drawerClose");
    if (!toggle || !drawer) return;

    function setOpen(open) {
      drawer.classList.toggle("is-open", open);
      drawer.setAttribute("aria-hidden", String(!open));
      toggle.setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
    }

    toggle.addEventListener("click", () => setOpen(true));
    closeBtn?.addEventListener("click", () => setOpen(false));
    drawer.addEventListener("click", (e) => {
      if (e.target === drawer) setOpen(false);
    });
    qsa("a", drawer).forEach((el) =>
      el.addEventListener("click", () => setOpen(false))
    );
  }

  // --------------------------------------------------------------------------
  // 7. İLETİŞİM FORMU & WHATSAPP MESAJ OLUŞTURUCU
  // --------------------------------------------------------------------------
  function setupContactForm() {
    const form = qs("#contactForm");
    const feedback = qs("#formFeedback");
    const waBtn = qs("#sendFormWhatsappBtn");
    if (!form) return;

    function readValues() {
      return {
        name: qs("#guestName")?.value.trim() || "",
        phone: qs("#guestPhone")?.value.trim() || "",
        tour: qs("#tourSelect")?.value || "Genel Tur Bilgisi",
        date: qs("#tourDate")?.value || "Belirtilmedi",
        count: qs("#guestCount")?.value || "1",
        gear: qs("#gearNeed")?.value || "",
        message: qs("#guestMessage")?.value.trim() || ""
      };
    }

    function buildWhatsappUrl(v) {
      const lines = [
        `Merhaba ${veri.firma.ad}, Güvercinlik tekne turu hakkında bilgi almak istiyorum.`,
        `• Ad Soyad: ${v.name || "Belirtilmedi"}`,
        `• Telefon: ${v.phone || "Belirtilmedi"}`,
        `• Tur: ${v.tour}`,
        `• Tarih: ${v.date}`,
        `• Kişi Sayısı: ${v.count}`,
        `• Olta/Yem: ${v.gear}`
      ];
      if (v.message) lines.push(`• Not: ${v.message}`);
      return `https://wa.me/${veri.firma.whatsappNumara}?text=${encodeURIComponent(
        lines.join("\n")
      )}`;
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = readValues();
      if (!v.name || !v.phone) return;

      const submitBtn = qs('button[type="submit"]', form);
      if (submitBtn) submitBtn.disabled = true;

      let dbSaved = false;
      if (window.SupabaseBaglanti) {
        const res = await window.SupabaseBaglanti.submitInquiry({
          ad_soyad: v.name,
          telefon: v.phone,
          tur_adi: v.tour,
          tarih: v.date,
          kisi_sayisi: Number(v.count) || 1,
          olta_yem: v.gear,
          mesaj: v.message
        });
        dbSaved = Boolean(res && res.ok);
      }

      if (submitBtn) submitBtn.disabled = false;

      const waUrl = buildWhatsappUrl(v);
      if (feedback) {
        feedback.innerHTML = `
          <strong>${dbSaved ? "Talebiniz veritabanına kaydedildi ✓" : "Ön bilgi talebiniz hazırlandı!"}</strong><br />
          Sayın <strong>${escapeHtml(v.name)}</strong>, <em>${escapeHtml(v.tour)}</em> için
          (${escapeHtml(v.count)} kişi, Tarih: ${escapeHtml(v.date)}) bilginiz ${
          dbSaved ? "Caner Kaptan yönetim paneline iletildi" : "oluşturuldu"
        }.
          Dilerseniz hemen <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;font-weight:700;">WhatsApp üzerinden de gönderebilirsiniz ↗</a>
        `;
        feedback.classList.add("is-visible");
      }
    });

    waBtn?.addEventListener("click", () => {
      const v = readValues();
      window.open(buildWhatsappUrl(v), "_blank", "noopener,noreferrer");
    });
  }

  // --------------------------------------------------------------------------
  // 8. AYRI YÖNETİM PANELİNDEN CANLI SENKRONİZASYON
  // --------------------------------------------------------------------------
  function refreshAllSections() {
    applyFirmaConfig();
    renderTours();
    renderFaq();
    renderGallery();
  }

  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      veri = loadInitialData();
      refreshAllSections();
    }
  });

  async function syncFromSupabase() {
    if (!window.SupabaseBaglanti) return;
    const remoteData = await window.SupabaseBaglanti.fetchSiteConfig();
    if (remoteData) {
      veri = deepMergeDefaults(DEFAULT_DATA, remoteData);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(veri));
      } catch {}
      refreshAllSections();
    }
  }

  // Başlat
  refreshAllSections();
  setupGuideTabs();
  setupGalleryFilters();
  setupLightbox();
  setupScrollBehaviors();
  setupMobileDrawer();
  setupContactForm();
  syncFromSupabase();
})();
