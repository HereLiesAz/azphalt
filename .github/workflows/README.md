# Repository automation

<!-- central-workflow-outcomes:begin -->
## Workflow outcomes

Latest completed execution across refs. Append `&view=json` to a badge URL for the exact executor, run/attempt and links; `&view=run` opens the archive when available, otherwise native Actions.
Central outcomes and logs live on this repository's `workflow-outcomes` branch: `runs/<run-id>/<attempt>/` (primary) or `runs/1504479950/<run-id>/<attempt>/` (secondary). Local CI logs stay in native Actions.
After cloning a starter, verify the badge URL uses the new repository ID and confirm it in JSON when an outcome exists; sync refreshes inherited badge IDs. [Live progress and log delivery](https://github.com/HereLiesAz/workflows/blob/main/docs/WORKFLOW_OUTCOMES.md#live-progress-subscriptions) are relayed by the Worker without a reporting Actions run.
Central hand-off tracker runs do not count as execution. Reusable workflows are reported by their callers.
A grey unknown badge means no recorded outcome. No logs are stored in this README.

| Workflow | Execution | Outcome |
| --- | --- | --- |
| App Release | Central | [![Latest outcome](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fapp-release.yml)](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fapp-release.yml&view=run) |
| CI | Central | [![Latest outcome](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fci.yml)](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fci.yml&view=run) |
| CodeQL Advanced | Central | [![Latest outcome](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fcodeql.yml)](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fcodeql.yml&view=run) |
| Deploy Docs | Local | [![Latest outcome](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fdeploy-docs.yml)](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fdeploy-docs.yml&view=run) |
| Deploy Storefront | Central | [![Latest outcome](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fdeploy-storefront.yml)](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fdeploy-storefront.yml&view=run) |
| Propose verified A2A agents for signed Azphalt publication | Central | [![Latest outcome](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fpromote-searcha2a.yml)](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fpromote-searcha2a.yml&view=run) |
| Sync registry from extension repos | Central | [![Latest outcome](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fregistry-sync.yml)](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Fregistry-sync.yml&view=run) |
| Release | Central | [![Latest outcome](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Frelease.yml)](https://workflows.hereliesaz.workers.dev/outcome/1296954472?workflow=.github%2Fworkflows%2Frelease.yml&view=run) |

<!-- central-workflow-outcomes:end -->
