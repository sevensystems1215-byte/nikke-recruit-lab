import test from 'node:test';
import assert from 'node:assert/strict';
import {readProfile, requestURL, evaluateRoster, mergeRoster} from '../dist/blabla.js';
import {baseState} from '../dist/state.js';
const fake='1234567890123456789';
test('BlaBlaLink accepts a long ID as text, a prefixed ID, or the shared URL',()=>{
  const prefix='29080-'+fake,token=btoa(prefix);
  for(const value of [fake,'ID: '+fake,prefix,token,'https://www.blablalink.com/user?openid='+encodeURIComponent(token)+'&extra=test']){
    const ref=readProfile(value);
    assert.equal(ref.id,fake);
    assert.equal(ref.url,'https://www.blablalink.com/user?openid='+token);
  }
  assert.equal(readProfile('29157-'+fake).prefix,'29157');
});
test('foreign profiles, short UIDs and malformed identifiers fail closed',()=>{
  for(const input of ['','12345678','javascript:void(0)','https://example.com/?openid='+fake,'token='+fake,'https://www.blablalink.com/user?openid=x&openid=y','123.456','https://blablalink.com/login?openid=123'])assert.throws(()=>readProfile(input));
  const endpoint=new URL(requestURL(fake,'81'));
  assert.equal(endpoint.origin,'https://nikke-api.pages.dev');
  assert.deepEqual([...endpoint.searchParams.keys()],['blablaid','fields','area']);
  assert.equal(endpoint.searchParams.get('blablaid'),fake);
  assert.throws(()=>requestURL(fake,'99'));
});
const row=(nameCode,ja,grade,core,rarity='SSR')=>({character:{nameCode,name:{ja},rarity},grade,core});
const itemList=(...nikkes)=>({nikkes,count:nikkes.length});
test('a preview does not mutate state and only selected increases are applied',()=>{
  const s=baseState();s.owned=['tetra-3','overspec-1'];s.ranks={'tetra-3':9,'overspec-1':2};
  s.resources.tickets=129;s.wish=['overspec-1'];s.excluded=['missilis-11'];
  const previous=structuredClone(s);
  const report=evaluateRoster(itemList(row(5004,'アリス',3,1),row(5129,'ラピ：レッドフード',3,3),row(1010,'ラプラス',3,0),row(5170,'ネオン：ビジョン・アイ',0,0),row(5175,'シンデレラ：クリスタルウェーブ',3,0),row(5064,'限定',0,0,'SR'),row(5005,'エマ',3,9),row(5124,'別名',3,0)),s);
  assert.equal(report.fresh,1);assert.equal(report.upgraded,1);assert.equal(report.items.length,3);assert.equal(report.held.length,2);
  const copy=mergeRoster(s,report,new Set(['overspec-1']));
  assert.deepEqual(s,previous);previous.ranks['overspec-1']=6;assert.deepEqual(copy,previous);
});
test('incomplete or duplicated responses cannot change the inventory',()=>{
  const s=baseState(),r=row(5129,'ラピ：レッドフード',3,1);
  for(const data of [null,{},itemList(),itemList(r,r),{count:3,nikkes:[r]},itemList(row(5129,'ラピ：レッドフード',1,6))])assert.throws(()=>evaluateRoster(data,s));
});
