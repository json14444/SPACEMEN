const SOL = 'So11111111111111111111111111111111111111112'
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'

async function request(url, options) {
  const res = await fetch(url, {...options, redirect:'error', signal:AbortSignal.timeout(10000)})
  if (!res.ok) throw Error('HTTP ' + res.status)
  return res.json()
}

export async function quote(key) {
  const params = new URLSearchParams({inputMint:SOL, outputMint:USDC, amount:'1000000000'})
  const q = await request('https://api.jup.ag/swap/v2/order?' + params, {
    headers:{'x-api-key':key}
  })
  const units = Number(q.outAmount)
  if (q.inputMint !== SOL || q.outputMint !== USDC || Number(q.inAmount) !== 1e9 ||
      !Number.isSafeInteger(units) || units <= 0) throw Error('Invalid Jupiter quote')
  return units/1e6
}

export async function balance(wallet) {
  const r = await request(process.env.SOLANA_RPC || 'https://api.mainnet-beta.solana.com', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0', id:1, method:'getBalance', params:[wallet,{commitment:'finalized'}]})
  })
  const n = r.result?.value
  if (!Number.isSafeInteger(n) || n < 0) throw Error('Wallet balance unavailable')
  return n/1e9
}
