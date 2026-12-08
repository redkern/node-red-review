# @redkern/node-red-review

In-editor review mode for Node-RED. It compares the current editor state with the deployed flow state and shows node-level changes without modifying flows or exposing credentials.

## Baselines

- `deployed` — deployed `/flows` state (available without Projects)
- `HEAD` and `commit` — reserved for Projects integration

## Editor

Open the **Review** sidebar from the Node-RED sidebar or register the actions:

- `redkern-review:toggle`
- `redkern-review:next`
- `redkern-review:prev`
- `redkern-review:baseline`
