import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { structuredMoneyListingQuote, publicQuoteBasisKrw } from '../v46/market-pulse.mjs';
const row=(baro_price,single_unit)=>({baro_price,single_unit});
test('Dokkaebi live low quotes remain valid and exact',()=>{
 assert.deepEqual(structuredMoneyListingQuote(row('46550','7\uB9CC \uAE08\uC804')),{amount:70000,priceKrw:665});
 assert.deepEqual(structuredMoneyListingQuote(row('27300','4\uB9CC2,000 \uAE08\uC804')),{amount:42000,priceKrw:650});
 const src=readFileSync(new URL('../v46/server.mjs',import.meta.url),'utf8');
 assert.match(src,/key: "dokkaebi"[\s\S]*?minRateKrw: 100,/);
});
test('mixed Korean numerals preserve the trailing quantity',()=>{
 assert.deepEqual(structuredMoneyListingQuote(row('232394','2\uB9CC6,200 \uAC8C\uC784\uBA38\uB2C8')),{amount:26200,priceKrw:8870});
 assert.deepEqual(structuredMoneyListingQuote(row('81000','11\uB9CC3,000 \uAE08\uC804')),{amount:113000,priceKrw:717});
 assert.deepEqual(structuredMoneyListingQuote(row('83000','1\uB9CC \uAC8C\uC784\uBA38\uB2C8')),{amount:10000,priceKrw:8300});
});
test('ambiguous or missing quantity fails closed rather than parsing a title',()=>{
 assert.equal(structuredMoneyListingQuote({baro_price:'5000',title:'1000'}),null);
 assert.equal(structuredMoneyListingQuote(row('10000','1\uB9CC~2\uB9CC')),null);
 assert.equal(structuredMoneyListingQuote(row('0','1000')),null);
});
test('verified structured quantity is not adjusted again by title',()=>{
 const source={priceKrw:665,amount:70000,title:'1000 \uAE08\uC804',pricingQuantityVerified:true};
 assert.equal(publicQuoteBasisKrw('dokkaebi',{source,large:{priceKrw:665}}),665);
});
