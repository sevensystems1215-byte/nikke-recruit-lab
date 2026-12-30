import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {CHARACTERS,SNAPSHOT} from '../dist/data.js';
import {PORTRAITS} from '../dist/portraits.js';

test('every character in the current 130-character snapshot has a bundled official portrait',()=>{
  const manifest=JSON.parse(readFileSync(new URL('../dist/assets/IMAGE-SOURCES.json',import.meta.url),'utf8'));
  const chars=CHARACTERS.filter(c=>c.since<=SNAPSHOT);
  assert.equal(chars.length,130);assert.equal(Object.keys(PORTRAITS).length,130);
  assert.equal(manifest.characters.length,chars.length);
  for(const char of chars){
    const portrait=PORTRAITS[char.id];assert.ok(portrait,char.name);
    assert.ok(portrait.src.startsWith('assets/characters/'));
    const bytes=readFileSync(new URL('../dist/'+portrait.src,import.meta.url));
    const entry=manifest.characters.find(c=>c.id===char.id);
    assert.equal(entry.name,char.name);
    assert.equal(entry.bytes,bytes.length);
    assert.equal(entry.sha256,createHash('sha256').update(bytes).digest('hex'));
    for(const key of Object.keys(portrait))assert.equal(entry[key],portrait[key],char.name+' '+key);
    const png=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    const jpeg=bytes[0]===255&&bytes[1]===216;
    assert.ok(png||jpeg,`${char.name}: valid image format`);
    assert.match(portrait.backgroundSize,/^\d+(\.\d+)?% auto$/);
    assert.match(portrait.backgroundPosition,/^\d+(\.\d+)?% \d+(\.\d+)?%$/);
    assert.ok(portrait.source.startsWith('https://'));
  }
});
