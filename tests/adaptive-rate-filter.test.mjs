import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { filterAdaptiveRateRows, isValidRateKrw, structuredMoneyListingQuote, publicQuoteBasisKrw } from '../v47/market-pulse.mjs';
const rows = prices => prices.map((priceKrw, i) => ({priceKrw, id: String(i)}));
const retained = (prices, config) => filterAdaptiveRateRows(rows(prices), config).map(r=>r.priceKrw).sort((a,b)=>a-b);
test('all ten games use relative selection and no absolute market limits',()=>{
 const source=readFileSync(new URL('../v47/server.mjs',import.meta.url),'utf8');
 assert.equal((source.match(/categoryId: "2382r/g)||[]).length,10);
 assert.doesNotMatch(source,/minRateKrw|maxRateKrw|isRateInRange/);
 assert.match(source,/return filterAdaptiveRateRows\(rows,/);
 assert.match(source,/const liveSource = pickLatestRows\(onlineRows\)/);
 assert.match(source,/const offlineSource = liveSource \? null : pickLatestRows\(offlineRows\)/);
});
test('Dokkaebi regression: real prices below the old floor remain available',()=>{
 assert.deepEqual(retained([650,665,700,750,1000,1050]),[650,665,700,750,1000,1050]);
});
test('relative filtering adapts to 90%, 99% declines and a 100x rise',()=>{
 for(const scale of [1,10,100,1000,10000]) {
  const input=[1,65,70,75,80,85,90].map(n=>n*scale);
  assert.deepEqual(retained(input),input.slice(1));
 }
});
test('a very expensive listing does not remove genuine low quotes',()=>{
 assert.deepEqual(retained([650,700,10000000]),[650,700,10000000]);
});
test('reject malformed prices but allow positive prices beyond old maximum',()=>{
 for(const x of [null,NaN,Infinity,-1,0,'700',1.5,Number.MAX_SAFE_INTEGER+1]) assert.equal(isValidRateKrw(x),false);
 assert.deepEqual(retained([1,NaN,0,Infinity,-1]),[1]);
 assert.deepEqual(retained([900000,950000,1000000]),[900000,950000,1000000]);
});
test('sparse markets are not suppressed for insufficient evidence',()=>{
 assert.deepEqual(retained([4]),[4]);
 assert.deepEqual(retained([4,5000]),[4,5000]);
});
test('configured ratio and sample size work; invalid options default safely',()=>{
 assert.deepEqual(retained([10,100,110],{sampleSize:3,keepRatio:0.05}),[10,100,110]);
 assert.deepEqual(retained([10,100,110],{sampleSize:0,keepRatio:2}),[100,110]);
});
test('filter is nonmutating and uses the cheapest sample, not the most expensive listings',()=>{
 const data=rows([1000000,10,650,700,750,800,900,1000000]);const before=structuredClone(data);
 assert.deepEqual(filterAdaptiveRateRows(data,{sampleSize:5}).map(r=>r.priceKrw),[1000000,650,700,750,800,900,1000000]);
 assert.deepEqual(data,before);
});
test('structured quantity normalization and public quote remain compatible',()=>{
 const q=structuredMoneyListingQuote({baro_price:'27300',single_unit:'4\uB9CC2,000 \uAE08\uC804'});
 assert.deepEqual(q,{amount:42000,priceKrw:650});
 const source={...q,title:'1000 \uAE08\uC804',pricingQuantityVerified:true};
 assert.equal(publicQuoteBasisKrw('dokkaebi',{source,large:{priceKrw:650}}),650);
});
