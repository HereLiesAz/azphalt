# LFM3-1.7B AtomicChat Uncensored AD-Q4_K_M

A signed Azphalt on-device model asset for the Rifling local assistant/agent.

- **Weights:** [AtomicChat/LFM3-1.7B-Uncensored-GGUF](https://huggingface.co/AtomicChat/LFM3-1.7B-Uncensored-GGUF)
- **File:** `LFM3-1.7B-Uncensored-AD-Q4_K_M.gguf`
- **Format/runtime:** GGUF, `llama.cpp`
- **Quantization:** AtomicChat AD-Q4_K_M (5.20 bits per weight, as reported by the model card)
- **Remote size:** 1,132,208,000 bytes
- **SHA-256:** `b22df65673b54ed326f18f74826d76f3b65dadc237ffd6306cd52be04544827d`
- **Pinned upstream revision:** `8851ef23eecf16f8d1bae46408cccd4249284bad`
- **Minimum RAM:** 4 GiB total device RAM; the host may require more depending on runtime memory pressure.
- **Execution:** on-device, CPU. This package does not define a hosted endpoint and does not send prompts to a model provider.

The GGUF is not bundled in this submission. The host downloads it from the immutable Hugging Face revision and verifies SHA-256 before use.

## Provenance

The base model is Liquid AI's LFM3-1.7B. AtomicChat describes its uncensored variant as a projected rank-1 LoRA direction derived from harmful versus harmless activations, with the harmless component projected out, baked into the weights at W*=2.0, then AD-quantized.

## License

The weights are under **LFM Open License v1.0**, not MIT or Apache-2.0. Commercial use is conditioned on the user or legal entity not exceeding US$10 million in annual revenue. Commercial use by an entity at or above that threshold is not licensed. Qualified non-profit exceptions are defined in the license. Read the full `LICENSE` before use.

The manifest intentionally omits `modelLicense.commercialUse`: the conditional revenue threshold cannot be represented accurately by a single boolean.
