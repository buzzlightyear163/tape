# TAPE

Tap the tape. Get paid. A free tap game on live Solana prices. The daily top 10 is paid in SOL.

- `public/` the game and the proof page
- `api/stream.js` one shared price stream for all players
- `supabase/` database rules and server functions (prices, login, payout)

Hits are decided in the database from recorded prices, never in the browser.
