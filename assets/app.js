(function (global) {
  "use strict";

  const Engine = global.PromptMaskEngine;
  const Gate = global.PromptMaskGate;

  const I18N = {
    en: {
      privacyBadge: "100% browser-local · nothing leaves your PC",
      loadSampleBtn: "Load sample",
      copyMaskedBtn: "Copy safe prompt",
      proBtn: "Pro",
      detectLabel: "Mask:",
      optSecrets: "API Keys / Tokens",
      optEnv: ".env / DB URLs",
      optEmails: "Emails",
      optTaxIds: "Tax / Gov IDs (NIT, RFC, RUT, SSN)",
      optPhones: "Phones",
      optCards: "Cards / IBAN",
      optIps: "IPs",
      customLabel: "Custom names:",
      loadFileBtn: "Open file",
      leftPaneTitle: "1. Original Sensitive Text",
      leftPaneHint: "Paste contracts, emails, logs, or code here.",
      clearBtn: "Clear",
      tabMasked: "2. Safe for AI",
      tabRestore: "3. Restore AI Reply",
      preserveRuleLabel: "Include AI instruction to keep [PLACEHOLDERS] intact on copy",
      guideLink: "Privacy Guide",
      restoreInputLabel: "Paste the AI response containing [EMAIL_1], [ENTITY_1], etc.:",
      restoreOutputLabel: "Restored with real values (local only):",
      copyRestoredBtn: "Copy restored",
      vaultTitle: "Local Replacement Vault",
      vaultHint: "Kept strictly in browser RAM so you can restore AI answers in 1 click.",
      exportAuditBtn: "Export Audit JSON [Pro]",
      colToken: "Placeholder",
      colCategory: "Type",
      colOriginal: "Original Value (Local Only)",
      emptyVault: "No sensitive items masked yet. Paste text on the left or click 'Load sample'.",
      feedbackPrompt: "Protected sensitive data before sending to AI?",
      starCta: "★ Star on GitHub",
      reportPatternCta: "Suggest new ID pattern / Feedback",
      notesTitle: "How Local Reversible Masking Works",
      note1Q: "Why AI chatbots cannot do this themselves",
      note1A:
        "Once you paste a client contract, invoice, or .env file into ChatGPT, Claude, or Gemini, the raw text has already been uploaded. PromptMask scrubs sensitive fields locally in your browser before you copy.",
      note2Q: "Deterministic round-trip restore",
      note2A:
        "Every unique secret or client name receives a stable token like [EMAIL_1] or [ENTITY_1]. When the AI replies using those placeholders, switch to Restore AI Reply to put real values back locally.",
      note3Q: "Honest limitations",
      note3A:
        "Pattern detection catches standard API keys, emails, phones, IPs, cards, and US/LATAM/EU Tax IDs automatically. For arbitrary people or company names, add them in the Custom names box above.",
      portfolioLink: "More local-first tools",
      proModalTitle: "PromptMask Pro",
      proModalDesc: "Instant masking and 1-click restore are free forever. Pro unlocks team workflow features:",
      proFeat1: "Unlimited custom company & client entity names (Free: 5)",
      proFeat2: "Redaction Audit JSON export for compliance records",
      proFeat3: "Offline license key validation (no account required)",
      proKeyLabel: "License key",
      activateBtn: "Unlock",
      customInquiryBtn: "Custom enterprise tool",
      getProBtn: "Get Pro key ($9)",
      copiedSafeToast: "Safe masked prompt copied to clipboard",
      copiedRestoredToast: "Restored text copied to clipboard",
      nothingToCopyToast: "Nothing to copy yet",
      proRequiredToast: "Audit JSON export requires a Pro key.",
      termsCappedToast: "Free mode applies the first 5 custom terms. Unlock Pro for unlimited terms."
    },
    es: {
      privacyBadge: "100% local en tu navegador · nada sale del PC",
      loadSampleBtn: "Cargar ejemplo",
      copyMaskedBtn: "Copiar texto seguro",
      proBtn: "Pro",
      detectLabel: "Ocultar:",
      optSecrets: "Llaves API / Tokens",
      optEnv: ".env / URLs BD",
      optEmails: "Correos",
      optTaxIds: "NIT, RFC, RUT, SSN, CC",
      optPhones: "Teléfonos",
      optCards: "Tarjetas / IBAN",
      optIps: "IPs",
      customLabel: "Nombres propios:",
      loadFileBtn: "Abrir archivo",
      leftPaneTitle: "1. Texto Original Sensible",
      leftPaneHint: "Pega aquí contratos, correos, logs o código.",
      clearBtn: "Limpiar",
      tabMasked: "2. Seguro para IA",
      tabRestore: "3. Restaurar Respuesta IA",
      preserveRuleLabel: "Incluir instrucción para que la IA mantenga las [ETIQUETAS] intactas al copiar",
      guideLink: "Guía de Privacidad",
      restoreInputLabel: "Pega aquí la respuesta de la IA con [EMAIL_1], [ENTITY_1], etc.:",
      restoreOutputLabel: "Restaurado con datos reales (solo local):",
      copyRestoredBtn: "Copiar restaurado",
      vaultTitle: "Bóveda Local de Reemplazos",
      vaultHint: "Se guarda solo en tu memoria RAM para restaurar respuestas de la IA en 1 clic.",
      exportAuditBtn: "Exportar Auditoría JSON [Pro]",
      colToken: "Etiqueta",
      colCategory: "Tipo",
      colOriginal: "Valor Original (Solo Local)",
      emptyVault: "Aún no hay datos ocultos. Pega texto a la izquierda o pulsa 'Cargar ejemplo'.",
      feedbackPrompt: "¿Te ayudó a proteger datos antes de pegarlos en una IA?",
      starCta: "★ Dar estrella en GitHub",
      reportPatternCta: "Sugerir nuevo formato / Comentarios",
      notesTitle: "Cómo Funciona el Anonimizado Reversible Local",
      note1Q: "Por qué ChatGPT o Claude no pueden hacer esto por ti",
      note1A:
        "En cuanto pegas un contrato, factura o archivo .env dentro de ChatGPT, Claude o Gemini, tus datos ya salieron de tu equipo. PromptMask limpia los campos sensibles localmente antes de copiar.",
      note2Q: "Restauración exacta en 1 clic",
      note2A:
        "Cada dato único recibe una etiqueta estable como [EMAIL_1] o [ENTITY_1]. Cuando la IA te responda usando esas etiquetas, pasa a Restaurar Respuesta IA para devolver los datos reales en tu PC.",
      note3Q: "Limitaciones honestas",
      note3A:
        "Detecta automáticamente llaves API, correos, teléfonos, IPs, tarjetas e identificaciones fiscales de EE. UU., LATAM y Europa. Para nombres propios de personas o empresas, escríbelos en Nombres propios.",
      portfolioLink: "Más herramientas locales",
      proModalTitle: "PromptMask Pro",
      proModalDesc: "El anonimizado y restauración en 1 clic son gratis siempre. Pro habilita funciones de equipo:",
      proFeat1: "Nombres personalizados ilimitados de clientes y empresas (Gratis: 5)",
      proFeat2: "Exportación de auditoría JSON para registros de cumplimiento",
      proFeat3: "Validación offline de llave sin crear cuentas",
      proKeyLabel: "Llave de licencia",
      activateBtn: "Activar",
      customInquiryBtn: "Herramienta a medida",
      getProBtn: "Obtener llave Pro ($9)",
      copiedSafeToast: "Prompt seguro copiado al portapapeles",
      copiedRestoredToast: "Texto restaurado copiado al portapapeles",
      nothingToCopyToast: "No hay texto para copiar aún",
      proRequiredToast: "La auditoría JSON requiere llave Pro.",
      termsCappedToast: "El modo gratis aplica los primeros 5 nombres propios. Pro los hace ilimitados."
    }
  };

  const state = {
    lang: "en",
    entries: [],
    activeTab: "masked",
    toastTimer: null,
    cappedNotified: false
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function clearEl(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        const v = attrs[k];
        if (v === undefined || v === null) return;
        if (k === "className") node.className = v;
        else if (k === "textContent") node.textContent = String(v);
        else node.setAttribute(k, String(v));
      });
    }
    (children || []).forEach((c) => {
      if (c === null || c === undefined) return;
      if (typeof c === "string") node.appendChild(document.createTextNode(c));
      else node.appendChild(c);
    });
    return node;
  }

  function tr(key) {
    const dict = I18N[state.lang] || I18N.en;
    return dict[key] || I18N.en[key] || key;
  }

  function showToast(msg) {
    const t = byId("toastEl");
    t.textContent = msg;
    t.classList.remove("is-hidden");
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => t.classList.add("is-hidden"), 2600);
  }

  async function copyText(str) {
    if (!str) {
      showToast(tr("nothingToCopyToast"));
      return false;
    }
    try {
      if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
        await global.navigator.clipboard.writeText(str);
        return true;
      }
    } catch (_err) {
      // Fallback below
    }
    const ta = document.createElement("textarea");
    ta.value = str;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    return true;
  }

  function updateProIndicators() {
    const unlocked = Gate.isProUnlocked();
    byId("termsQuotaPill").textContent = unlocked
      ? (state.lang === "es" ? "Pro activo · Nombres ilimitados" : "Pro Active · Unlimited custom terms")
      : (state.lang === "es" ? "Gratis: hasta 5 nombres propios" : "Free: up to 5 custom terms");
    byId("openProModalBtn").textContent = unlocked ? "Pro Active" : tr("proBtn");
    const lic = Gate.getSavedLicense();
    byId("proStatusText").textContent = unlocked && lic ? "Pro active (" + lic.key + ")" : "";
  }

  function applyI18n() {
    document.documentElement.lang = state.lang;
    byId("langToggleBtn").textContent = state.lang === "en" ? "ES" : "EN";
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      if (key) node.textContent = tr(key);
    });
    updateProIndicators();
    runMasking();
  }

  function renderVault() {
    const tbody = byId("vaultTbody");
    clearEl(tbody);
    const pv = byId("postValueStrip");

    if (state.entries.length === 0) {
      if (pv) pv.classList.add("is-hidden");
      tbody.appendChild(
        el("tr", {}, [el("td", { colSpan: "3", className: "empty-td", textContent: tr("emptyVault") })])
      );
      return;
    }

    if (pv) pv.classList.remove("is-hidden");
    state.entries.forEach((item) => {
      tbody.appendChild(
        el("tr", {}, [
          el("td", {}, [el("span", { className: "token-pill", textContent: item.token })]),
          el("td", { textContent: item.category }),
          el("td", { textContent: item.original })
        ])
      );
    });
  }

  function runRestore() {
    const res = Engine.restoreText(byId("aiReplyInput").value, state.entries);
    byId("restoredOutput").value = res.restoredText;
  }

  function runMasking() {
    const rawCustom = byId("customTermsInput")
      .value.split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    let customTerms = rawCustom;
    if (!Gate.isProUnlocked() && rawCustom.length > Gate.FREE_CUSTOM_TERMS_LIMIT) {
      customTerms = rawCustom.slice(0, Gate.FREE_CUSTOM_TERMS_LIMIT);
      if (!state.cappedNotified) {
        showToast(tr("termsCappedToast"));
        state.cappedNotified = true;
      }
    } else {
      state.cappedNotified = false;
    }

    const res = Engine.maskText(byId("sourceInput").value, {
      secrets: byId("chkSecrets").checked,
      envSecrets: byId("chkEnv").checked,
      emails: byId("chkEmails").checked,
      taxIds: byId("chkTaxIds").checked,
      phones: byId("chkPhones").checked,
      cards: byId("chkCards").checked,
      ips: byId("chkIps").checked,
      customTerms: customTerms
    });

    state.entries = res.entries;
    byId("maskedOutput").value = res.maskedText;
    byId("maskedCountBadge").textContent =
      res.tokenCount + (state.lang === "es" ? " ocultos" : " masked");

    const reliefBanner = byId("leakReliefBanner");
    const reliefText = byId("leakReliefText");
    const lifetimePill = byId("leakLifetimePill");
    const inlineProBtn = byId("inlineProUpgradeBtn");

    if (inlineProBtn) {
      inlineProBtn.classList.toggle("is-hidden", Gate.isProUnlocked());
      inlineProBtn.textContent =
        state.lang === "es"
          ? "¿Más de 5 nombres de clientes + auditoría JSON? Desbloquea Pro ($9) →"
          : "Need 5+ client names & JSON compliance log? Unlock Pro ($9) →";
    }

    if (reliefBanner && reliefText && lifetimePill) {
      let lifetime = 0;
      try {
        lifetime = parseInt(global.localStorage.getItem("pm_lifetime_protected") || "0", 10) || 0;
      } catch (_err) {
        lifetime = 0;
      }
      const prevCount = state.lastTokenCount || 0;
      if (res.tokenCount > prevCount) {
        lifetime += (res.tokenCount - prevCount);
        try {
          global.localStorage.setItem("pm_lifetime_protected", String(lifetime));
        } catch (_err) {
          // Ignore private-mode storage errors
        }
      }
      state.lastTokenCount = res.tokenCount;

      if (res.tokenCount > 0) {
        reliefBanner.classList.remove("is-hidden");
        reliefText.textContent =
          state.lang === "es"
            ? "🛡️ " + res.tokenCount + " dato(s) confidenciales bloqueados antes de subir a la nube · Seguro para copiar"
            : "🛡️ " + res.tokenCount + " confidential item(s) blocked before leaving your PC · Safe to paste into AI";
        lifetimePill.textContent =
          state.lang === "es"
            ? "Fugas evitadas en tu PC: " + lifetime
            : "Total leaks prevented: " + lifetime;
      } else {
        reliefBanner.classList.add("is-hidden");
      }
    }

    renderVault();
    runRestore();
  }

  function switchTab(tab) {
    state.activeTab = tab;
    const isMasked = tab === "masked";
    byId("tabMaskedBtn").classList.toggle("is-active", isMasked);
    byId("tabRestoreBtn").classList.toggle("is-active", !isMasked);
    byId("tabMaskedBtn").setAttribute("aria-selected", String(isMasked));
    byId("tabRestoreBtn").setAttribute("aria-selected", String(!isMasked));
    byId("maskedView").classList.toggle("is-hidden", !isMasked);
    byId("restoreView").classList.toggle("is-hidden", isMasked);
  }

  function openProModal() {
    byId("proModal").classList.remove("is-hidden");
  }

  function closeProModal() {
    byId("proModal").classList.add("is-hidden");
  }

  function downloadText(filename, text, mime) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function buildSafeCopyPayload() {
    const body = byId("maskedOutput").value;
    if (!body) return "";
    const keepRule = byId("chkPreserveRule") && byId("chkPreserveRule").checked;
    if (!keepRule || state.entries.length === 0) return body;
    const note =
      state.lang === "es"
        ? "[Instrucción: mantén intactas las etiquetas entre corchetes como [EMAIL_1] o [ENTITY_1] en tu respuesta para restaurarlas localmente.]\n\n"
        : "[Instruction: keep bracketed placeholders like [EMAIL_1] or [ENTITY_1] unchanged in your reply so I can restore them locally.]\n\n";
    return note + body;
  }

  function wireEvents() {
    byId("sourceInput").addEventListener("input", runMasking);
    byId("customTermsInput").addEventListener("input", runMasking);
    ["chkSecrets", "chkEnv", "chkEmails", "chkTaxIds", "chkPhones", "chkCards", "chkIps"].forEach((id) => {
      byId(id).addEventListener("change", runMasking);
    });
    byId("aiReplyInput").addEventListener("input", runRestore);

    byId("tabMaskedBtn").addEventListener("click", () => switchTab("masked"));
    byId("tabRestoreBtn").addEventListener("click", () => switchTab("restore"));

    byId("loadSampleBtn").addEventListener("click", () => {
      byId("sourceInput").value = Engine.SAMPLE_PROMPT;
      byId("customTermsInput").value = Engine.SAMPLE_CUSTOM_TERMS;
      switchTab("masked");
      runMasking();
    });

    byId("clearInputBtn").addEventListener("click", () => {
      byId("sourceInput").value = "";
      byId("aiReplyInput").value = "";
      byId("restoredOutput").value = "";
      runMasking();
    });

    byId("copyMaskedBtn").addEventListener("click", async () => {
      const ok = await copyText(buildSafeCopyPayload());
      if (ok) showToast(tr("copiedSafeToast"));
    });

    byId("copyRestoredBtn").addEventListener("click", async () => {
      const ok = await copyText(byId("restoredOutput").value);
      if (ok) showToast(tr("copiedRestoredToast"));
    });

    byId("loadFileBtn").addEventListener("click", () => byId("fileInput").click());
    byId("fileInput").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const text = await file.text();
      byId("sourceInput").value = text;
      e.target.value = "";
      runMasking();
    });

    byId("exportAuditBtn").addEventListener("click", () => {
      if (!Gate.isProUnlocked()) {
        showToast(tr("proRequiredToast"));
        openProModal();
        return;
      }
      const audit = {
        exported_at: new Date().toISOString(),
        masked_count: state.entries.length,
        categories: state.entries.map((e) => ({ token: e.token, category: e.category }))
      };
      downloadText("promptmask-audit.json", JSON.stringify(audit, null, 2), "application/json;charset=utf-8;");
    });

    byId("langToggleBtn").addEventListener("click", () => {
      state.lang = state.lang === "en" ? "es" : "en";
      applyI18n();
    });

    byId("openProModalBtn").addEventListener("click", openProModal);
    const inlineUpgrade = byId("inlineProUpgradeBtn");
    if (inlineUpgrade) inlineUpgrade.addEventListener("click", openProModal);
    byId("closeProModalBtn").addEventListener("click", closeProModal);
    byId("proModal").addEventListener("click", (e) => {
      if (e.target === byId("proModal")) closeProModal();
    });

    byId("activateProBtn").addEventListener("click", () => {
      const res = Gate.activateLocalLicenseKey(byId("proKeyInput").value);
      byId("proStatusText").textContent = res.message;
      if (res.ok) {
        updateProIndicators();
        runMasking();
        showToast(res.message);
      }
    });
  }

  function init() {
    wireEvents();
    applyI18n();
  }

  global.PromptMaskApp = {
    getEntries: () => state.entries.slice(),
    buildSafeCopyPayload: buildSafeCopyPayload,
    runMasking: runMasking,
    runRestore: runRestore
  };

  document.addEventListener("DOMContentLoaded", init);
})(globalThis);
