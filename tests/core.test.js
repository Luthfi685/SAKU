import test from 'node:test'
import assert from 'node:assert/strict'
import {balance,summary,forecast,monthEnd} from '../src/core.js'
import {formatRupiah,parseRupiah,parseQuickAmount,parseQuickCapture,categoryBudgetStatus,periodComparison} from '../src/core.js'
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
test('rupiah formatting and parsing stay integer-safe',()=>{
 assert.equal(formatRupiah('100000'),'100.000')
 assert.equal(formatRupiah('1000000'),'1.000.000')
 assert.equal(parseRupiah('100.000'),100000)
 assert.equal(parseRupiah('1.000.000'),1000000)
 assert.equal(parseRupiah('-100'),null)
 assert.equal(parseRupiah('1,5'),null)
 assert.equal(parseRupiah('1.5'),null)
 assert.equal(parseRupiah('abc'),null)
})
test('quick amount recognizes rupiah abbreviations and decimals',()=>{
 assert.equal(parseQuickAmount('pemasukan 100k cash'),100000)
 assert.equal(parseQuickAmount('pemasukan 100rb dana'),100000)
 assert.equal(parseQuickAmount('nongkrong 100 ribu cash'),100000)
 assert.equal(parseQuickAmount('beli 1,5jt dana'),1500000)
 assert.equal(parseQuickAmount('beli bensin 50.000 bca'),50000)
 assert.equal(parseQuickAmount('pengeluaran tanpa nominal'),null)
})
test('quick capture matches active wallets and aliases',()=>{
 const wallets=[{id:'cash',name:'Cash',archived:false},{id:'shop',name:'ShopeePay',archived:false},{id:'bca',name:'BCA',archived:false}]
 const one=parseQuickCapture('pemasukan 100k cash',wallets,'2026-12-15')
 assert.equal(one.status,'ready');assert.equal(one.kind,'income');assert.equal(one.amount,100000);assert.equal(one.wallet_id,'cash')
 const alias=parseQuickCapture('pemasukan 100rb shoppepay',wallets,'2026-12-15')
 assert.equal(alias.status,'ready');assert.equal(alias.wallet_id,'shop')
 assert.equal(parseQuickCapture('beli bensin 50.000 bca',wallets,'2026-12-15').category,'Transportasi')
 assert.equal(parseQuickCapture('transfer 50k cash ke bca',wallets,'2026-12-15').status,'transfer')
 assert.equal(parseQuickCapture('pemasukan cash',wallets,'2026-12-15').status,'missing')
 assert.equal(parseQuickCapture('pengeluaran 50k cash',wallets,'2026-12-15').status,'missing')
})
test('category budget warnings cover 80, 100, and over limit',()=>{
 assert.equal(categoryBudgetStatus(100000,80000).status,'warning')
 assert.equal(categoryBudgetStatus(100000,100000).status,'limit')
 assert.equal(categoryBudgetStatus(100000,120000).over,20000)
 assert.equal(categoryBudgetStatus(0,50000).percent,0)
})
test('period comparison handles empty and zero previous periods',()=>{
 const wallets=[{id:'a',opening_balance:0}]
 const tx=[{kind:'income',wallet_id:'a',amount:100,fee:0,occurred_on:'2026-12-10'}]
 const result=periodComparison(tx,wallets,'2026-12-01','2026-12-15','2026-11-01','2026-11-15')
 assert.equal(result.income,100);assert.equal(result.expense,0);assert.equal(result.incomeChange,null)
 assert.equal(periodComparison([],wallets,'2026-12-01','2026-12-15','2026-11-01','2026-11-15').difference,0)
})
test('wallet adjustment does not enter income or expense',()=>{
 const wallet={id:'a',opening_balance:1000}
 const tx=[{kind:'adjustment',wallet_id:'a',amount:500,adjustment_delta:500,fee:0,occurred_on:'2026-12-15'}]
 assert.equal(balance(wallet,tx),1500)
 assert.equal(summary([wallet],tx,'2026-12-01').income,0)
 assert.equal(summary([wallet],tx,'2026-12-01').expense,0)
})
