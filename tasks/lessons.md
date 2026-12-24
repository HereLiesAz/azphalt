# Lessons

Rules written after corrections. Read before changing validation and package-verification paths.

## 2026-12-24 — Do not verify or decode the same package repeatedly

- `scanPackage` already performs integrity verification. Calling `verifyAzp` first and then `scanPackage` repeats archive verification; parsing with `readAzp` inside the scanner then decompresses the same archive yet again.
- Keep verification and inspection on one decoded result. Return the verified manifest/payload to internal scanner callers rather than unzipping the archive again.
- A validation-only archive is not a distribution artifact: store ZIP entries without compression when the bytes are immediately verified. Keep normal package-writing defaults unchanged.
- Do not increase a test timeout to hide avoidable CPU work. Keep the original timeout and measure the bundled-submission regression; CI reduced it from 6.29s (timeout at 5s) to 0.36s.
