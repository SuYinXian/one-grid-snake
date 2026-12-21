'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const g = require('../engine.js');
const eq = (a,b) => a[0]===b[0] && a[1]===b[1];
function check(s) {
  assert.equal(new Set(s.body.map(p=>p.join(','))).size,s.body.length);
  for(const [x,y] of s.body) assert.ok(x>=0&&x<5&&y>=0&&y<5);
  for(let i=1;i<s.body.length;i++) assert.equal(Math.abs(s.body[i][0]-s.body[i-1][0])+Math.abs(s.body[i][1]-s.body[i-1][1]),1);
  assert.equal(s.body.length,s.fruit?5:6);
  if(s.fruit)assert.ok(!s.body.some(c=>eq(c,s.fruit)));
}
test('preserves the exact E2 starting position and E1 apple',()=>{
  const s=g.create(); check(s);
  assert.deepEqual(s.body,[[4,1],[3,1],[3,0],[2,0],[1,0]]);
  assert.deepEqual(s.fruit,[4,0]);
  assert.deepEqual(g.legalMoves(s),['up','down']);
});
test('direct bite grows, cannot turn, and declares the trap immediately',()=>{
  const s=g.create(), n=g.step(s,'up'); check(n);
  assert.equal(n.moves,1);
  assert.deepEqual(n.body[0],[4,0]);
  assert.equal(n.status,'lost');assert.equal(n.reason,'trappedWithFruit');
  assert.deepEqual(g.legalMoves(n),[]);
  assert.equal(g.step(n,'left'),n); assert.equal(s.moves,0);
});
test('replaying the initial detour actually leaves the apple and wins',()=>{
  let s=g.create();
  for(const [i,k] of g.SOLUTION.entries()){
    assert.ok(g.legalMoves(s).includes(k));
    s=g.step(s,k);check(s);
    assert.equal(s.status,i===8?'won':'play');
    if(i===6) {assert.deepEqual(s.body[0],[4,0]);assert.equal(s.escape,0);}
  }
  assert.deepEqual(s.body[0],[4,2]);assert.ok(g.legalMoves(s).length>0);
});
test('rejects reverse and unknown; wall and non-tail body fail without passing through',()=>{
  let s=g.create();
  for(const k of ['left','unknown','toString','__proto__',null])assert.equal(g.step(s,k),s);
  const wall=g.step(s,'right');assert.equal(wall.reason,'wall');assert.equal(wall.body,s.body);
  s=g.step(g.step(s,'down'),'left');
  const body=g.step(s,'up');assert.equal(body.reason,'body');assert.equal(body.body,s.body);check(body);
});
test('all reachable unique positions agree with a separate step-by-step oracle',()=>{
  const key=s=>JSON.stringify([s.body,s.fruit,s.heading,s.escape,s.status]);
  const sx=g.create(), queue=[sx], seen=new Set([key(sx)]), dirs=Object.keys(g.VECTORS);
  let count=0,trails=0,temporaryTailAccess=0;
  for(let i=0;i<queue.length;i++){
    const s=queue[i];check(s);
    for(const d of dirs){
      const [dx,dy]=g.VECTORS[d], target=[s.body[0][0]+dx,s.body[0][1]+dy], n=g.step(s,d);
      ++count;check(n);
      if(d===g.OPPOSITE[s.heading]){assert.equal(n,s);continue;}
      const inGrid=target.every(k=>k>=0&&k<5), growing=s.fruit&&eq(s.fruit,target);
      const occupied=s.body.some((p,j)=>eq(p,target)&&(growing||j!==s.body.length-1));
      if(!inGrid || occupied){assert.equal(n.status,'lost');assert.deepEqual(n.body,s.body);continue;}
      if(eq(target,s.body.at(-1)))++temporaryTailAccess;
      assert.deepEqual(n.body,[target,...(growing?s.body:s.body.slice(0,-1))]);
      assert.equal(n.moves,s.moves+1);
      if(n.status==='won')++trails;
      const k=key(n);if(n.status==='play'&&!seen.has(k)){seen.add(k);queue.push(n);}
    }
  }
  assert.ok(queue.length>100&&trails>0&&temporaryTailAccess>0);
  console.log({verifiedPlayablePositions:queue.length,checkedDirectionAttempts:count,legalTailReentries:temporaryTailAccess});
});
test('1,250 seeded random real-direction playthroughs do not leave a bad body state',()=>{
  let seed=37, checked=0;
  const offered=Object.keys(g.VECTORS);
  for(let i=0;i<1250;i++){
    let s=g.create();
    for(let j=0;j<120&&s.status==='play';j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      s=g.step(s,offered[(seed>>>16)%4]);check(s);checked++;
    }
  }
  assert.ok(checked>3000);console.log({randomDirectionAttempts:checked});
});

