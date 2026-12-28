# LFM3-1.7B Abliterated Q4_K_M

A signed Azphalt on-device model asset for the Rifling local assistant/agent.

- **Weights:** [mradermacher/LFM3-1.7B-abliterated-i1-GGUF](https://huggingface.co/mradermacher/LFM3-1.7B-abliterated-i1-GGUF)
- **File:** `LFM3-1.7B-abliterated.i1-Q4_K_M.gguf`
- **Format/runtime:** GGUF, `llama.cpp`
- **Quantization:** imatrix Q4_K_M
- **Remote size:** 1,099,628,768 bytes
- **SHA-256:** `6422e74cb82823cfd629589b28bddd83b841c534622bc93fa34ab37f1d46a1e4`
- **Minimum RAM:** 4 GiB total device RAM; the host may require more based on runtime memory pressure.
- **Execution:** on-device, CPU. This package does not define a hosted endpoint and does not send prompts to a model provider.

The GGUF is not bundled in this submission. The host downloads it from Hugging Face and verifies the SHA-256 before use.

## Provenance

The weights are based on Liquid AI's LFM3-1.7B, abliterated by FrostWolfAI, then converted to an importance-matrix GGUF quantization by mradermacher. The upstream model page identifies the checkpoint as abliterated/Heretic/ARA and advertises llama.cpp compatibility.

## License

The weights are under **LFM Open License v1.0**, not MIT or Apache-2.0. The license permits commercial use only for entities that do not exceed the stated US$10 million annual-revenue threshold; commercial use above that threshold is not licensed. Qualified non-profit/research exceptions are defined in the license. Read the full `LICENSE` before using or redistributing the weights.

The `modelLicense.commercialUse` flag is intentionally omitted from the manifest because the license's conditional threshold cannot be represented accurately by a single boolean. The full license URL and attribution are supplied in `modelLicense`.
