import test from 'node:test'
import assert from 'node:assert/strict'
import {validate,initial,tick} from '../src/strategy.js'
import {quote,balance} from '../src/network.js'
const c = validate({initialUSDC:100,orderUSDC:50,fast:1,slow:2,costBps:20,stopLossPct:2,takeProfitPct:4,intervalSeconds:60})
const buy = () => [100,99,100].reduce((s,p)=>tick(s,p,c).state,initial(c))

test('Moving average crossover and trading costs',()=>{
  const s = buy()
  assert.equal(s.cash,50)
  assert.equal(s.sol,0.499)
  assert.equal(tick(s,101,c).state.trades,1)
})
for (const [price,reason] of [[98,'stop'],[104,'take profit'],[99,'crossover']]) {
  test('Sell on '+reason,()=>{
    const r = tick(buy(),price,c)
    assert.equal(r.action,'SELL / '+reason)
    assert.equal(r.state.sol,0)
    assert.equal(r.state.cash,50+0.499*price*0.998)
  })
}
test('Reject invalid settings and prices',()=>{
  assert.throws(()=>validate({...c,fast:2}))
  assert.throws(()=>validate({...c,orderUSDC:101}))
  for (const p of [0,NaN,-1,Infinity]) assert.throws(()=>tick(initial(c),p,c))
})
test('Read a quote and balance from mocked Jupiter and Solana RPC responses',async t=>{
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    if (options.method === 'POST') {
      assert.equal(JSON.parse(options.body).method,'getBalance')
      return Response.json({result:{value:250000000}})
    }
    const params = new URL(url).searchParams
    assert.equal(params.has('taker'),false)
    return Response.json({...Object.fromEntries(params),inAmount:params.get('amount'),outAmount:'123450000'})
  })
  assert.equal(await quote('test'),123.45)
  assert.equal(await balance('test'),0.25)
})
