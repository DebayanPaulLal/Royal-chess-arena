# Royal Chess Arena

## Publish on GitHub Pages
1. Create a public GitHub repository.
2. Add file > Upload files: upload everything in this folder, then Commit.
3. Settings > Pages > Deploy from a branch > main, / (root) > Save.
4. Open the link GitHub shows after a minute or two.

## Turn on online play
1. Create a project at supabase.com.
2. SQL Editor: paste all of supabase.sql and Run.
3. Copy the Project URL and the anon (publishable) key into config.js. Never use the service_role key.
4. Upload the new config.js.
To test on one computer, use a normal window and a private window.

## Limits
- Not yet tested in a browser or against Supabase.
- The server controls turns, seats and clocks. Move legality and checkmate are checked in the browser, so a modified client could cheat.
- Move labels are approximations (depth 12), not Chess.com's method. Brilliant is a simple piece-sacrifice heuristic; Book covers only a few openings.
- Needs internet: chess.js, Stockfish, fonts and piece images load from public hosts.
- Piece images: Wikipedia set by Colin M.L. Burnett (CC BY-SA 3.0), served by chessboardjs.com.
