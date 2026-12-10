(function (global) {
  "use strict";

  const STORAGE_KEY = "promptmask_pro_license_v1";
  const FREE_CUSTOM_TERMS_LIMIT = 5;
  const FREE_BATCH_FILES_LIMIT = 1;
  const PRO_CHECKOUT_URL = "https://ko-fi.com/juanwar89";

  function getSavedLicense() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.key && parsed.active) return parsed;
    } catch (_err) {
      // Ignore storage errors
    }
    return null;
  }

  function isProUnlocked() {
    return Boolean(getSavedLicense());
  }

  function activateLocalLicenseKey(rawKey) {
    const key = String(rawKey || "").trim().toUpperCase();
    if (!/^PM-PRO-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key)) {
      return { ok: false, message: "Invalid key format (expected PM-PRO-XXXX-XXXX)." };
    }
    const payload = { key: key, active: true, activatedAt: new Date().toISOString() };
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_err) {
      // Ignore storage errors
    }
    return { ok: true, message: "Pro unlocked locally on this browser." };
  }

  global.PromptMaskGate = {
    FREE_CUSTOM_TERMS_LIMIT: FREE_CUSTOM_TERMS_LIMIT,
    FREE_BATCH_FILES_LIMIT: FREE_BATCH_FILES_LIMIT,
    PRO_CHECKOUT_URL: PRO_CHECKOUT_URL,
    getSavedLicense: getSavedLicense,
    isProUnlocked: isProUnlocked,
    activateLocalLicenseKey: activateLocalLicenseKey
  };
})(globalThis);
