(() => {
  const panel = document.querySelector('[data-arcade]');
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const play = panel.querySelector('.play');
  const pause = panel.querySelector('.pause');
  const games = document.querySelector('#games');
  const titles = [
    ['Sunset Sprint', 'Space or tap to jump over the rocks.'],
    ['Meteor Drift', 'Tap, drag or use ← → to dodge the meteors.'],
    ['Star Harvest', 'Tap, drag or use ← → to catch stars and avoid red mines.'],
    ['Flash Point', 'Tap the target as many times as possible in 20 seconds.'],
    ['Twin Signals', 'Flip two tiles at a time. Match all eight pairs in as few turns as possible.'],
    ['Light Switch', 'Tap a tile to flip it and its neighbors. Light the whole grid.']
  ];
  const ink = '#211833', gold = '#ffdf6e', cream = '#fff6d9', red = '#ff6358', aqua = '#74f5df';
  let game = 0, state, score, best, elapsed, last, frame, result;
  let height, velocity, rocks, delay, lane, falling, target, board, open, matched, wait, cursor;
  const rand = n => Math.floor(Math.random() * n);
  // Use a nearly square screen for the tile games to keep each target thumb-sized.
  const gridLeft = 36;
  const box = (x,y,w,h,color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function label(value,x,y,size=15,color=cream,align='center') {
    ctx.fillStyle = color;
    ctx.font = 'bold ' + size + 'px monospace';
    ctx.textAlign = align;
    ctx.fillText(value,x,y);
  }
  function sprite(rows,x,y,scale,palette) {
    rows.forEach((row,j) => [...row].forEach((key,i) => {
      if (palette[key]) box(x+i*scale,y+j*scale,scale,scale,palette[key]);
    }));
  }
  const star = ['..x..','..x..','xxxxx','.xxx.','x...x'];
  function sky(t) {
    const gradient = ctx.createLinearGradient(0,0,0,250);
    ['#332456','#895093','#ec7780','#ffb367','#ffe18c'].forEach((c,i) => gradient.addColorStop(i/4,c));
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,480,300);
    for (let i=1;i<45;i++) box(i*73%480,i*i*19%115,2,2,cream);
    for (let y=-55;y<=55;y+=2) {
      if (y>5 && y%10===0) continue;
      const dx = Math.round(Math.sqrt(3025-y*y));
      box(335-dx,127+y,2*dx,2,y<0?'#ffed9b':'#ffd075');
    }
    ['#975080','#613d73','#392754'].forEach((color,i) => {
      for (let x=0;x<480;x+=4) {
        const p = x + t*(12+i*20);
        const y = 146+i*32 + 31*Math.sin(p/53+i*4) + 11*Math.sin(p/17) + 4*Math.sin(p/6);
        box(x,Math.floor(y/4)*4,4,190,color);
      }
    });
    for (let i=0;i<12;i++) {
      const x = (i*47+564-(t*85)%564)%564-40;
      const h = 24+(i*37)%47;
      box(x,246-h,5,h,ink);
      for(let j=0;j<5;j++) box(x-j*3,246-h+j*7,5+j*6,9,ink);
    }
    box(0,246,480,54,ink);
    box(0,246,480,5,gold);
    box(0,251,480,5,'#d56367');
    for(let i=0;i<24;i++) box((i*67+528-(t*200)%528)%528-30,261+i*13%34,17,3,'#573260');
  }
  function runner() {
    sky(elapsed);
    const step = height===0 && Math.floor(elapsed*10)%2;
    sprite(['..wwwww..','.wwwwwww.','.wwbbbbbb','.wwbbaabb','.wwbbbbbb','..wwwww..','rrrwwwr..','r.rwwwrr.','..bbbbb..',step?'..bb.bb..':'.bb...bb.',step?'..ww.ww..':'ww.....ww'],64,202-height,4,{w:cream,b:ink,a:aqua,r:red});
    for (const rock of rocks) {
      sprite(['...xx..','..xppx.','.xppddx','xppdddx','xdddddx','xxxxxxx'],rock.x,216,5,{x:ink,p:'#bd7496',d:'#68406c'});
    }
  }
  function space() {
    box(0,0,480,300,ink);
    for(let i=0;i<90;i++) box(i*97%480,(i*43+elapsed*(20+i%4*18))%300,2,2,'#927db4');
    for(let i=1;i<5;i++) box(i*96,38,1,262,'#47365d');
    for(const item of falling) {
      if(item.good) sprite(star,item.lane*96+33,item.y,6,{x:gold});
      else sprite(['..rrr..','.rroor.','rroorrr','rorrdrr','rrrdddr','.rdddr.','..rrr..'],item.lane*96+31,item.y,5,{r:red,o:gold,d:'#a1355e'});
    }
    sprite(['...x...','..xxx..','..xax..','.xxaxx.','xxxxxxx','x..r..x','...r...'],lane*96+27,250,6,{x:cream,a:aqua,r:red});
  }
  function flip(i) {
    for(let j=0;j<16;j++) {
      if(Math.abs(i%4-j%4)+Math.abs(Math.floor(i/4)-Math.floor(j/4))<=1) board[j]=!board[j];
    }
  }
  function reset() {
    elapsed=score=height=velocity=wait=cursor=0;
    rocks=[{x:400}]; delay=1.6; lane=2; falling=[]; target=[240,155];
    open=[]; matched=new Set();
    board=Array.from({length:16},(_,i)=>i%8);
    for(let i=15;i>0;i--) {
      const j=rand(i+1);
      [board[i],board[j]]=[board[j],board[i]];
    }
    if(game===5) {
      board.fill(true);
      for(let i=0;i<9;i++) flip(rand(16));
      if(board.every(Boolean)) flip(5);
    }
  }
  function draw() {
    if(game===0) runner();
    else if(game<=2) space();
    else {
      box(0,0,480,300,ink);
      if(game===3) {
        for(let x=0;x<480;x+=24) for(let y=40;y<300;y+=24) box(x,y,2,2,'#72517b');
        [30,21,11].forEach((r,i)=>{
          ctx.fillStyle=[red,cream,red][i];
          ctx.beginPath(); ctx.arc(...target,r,0,Math.PI*2); ctx.fill();
        });
        label(Math.ceil(20-elapsed)+'s',450,25,16,gold,'right');
      } else {
        board.forEach((v,i)=>{
          const x=gridLeft+i%4*63, y=38+Math.floor(i/4)*63;
          const visible=open.includes(i)||matched.has(i);
          box(x,y,58,58,game===5?(v?gold:'#51436a'):(matched.has(i)?aqua:visible?gold:'#674e85'));
          if(game===4) label(visible?'ABCDEFGH'[v]:'?',x+29,y+38,26,visible?ink:cream);
          if(i===cursor && document.activeElement===canvas) {
            ctx.strokeStyle=cream; ctx.lineWidth=2; ctx.strokeRect(x-1,y-1,60,60);
          }
        });
      }
    }
    label((game>=4?'MOVES ':'SCORE ')+score,14,24,16,cream,'left');
    if(state!=='running') {
      const y=state==='ready'&&game===0?63:145;
      const message=state==='ready'?'▶ PLAY':state==='paused'?'PAUSED':result;
      const width=state==='ready'?112:300;
      box((canvas.width-width)/2,y-23,width,42,ink);
      label(message,canvas.width/2,y+5,18,gold);
    }
  }
  function finish(message) {
    state='ended'; result=message;
    if(best===null || (game>=4?score<best:score>best)) {
      best=score;
      try { localStorage.setItem('jd-arcade-'+game,String(score)); } catch {}
    }
    controls();
  }
  function controls() {
    canvas.classList.toggle('playing', state==='running');
    play.textContent=state==='ready'?'Play':state==='ended'?'Replay':'Restart';
    pause.disabled=!['running','paused'].includes(state);
    pause.textContent=state==='paused'?'Resume':'Pause';
    panel.querySelector('output').textContent='Best '+(best??'—');
  }
  function update(dt) {
    elapsed+=dt;
    delay-=dt;
    if(game===0) {
      velocity-=1300*dt;
      height=Math.max(0,height+velocity*dt);
      if(!height) velocity=0;
      if(delay<=0) { rocks.push({x:480}); delay=.95+Math.random()*.65; }
      for(const rock of rocks) {
        rock.x-=dt*Math.min(405,206+elapsed*5);
        if(rock.x<94 && rock.x+32>70 && height<27) return finish('CRASH · '+score+' CLEARED');
        if(!rock.passed && rock.x<35) { rock.passed=true; score++; }
      }
      rocks=rocks.filter(r=>r.x>-40);
    } else if(game<=2) {
      if(delay<=0 || !falling.length) {
        falling.push({lane:rand(5),y:0,good:game===2&&Math.random()<.7});
        delay=Math.max(.5,1.1-elapsed*.018);
      }
      for(const item of falling) {
        item.y+=dt*Math.min(330,140+elapsed*4);
        if(item.y>220 && item.y<281 && item.lane===lane) {
          if(!item.good) return finish('IMPACT · '+score+' POINTS');
          score++; item.y=301;
        }
        if(item.y>300 && game===1) score++;
      }
      falling=falling.filter(item=>item.y<=300);
    } else if(game===3 && elapsed>=20) {
      elapsed=20; finish('TIME · '+score+' HITS');
    } else if(game===4 && wait && elapsed>=wait) {
      open=[]; wait=0;
    }
  }
  function tick(now) {
    if(state!=='running') return;
    update(Math.min(.05,(now-last)/1000));
    last=now;
    draw();
    if(state==='running') frame=requestAnimationFrame(tick);
  }
  function resume() {
    state='running'; last=performance.now(); controls(); draw();
    frame=requestAnimationFrame(tick);
  }
  function start() {
    const bounds = panel.getBoundingClientRect();
    if (bounds.bottom > window.innerHeight || bounds.top < 65) {
      panel.scrollIntoView({block:'center', behavior:'instant'});
    }
    cancelAnimationFrame(frame); reset(); resume();
    canvas.focus({preventScroll:true});
  }
  function toggle() {
    if(state==='paused') resume();
    else if(state==='running') {
      cancelAnimationFrame(frame); state='paused'; controls(); draw();
    }
  }
  function act(x,y) {
    if(state==='paused') return toggle();
    if(state!=='running') return start();
    if(game===0) { if(!height) velocity=470; }
    else if(game<=2) lane=Math.max(0,Math.min(4,Math.floor(x/96)));
    else if(game===3) {
      if(Math.hypot(x-target[0],y-target[1])<=30) {
        score++; target=[35+rand(410),65+rand(200)];
      }
    } else {
      if(x<gridLeft||x>=gridLeft+252||y<38||y>=290) return;
      cursor=Math.floor((x-gridLeft)/63)+4*Math.floor((y-38)/63);
      if(game===5) {
        flip(cursor); score++;
        if(board.every(Boolean)) finish('ALL LIT · '+score+' MOVES');
      } else if(!wait && !matched.has(cursor) && !open.includes(cursor)) {
        open.push(cursor);
        if(open.length===2) {
          score++;
          if(board[open[0]]===board[open[1]]) {
            open.forEach(i=>matched.add(i)); open=[];
            if(matched.size===16) finish('MATCHED · '+score+' MOVES');
          } else wait=elapsed+.7;
        }
      }
    }
    draw();
  }
  function point(e) {
    const rect=canvas.getBoundingClientRect();
    return [(e.clientX-rect.left-canvas.clientLeft)*canvas.width/canvas.clientWidth,
            (e.clientY-rect.top-canvas.clientTop)*canvas.height/canvas.clientHeight];
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || state!=='running') return;
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    act(...point(e));
  });
  canvas.addEventListener('pointermove',e=>{
    if(state==='running' && (game===1 || game===2) && canvas.hasPointerCapture(e.pointerId)) {
      act(...point(e));
    }
  });
  // A swipe past an idle cabinet should scroll the page without starting a round.
  canvas.addEventListener('click',()=>{
    if(state==='ready') start();
    else if(state==='paused') toggle();
  });
  canvas.addEventListener('keydown',e=>{
    const keys={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4};
    if(!Object.hasOwn(keys,e.key)&&![' ','Enter','p','Escape'].includes(e.key)) return;
    e.preventDefault();
    if(e.key==='p'||e.key==='Escape') return toggle();
    if(state!=='running') return act(0,0);
    if(Object.hasOwn(keys,e.key)) {
      if(game===1||game===2) lane=Math.max(0,Math.min(4,lane+Math.sign(keys[e.key])));
      if(game>=4) cursor=(cursor+keys[e.key]+16)%16;
    } else if(!e.repeat && game!==3) {
      if(game===0 || game>=4) act(gridLeft+29+cursor%4*63,67+Math.floor(cursor/4)*63);
    }
  });
  function select(i) {
    cancelAnimationFrame(frame);
    game=i; state='ready'; reset(); best=null;
    canvas.width = i>=4 ? 320 : 480;
    try {
      const value=localStorage.getItem('jd-arcade-'+game);
      if(value!==null) best=Number(value);
    } catch {}
    panel.querySelector('strong').textContent=titles[i][0];
    panel.querySelector('.guide').textContent=titles[i][1];
    canvas.setAttribute('aria-label',titles[i].join('. '));
    games?.querySelectorAll('button').forEach((button,n)=>button.setAttribute('aria-pressed',String(i===n)));
    controls(); draw();
  }
  if(games) titles.forEach(([name],i)=>{
    const button=document.createElement('button');
    button.textContent='0'+(i+1)+' / '+name;
    button.onclick=()=>select(i);
    games.append(button);
  });
  play.onclick=start;
  pause.onclick=()=>{ toggle(); canvas.focus({preventScroll:true}); };
  document.addEventListener('visibilitychange',()=>{ if(document.hidden&&state==='running') toggle(); });
  new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting && state==='running') toggle();
  }).observe(canvas);
  select(0);
})();

