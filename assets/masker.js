(function (global) {
  "use strict";

  const DETECTORS = [
    {
      key: "secrets",
      tag: "SECRET",
      patterns: [
        /\bsk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}\b/g,
        /\bAIza[0-9A-Za-z_-]{30,}\b/g,
        /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g,
        /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
        /\bAKIA[0-9A-Z]{16}\b/g,
        /\bxox[baprs]-[A-Za-z0-9-]{16,}\b/g,
        /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g
      ]
    },
    {
      key: "emails",
      tag: "EMAIL",
      patterns: [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g]
    },
    {
      key: "taxIds",
      tag: "TAX_ID",
      patterns: [
        /\b(?:NIT|RUT|RFC|EIN|SSN|NIF|CIF|C\.?C\.?)\s*[:#-]?\s*[A-Z0-9.-]{6,20}\b/gi,
        /\b\d{3}-\d{2}-\d{4}\b/g,
        /\b[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{3}\b/g,
        /\b\d{1,2}\.\d{3}\.\d{3}-[\dK]\b/gi
      ]
    },
    {
      key: "cards",
      tag: "CARD",
      patterns: [
        /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
        /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g
      ]
    },
    {
      key: "phones",
      tag: "PHONE",
      patterns: [
        /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\b\d{3}[\s.-])\d{3}[\s.-]?\d{4}\b/g
      ]
    },
    {
      key: "ips",
      tag: "IP",
      patterns: [
        /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g
      ]
    }
  ];

  function escapeRegex(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function maskText(rawText, options) {
    const opts = Object.assign(
      {
        secrets: true,
        envSecrets: true,
        emails: true,
        taxIds: true,
        cards: true,
        phones: true,
        ips: true,
        customTerms: []
      },
      options || {}
    );

    let output = String(rawText || "");
    const valueToToken = new Map();
    const tokenToValue = new Map();
    const counters = {};
    const entries = [];

    function registerToken(tag, original) {
      const clean = String(original || "");
      if (!clean) return clean;
      if (valueToToken.has(clean)) {
        return valueToToken.get(clean);
      }
      counters[tag] = (counters[tag] || 0) + 1;
      const token = "[" + tag + "_" + counters[tag] + "]";
      valueToToken.set(clean, token);
      tokenToValue.set(token, clean);
      entries.push({ token: token, original: clean, category: tag });
      return token;
    }

    // 1. Custom entity terms first (longest first to avoid partial overlaps)
    const customList = (Array.isArray(opts.customTerms) ? opts.customTerms : [])
      .map((s) => String(s || "").trim())
      .filter((s) => s.length >= 2)
      .sort((a, b) => b.length - a.length);

    customList.forEach((term) => {
      const re = new RegExp(escapeRegex(term), "gi");
      output = output.replace(re, (match) => registerToken("ENTITY", match));
    });

    // 1.5 .env secret values & DB connection URIs (keep env key names intact for debugging)
    if (opts.envSecrets) {
      output = output.replace(
        /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^\s'"`]+/gi,
        (match) => registerToken("DB_URL", match)
      );
      output = output.replace(
        /^(\s*[A-Z0-9_]*(?:SECRET|PASSWORD|PASSWD|TOKEN|PRIVATE_KEY|API_KEY|AUTH_KEY|CLIENT_SECRET)[A-Z0-9_]*\s*=\s*)(["']?)([^"'\r\n#]+)(\2)/gim,
        (_full, prefix, quote, val, endQuote) => {
          const trimmed = String(val || "").trim();
          if (!trimmed || /^\[[A-Z_]+_\d+\]$/.test(trimmed)) return _full;
          return prefix + quote + registerToken("ENV_SECRET", trimmed) + endQuote;
        }
      );
    }

    // 2. Built-in structured detectors
    DETECTORS.forEach((det) => {
      if (!opts[det.key]) return;
      det.patterns.forEach((re) => {
        output = output.replace(re, (match) => {
          // Do not double-mask already generated tokens
          if (/^\[[A-Z_]+_\d+\]$/.test(match)) return match;
          return registerToken(det.tag, match);
        });
      });
    });

    return {
      maskedText: output,
      entries: entries,
      tokenCount: entries.length
    };
  }

  function restoreText(aiReplyText, entries) {
    let restored = String(aiReplyText || "");
    const list = Array.isArray(entries) ? entries : [];
    let replacements = 0;

    list.forEach((item) => {
      if (!item || !item.token) return;
      const re = new RegExp(escapeRegex(item.token), "g");
      const matches = restored.match(re);
      if (matches && matches.length > 0) {
        replacements += matches.length;
        restored = restored.replace(re, item.original);
      }
    });

    return {
      restoredText: restored,
      replacements: replacements
    };
  }

  const SAMPLE_PROMPT = [
    "Subject: Contract & API Integration Review - Clinica del Sur S.A.S.",
    "",
    "Hi team, please rewrite this client follow-up email and debug our webhook config:",
    "- Client: Clinica del Sur S.A.S. (NIT: 901.442.810-3)",
    "- Contact: Carlos Mendoza <carlos.mendoza@clinicadelsur.co> | +57 312 555 0199",
    "- Mexico branch RFC: XAXX010101000 | Chile RUT: 76.123.456-K",
    "- Billing server IP: 192.168.42.18",
    "- OpenAI key: sk-proj-9kL2mN4pQ8rS1tU5vW7xY0zA3bC6dE",
    "- GitHub token: ghp_aBcDeFgHiJkLmNoPqRsTuVwXyZ123456",
    "DATABASE_URL=postgres://admin:S3cr3tPass!@10.0.0.5:5432/prod_billing",
    "WEBHOOK_SIGNING_SECRET=live_signing_9988776655"
  ].join("\n");

  global.PromptMaskEngine = {
    maskText: maskText,
    restoreText: restoreText,
    SAMPLE_PROMPT: SAMPLE_PROMPT,
    SAMPLE_CUSTOM_TERMS: "Clinica del Sur S.A.S., Carlos Mendoza"
  };
})(globalThis);
