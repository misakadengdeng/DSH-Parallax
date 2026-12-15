<p align="center">
  <img src="docs/cover.png" alt="DSH-Parallax · Wish-driven Coding" width="420">
</p>

# ◈ DSH-Parallax

## Wish-driven Coding: let AI read your mind.

**Say it in plain words; let the AI figure out the rest.**

*Make a wish. Let AI figure out the details.*

DSH-Parallax is a wish-driven coding helper plugin for DeepSeek Harness (DSH). When a vague wish can be fulfilled several ways with very different results, the main model asks you one concrete, everyday example question — the options carry real draft samples — and turns your answer into a draft task constraint. It only proposes; it never acts for you.

Version: **v0.3.1-alpha.1** (Alpha).

## ✦ Wish-driven Coding: you make the wish, AI finds the way

Writing prompts is humans learning the machine's language. Wish-driven coding flips it:

- **You only make a wish** — in your own words, the way you already speak;
- **AI finds the way to it**: understand the intent, find the disagreement, ask the one question worth asking, form the constraints, then do the work;
- When it isn't sure, it doesn't guess — it gives you one concrete everyday example and lets you judge by instinct.

Parallax is the first step: when a wish has several reasonable interpretations, it asks one concrete example to pin down what you want, then turns the answer into a draft task constraint.

## 💭 Why Parallax?

- You have a great idea in mind, but don't know how to describe it to an AI.
- The AI did exactly what you asked — and got a result completely different from what you pictured.
- You only wanted to solve one problem, and ended up studying how to write prompts.
- Something feels off about the result, but you can't quite put it into words.

We keep learning how to speak so AI can understand us. What if AI were learning to understand us, too?

**This is why Parallax exists.**

> Today, I learn to say what AI can understand.
> Tomorrow, I want technology that lets everyone speak the way they always have.
>
> **Let understanding humans be AI's responsibility.**

## How it works

1. The main model generates 2–5 candidate plans and up to 8 concrete scenes, each mapping every plan to an option (`outcomes`) with a risk level (0/1/2).
2. The plugin picks the one question worth asking: highest `risk` first, then highest information entropy (splits plans most evenly). Risk-0 or unanimous scenes are skipped. **At most one question per user message.**
3. It asks through DSH's native `userQuestions` card. Options may carry a `preview` (≤140 chars of an actual draft or hypothetical effect); two reserved options — "none fit, I'll say it myself" and "not sure yet" — are appended automatically.
4. Your pick becomes a `draft` (selected example, proposed rule, remaining plans, unresolved questions). Free-form input returns `reframe`; "not sure yet" returns `defer`.
5. Everything is `authorized: false`. Options, samples and drafts are preferences, not permission. The plugin performs no external actions, calls no extra model, needs no API key, and stores no answers.

## Install (DSH 0.3.x)

Requires DSH `0.3.0-rc.1`+ with the `tools`, `systemPrompt` and `userQuestions` services (all included in DSH by default). No npm dependencies.

- **Plugin page**: in DSH, **Plugins > Add plugin**, select this directory.
- **Manual**: copy this directory to `~/.dsh/local-plugins/dsh-parallax`, add `"dsh-parallax": "link:<dir>"` to `dependencies` and `"dsh-parallax"` to `dsh.profile.bundles` in `~/.dsh/profiles/desktop/package.json`, create a `node_modules/dsh-parallax` symlink/junction in the profile, restart DSH.

Uninstall: remove `"dsh-parallax"` from `dsh.profile.bundles` and restart. There is no service, database or preference file to clean up.

## Usage

Speak plainly:

1. "Write a ten-character notice for Sunday dinner." — clear request: answer directly, no card.
2. "Want to invite the family for Sunday dinner, time not set yet — how to phrase it?" — at most one concrete example question, then a draft you can edit.
3. "None of them; make it sound like how I talk." — accepts new feedback, does not repeat old options.

Config: `{ guide: false }` turns off the injected system-prompt guidance (the tool stays available).

## Boundary

- At most one question per user message per session; concurrent calls in one session are serialized; a new user message invalidates an old answer.
- The tool takes one string parameter `payload` (JSON with only `goal`, `plans`, `cases`). The model cannot supply answers: `reply` / `evidence` are internal to `core.js`.
- Reserved option labels cannot be used in `cases[].options`.
- Statuses: `ask` / `draft` / `reframe` / `defer` / `skip` / `invalid`.
- Limits: goal/label/rule ≤ 500 chars, plans 1–5, cases ≤ 8, options 1–5 per case, `outcomes.length === plans.length`, preview ≤ 140 chars.

## Development & tests

- `node --test test.js` — 17 tests (algorithm, tool, simulated page), no DSH needed.
- `node build-demo.js` — rebuild `demo.html` from `preview.html.in` + `site.json` + `core.js`.
- `node sdk-test.mjs` / `node runtime-test.mjs` — need `DSH_SDK` pointing at DSH's `node_modules/@deepseek-ai` directory. On the packaged Desktop app (app.asar), run them with Electron's Node mode (`ELECTRON_RUN_AS_NODE=1 "<DSH install dir>/DeepSeek Harness.exe" runtime-test.mjs`).
- Optional `python test-ui.py` — needs Python Playwright + Chrome.

Verified on 2026-12-15 with DSH 0.3.0-rc.1 / Windows 11 / Node 24.11.1.

## Roadmap

Planned, not implemented: wish-style requirement exploration, automatic feasibility analysis, complex-wish decomposition, long-term wish archive, task progress tracking, dynamic prototype generation, automatic result acceptance, dedicated settings panel.

## License

[MIT](./LICENSE)
