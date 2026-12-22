# DSH-Parallax · 0.5.0-beta.1

[中文 and full JSON example](README.md) · [Test scope](TESTING.md)

Clarify an expressed goal through a concrete example. The main agent proposes alternatives and does the work. Parallax asks at most once per user message and returns a scoped, revisable requirement snapshot. Discovering opportunities in source material belongs to Latent. A choice never grants permission to act.

## Install, upgrade and roll back

Download dsh-parallax-0.5.0-beta.1.zip from the [prerelease](https://github.com/misakadengdeng/DSH-Parallax/releases/tag/v0.5.0-beta.1), check SHA256SUMS and extract it. In DSH Desktop use Plugins → Add plugin, select the dsh-parallax folder containing package.json and cordis.patch.yml, enable and restart. Check for parallax_review. Keep your previous folder and settings, disable the previous instance before upgrading, and reverse those steps to roll back to [alpha.2](https://github.com/misakadengdeng/DSH-Parallax/tree/v0.4.0-alpha.2). Session memory does not survive reloads.

No new runtime dependencies or API keys. Requires tools, userQuestions and systemPrompt. Node 20, 22 and 24 were tested for plugin logic. Official DSH 0.3.0-rc.1 and rc.4 services ran on Node 24 with scripted answers. Desktop installation and live model behavior remain unverified.

## Usage

Ask to organize photos. Choose all three family photos, then group by location. Change one choice, withdraw it on a revision card or defer. Custom text such as “colors from the first, layout from the second” stays pending until the agent shows a combined option and you select it. Open demo.html for a standalone preview.

Set guide to false for no system guidance, continuity to false for single turns only, timeoutMs to a positive millisecond limit (default 120000). Decisions stay in the same session object, up to four tasks and eight dimensions per task. Labels over 80 UTF-16 units cannot be saved. Replacing a decision retires its previous value even on save failure. Canceling or deferring a comparison leaves it intact.

## Integration

Pass one payload JSON string. See example.json for legacy syntax and README.md for v2. Use stable plan and option IDs in v2. Send the full matrix each time, adjusting zero-based outcomes when reordering. Start with flow.action=start. Continue with action=continue, taskId and baseRev from continuity.rev. Add revise with the case ID to change or withdraw a choice. Close with flow alone containing action=close and taskId. Restore missing mappings on needMapping. Reconfirm changed semantics. Discard stale revisions. Use dependsOn for case dependencies and parts for visible combined features. Never synthesize a reply.

Inspect snapshot.requirements, open, relations and assumptions. Only native selections become confirmed. Numeric conflict detection is limited to explicit Chinese count labels for the same subject and unit. A limited candidate catalog cannot establish a logical contradiction. All tool results carry authorized=false. Checks default to unknown with manual instructions. Only a trusted synchronous host callback resolveEvidence(taskId,rev,id) may supply an independently observed, complete, artifact-bound exact value. No model evidence is accepted. See TESTING.md for development checks. MIT.
