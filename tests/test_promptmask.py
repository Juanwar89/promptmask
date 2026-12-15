"""Security hygiene, i18n parity, and Headless Chrome E2E tests for PromptMask."""

from __future__ import annotations

import functools
import http.server
import json
import re
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def find_chromium_binary() -> str | None:
    for cmd in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "msedge"):
        found = shutil.which(cmd)
        if found:
            return found
    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    ]
    for p in candidates:
        if Path(p).is_file():
            return p
    return None


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        return


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


RUNNER_JS = r"""
(async function () {
  const report = { assertions: [], errors: [] };
  function check(name, cond, detail) {
    report.assertions.push({ name, ok: Boolean(cond), detail: detail || "" });
    if (!cond) report.errors.push(name + (detail ? " -> " + detail : ""));
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  try {
    await wait(120);

    // 1. Post-value strip hidden before masking
    const pvBefore = document.getElementById("postValueStrip").classList.contains("is-hidden");
    document.getElementById("loadSampleBtn").click();
    await wait(60);
    const pvAfter = !document.getElementById("postValueStrip").classList.contains("is-hidden");
    check("Post_value_strip_only_after_masking", pvBefore && pvAfter);

    const masked = document.getElementById("maskedOutput").value;
    const entries = window.PromptMaskApp.getEntries();

    // 2. Verify all sensitive tokens scrubbed cleanly
    check("Custom_entities_masked", !masked.includes("Clinica del Sur") && !masked.includes("Carlos Mendoza") && masked.includes("[ENTITY_1]"));
    check("OpenAI_and_GitHub_keys_masked", !masked.includes("sk-proj-") && !masked.includes("ghp_") && masked.includes("[SECRET_1]") && masked.includes("[SECRET_2]"));
    check("Email_and_phone_masked", !masked.includes("carlos.mendoza@clinicadelsur.co") && !masked.includes("312 555 0199") && masked.includes("[EMAIL_1]") && masked.includes("[PHONE_1]"));
    check("Tax_IDs_CO_MX_CL_masked", !masked.includes("901.442.810-3") && !masked.includes("XAXX010101000") && !masked.includes("76.123.456-K") && masked.includes("[TAX_ID_1]"));
    check("IP_address_masked", !masked.includes("192.168.42.18") && masked.includes("[IP_1]"));
    check(
      "Env_and_DB_URL_masked_preserving_key_name",
      masked.includes("DATABASE_URL=[DB_URL_1]") &&
        masked.includes("WEBHOOK_SIGNING_SECRET=[ENV_SECRET_1]") &&
        !masked.includes("S3cr3tPass!") &&
        !masked.includes("live_signing_9988776655"),
      masked
    );
    const copyPayload = window.PromptMaskApp.buildSafeCopyPayload();
    check(
      "Preserve_instruction_prepended_on_copy",
      copyPayload.includes("keep bracketed placeholders") && copyPayload.includes("[EMAIL_1]"),
      copyPayload.slice(0, 140)
    );
    check("Vault_populated", entries.length >= 10, "entries=" + entries.length);

    // 3. Round-trip reversible restore of AI reply
    document.getElementById("tabRestoreBtn").click();
    await wait(40);
    const aiReply = "Dear [ENTITY_2] at [ENTITY_1], we emailed [EMAIL_1] regarding [TAX_ID_1].";
    const aiInput = document.getElementById("aiReplyInput");
    aiInput.value = aiReply;
    aiInput.dispatchEvent(new Event("input", { bubbles: true }));
    await wait(40);
    const restored = document.getElementById("restoredOutput").value;
    check(
      "Reversible_restore_exact",
      restored.includes("Carlos Mendoza") &&
        restored.includes("Clinica del Sur S.A.S.") &&
        restored.includes("carlos.mendoza@clinicadelsur.co") &&
        restored.includes("901.442.810-3"),
      restored
    );

    // 4. Pro license gate
    check("Pro_locked_by_default", window.PromptMaskGate.isProUnlocked() === false);
    const bad = window.PromptMaskGate.activateLocalLicenseKey("PM-PRO-AB12-CD34");
    const good = window.PromptMaskGate.activateLocalLicenseKey("PM-PRO-TEST-01G1");
    check("Pro_gate_works", bad.ok === false && good.ok === true && window.PromptMaskGate.isProUnlocked() === true);

    // 5. EN -> ES toggle
    document.getElementById("langToggleBtn").click();
    await wait(40);
    check("Lang_toggled_to_es", document.documentElement.lang === "es");
  } catch (err) {
    report.errors.push("Exception: " + (err && err.stack ? err.stack : String(err)));
  }

  report.ok = report.errors.length === 0;
  const pre = document.createElement("pre");
  pre.id = "pmReport";
  pre.textContent = JSON.stringify(report);
  document.body.appendChild(pre);
})();
"""


