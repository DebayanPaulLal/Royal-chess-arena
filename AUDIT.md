# Engine audit, 26 Dec 2026
Method: source review plus a Node test of the UCI parser with made-up input lines. No engine or browser was available, so nothing below was run with Stockfish.

| Area | Original code | After fix |
|---|---|---|
| Stockfish integration | FAIL: loaded `stockfish.js` (not WASM), no uci/isready handshake | NOT TESTED: `engine.js` tries `stockfish.wasm.js`, falls back to `stockfish.js` |
| Real engine evaluation | No random values found; scores parsed from `info ... score cp/mate` | NOT TESTED live. Finished games are set directly (1-0, 0-1, 0.0) |
| Evaluation bar | FAIL: kept the old number while a new position was unanalysed | Parser sign/mate PASS (simulated input). Display NOT TESTED |
| Move classification | FAIL: a lost forced mate could go unmarked as Miss | NOT TESTED. Book (small list) and Forced (legal-move count) do not use the engine |
| Brilliant detection | FAIL: rejected sacrifices in already-winning positions; heuristic only | Still FAIL as a reliable detector: simple material-offer test |
| Mobile performance | FAIL risk: history replayed repeatedly; old analysis never stopped | NOT TESTED |
| GitHub Pages | Cross-origin WASM loading not handled | NOT TESTED |

Source: Stockfish.js 10.0.2 (niklasf, GPL-3.0) from cdnjs. Run `audit.html` on your site to get real output.