if (document.querySelector('#lab')) {
  const nums = [2, 5, 9, 12, 18, 24, 31, 46];
  const target = document.querySelector('#target');
  const cells = document.querySelector('#cells');
  const explain = document.querySelector('#explain');
  const step = document.querySelector('#step');
  let lo, hi, mid;
  for (const value of [...nums, 19]) target.add(new Option(value, value));
  target.value = '18';

  function render() {
    cells.replaceChildren(...nums.map((value, index) => {
      const cell = document.createElement('span');
      cell.textContent = value;
      if (index === mid) cell.className = 'mid';
      else if (index < lo || index > hi) cell.className = 'discard';
      return cell;
    }));
  }
  function resetSearch() {
    lo = 0;
    hi = nums.length - 1;
    mid = -1;
    step.disabled = false;
    explain.textContent = 'Start with indices 0 through 7. Which value will Python check first?';
    render();
  }
  step.onclick = () => {
    const goal = Number(target.value);
    mid = Math.floor((lo + hi) / 2);
    const value = nums[mid];
    if (value === goal) {
      explain.textContent = 'Found ' + goal + ' at index ' + mid + '. Return ' + mid + '.';
      step.disabled = true;
    } else {
      const smaller = value < goal;
      if (smaller) lo = mid + 1;
      else hi = mid - 1;
      explain.textContent = value + (smaller ? ' < ' : ' > ') + goal +
        (smaller ? '. Move lo to ' + lo : '. Move hi to ' + hi) + '.';
      if (lo > hi) {
        explain.textContent += ' No values remain. Return -1.';
        step.disabled = true;
        mid = -1;
      }
    }
    render();
  };
  target.onchange = resetSearch;
  document.querySelector('#reset').onclick = resetSearch;
  resetSearch();
}
