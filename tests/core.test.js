import test from 'node:test'
import assert from 'node:assert/strict'
import {balance,summary,forecast,monthEnd} from '../src/core.js'
import {geminiFailure,modelDiagnostic,validateDrafts} from '../api/assistant.js'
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
test('model diagnostics list compatible text models when the configured model is missing',async()=>{
 const diagnostic=await modelDiagnostic('test-key','gemini-missing',async(url,options)=>{
  assert.equal(new URL(url).origin,'https://generativelanguage.googleapis.com')
  assert.equal(options.headers['x-goog-api-key'],'test-key')
  return {ok:true,json:async()=>({models:[
   {name:'models/gemini-pro',supportedGenerationMethods:['generateContent']},
   {name:'models/gemini-flash',supportedGenerationMethods:['generateContent']},
   {name:'models/gemini-image',supportedGenerationMethods:['generateContent']}
  ]})}
 })
 assert.match(diagnostic,/\[SAKU_AI_DIAG_V2\]/)
 assert.match(diagnostic,/gemini-flash, gemini-pro/)
 assert.doesNotMatch(diagnostic,/gemini-image/)
})
test('model diagnostics report when a listed model still fails generation',async()=>{
 const diagnostic=await modelDiagnostic('test-key','gemini-current',async()=>({ok:true,json:async()=>({models:[
  {name:'models/gemini-current',supportedGenerationMethods:['generateContent']},
  {name:'models/gemini-flash',supportedGenerationMethods:['generateContent']}
 ]})}))
 assert.match(diagnostic,/tercantum di ListModels tetapi generateContent mengembalikan 404/)
 assert.match(diagnostic,/gemini-flash/)
})
test('model diagnostics page through ListModels results',async()=>{
 const requested=[]
 const diagnostic=await modelDiagnostic('test-key','gemini-missing',async(url)=>{
  const parsed=new URL(url)
  requested.push(parsed.searchParams.get('pageToken'))
  return {ok:true,json:async()=>requested.length===1
   ?{models:[],nextPageToken:'next-page'}
   :{models:[{name:'models/gemini-flash',supportedGenerationMethods:['generateContent']}]}}
 })
 assert.deepEqual(requested,[null, 'next-page'])
 assert.match(diagnostic,/gemini-flash/)
})
test('model diagnostics handle ListModels failures without exposing upstream details',async()=>{
 const diagnostic=await modelDiagnostic('test-key','gemini-missing',async()=>({ok:false,status:403,json:async()=>({error:{message:'private key detail'}})}))
 assert.match(diagnostic,/daftar model juga gagal diambil \(HTTP 403\)/i)
 assert.doesNotMatch(diagnostic,/private key detail/)
})
