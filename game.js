/* MIT · 一格残局 */
(() => {
  'use strict';
  const byId=id=>document.getElementById(id);
  const g=window.Puzzle, svg=byId('board'), cells=byId('cells'), fg=byId('playfield');
  const buttons=[...document.querySelectorAll('.dir')];
  const xy=s=>[s[0]*100+50,s[1]*100+50];
  const coord=p=>p ? String.fromCharCode(65+p[0])+(p[1]+1) : '已吃';
  const pad=n=>String(n).padStart(2,'0');
  const labels={up:'↑',down:'↓',left:'←',right:'→'};
  let state=g.create();
  const fixed=[];
  for(let y=0;y<g.N;y++) for(let x=0;x<g.N;x++){
    fixed.push('<rect x="'+(x*100+1)+'" y="'+(y*100+1)+'" width="98" height="98" rx="4" class="'+((x+y)%2?'cellB':'cellA')+'"/>');
    fixed.push('<text x="'+(x*100+7)+'" y="'+(y*100+14)+'" class="coord">'+coord([x,y])+'</text>');
  }
  fixed.push('<rect width="500" height="500" fill="url(#pips)"/>');
  cells.innerHTML=fixed.join('');
  byId('solution').textContent=g.SOLUTION.map(d=>labels[d]).join('　')+'。最后两步是吃到之后真正走出来。';
  function apple(p){
    const [x,y]=xy(p);
    return '<g transform="translate('+x+' '+y+')" class="apple"><ellipse cx="0" cy="23" rx="22" ry="6" fill="#193330"/><path d="M0-13 Q1-25 8-31" fill="none" stroke="#aa8050" stroke-width="4" stroke-linecap="round"/><path d="M3-23 Q-1-36-20-31 Q-14-22 3-23" fill="#b6d894"/><path d="M0-14 C-13-28-28-15-25 2 C-22 17-13 29 0 22 C15 29 25 13 25-1 C27-16 12-25 0-14Z" fill="url(#applePaint)"/><path d="M-14-5q3-9 8-10" fill="none" stroke="#ffd9a6" stroke-width="3" stroke-linecap="round"/></g>';
  }
  function serpent(s){
    const ps=s.body.map(xy), [hx,hy]=ps[0], [tx,ty]=ps.at(-1), [nx,ny]=ps.at(-2), body=ps.slice(0,-1).map(p=>p.join(',')).join(' ');
    const rot={up:-90,right:0,down:90,left:180}[s.heading];
    const ux=(nx-tx)/100,uy=(ny-ty)/100, px=-uy*18,py=ux*18;
    let str='<polyline points="'+body+'" transform="translate(1 4)" stroke="#173633" stroke-width="46" stroke-linejoin="round" stroke-linecap="round" fill="none"/>';
    str+='<path d="M'+(nx+px)+' '+(ny+py)+' Q'+(tx+px)+' '+(ty+py)+' '+tx+' '+ty+' Q'+(tx-px)+' '+(ty-py)+' '+(nx-px)+' '+(ny-py)+'Z" fill="url(#snakePaint)"/>';
    str+='<polyline points="'+body+'" stroke="url(#snakePaint)" stroke-width="41" stroke-linejoin="round" stroke-linecap="round" fill="none"/>';
    for(let i=1;i<ps.length;i++){
      const [x,y]=ps[i], [a,b]=ps[i-1],angle=Math.atan2(b-y,a-x)*180/Math.PI;
      for(const j of [.37,.72]){
        const cx=x+(a-x)*j,cy=y+(b-y)*j;
        str+='<path d="M-6-11 L-1-6 M-6 11 L-1 6" stroke="#579d7b" stroke-width="2.6" stroke-linecap="round" opacity=".69" transform="translate('+cx+' '+cy+') rotate('+angle+')"/>';
      }
    }
    str+='<g transform="translate('+hx+' '+hy+') rotate('+rot+')"><path class="snakeHead" d="M-22-21 Q8-25 20-14 Q29 0 20 14 Q8 25-22 21 Q-29 0-22-21Z" fill="#bce4b2"/>';
    for(const j of [-11,11])str+='<circle class="snakeEye" cx="8" cy="'+j+'" r="5" fill="#1f483f"/><circle cx="6.9" cy="'+(j-1.2)+'" r="1.4" fill="#fff2d0"/>';
    return str+'</g>';
  }
  function crosses(s){
    const [x,y]=xy(s.body[0]);
    if(s.reason==='trappedWithFruit'||s.reason==='trapped')return [[x-41,y],[x+41,y],[x,y-41],[x,y+41]].map(([a,b])=>cross(a,b)).join('');
    if(s.blocked){
      let [a,b]=xy(s.blocked); a=Math.max(12,Math.min(488,a));b=Math.max(12,Math.min(488,b));
      return cross(a,b);
    } return '';
  }
  const cross=(x,y)=>'<path class="endMark" d="M'+(x-6)+' '+(y-6)+' l12 12 m0 -12 l-12 12"/>';
  const intro='<path d="M449 116V84" stroke="#f0bc70" stroke-width="2.7" marker-end="url(#goGold)"/><path d="M449 185V218" stroke="#bce4b2" stroke-width="2.7" marker-end="url(#goMint)"/>';
  function text(){
    if(state.reason==='trappedWithFruit' && state.moves===1)return ['这一口，没退路。','苹果吃到了。上、右是墙；左、下都是自己的身体。'];
    if(state.reason==='trappedWithFruit')return ['吃到了，却出不来。','这次吃果后没有安全出口。试试先让尾巴挪开。'];
    if(state.reason==='trapped')return ['四周都堵住了。','苹果还在，但蛇已经走不出去。'];
    if(state.reason==='wall')return ['撞墙了。','棋盘只到这里。再走一遍试试。'];
    if(state.reason==='body')return ['撞到自己的身体了。','没吃果时，只有最后的蛇尾会随这一步挪走。'];
    if(state.status==='won')return ['吃到，也走出来了。','你已经离开苹果两格，前面还有路。过关！'];
    if(!state.fruit)return ['吃到了。还要走出去。','再走 '+(2-state.escape)+' 个安全步。'];
    if(state.moves)return ['先让尾巴走。','你在 '+coord(state.body[0])+'；苹果还在 '+coord(state.fruit)+'。'];
    return ['往上吃，还是先往下绕？','每按一次走一格。吃果变长，不吃才会挪尾。'];
  }
  function render(){
    fg.innerHTML=(state.fruit?apple(state.fruit):'')+serpent(state)+(state.moves===0&&state.status==='play'?intro:'')+crosses(state);
    const [message,reason]=text();
    byId('feedback').dataset.state=svg.dataset.state=state.status;
    byId('message').textContent=message; byId('reason').textContent=reason;
    byId('moves').textContent=pad(state.moves);
    byId('length').textContent=pad(state.body.length);
    byId('fruit').textContent=state.fruit?'未吃':'已吃';
    byId('boardDesc').textContent='蛇头在 '+coord(state.body[0])+'，苹果 '+coord(state.fruit)+'，蛇身按头到尾 '+state.body.map(coord).join('、')+'。'+message;
    buttons.forEach(b=>{b.disabled=state.status!=='play';});
  }
  function move(dir){
    const next=g.step(state,dir);
    if(next===state)return;
    state=next;render();
    if(state.status!=='play'&&buttons.includes(document.activeElement))byId('reset').focus({preventScroll:true});
  }
  function reset(){state=g.create();render();}
  // A touch immediately after a swipe may not emit a synthetic click.
  // Complete the touch on release, but keep native click for mouse, keyboard and AT.
  function activate(b, action){
    let armed=null, done=null;
    b.addEventListener('pointerdown',e=>{
      done=null;
      if(e.isPrimary&&e.pointerType!=='mouse'&&e.button===0)armed={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    b.addEventListener('pointercancel',()=>{armed=null;});
    b.addEventListener('pointerup',e=>{
      if(!armed||armed.id!==e.pointerId)return;
      const small=Math.hypot(armed.x-e.clientX,armed.y-e.clientY)<15;armed=null;
      if(!small||b.disabled||!b.contains(document.elementFromPoint(e.clientX,e.clientY)))return;
      done={at:performance.now(),x:e.clientX,y:e.clientY};action();
    });
    b.addEventListener('click',e=>{
      if(done&&e.detail!==0&&performance.now()-done.at<500&&Math.hypot(e.clientX-done.x,e.clientY-done.y)<18){
        done=null;return;
      }
      action();
    });
  }
  buttons.forEach(b=>activate(b,()=>move(b.dataset.dir)));
  activate(byId('reset'),reset);
  const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||(e.target instanceof Element&&e.target.matches('input,textarea,[contenteditable=true]')))return;
    const key=e.key.length===1 ? e.key.toLowerCase() : e.key;
    if(key==='r'){e.preventDefault();if(!e.repeat)reset();return;}
    if(Object.hasOwn(keys,key)){e.preventDefault();if(!e.repeat)move(keys[key]);}
  });
  let start=null;
  svg.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;start=[e.clientX,e.clientY];svg.setPointerCapture(e.pointerId);});
  svg.addEventListener('pointerup',e=>{
    if(!start||!e.isPrimary)return;
    const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;
    move(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));
  });
  svg.addEventListener('pointercancel',()=>{start=null;});
  render();
})();

