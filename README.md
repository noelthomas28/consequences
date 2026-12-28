# The Department of Consequences

A small private family website. Finish the warning to enter: https://noelthomas28.github.io/consequences/

Plain HTML, CSS and JavaScript, with no build step. Everything personal is encrypted in `data/`.

- `node tools/serve.mjs` previews it at http://localhost:4273. The staff desk saves to memory only there, with the token `test-token`.
- `node tools/test.mjs` walks through every room at every size, and `swift tools/safari.swift` checks the layout in Safari's engine.
- `sh tools/publish.sh "What changed"` checks that nothing personal is readable, then publishes.
