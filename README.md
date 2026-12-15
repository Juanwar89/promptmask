# PromptMask — Reversible Local PII & Secret Scrubber for AI Prompts

[![Cloud QA & E2E](https://github.com/Juanwar89/promptmask/actions/workflows/cloud_workers.yml/badge.svg)](https://github.com/Juanwar89/promptmask/actions/workflows/cloud_workers.yml)

**Live App (Free, Zero Uploads):** https://juanwar89.github.io/promptmask/

Mask emails, phone numbers, Tax/Gov IDs (`NIT`, `RFC`, `RUT`, `SSN`, `EIN`, `NIF`, `CIF`), credit cards/IBANs, IP addresses, API keys (`sk-`, `AIza`, `ghp_`, `AKIA`, JWTs), and custom client/company names **100% locally in your browser** before pasting into ChatGPT, Claude, Gemini, or DeepSeek — then **restore the real values in 1 click** from the AI's reply.

## Why PromptMask?
- **AI chatbots cannot scrub your data before you upload it.** PromptMask runs strictly in browser RAM with zero backend servers.
- **Deterministic Round-Trip Restore:** `[EMAIL_1]`, `[TAX_ID_1]`, and `[ENTITY_1]` stay consistent across the prompt so you can re-hydrate the AI's answer locally.
- **Zero Dependencies:** Plain HTML/CSS/JS verified with 13 Headless Chrome E2E tests in GitHub Actions + offline Python CLI Agent Skill.

## Use as an AI Agent Skill (`SKILL.md` + Zero-Dep Python CLI)
Compatible with Claude Code, Cursor, Codex, Antigravity, and Agensi via [SKILL.md](SKILL.md):
```bash
python scripts/mask_prompt.py mask --in raw.txt --out safe.txt --map .map.json --terms "Acme Corp"
python scripts/mask_prompt.py restore --in ai_reply.txt --out final.txt --map .map.json
```

## Run Automated E2E Tests
```bash
python -m unittest discover -s tests -v
```
