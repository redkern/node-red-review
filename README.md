# @redkern/node-red-review

Review Node-RED flow changes in the editor without modifying the flow. The plugin compares nodes by ID and reports additions, removals, property changes, movement, rewiring, tab/subflow changes, and code diffs. Credentials are excluded from comparisons and summaries.

## Requirements and installation

- Node.js 22.x, 24.x, or 26+
- Node-RED 4.1.x or 5.x

Install the package in the Node-RED user directory, then restart Node-RED:

```sh
cd ~/.node-red
npm install @redkern/node-red-review
```

The editor plugin is enabled by the package metadata; no custom Node-RED settings are required.

## Baselines

- `HEAD` — default when Projects is enabled; compares the active project's committed `flows.json` with the current editor state.
- `commit` — compares with a selected commit from the active project's history.
- `Deployed` — compares with the runtime's deployed `/flows` state and is available without Projects.

Projects baselines are only offered when Projects is enabled and a project is active. The current editor state includes undeployed edits. Diff calculation runs in a Web Worker where supported.

When `flow-atlas` has produced `atlas/atlas.json` in the active project, the `HEAD` review also shows resource additions/removals relative to the deployed Atlas file. Atlas changes are informational and exclude undeployed flow edits.

## Using Review

Open the **Review** sidebar. Use the filters to hide moved-only nodes, limit results to the current tab, or select a node type. Select a change to reveal it on the canvas and inspect before/after properties or code. Deleted nodes include their former tab and canvas position.

Available editor actions:

- `redkern-review:toggle`
- `redkern-review:next`
- `redkern-review:prev`
- `redkern-review:baseline`

**Copy summary** copies a Markdown overview of counts, changed tabs, nodes, and Atlas resources. It does not include code or property values.

## Development checks

```sh
npm ci
npm run check
```
- `redkern-review:baseline`
