# Lessons

Rules written after corrections. Read before changing validation and package-verification paths.

## 2026-12-24 — Do not verify or decode the same package repeatedly

- `scanPackage` already performs integrity verification. Calling `verifyAzp` first and then `scanPackage` repeats archive verification; parsing with `readAzp` inside the scanner then decompresses the same archive yet again.
- Keep verification and inspection on one decoded result. Return the verified manifest/payload to internal scanner callers rather than unzipping the archive again.
- A validation-only archive is not a distribution artifact: store ZIP entries without compression when the bytes are immediately verified. Keep normal package-writing defaults unchanged.
- Do not increase a test timeout to hide avoidable CPU work. Keep the original timeout and measure the bundled-submission regression; CI reduced it from 6.29s (timeout at 5s) to 0.36s.


## 2026-12-31 — Compose AAR metadata can require an API minor level

- When Compose Multiplatform artifacts require Android API 37.1+, `compileSdk = 37` is only API 37.0. Use AGP's `compileSdk { version = release(37) { minorApiLevel = 2 } }` DSL and keep `targetSdk`/`minSdk` unchanged. Ensure centralized runners have the matching SDK platform installed before the Android compile task.
- GitHub Actions verified `:checkDebugAarMetadata` and `:compileDebugKotlinAndroid` with the API 37.2 platform installed and JDK 21.

- 2026-12-31: When retiring an app, remove its tracked generated build output and add the output directories to `.gitignore`. Dependabot scans nested `package.json` files in generated `.next/standalone` and server bundles, creating unresolvable update jobs unrelated to the maintained source workspace.

- 2026-12-31: Keep the multi-platform app-release trigger scoped to the Compose app, its workspace packages, Gradle configuration, and version/build scripts. An unfiltered `push` makes docs, workflow trackers, and retired generated output launch release builds unnecessarily.

- 2026-12-31: When Dependabot cannot reconcile a pnpm workspace security update with an override, update the explicit security floor in `pnpm-workspace.yaml` and regenerate the lock with the repository-pinned pnpm version. Verify the resolved package entries in the lockfile; do not hand-edit package integrity or peer-resolution data.

- 2026-12-31: Azphalt uses Kotlin 2.5.0, which CodeQL 2.27.7 cannot analyze. The central CodeQL profile temporarily omits the `java-kotlin` language while retaining Actions and JavaScript/TypeScript scans. Re-enable Kotlin when a supported CodeQL bundle is available; do not disable Kotlin extraction inside a Kotlin-only Java/Kotlin job because the Java extractor then sees no source.
