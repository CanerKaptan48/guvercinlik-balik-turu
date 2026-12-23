/**
 * ============================================================================
 * CANER KAPTAN — ORTAK SUPABASE İSTEMCİ VE VERİ YARDIMCISI
 * ============================================================================
 */
(function () {
  "use strict";

  const cfg = window.SUPABASE_CONFIG || {};
  let client = null;

  function getClient() {
    if (client) return client;
    if (
      window.supabase &&
      typeof window.supabase.createClient === "function" &&
      cfg.url &&
      cfg.publishableKey
    ) {
      client = window.supabase.createClient(cfg.url, cfg.publishableKey);
    }
    return client;
  }

  async function fetchSiteConfig() {
    const sb = getClient();
    if (!sb) return null;
    try {
      const { data, error } = await sb
        .from("site_config")
        .select("data")
        .eq("id", "main")
        .maybeSingle();
      if (error || !data || !data.data) return null;
      return data.data;
    } catch {
      return null;
    }
  }

  async function saveSiteConfig(nextData) {
    const sb = getClient();
    if (!sb) return { ok: false, error: "Supabase bağlantısı başlatılamadı." };
    const { error } = await sb
      .from("site_config")
      .upsert(
        {
          id: "main",
          data: nextData,
          updated_at: new Date().toISOString()
        },
        { onConflict: "id" }
      );
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  async function uploadMediaBlob(blob, folder, ext = "jpg", contentType = "image/jpeg") {
    const sb = getClient();
    if (!sb) throw new Error("Supabase bağlantısı bulunamadı.");
    const bucket = cfg.bucket || "media";
    const safeFolder = String(folder || "genel").replace(/[^a-z0-9-_]/gi, "");
    const filePath = `${safeFolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await sb.storage.from(bucket).upload(filePath, blob, {
      contentType,
      upsert: true
    });
    if (error) throw error;

    const { data } = sb.storage.from(bucket).getPublicUrl(filePath);
    return data.publicUrl;
  }

  async function submitInquiry(payload) {
    const sb = getClient();
    if (!sb) return { ok: false, error: "Bağlantı yok" };
    const { error } = await sb.from("tur_talepleri").insert([payload]);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  window.SupabaseBaglanti = {
    getClient,
    fetchSiteConfig,
    saveSiteConfig,
    uploadMediaBlob,
    submitInquiry
  };
})();
