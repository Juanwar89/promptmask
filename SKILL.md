---
name: promptmask
description: Reversibly anonymize client names, Tax IDs (NIT, RFC, RUT, EIN, SSN, NIF/CIF), emails, phones, cards/IBANs, IPv4s, .env secrets, DB connection URIs, and API keys locally before sending prompts or logs to cloud LLMs, then restore exact real values locally in 1 command.
---

# PromptMask — Reversible Local Prompt Anonymizer Agent Skill

Use this skill before pasting client contracts, `.env` files, support tickets, or production logs into ChatGPT, Claude, or Gemini — and again afterward to re-hydrate the LLM's clean response back with the real values locally.

## Zero-Dependency CLI Usage

Run directly with Python 3.10+ (pure stdlib — zero third-party packages):

```bash
# Step 1: Mask sensitive values locally and keep map.json on disk (never send map.json to any LLM)
python scripts/mask_prompt.py mask --in raw_prompt.txt --out safe_prompt.txt --map .promptmask_map.json --terms "Acme Corp,Jane Doe"

# Step 2: Send safe_prompt.txt to your LLM, save the response as ai_reply.txt

# Step 3: Restore real client names, Tax IDs, and tokens locally
python scripts/mask_prompt.py restore --in ai_reply.txt --out final_reply.txt --map .promptmask_map.json
```

## What Gets Masked Automatically
- **API Keys & Secrets (`[SECRET_N]`):** OpenAI/Stripe (`sk-`), Anthropic (`sk-ant-`), Stripe webhooks (`whsec_`), Google (`AIza`), GitHub (`ghp_`, `github_pat_`), AWS (`AKIA`), Slack (`xox*`), JWTs (`eyJ...`)
- **`.env` Secrets & DB URIs (`[ENV_SECRET_N]`, `[DB_URL_N]`):** Keeps env variable names intact while masking secret values and `postgres://` / `mysql://` / `mongodb://` / `redis://` URIs
- **PII & Tax IDs (`[EMAIL_N]`, `[TAX_ID_N]`, `[CARD_N]`, `[PHONE_N]`, `[IP_N]`):** US SSN/EIN, Colombia NIT, Mexico RFC, Chile RUT, Spain NIF/CIF, IBANs, credit cards, phones, and IPv4 addresses
- **Custom Terms (`[ENTITY_N]`):** Any comma-separated client or company names via `--terms`

## Browser App & Pro Presets
- **Live Browser App (100% RAM-local):** https://juanwar89.github.io/promptmask/
- **Guide (How to Anonymize Prompts for ChatGPT & Claude):** https://juanwar89.github.io/promptmask/anonymize-for-chatgpt-claude.html
- **Source (MIT):** https://github.com/Juanwar89/promptmask
