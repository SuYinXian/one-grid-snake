/* MIT · 一格残局 */
(function (root) {
  'use strict';
  const N = 5;
  const VECTORS = Object.freeze({up:Object.freeze([0,-1]),down:Object.freeze([0,1]),left:Object.freeze([-1,0]),right:Object.freeze([1,0])});
  const OPPOSITE = Object.freeze({up:'down',down:'up',left:'right',right:'left'});
  const SOLUTION = Object.freeze(['down','left','left','up','up','right','right','down','down']);
  const eq = (a,b) => a[0]===b[0] && a[1]===b[1];
  const onBoard = ([x,y]) => x>=0 && x<N && y>=0 && y<N;
  const add = (a,b) => [a[0]+b[0],a[1]+b[1]];
  const create = () => ({body:[[4,1],[3,1],[3,0],[2,0],[1,0]],fruit:[4,0],heading:'right',moves:0,escape:0,status:'play',reason:null,blocked:null});
  function legalMoves(s) {
    return Object.keys(VECTORS).filter(dir => {
      const next = add(s.body[0],VECTORS[dir]);
      const growing = s.fruit && eq(next,s.fruit);
      const occupied = growing ? s.body : s.body.slice(0,-1);
      return dir!==OPPOSITE[s.heading] && onBoard(next) && !occupied.some(cell=>eq(cell,next));
    });
  }
  function step(s,dir) {
    if(s.status!=='play' || !Object.hasOwn(VECTORS,dir) || dir===OPPOSITE[s.heading]) return s;
    const next = add(s.body[0],VECTORS[dir]);
    const eating = Boolean(s.fruit && eq(next,s.fruit));
    const occupied = eating ? s.body : s.body.slice(0,-1);
    if(!onBoard(next)) return {...s,status:'lost',reason:'wall',blocked:next};
    if(occupied.some(p=>eq(p,next))) return {...s,status:'lost',reason:'body',blocked:next};
    const n={body:[next,...occupied],fruit:eating ? null : s.fruit,heading:dir,moves:s.moves+1,escape:s.fruit ? 0 : s.escape+1,status:'play',reason:null,blocked:null};
    if(legalMoves(n).length===0) return {...n,status:'lost',reason:!n.fruit?'trappedWithFruit':'trapped',blocked:null};
    if(n.escape>=2) return {...n,status:'won',reason:'escaped'};
    return n;
  }
  const game=Object.freeze({N,VECTORS,OPPOSITE,SOLUTION,create,legalMoves,step});
  if(typeof module==='object' && module.exports) module.exports=game;
  else root.Puzzle=game;
})(typeof globalThis==='object' ? globalThis : this);

