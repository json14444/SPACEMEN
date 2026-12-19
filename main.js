import {readFileSync, mkdirSync, writeFileSync, renameSync, existsSync, appendFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import {validate, initial, tick} from './strategy.js'
import {balance, quote} from './network.js'

const c = validate(JSON.parse(readFileSync(new URL('../config.json',import.meta.url),'utf8')))
function report(s,p) {
  const result = tick(s,p,c)
  const {state,action,equity} = result
  const row = {time:new Date().toISOString(),price:p,action,cash:state.cash,sol:state.sol,equity}
  console.log(row.time, p.toFixed(3), action.padEnd(18), state.sol.toFixed(6),'SOL |',equity.toFixed(2),'USDC')
  return {state,row}
}

async function paper() {
  const key = process.env.JUP_API_KEY
  if (!key) throw Error('Set JUP_API_KEY in .env')
  mkdirSync('data',{recursive:true})
  const file = 'data/state.json'
  let s = initial(c)
  let last = 0
  if (existsSync(file)) {
    const saved = JSON.parse(readFileSync(file,'utf8'))
    if (JSON.stringify(saved.config) !== JSON.stringify(c)) throw Error('Configuration changed. Rename the data folder to start a new session.')
    s = saved.state
    last = saved.last
  }
  const interval = c.intervalSeconds*1000
  while (true) {
    await delay(Math.max(1,last+interval-Date.now()))
    let p
    try { p = await quote(key) }
    catch (e) {
      console.warn('Skipped cycle',e.message)
      if (['HTTP 401','HTTP 403'].includes(e.message)) throw Error('Check your Jupiter API key')
      await delay(interval)
      continue
    }
    if (Date.now()-last > interval*2) s.prices = []
    const {state,row} = report(s,p)
    s = state
    last = Date.now()
    writeFileSync(file+'.tmp',JSON.stringify({config:c,state:s,last}))
    renameSync(file+'.tmp',file)
    appendFileSync('data/history.jsonl',JSON.stringify(row)+'\n')
  }
}

async function main(mode) {
  if (mode === 'wallet') return console.log(c.wallet,await balance(c.wallet),'SOL')
  console.log('SPACEMEN  /  SOL-USDC  /  SIMULATION')
  if (mode === 'paper') return paper()
  if (mode !== 'demo') throw Error('Unknown mode')
  let s = initial(c)
  for (const p of [108,107,106,105,104,103,102,101,103,106,108,111,108,105,101,99,97,96,98,101,104,100])
    s = report(s,p).state
  console.log(s.trades,'simulated trades on synthetic data')
}
main(process.argv[2]).catch(e => {console.error(e.message); process.exitCode = 1})
