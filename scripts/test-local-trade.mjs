// node --experimental-strip-types scripts/test-local-trade.mjs
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import {categories,mayQuote,validPair,parsePrice,ceiling,describe} from '../lib/trade.ts'
const catalog=JSON.parse(readFileSync(new URL('../supabase/migrations/20261225082051_local_trade_catalog.sql',import.meta.url),'utf8').split('$seed$')[1])
const a={grade:'Good',size:'256GB',working:'yes',damage:'no',owned:'yes',unlocked:'yes',back:'no'}
let n=0
for(const category of categories){
 const {kind,models}=catalog[category]
 assert.equal(new Set(models.map(m=>m[0])).size,models.length)
 for(const [model,sizes] of models){
  n++
  const device={model,kind,sizes,category}
  const answers={...a,size:sizes[0]??''}
  assert(mayQuote(device,answers),model)
  for(const key of ['damage','working','owned','grade',...(kind==='Phone'?['back','unlocked']:[])])
   assert(!mayQuote(device,{...answers,[key]:'unsure'}))
  if(kind==='Phone')assert(!mayQuote(device,{...answers,back:'yes'}))
  if(sizes.length)assert(!mayQuote(device,{...answers,size:'unsupported'}))
 }
}
assert.equal(n,397)
assert.equal(catalog.iPhones.models.length,26)
assert(!mayQuote(undefined,a))
assert.match(describe({answers:{...a,back:'yes'}}).defects,/Cracks reported/)
assert(validPair(null,null))
assert(!validPair(null,100))
assert(!validPair(101,100))
assert(!validPair(0,1))
assert.equal(parsePrice('185.49'),18549)
assert.equal(ceiling(50000,2500,4500,15000),28000)
console.log(n,'device entries passed eligibility and pricing tests')

