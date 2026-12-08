# @redkern/node-red-review

In-editor review mode for Node-RED. It compares the current editor state with the deployed flow state and shows node-level changes without modifying flows or exposing credentials.

## Baselines

- `deployed` — deployed `/flows` state (available without Projects)
- `HEAD` — active Project's `flows.json` at HEAD
- `commit` — selected commit from active Project history

## Editor

Open the **Review** sidebar from the Node-RED sidebar or register the actions:

- `redkern-review:toggle`
- `redkern-review:next`
- `redkern-review:prev`
- `redkern-review:baseline`
