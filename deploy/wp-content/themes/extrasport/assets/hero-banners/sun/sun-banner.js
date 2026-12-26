/* EXTRASPORT · баннер «Солнце»
   Зависимость: GSAP 3 (banner/vendor/gsap.min.js) — подключить ДО этого файла.
   Без GSAP или при prefers-reduced-motion баннер показывается сразу в финальном статичном виде.
   Анимационный цикл (искры, дым, свечение солнца) останавливается, когда баннер вне экрана. */

function initSunBanner(sb){
  const $ = s => sb.querySelector(s), $$ = s => sb.querySelectorAll(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = typeof window.gsap !== 'undefined';
  const fine = matchMedia('(pointer:fine)').matches;

  /* ---------- общие состояния ---------- */
  const st = {intensity:0, sparks:0, px:-1, py:-1, vx:0, vy:0, inside:false, cta:false, ctaX:0, ctaY:0};

  /* ---------- canvas ---------- */
  const cvSmoke = $('.sb-smoke-back'), cvSpark = $('.sb-sparks');
  const cs = cvSmoke.getContext('2d'), cp = cvSpark.getContext('2d');
  let W = 0, H = 0, DPR = Math.min(1.5, window.devicePixelRatio || 1);
  function resize(){
    const r = sb.getBoundingClientRect(); W = r.width; H = r.height;
    [cvSmoke, cvSpark].forEach(c=>{ c.width = Math.round(W*DPR); c.height = Math.round(H*DPR); });
    cs.setTransform(DPR,0,0,DPR,0,0); cp.setTransform(DPR,0,0,DPR,0,0);
    { sizeSun(); const sr = $('.sb-sun').getBoundingClientRect(); sunCx = sr.left - r.left + sr.width/2; sunCy = sr.top - r.top + sr.height/2; }
    const b = $('.sb-cta').getBoundingClientRect(); st.ctaX = b.left - r.left + b.width/2; st.ctaY = b.top - r.top + b.height/2;
  }


  /* ---------- солнце: диск и корона рисуются кодом ---------- */
  const cvDisc = $('.sb-disc'), cvFlare = $('.sb-flare');
  const cd = cvDisc.getContext('2d'), cf = cvFlare.getContext('2d');
  let SW = 0, SR = 0;
  function sizeSun(){
    const r = cvDisc.getBoundingClientRect(); SW = r.width; SR = SW/1.9/2;
    [cvDisc, cvFlare].forEach(c=>{ c.width = Math.round(SW*DPR); c.height = Math.round(SW*DPR); });
    cd.setTransform(DPR,0,0,DPR,0,0); cf.setTransform(DPR,0,0,DPR,0,0);
  }
  /* языки короны: у каждой гармоники своя скорость и направление → контур «кипит», а не крутится */
  const rnd = (a,b) => a + Math.random()*(b-a);
  const LAYERS = [
    {amp:.07, base:.07, col:'255,95,20',  a:.55, modes:[]},
    {amp:.04, base:.035,col:'255,140,50', a:.7,  modes:[]},
    {amp:.02, base:.015,col:'255,200,140',a:.6,  modes:[]}
  ];
  LAYERS.forEach(L=>{ for(let k=0;k<7;k++) L.modes.push({k:Math.round(rnd(3,16)), ph:rnd(0,6.28), w:rnd(.12,.55)*(Math.random()<.5?-1:1), a:rnd(.4,1)}); });
  let sunT = 0;
  function drawSun(dt){
    sunT += dt/60;
    const c = SW/2, R = SR, I = st.intensity;
    /* диск: пересвеченный белый, к краю — тонкий персиковый и оранжевый ободок */
    cd.clearRect(0,0,SW,SW);
    let gr = cd.createRadialGradient(c,c,R*.5,c,c,R*1.32);
    gr.addColorStop(0,'rgba(255,120,30,.55)'); gr.addColorStop(.62,'rgba(255,100,20,.42)');
    gr.addColorStop(.8,'rgba(255,80,15,.16)'); gr.addColorStop(1,'rgba(255,60,10,0)');
    cd.fillStyle = gr; cd.beginPath(); cd.arc(c,c,R*1.32,0,7); cd.fill();          // плотное оранжевое свечение вокруг
    gr = cd.createRadialGradient(c,c,0,c,c,R);
    gr.addColorStop(0,'#ffffff'); gr.addColorStop(.8,'#fffdf9'); gr.addColorStop(.9,'#fff4e6');
    gr.addColorStop(.955,'#ffdcb0'); gr.addColorStop(.985,'#ffa452'); gr.addColorStop(1,'#ff7a22');
    cd.fillStyle = gr; cd.beginPath(); cd.arc(c,c,R,0,7); cd.fill();

    /* корона */
    cf.clearRect(0,0,SW,SW);
    if(I < .01) return;
    cf.globalCompositeOperation = 'lighter';
    const pull = st.inside ? Math.atan2(st.py - sunCy, st.px - sunCx) : 0;
    const near = st.inside ? Math.max(0, 1 - Math.hypot(st.px - sunCx, st.py - sunCy)/(W*.45)) : 0;
    const N = 220;
    for(const L of LAYERS){
      cf.beginPath();
      for(let i=0;i<=N;i++){
        const th = i/N*Math.PI*2;
        let n = 0, tot = 0;
        for(const m of L.modes){ n += m.a*Math.sin(m.k*th + m.ph + m.w*sunT*(1+.3*Math.sin(sunT*.2+m.ph))); tot += m.a; }
        n = .5 + .5*n/tot;
        const toward = near*1.5*Math.max(0, Math.cos(th - pull));
        const r = R*(.96 + L.base + L.amp*n*(1+toward)*(.75 + .25*I));
        const x = c + Math.cos(th)*r, y = c + Math.sin(th)*r;
        i ? cf.lineTo(x,y) : cf.moveTo(x,y);
      }
      cf.closePath();
      const g2 = cf.createRadialGradient(c,c,R*.9,c,c,R*(1+L.amp+L.base));
      g2.addColorStop(0,`rgba(${L.col},${L.a*I})`); g2.addColorStop(.55,`rgba(${L.col},${L.a*.55*I})`); g2.addColorStop(1,`rgba(${L.col},0)`);
      cf.fillStyle = g2; cf.fill();
    }
    /* внутренний вырез, чтобы свечение края не засвечивало диск */
    cf.globalCompositeOperation = 'destination-out';
    const g3 = cf.createRadialGradient(c,c,R*.85,c,c,R*.995);
    g3.addColorStop(0,'rgba(0,0,0,1)'); g3.addColorStop(1,'rgba(0,0,0,0)');
    cf.fillStyle = g3; cf.beginPath(); cf.arc(c,c,R*.98,0,7); cf.fill();
    cf.globalCompositeOperation = 'source-over';
  }
  let sunCx = 0, sunCy = 0;
  new ResizeObserver(resize).observe(sb); resize();

  /* спрайт дыма: несколько размытых пятен с шумом */
  const puff = document.createElement('canvas'); puff.width = puff.height = 256;
  (function(){
    const g = puff.getContext('2d');
    g.filter = 'blur(10px)';
    for(let i=0;i<70;i++){                     // много мелких клочков → рваная текстура дыма
      const a = Math.random()*6.28, d = Math.pow(Math.random(),.7)*92;
      const x = 128 + Math.cos(a)*d, y = 128 + Math.sin(a)*d*.75, r = 8 + Math.random()*26;
      const gr = g.createRadialGradient(x,y,0,x,y,r);
      gr.addColorStop(0,'rgba(255,150,70,'+(.08+Math.random()*.14)+')'); gr.addColorStop(1,'rgba(255,110,40,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x,y,r,0,7); g.fill();
    }
    g.filter = 'none'; g.globalCompositeOperation = 'destination-in';   // мягкий край спрайта
    const m = g.createRadialGradient(128,128,40,128,128,128); m.addColorStop(0,'#000'); m.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle = m; g.fillRect(0,0,256,256);
  })();

  const mobile = () => W < 640;
  const smoke = [], sparks = [], trail = [];
  function newPuff(initial){
    const m = mobile();
    return {
      x: -W*.05 + Math.random()*W*(m?1.1:.85),
      y: H*(m? .78+Math.random()*.3 : .76+Math.random()*.34),
      s: W*(m? .35+Math.random()*.35 : .16+Math.random()*.18),
      vx: (Math.random()-.4)*.12, vy: -(.05+Math.random()*.12), rot: Math.random()*6, vr:(Math.random()-.5)*.0016,
      life: initial ? Math.random() : 0, speed: .0009 + Math.random()*.0012, ox:0, oy:0
    };
  }
  for(let i=0;i<42;i++) smoke.push(newPuff(true));

  /* искры: редкие, по всему кадру, длинные плавные траектории, без мигания */
  function newSpark(initial){
    const z = Math.random();                 // глубина: 0 далеко, 1 близко к камере
    const fromBottom = !initial && Math.random() < .65;
    return {
      x: rnd(-.05, 1.05)*W,
      y: fromBottom ? H + 12 : rnd(initial ? .1 : .35, .98)*H,
      vx: rnd(-.45,.45), vy: -rnd(.18,.55)*(.55 + z*.8),
      z, life: 0, max: rnd(700, 1400), ph: rnd(0,6.28), wob: rnd(.0025,.006), wamp: rnd(.004,.012),
      hue: Math.random()
    };
  }

  let last = performance.now();
  function frame(now){
    const dt = Math.min(2.5, (now - last)/16.67); last = now;
    st.vx *= .9; st.vy *= .9;
    /* ---- дым ---- */
    cs.clearRect(0,0,W,H);
    cs.globalCompositeOperation = 'screen';
    for(const p of smoke){
      p.life += p.speed*dt;
      if(p.life >= 1){ Object.assign(p, newPuff(false)); }
      p.x += p.vx*dt; p.y += p.vy*dt; p.rot += p.vr*dt;
      if(st.inside){                                   // рядом с курсором клуб немного сгущается
        const d = Math.hypot(p.x - st.px, p.y - st.py), R = p.s*.8;
        if(d < R){ p.fade = Math.min(1, (p.fade||0) + (1 - d/R)*.012*dt); }
      }
      p.fade = (p.fade||0)*Math.pow(.992, dt);
      p.ox *= .985; p.oy *= .985;
      const a = Math.sin(Math.PI*p.life) * .5 * st.intensity * (1 + p.fade*.4);
      if(a <= .002) continue;
      const s = p.s*(.7 + p.life*.6)*(1 + p.fade*.06);
      cs.save(); cs.globalAlpha = a; cs.translate(p.x+p.ox, p.y+p.oy); cs.rotate(p.rot);
      cs.drawImage(puff, -s/2, -s/2, s, s); cs.restore();
    }
    /* след курсора: дым мягко собирается за мышью и медленно расходится */
    for(let i = trail.length-1; i >= 0; i--){
      const t = trail[i]; t.life -= .007*dt;
      if(t.life <= 0){ trail.splice(i,1); continue; }
      const sz = t.r*(1.2 + (1 - t.life)*1.2);
      cs.save(); cs.globalAlpha = .1*Math.sin(Math.PI*t.life)*st.intensity; cs.translate(t.x, t.y - (1 - t.life)*t.r*.4); cs.rotate(t.rot);
      cs.drawImage(puff, -sz/2, -sz/2, sz, sz); cs.restore();
    }
    cs.globalCompositeOperation = 'source-over';
    /* ---- солнце ---- */
    drawSun(dt);
    /* ---- искры ---- */
    cp.clearRect(0,0,W,H);
    const want = Math.round((mobile()? 20 : 38) * st.sparks);
    let countBase = 0; for(const q of sparks) if(!q.child) countBase++;
    while(countBase < want){ countBase++; sparks.push(newSpark(countBase < want*.6 && sunT < 6)); }
    cp.globalCompositeOperation = 'lighter';
    const flow = sunT*.08;
    for(let i = sparks.length-1; i >= 0; i--){
      const p = sparks[i];
      p.life += dt;
      /* общий «ветер» + собственное медленное покачивание → широкие плавные дуги */
      p.vx += (Math.sin(p.y/H*3.1 + flow) * .006 + Math.sin(p.life*p.wob + p.ph) * p.wamp) * dt;
      if(st.inside){
        const dx = p.x - st.px, dy = p.y - st.py, d = Math.hypot(dx,dy) || 1, R = W*.14, sp0 = Math.hypot(st.vx,st.vy);
        if(d < R){
          const f = 1 - d/R;
          p.vx += (st.vx*.12 + dx/d*.5)*f*dt; p.vy += (st.vy*.12 + dy/d*.4)*f*dt;
          /* резкий взмах рядом: искра раскалывается на 2–5 осколков: резкий вылет, торможение, свободный полёт */
          if(!p.child && !p.split && sp0 > 6 && f > .35 && sparks.length < 320 && Math.random() < .5){
            p.split = true;
            const n = 2 + Math.floor(Math.random()*4);   // от 2 до 5 осколков
            for(let j=0;j<n;j++){
              const ang = Math.random() < .3 ? rnd(0, 6.28) : Math.atan2(st.vy, st.vx) + rnd(-1.8, 1.8), v = rnd(5, 11)*(W/1400);
              sparks.push({x:p.x, y:p.y, vx:Math.cos(ang)*v, vy:Math.sin(ang)*v - rnd(0,1.5), z:Math.min(1,p.z+.3),
                life:0, max:rnd(420,900), ph:rnd(0,6.28), wob:rnd(.004,.011), wamp:rnd(.01,.024), hue:Math.random()*.6, child:true});
            }
          }
        }
      }
      if(st.cta){
        const dx = st.ctaX - p.x, dy = st.ctaY - p.y, d = Math.hypot(dx,dy) || 1;
        if(d < W*.4){ p.vx += dx/d*.035*dt; p.vy += dy/d*.035*dt; }
      }
      const lim = p.child ? 14 : 3.2;
      const spd = Math.hypot(p.vx, p.vy), brake = p.child && spd > 1.1 ? Math.pow(.93, dt) : .985;   // осколок: резкий вылет → торможение → свободный полёт
      p.vx = Math.max(-lim, Math.min(lim, p.vx*brake));
      p.vy = Math.max(-lim, p.vy*brake - .0015*dt);
      p.x += p.vx*dt; p.y += p.vy*dt;
      const t = p.life/p.max;
      if(t >= 1 || p.y < -30 || p.x < -40 || p.x > W+40){ sparks.splice(i,1); continue; }
      if(!p.child && t > .5 && countBase > want + 2){ p.life += dt*4; }        // лишние гаснут плавно, а не исчезают
      const fade = p.child ? Math.min(1, (1-t)/.35) : Math.min(1, t/.15) * Math.min(1, (1-t)/.3);
      const glow = .88 + .12*Math.sin(p.life*.006 + p.ph);                // очень медленное «дыхание»
      const a = fade * glow * (.45 + .55*p.z) * st.intensity;
      const k = W/1400, w = (.7 + p.z*1.7)*k, len = (3 + p.z*6)*k*(p.child ? 1 + Math.min(4, Math.hypot(p.vx,p.vy)*.5) : 1);
      const col = p.hue < .35 ? '255,220,150' : p.hue < .8 ? '255,160,70' : '255,105,35';
      const sp = Math.hypot(p.vx,p.vy) || 1;
      cp.strokeStyle = `rgba(${col},${a})`; cp.lineWidth = w; cp.lineCap = 'round';
      cp.beginPath(); cp.moveTo(p.x, p.y); cp.lineTo(p.x - p.vx/sp*len, p.y - p.vy/sp*len); cp.stroke();
      cp.fillStyle = `rgba(255,140,50,${a*.1})`; cp.beginPath(); cp.arc(p.x,p.y,w*5,0,7); cp.fill();
    }
    raf = requestAnimationFrame(frame);
  }
  let raf;

  /* видимость: не тратим ресурсы, когда баннер за экраном */
  let running = false;
  function startLoop(){ if(!running && !reduce){ running = true; last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stopLoop(){ running = false; cancelAnimationFrame(raf); }
  const slide = sb.closest('[data-carousel-slide]');
  const slideActive = () => {
    if (!slide) return true;
    const carousel = slide.closest('[data-carousel]');
    if (carousel && getComputedStyle(carousel).display === 'none') return false;
    return slide.classList.contains('is-active');
  };
  const syncLoop = () => { slideActive() ? startLoop() : stopLoop(); };
  new IntersectionObserver(e=>{ e[0].isIntersecting && slideActive() ? startLoop() : stopLoop(); }).observe(sb);
  if (slide) new MutationObserver(syncLoop).observe(slide, { attributes: true, attributeFilter: ['class'] });

  /* ---------- указатель ---------- */
  sb.addEventListener('pointermove', e=>{
    const r = sb.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if(st.px >= 0){ st.vx += (x - st.px)*.35; st.vy += (y - st.py)*.35; }
    const lt = trail[trail.length-1];
    if(!lt || Math.hypot(x - lt.x, y - lt.y) > r.width*.012) trail.push({x, y, life:1, r:r.width*.08, rot:Math.random()*6.28});
    if(trail.length > 40) trail.shift();
    st.px = x; st.py = y; st.inside = true;
    if(G && fine && !reduce){
      const nx = x/r.width - .5, ny = y/r.height - .5;
      gsap.to($('.sb-halo'),{x:nx*24,y:ny*16,scale:1+Math.hypot(nx,ny)*.12,duration:1.6,ease:'power3.out',overwrite:'auto'});
    }
  });
  sb.addEventListener('pointerleave', ()=>{
    st.inside = false; st.px = -1;
    if(G){ gsap.to($$('.sb-halo'),{x:0,y:0,scale:1,duration:1.6,ease:'power2.inOut'}); }
  });
  const cta = $('.sb-cta');
  cta.addEventListener('pointerenter', ()=>{ st.cta = true; resize(); });
  cta.addEventListener('pointerleave', ()=>{ st.cta = false; });
  cta.addEventListener('focus', ()=>{ st.cta = true; resize(); });
  cta.addEventListener('blur', ()=>{ st.cta = false; });

  /* ---------- бегущий свет по диагонали ---------- */
  function edgePulse(){
    if(!G || reduce) return;
    gsap.fromTo($('.sb-pulse'),{attr:{'stroke-dashoffset':14}},{attr:{'stroke-dashoffset':-100},duration:2.4,ease:'power2.inOut',
      onComplete:()=>gsap.delayedCall(4 + Math.random()*3, edgePulse)});
  }

  /* ---------- вступление: солнце разгорается, затем фигура, текст и кнопка ---------- */
  let tl;
  function finalState(){
    sb.classList.remove('is-pre');
    st.intensity = 1; st.sparks = 1;
    $('.sb-ambient').style.opacity = 1; $('.sb-floor').style.opacity = 1;
    sb.style.setProperty('--rim',.4);
    if(reduce){ /* статичный кадр: несколько искр и дым один раз */ startStatic(); }
  }
  function startStatic(){
    running = false; last = performance.now();
    for(let k=0;k<120;k++) frame(last + k*16.67);
    cancelAnimationFrame(raf);
  }
  function play(){
    if(!G || reduce){ finalState(); return; }
    if(tl) tl.kill();
    sb.classList.remove('is-pre');
    const m = sb.clientWidth < 640;
    st.intensity = 0; st.sparks = 0;
    gsap.set($('.sb-disc'),{opacity:0,scale:.92,filter:'brightness(.6)'});
    gsap.set($('.sb-halo'),{opacity:0,scale:.7});
    gsap.set($$('.sb-ambient, .sb-floor'),{opacity:0});
    gsap.set($('.sb-man'),{opacity:0,y:'2%'});
    gsap.set(sb,{'--rim':0});
    gsap.set($$('.sb-chev i'),{opacity:0,xPercent:-60});
    gsap.set($$('.sb-line > span'),{yPercent:110});
    gsap.set($('.sb-mini'),{opacity:0});
    gsap.set($('.sb-cta-row'),{opacity:0,y:14});

    tl = gsap.timeline({defaults:{ease:'expo.out'}});
    tl.to($('.sb-disc'),{opacity:1,scale:1,duration:1.6,ease:'power2.out'},0)                       // солнце разгорается
      .to(st,{intensity:.5,duration:1.2,ease:'power2.out'},.2)
      .to($('.sb-man'),{opacity:1,y:0,duration:1.2,ease:'power3.out'},.2)
      .to($('.sb-disc'),{filter:'brightness(1)',duration:1.8,ease:'power2.out'},.5)
      .to($('.sb-halo'),{opacity:1,scale:1,duration:2,ease:'power2.out'},1.1)
      .to($('.sb-ambient'),{opacity:1,duration:2,ease:'power2.out'},1.2)
      .to($('.sb-floor'),{opacity:1,duration:2.4,ease:'power2.out'},.6)                          // раскалённый пол
      .to(sb,{'--rim':.4,duration:1.8,ease:'power2.out'},1.2)                                       // контровой свет на фигуре
      .to(st,{intensity:1,duration:2,ease:'power1.out'},1.3)
      .to(st,{sparks:1,duration:3.5,ease:'power1.inOut'},1.6)
      .to($$('.sb-chev i'),{opacity:(i)=>[.9,.63,.4][i],xPercent:0,duration:.6,stagger:.08},1.4)
      .to($$('.sb-text .sb-line > span'),{yPercent:0,duration:.6,stagger:.12},1.7)
      .to($('.sb-mini'),{opacity:1,duration:.4},2.4)
      .to($('.sb-cta-row'),{opacity:1,y:0,duration:.6},2.3)
      .add(()=>{ resize(); }, 2.9);
    gsap.delayedCall(3.2, edgePulse);
  }

  let played = false;
  const slideIsActive = slideActive;
  const go = () => {
    if (!slideIsActive()) { stopLoop(); sb.classList.add('is-pre'); played = false; return; }
    if (played) { startLoop(); return; }
    played = true;
    play();
    startLoop();
  };
  if (slide) new MutationObserver(go).observe(slide, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', go);
  (document.fonts && document.fonts.ready) ? document.fonts.ready.then(go) : go();
}

document.querySelectorAll('.sb').forEach(initSunBanner);
