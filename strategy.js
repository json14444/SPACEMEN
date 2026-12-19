export function validate(c) {
  for (const key of ['initialUSDC','orderUSDC','fast','slow','intervalSeconds']) {
    if (!Number.isSafeInteger(c[key]) || c[key] < 1) throw Error('Invalid parameter ' + key)
  }
  if (c.fast >= c.slow || c.slow > 10000 || c.orderUSDC > c.initialUSDC ||
      c.intervalSeconds < 5 || c.intervalSeconds > 86400 ||
      ![c.stopLossPct,c.takeProfitPct].every(x => Number.isFinite(x) && x > 0 && x < 100) ||
      !Number.isInteger(c.costBps) || c.costBps < 0 || c.costBps >= 10000)
    throw Error('Check the thresholds and window sizes in config.json')
  return c
}

export function initial(c) {
  return {cash:c.initialUSDC, sol:0, entry:0, prices:[], trades:0}
}

export function tick(state, price, c) {
  if (!Number.isFinite(price) || price <= 0) throw Error('Invalid price')
  const s = {...state, prices:[...state.prices, price].slice(-c.slow-1)}
  const trend = values => {
    const avg = n => values.slice(-n).reduce((a,b)=>a+b,0)/n
    return avg(c.fast) - avg(c.slow)
  }
  const ready = s.prices.length > c.slow
  const previous = ready && trend(s.prices.slice(0,-1))
  const current = ready && trend(s.prices)
  const net = 1 - c.costBps/10000
  let action = ready ? 'HOLD' : 'WARMUP'
  if (s.sol > 0) {
    if (price <= s.entry*(1-c.stopLossPct/100)) action = 'SELL / stop'
    else if (price >= s.entry*(1+c.takeProfitPct/100)) action = 'SELL / take profit'
    else if (ready && previous >= 0 && current < 0) action = 'SELL / crossover'
    if (action.startsWith('SELL')) {
      s.cash += s.sol*price*net
      s.sol = s.entry = 0
      s.trades++
    }
  } else if (ready && previous <= 0 && current > 0 && s.cash >= c.orderUSDC) {
    s.cash -= c.orderUSDC
    s.sol = c.orderUSDC*net/price
    s.entry = price
    s.trades++
    action = 'BUY'
  }
  return {state:s, action, equity:s.cash+s.sol*price}
}
