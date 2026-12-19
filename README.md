# SPACEMEN

SPACEMEN is a Solana paper trading bot for SOL/USDC. Run an offline demo or follow Jupiter quotes with a simulated portfolio. The bot logs each decision and saves its position between sessions.

## Trading wallet

**Public address**

```text
CrNM916PF2ZC5ZSAbXaqtQ33dAiyKn25onD7qUcXZ3AL
```

[View the wallet on Solana Explorer](https://explorer.solana.com/address/CrNM916PF2ZC5ZSAbXaqtQ33dAiyKn25onD7qUcXZ3AL)

The wallet command reads the public SOL balance. Paper trading uses a separate virtual balance. **SPACEMEN never signs or submits transactions.** Never enter a private key or recovery phrase.

## Quick start

Install [Node.js](https://nodejs.org/) 22.14 or later with npm. Open a terminal in the folder containing `package.json`. The project uses only built-in Node.js modules.

```sh
npm start
npm test
```

The demo replays 22 synthetic prices in memory. Each line shows the UTC timestamp, price in USDC per SOL, action, SOL holdings and total portfolio value in USDC. The tests run offline with mocked network responses.

## Paper trading with live quotes

1. Get an API key from the [Jupiter portal](https://portal.jup.ag/).
2. Copy `.env.example` to `.env` once. In PowerShell, run `Copy-Item .env.example .env`. On macOS or Linux, run `cp .env.example .env`.
3. Paste your API key after `JUP_API_KEY=` in `.env`. Keep this file private.
4. Run `npm run paper`. Press Ctrl+C to stop.

Run `npm run wallet` separately to check the SOL balance without a Jupiter key. This sends the public address to the configured Solana RPC endpoint, which defaults to mainnet.

## Strategy

The bot compares two simple moving averages. With the default settings, it needs nine consecutive quotes to detect the first crossover.

- **WARMUP** collects enough prices to compare the current averages with the previous pair.
- **BUY** opens one position when the fast average crosses above the slow average and enough cash is available.
- **SELL** closes the entire position when the fast average crosses below the slow average or the price reaches a stop-loss or take-profit threshold relative to entry.
- **HOLD** leaves the portfolio unchanged.

Edit `config.json` before starting a session. The defaults are examples for simulation.

| Setting | Default | Purpose |
| --- | ---: | --- |
| initialUSDC | 1000 | Starting virtual balance in USDC |
| orderUSDC | 50 | USDC spent per purchase |
| fast / slow | 3 / 8 | Moving average windows in quotes |
| stopLossPct | 2 | Percentage drop from entry that triggers a sale |
| takeProfitPct | 4 | Percentage gain from entry that triggers a sale |
| costBps | 15 | Simulated cost of 0.15% per trade |
| intervalSeconds | 60 | Delay between quotes |

## Session management

- `data/state.json` stores the portfolio and recent prices. Run `npm run paper` again to resume.
- `data/history.jsonl` records one JSON object per valid quote. The `equity` field includes cash and the current value of SOL holdings.
- To change settings or reset the portfolio, stop the bot and rename the `data` folder to preserve your history. Run one instance per folder.
- The bot skips failed requests. After a gap longer than two intervals, it rebuilds the moving averages while keeping any open position. For HTTP 401 or 403, check your Jupiter key before restarting.

## Limitations

SPACEMEN uses a [Jupiter quote](https://developers.jup.ag/docs/swap/order-and-execute) for selling 1 SOL for USDC as a reference price in both directions. The simulation applies a fixed trading cost. Actual network fees, liquidity and execution prices may differ. The bot checks exit thresholds only when it receives a quote, so prices can move past those thresholds between checks. Simulated results do not predict future returns.

The wallet command uses the Solana [getBalance RPC method](https://solana.com/docs/rpc/http/getbalance).
