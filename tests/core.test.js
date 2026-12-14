import test from 'node:test'
import assert from 'node:assert/strict'
import {balance,summary,forecast,monthEnd} from '../src/core.js'
import {geminiFailure,validateDrafts} from '../api/assistant.js'
test('transfer only charges fee, expense month differs from lifetime balance',()=>{
 const w=[{id:'a',opening_balance:1000},{id:'b',opening_balance:0}]
 const tx=[{wallet_id:'a',destination_id:'b',kind:'transfer',amount:200,fee:10,occurred_on:'2026-12-31'},{wallet_id:'b',kind:'expense',amount:50,fee:0,occurred_on:'2027-01-01'}]
 assert.equal(balance(w[0],tx),790);assert.equal(balance(w[1],tx),150)
 assert.equal(summary(w,tx,'2026-12-01').expense,10)
 assert.equal(summary(w,tx,'2027-01-01').expense,50)
 assert.equal(summary(w,tx,'2027-01-01').total,940)
})
test('bill payment consumes budget without double counting',()=>{
 const w=[{id:'a',opening_balance:1000}],b=[{id:'b',amount:100,active:true}],g=[{saved:200}]
 const before=forecast(w,[],b,g,500,'2026-12-31')
 const after=forecast(w,[{wallet_id:'a',kind:'expense',amount:100,fee:0,bill_id:'b',bill_month:'2026-12-01',occurred_on:'2026-12-31'}],b,g,500,'2026-12-31')
 assert.equal(before.daily,400);assert.equal(after.daily,400)
 assert.equal(forecast(w,[],[],g,null,'2026-12-31').daily,800)
 assert.equal(forecast(w,[],b,g,50,'2026-12-31').daily,0)
})
test('month rollover and leap year',()=>{assert.equal(monthEnd('2024-02-01'),'2024-02-29');assert.equal(monthEnd('2026-12-01'),'2026-12-31')})
test('AI refuses invalid or transfer drafts and unknown wallets need selection',()=>{
 const d={kind:'expense',amount:20000,wallet_id:'foreign',category:'Makan & minum',occurred_on:'2026-12-13',note:'Makan'}
 assert.equal(validateDrafts([d],[],'2026-12-13')[0].wallet_id,null)
 for(const changes of [{kind:'transfer'},{amount:-5},{amount:0.5},{occurred_on:'2026-12-14'},{occurred_on:'2026-02-30'}])assert.throws(()=>validateDrafts([{...d,...changes}],[],'2026-12-13'))
})
test('Gemini failures identify common key, model, quota, access, and service errors',()=>{
 assert.equal(geminiFailure(400,{error:{message:'API key not valid'}}).code,'GEMINI_KEY_INVALID')
 assert.equal(geminiFailure(404,{error:{message:'not found'}}).code,'GEMINI_MODEL_NOT_FOUND')
 assert.equal(geminiFailure(429,null).code,'GEMINI_QUOTA')
 assert.equal(geminiFailure(403,null).code,'GEMINI_ACCESS_DENIED')
 assert.equal(geminiFailure(503,null).code,'GEMINI_UNAVAILABLE')
})
test('Gemini failure responses do not expose upstream messages',()=>{
 const failure=geminiFailure(400,{error:{message:'secret API key leaked: private-detail'}})
 assert.equal(failure.code,'GEMINI_KEY_BLOCKED')
 assert.equal(failure.error.includes('private-detail'),false)
 assert.equal(failure.error.includes('secret API key'),false)
})
