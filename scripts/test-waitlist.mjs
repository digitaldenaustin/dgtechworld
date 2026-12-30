// node --experimental-strip-types scripts/test-waitlist.mjs
import { strict as assert } from 'node:assert'
import { waitingFor, draftMessage, smsTo } from '../lib/waitlist.ts'
const p={id:'p',title:'iPhone 15 Pro 256 GB',brand:'Apple',model:'iPhone 15 Pro',category:'Phones',storage:'256GB',price_cents:42900,status:'available',is_published:false}
const w=(id,wanted,max,o={})=>({id,customer_name:'Maria Lopez',contact:'512-555-0140',wanted,category:null,max_price_cents:max,lang:'en',created_at:'2026-12-2'+id,notes:null,condition_text:null,...o})
const r=waitingFor(p,[w('3','iphone 15 pro',50000),w('1','iPhone 15 Pro 256GB',45000),w('2','iPhone 15 Pro',40000),w('4','iPhone 15 Pro Max',null),w('5','iPhone 14',null),w('6','iPhone 15 Pro',null,{category:'Gaming'}),w('7','',null)])
assert.deepEqual(r.ready.map(x=>x.id),['1','3'])
assert.deepEqual(r.overBudget.map(x=>x.id),['2'])
assert(waitingFor({...p,price_cents:null},[w('2','iPhone 15 Pro',40000)]).ready.length===1)
assert(draftMessage(w('1','x',1),p).includes('Hi Maria!')&&draftMessage(w('1','x',1),p).includes('$429')&&draftMessage(w('1','x',1),p).includes('before we list it'))
assert(!draftMessage(w('1','x',1),{...p,is_published:true}).includes('before we list it'))
assert(draftMessage(w('1','x',1,{lang:'es'}),p).startsWith('¡Hola Maria!'))
assert(smsTo('(512) 555-0140','a&b').startsWith('sms:+15125550140?&body=a%26b'))
console.log('Waitlist matching and message tests passed')
