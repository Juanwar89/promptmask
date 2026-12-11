(function (global) {
  "use strict";

  const STORAGE_KEY = "promptmask_pro_license_v1";
  const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const SALT = "PM-2026-V1";
  const FREE_CUSTOM_TERMS_LIMIT = 5;
  const FREE_BATCH_FILES_LIMIT = 1;
  const PRO_CHECKOUT_URL = "https://ko-fi.com/s/d44c0c0ca7";

  function verifyChecksumKey(clean) {
    const m = /^PM-PRO-([A-Z0-9]{4})-([A-Z0-9]{2})([A-Z0-9]{2})$/.exec(clean);
    if (!m) return false;
    const body = m[1] + m[2];
    const check = m[3];
    const src = SALT + ":" + body;
    let h = 5381;
    for (let i = 0; i < src.length; i += 1) {
      h = (Math.imul(h, 33) ^ src.charCodeAt(i)) >>> 0;
    }
    const c0 = ALPHABET[h % 36];
    const c1 = ALPHABET[Math.floor(h / 36) % 36];
    return check === (c0 + c1);
  }

  function getSavedLicense() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.key && parsed.active && verifyChecksumKey(String(parsed.key).toUpperCase())) {
        return parsed;
      }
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
    if (!verifyChecksumKey(key)) {
      return { ok: false, message: "Invalid license key or checksum (expected verified PM-PRO-XXXX-XXXX)." };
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