class PromptMaskTestCase(unittest.TestCase):
    def test_security_and_i18n_parity(self) -> None:
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIsNone(re.search(r"<script(?![^>]*\bsrc=)[^>]*>", html, re.I))
        self.assertIsNone(re.search(r"\son[a-z]+\s*=", html, re.I))
        self.assertIsNone(re.search(r"\sstyle\s*=", html, re.I))

        for js_name in ("masker.js", "license_gate.js", "app.js"):
            src = (ROOT / "assets" / js_name).read_text(encoding="utf-8")
            for bad in ("innerHTML", "outerHTML", "insertAdjacentHTML", "document.write(", "eval(", "new Function("):
                self.assertNotIn(bad, src, f"Forbidden '{bad}' in {js_name}")

        app_src = (ROOT / "assets" / "app.js").read_text(encoding="utf-8")
        en_block = re.search(r"\ben:\s*\{(.*?)\n\s*\},\s*\n\s*es:", app_src, re.S)
        es_block = re.search(r"\bes:\s*\{(.*?)\n\s*\}\s*\n\s*\};", app_src, re.S)
        self.assertIsNotNone(en_block)
        self.assertIsNotNone(es_block)
        en_keys = set(re.findall(r"^\s*([A-Za-z0-9_]+)\s*:", en_block.group(1), re.M))
        es_keys = set(re.findall(r"^\s*([A-Za-z0-9_]+)\s*:", es_block.group(1), re.M))
        self.assertEqual(en_keys, es_keys)

    def test_reversible_masking_in_headless_chrome(self) -> None:
        browser = find_chromium_binary()
        if not browser:
            self.skipTest("Chrome/Edge not installed")

        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp)
            shutil.copytree(ROOT / "assets", work / "assets")
            (work / "_runner.js").write_text(RUNNER_JS, encoding="utf-8")
            idx = (ROOT / "index.html").read_text(encoding="utf-8")
            (work / "index_e2e.html").write_text(
                idx.replace("</body>", '  <script src="./_runner.js"></script>\n</body>'),
                encoding="utf-8",
            )

            handler = functools.partial(QuietHandler, directory=str(work))
            httpd = ReusableTCPServer(("127.0.0.1", 0), handler)
            port = httpd.server_address[1]
            t = threading.Thread(target=httpd.serve_forever, daemon=True)
            t.start()
            try:
                with tempfile.TemporaryDirectory() as prof:
                    dom = subprocess.check_output(
                        [
                            browser,
                            "--headless=new",
                            "--no-sandbox",
                            "--disable-dev-shm-usage",
                            "--disable-gpu",
                            "--no-first-run",
                            f"--user-data-dir={prof}",
                            "--virtual-time-budget=8000",
                            "--dump-dom",
                            f"http://127.0.0.1:{port}/index_e2e.html",
                        ],
                        text=True,
                        encoding="utf-8",
                        errors="replace",
                        timeout=25,
                    )
                m = re.search(r'<pre id="pmReport">(.*?)</pre>', dom, re.S)
                self.assertIsNotNone(m, f"Missing report:\n{dom[:1200]}")
                raw = (
                    m.group(1)
                    .replace("&quot;", '"')
                    .replace("&amp;", "&")
                    .replace("&lt;", "<")
                    .replace("&gt;", ">")
                )
                rep = json.loads(raw)
                self.assertTrue(rep["ok"], f"PromptMask E2E errors:\n{json.dumps(rep, indent=2)}")
                self.assertEqual(len(rep["assertions"]), 13)
            finally:
                httpd.shutdown()
                httpd.server_close()

    def test_agent_skill_cli_mask_and_restore_roundtrip(self) -> None:
        skill_md = (ROOT / "SKILL.md").read_text(encoding="utf-8")
        self.assertIn("name: promptmask", skill_md)
        cli = ROOT / "scripts" / "mask_prompt.py"
        self.assertTrue(cli.is_file())

        raw_sample = (
            "Client: Clinica del Sur S.A.S. (NIT: 901.442.810-3)\n"
            "Contact: carlos@clinicadelsur.co | sk-ant-api03-abcdefghijklmnopqrstuvwx\n"
            "DATABASE_URL=postgres://admin:S3cr3tPass!@10.0.0.5:5432/prod_billing\n"
            "WEBHOOK_SIGNING_SECRET=whsec_99887766554433221100\n"
        )
        with tempfile.TemporaryDirectory() as tmp:
            in_file = Path(tmp) / "raw.txt"
            masked_file = Path(tmp) / "masked.txt"
            map_file = Path(tmp) / "map.json"
            restored_file = Path(tmp) / "restored.txt"
            in_file.write_text(raw_sample, encoding="utf-8")

            subprocess.run(
                [
                    sys.executable,
                    str(cli),
                    "mask",
                    "--in",
                    str(in_file),
                    "--out",
                    str(masked_file),
                    "--map",
                    str(map_file),
                    "--terms",
                    "Clinica del Sur S.A.S.",
                ],
                check=True,
            )
            masked_txt = masked_file.read_text(encoding="utf-8")
            self.assertIn("[ENTITY_1]", masked_txt)
            self.assertIn("[EMAIL_1]", masked_txt)
            self.assertIn("[DB_URL_1]", masked_txt)
            self.assertIn("[ENV_SECRET_1]", masked_txt)
            self.assertNotIn("carlos@clinicadelsur.co", masked_txt)
            self.assertNotIn("S3cr3tPass!", masked_txt)
            self.assertNotIn("sk-ant-api03", masked_txt)

            subprocess.run(
                [
                    sys.executable,
                    str(cli),
                    "restore",
                    "--in",
                    str(masked_file),
                    "--out",
                    str(restored_file),
                    "--map",
                    str(map_file),
                ],
                check=True,
            )
            self.assertEqual(restored_file.read_text(encoding="utf-8"), raw_sample)


if __name__ == "__main__":
    unittest.main()
