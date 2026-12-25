## Workflow outcomes and events

Before polling GitHub, read what the repo already records.

- **Where to look:** `.github/workflows/README.md` lists outcomes by original workflow (Execution: Central or Local). Append `&view=json` to a badge URL for the exact `execution_repository`, `run_id`, `attempt`, `run_url` and, when available, `logs_url`. Append `&view=run` for the stored outcome/log directory or native execution. After cloning a template, verify the badge URL uses the new repository ID and confirm it in JSON when an outcome exists.
- **Logs:** central outcomes and logs live on the original repository's `workflow-outcomes` branch under `runs/<run-id>/<attempt>/` (primary) or `runs/1504479950/<run-id>/<attempt>/` (secondary). Use the JSON or terminal Check Run rather than guessing the path. Concatenate numbered ZIP parts if needed. Local CI logs remain in native Actions. A green hand-off tracker is not a green execution; a pending archive is not missing or failed.
- **Live reporting:** subscribe to the PR (`subscribe_pr_activity`) where available and use [the Worker progress stream](https://github.com/HereLiesAz/workflows/blob/main/docs/WORKFLOW_OUTCOMES.md#live-progress-subscriptions) for run/job lifecycle and archive updates. Reconnect with the last sequence; identify runs by execution repository, run ID and attempt. Never put bearer credentials in URLs. Do not poll, sleep, add a reporting workflow, or dispatch a duplicate run just to get results.
- **Execution:** ordinary CI stays in the target repository; the Worker directly dispatches eligible registered central workflows without a runner-bound gateway. The secondary account is CodeQL-only overflow, not another controller; do not copy central secrets or choose an executor in target workflow requests.
- **How automation works here:** workflows are centralized in `HereLiesAz/workflows` (public; you need no access to it and should not ask for it, everything you need is in this section). The files in `.github/workflows/` are trackers that only hand off. The real source lives in the controller's `registry/<repository-id>/`. A Worker (`workflows.hereliesaz.workers.dev`) receives this repo's webhooks, matches them to the registered triggers and dispatches the shared implementation. Results return as commit statuses and Check Runs on the commit. This repo's own CI (one workflow, the only one allowed to stay local; it reports with the `ci-report` action) runs in this repo, and its progress is on the controller's `ci-status` branch under `repositories/<repository-id>.json`.
- **Rules:** you MUST use the generalized workflows. Do not add a new workflow file here to get new automation: sync rejects an unregistered workflow file, and editing a tracker changes nothing that runs. Do not hard-code a repository name, copy a central secret, or choose an executor. At most one local CI per repository.
- **Setting up or changing a workflow:** submit the capability to `HereLiesAz/workflows` (use its "Generalized workflow submission" issue form, or a PR built from `templates/generalized-workflow.yml`). The workflow must declare `# workflow-policy: generalized-v1` and a generic `# workflow-purpose:`, take a required `target_repository` input, parameterize every repository-specific path, branch, package ID and artifact, declare each secret as `# required-secret: NAME | purpose` (reuse names from `policy/workflow-policy.json#secret_catalog`) and start with a `policy_secret_preflight` job. Scripts and composite actions that belong to this project stay here; the central run checks this repo out at the triggering SHA. After it merges, run "Sync repository workflows" (`sync-repository.yml`) for this repo. Full rules: https://github.com/HereLiesAz/workflows/blob/main/docs/WORKFLOW_POLICY.md and https://github.com/HereLiesAz/workflows/blob/main/docs/REPOSITORY_ONBOARDING.md.
- **Where a failure is:** a central run executes in the controller's Actions (or the overflow `Azcamehere/workflows-overflow`), never here. Read its archived log on `workflow-outcomes` (above) before opening the controller. A failed sync is a `sync-repository` run in the controller.
- **Bots:** summaries and "review unavailable" notices are information, not tasks. Act only on a finding you have verified.
- **Honesty:** if you could not run a check, say so. A pending check is not a passing one.

# Notes for agents working in this repository

## Versioning

`version.properties` at the root is the single source of truth for the version of the **apps** — the
Android store app, the desktop builds, and the web store. Format `a.b.c.d`. Full details in
[RELEASING.md § Versioning the apps](RELEASING.md#versioning-the-apps).

Three rules that apply to you:

1. **Bump the minor when you add a feature or a function.** In the same change that adds it, run
   `node tools/version.mjs bump --minor` and commit the result. `c` and `d` are automatic — a
   compile moves them, so never bump those by hand. `a` is the owner's alone: do not touch it, and
   do not run `bump --major` unless asked to in so many words.
2. **Never hand-edit `version.properties`, and never hardcode a version anywhere else.** Read it
   from that file. `tools/version.mjs` is its only writer.
3. **There is exactly one `version.properties`, at the repository root, and everything reads it.** Not
   one per module, not a second one "just for" a subproject — every such copy has drifted from the real
   one within a release. If you add a module that has a version, derive it (`rootProject.version` in
   Gradle, `readVersion()` from `tools/version.mjs` in Node) rather than writing a number down.
   Anything built from one commit must report the same version as everything else built from it, which
   is why `app-release.yml` bumps once and every build job checks out the commit that bump produced.
   That workflow (and the npm `release.yml`/`publish-package.yml`) is centrally maintained in
   `HereLiesAz/workflows`; the central sync commits only a tracker for each at its original path under
   `.github/workflows/`, and never writes `version.properties` — `tools/version.mjs` stays its only
   writer. See RELEASING.md.

The npm packages (`@azphalt/*`) are a separate scheme owned by Changesets — a package release does
not move `version.properties`, and a build does not move a package version.

## Dependencies

Everything uses its **latest stable release, at minimum**: npm packages, pnpm, the Node floor (current
LTS), GitHub Actions, Gradle, Kotlin, AGP, Compose, and Android/Java libraries. A newer pre-release is
acceptable; an older release is not. Dependabot (`.github/dependabot.yml`) proposes updates weekly for
the npm workspace, `apps/storefront-cmp` and the Actions.

- When you add a dependency, add its latest stable version. When you touch a manifest, bring what you
  touched up to date.
- pnpm 11+ reads settings only from `pnpm-workspace.yaml`. Security `overrides` and `allowBuilds` live
  there; a `"pnpm"` field in `package.json` is silently ignored.
- The `create-azphalt` templates are dependencies too: keep their ranges and the release workflow they
  generate on the same versions as the repository.

<!-- entire-agent:begin -->
Read .entire/agent-guide.md for this repository's workflow, source inspection, and verification guidance.
@.entire/agent-guide.md
<!-- entire-agent:end -->
