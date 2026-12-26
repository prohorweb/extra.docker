/* EXTRASPORT · баннер «Школа плавания»
   Зависимость: GSAP 3 (banner/vendor/gsap.min.js) — подключить ДО этого файла.
   Вода рисуется WebGL-шейдером поверх фото; если WebGL недоступен, показывается обычное фото (класс .no-gl).
   Без GSAP или при prefers-reduced-motion баннер сразу показывается в финальном статичном виде.
   Анимационный цикл останавливается, когда баннер вне экрана. */

function initSwimBanner(sw){
  const $ = s => sw.querySelector(s), $$ = s => sw.querySelectorAll(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = typeof window.gsap !== 'undefined';
  const fine = matchMedia('(pointer:fine)').matches;
  const rnd = (a,b) => a + Math.random()*(b-a);
  const DPR = Math.min(1.5, window.devicePixelRatio || 1);

  /* ключевые точки фото (доли ширины/высоты исходника) */
  const IMG_AR = 2560/1428;
  const WATERLINE = .70;                       // ниже — зеркальная вода с отражением
  const EMIT = [{x:.34,y:.33,w:.6},{x:.09,y:.54,w:1},{x:.58,y:.52,w:1},{x:.2,y:.62,w:.7},{x:.48,y:.62,w:.7}];

  const st = {light:0, waves:0, drops:0, inside:false, px:-1, py:-1, vx:0, vy:0, t:0, cta:false};

  /* ---------- вода: WebGL-шейдер искажает фото ниже линии воды ---------- */
  const cv = $('.sw-water'), img = $('.sw-photo');
  const gl = cv.getContext('webgl', {premultipliedAlpha:false, antialias:false});
  const MAXR = 8, ripples = [];         // круги от курсора и капель: {x,y (доли фото), t0, s}
  let prog, U = {}, crop = [0,0,1,1], CW = 0, CH = 0;

  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  /* Волны, как на самом фото: горизонтальные гряды, которые в перспективе сжимаются к горизонту
     и медленно катятся к зрителю. Искажение только изгибает отражение, без кругов. */
  const FS = `precision highp float;
  varying vec2 v; uniform sampler2D img; uniform vec4 crop; uniform float t, wl, waves, light, ar;
  uniform vec4 rip[${MAXR}];
  void main(){
    vec2 uv = crop.xy + v*crop.zw;
    float water = smoothstep(wl-.01, wl+.08, uv.y);
    float far = smoothstep(.62,.76,uv.x)*smoothstep(.44,.56,uv.y)*(1.-water)*.35;
    float m = max(water, far);
    float near = clamp((uv.y-.45)/.55, 0., 1.);                 // ближе к зрителю — крупнее волна
    float p = 1./max(uv.y-.40, .05);                            // перспективное сжатие к горизонту
    float bend = sin(uv.x*2.3 + t*.25)*.9 + sin(uv.x*5.1 - t*.18)*.35;   // гряды не идеально ровные
    float ph = p*7. - t*.9 + bend;
    float A = (.5 + near*1.3);
    vec2 off;
    off.y = (sin(ph)*.0042 + sin(ph*1.9 + 1.3)*.0016) * A;
    off.x = sin(ph*.7 + uv.x*3.)*.0018 * A;
    off *= waves*m;
    /* круги: мягкий волновой пакет из 2–3 гребней, лежит в перспективе на воде */
    float sh = 0.;
    for(int i=0;i<${MAXR};i++){
      vec4 r = rip[i]; if(r.w<=0.) continue;
      vec2 d = uv - r.xy; d.x *= ar;
      float dist = length(d*vec2(1.,2.8));
      float age = r.z, rad = .02 + age*.12;
      float x = dist - rad;
      float env = exp(-pow(x*16.,2.)) * r.w * pow(max(0.,1.-age/3.2),1.5) * smoothstep(0.,.25,age);
      float wv = sin(x*70.) * env;
      vec2 dir = dist>0. ? normalize(d) : vec2(0.);
      off += dir*wv*.0045*m;
      sh += wv*m;
    }
    vec3 col = texture2D(img, clamp(uv+off, vec2(.001), vec2(.999))).rgb;
    col *= 1. + cos(ph)*.035*waves*water*(.4+near) + sh*.05;             // гребни чуть светлее, впадины темнее
    col *= light;
    gl_FragColor = vec4(col,1.);
  }`;
  function sh(type, src){ const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function initGL(){
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog); gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog,'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    ['img','crop','t','wl','waves','light','ar','rip'].forEach(n=>U[n]=gl.getUniformLocation(prog,n));
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  }
  /* «cover»: какая часть фото видна в canvas; на телефоне центр смещён к пловцу */
  function fitCrop(){
    const r = cv.getBoundingClientRect(); CW = r.width; CH = r.height;
    cv.width = Math.round(CW*DPR); cv.height = Math.round(CH*DPR);
    if(gl) gl.viewport(0,0,cv.width,cv.height);
    const car = CW/CH;
    if(car < IMG_AR){ const w = car/IMG_AR, cx = mobile() ? .34 : .5; crop = [Math.min(1-w, Math.max(0, cx - w/2)), 0, w, 1]; }
    else { const h = IMG_AR/car; crop = [0, Math.max(0,.5-h/2), 1, h]; }
  }
  /* перевод точек фото ↔ экран (внутри баннера) */
  function imgToScreen(x,y){ const o = cvOff(); return [o.x + (x - crop[0])/crop[2]*CW, o.y + (y - crop[1])/crop[3]*CH]; }
  function screenToImg(x,y){ const o = cvOff(); return [crop[0] + (x - o.x)/CW*crop[2], crop[1] + (y - o.y)/CH*crop[3]]; }
  function cvOff(){ const a = sw.getBoundingClientRect(), b = cv.getBoundingClientRect(); return {x:b.left-a.left, y:b.top-a.top}; }
  function addRipple(x,y,s){ ripples.push({x,y,t0:st.t,s}); if(ripples.length > MAXR) ripples.shift(); }
  function drawWater(){
    if(!gl) return;
    gl.uniform4fv(U.crop, crop); gl.uniform1f(U.t, st.t); gl.uniform1f(U.wl, WATERLINE);
    gl.uniform1f(U.waves, st.waves); gl.uniform1f(U.light, .25 + .75*st.light); gl.uniform1f(U.ar, IMG_AR);
    const arr = new Float32Array(MAXR*4);
    ripples.forEach((r,i)=>{ const age = st.t - r.t0; arr.set([r.x, r.y, age, age < 3.2 ? r.s : 0], i*4); });
    gl.uniform4fv(U.rip, arr);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /* ---------- капли ---------- */
  const cd = $('.sw-drops'), cx = cd.getContext('2d');
  let W = 0, H = 0;
  function resize(){
    const r = sw.getBoundingClientRect(); W = r.width; H = r.height;
    cd.width = Math.round(W*DPR); cd.height = Math.round(H*DPR); cx.setTransform(DPR,0,0,DPR,0,0);
    fitCrop();
  }
  const mobile = () => sw.clientWidth < 640;
  const drops = [];
  function burst(n, power){                     // «гребок»: брызги из-под рук и головы
    const k = W/1400;
    for(let i=0;i<n;i++){
      const e = EMIT[Math.floor(Math.random()*EMIT.length)];
      const [sx,sy] = imgToScreen(e.x + rnd(-.04,.04), e.y + rnd(-.03,.03));
      const ang = -Math.PI/2 + rnd(-1.25,1.25)*(e.x < .3 ? 1.1 : 1) + (e.x < .2 ? -.5 : e.x > .5 ? .5 : 0);
      const v = rnd(3,9)*power*k*e.w;
      drops.push({x:sx,y:sy,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,r:rnd(.8,2.6)*k*(Math.random()<.12?2:1),life:0});
    }
  }
  function drawDrops(dt){
    cx.clearRect(0,0,W,H);
    const g = .16*(W/1400), wlY = imgToScreen(.5, WATERLINE)[1] + H*.03;
    for(let i=drops.length-1;i>=0;i--){
      const p = drops[i]; p.life += dt;
      if(st.inside){
        const dx = p.x - st.px, dy = p.y - st.py, d = Math.hypot(dx,dy) || 1, R = W*.1;
        if(d < R){ const f = 1 - d/R; p.vx += (st.vx*.06 + dx/d*.4)*f*dt; p.vy += (st.vy*.06 + dy/d*.3)*f*dt; }
      }
      p.vy += g*dt; p.vx *= .995;
      p.x += p.vx*dt; p.y += p.vy*dt;
      if(p.vy > 0 && p.y > wlY + p.r*20 + (p.x % 37)){          // капля упала в воду → маленький круг
        if(p.r > 2*(W/1400) && Math.random() < .25){ const [ix,iy] = screenToImg(p.x, p.y); if(iy > WATERLINE) addRipple(ix, iy, .3); }
        drops.splice(i,1); continue;
      }
      if(p.y > H + 20 || p.x < -20 || p.x > W + 20){ drops.splice(i,1); continue; }
      const sp = Math.hypot(p.vx,p.vy), a = Math.min(1, p.life/4) * .7 * st.drops;
      cx.strokeStyle = `rgba(225,245,255,${a})`; cx.lineWidth = p.r; cx.lineCap = 'round';
      cx.beginPath(); cx.moveTo(p.x,p.y); cx.lineTo(p.x - p.vx*Math.min(.7, sp*.1), p.y - p.vy*Math.min(.7, sp*.1)); cx.stroke();
      cx.fillStyle = `rgba(255,255,255,${a*.9})`; cx.beginPath(); cx.arc(p.x - p.r*.25, p.y - p.r*.25, p.r*.35, 0, 7); cx.fill();
    }
  }

  /* ---------- цикл ---------- */
  let last = performance.now(), raf, running = false, nextStroke = 2.5;
  function frame(now){
    const dt = Math.min(2.5, (now - last)/16.67); last = now;
    st.t += dt/60; st.vx *= .9; st.vy *= .9;
    if(st.drops > .5 && st.t > nextStroke){ burst(mobile()?22:40, 1); nextStroke = st.t + rnd(2.6, 4.2); }
    drawWater(); drawDrops(dt);
    raf = requestAnimationFrame(frame);
  }
  function startLoop(){ if(!running && !reduce){ running = true; last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stopLoop(){ running = false; cancelAnimationFrame(raf); }

  /* ---------- курсор: мягкие круги на воде, брызги отлетают ---------- */
  let lastRip = 0, lastRx = -999, lastRy = -999;
  sw.addEventListener('pointermove', e=>{
    const r = sw.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if(st.px >= 0){ st.vx += (x - st.px)*.35; st.vy += (y - st.py)*.35; }
    st.px = x; st.py = y; st.inside = true;
    const [ix,iy] = screenToImg(x,y), sp = Math.hypot(st.vx, st.vy);
    if(iy > WATERLINE && st.t - lastRip > .32 && Math.hypot(x - lastRx, y - lastRy) > W*.04){        // редкие мягкие круги по следу мыши
      addRipple(ix, iy, Math.min(.8, .35 + sp*.01)); lastRip = st.t; lastRx = x; lastRy = y; }
  });
  sw.addEventListener('pointerleave', ()=>{ st.inside = false; st.px = -1; });
  sw.addEventListener('pointerdown', e=>{
    const r = sw.getBoundingClientRect(); const [ix,iy] = screenToImg(e.clientX - r.left, e.clientY - r.top);
    if(iy > WATERLINE){ addRipple(ix, iy, 1); }
  });
  const cta = $('.sw-cta');
  function ctaRing(){
    if(!G || reduce) return;
    gsap.fromTo($('.sw-cta-ring'),{scale:.3,opacity:.9},{scale:2.4,opacity:0,duration:1.4,ease:'power2.out'});
  }
  cta.addEventListener('pointerenter', ctaRing); cta.addEventListener('focus', ctaRing);

  /* ---------- оранжевые кольца расходятся, как круги на воде ---------- */
  function ringsLoop(){
    if(!G || reduce) return;
    const rings = $$('.sw-ring');
    rings.forEach((c,i)=>{
      const r0 = +c.getAttribute('r');
      gsap.fromTo(c,{attr:{r:r0*.6},opacity:.55},{attr:{r:r0*1.9},opacity:0,duration:7,ease:'sine.out',repeat:-1,delay:i*3.5 + (i>1?1.7:0)});
    });
  }
  function edgePulse(){
    if(!G || reduce) return;
    gsap.fromTo($('.sw-pulse'),{attr:{'stroke-dashoffset':14}},{attr:{'stroke-dashoffset':-100},duration:2.4,ease:'power2.inOut',
      onComplete:()=>gsap.delayedCall(4 + Math.random()*3, edgePulse)});
  }

  /* ---------- вступление ---------- */
  let tl;
  function finalState(){
    sw.classList.remove('is-pre');
    st.light = 1; st.waves = 1; st.drops = 1;
    if(reduce){ fitCrop(); drawWater(); }
  }
  function play(){
    if(!G || reduce){ finalState(); return; }
    if(tl) tl.kill();
    sw.classList.remove('is-pre');
    st.light = 0; st.waves = 0; st.drops = 0; drops.length = 0; ripples.length = 0;
    gsap.set($$('.sw-chev i'),{opacity:0,xPercent:-60});
    gsap.set($$('.sw-line > span'),{yPercent:110});
    gsap.set($('.sw-cta-row'),{opacity:0,y:14});
    tl = gsap.timeline({defaults:{ease:'expo.out'}});
    tl.to(st,{light:1,duration:1.6,ease:'power2.out'},0)
      .add(()=>{ burst(mobile()?40:80, 1.25); st.drops = 1; nextStroke = st.t + 3; }, .55)   // гребок: волна и брызги
      .to(st,{waves:1,duration:2.2,ease:'power2.out'},.5)
      .to($$('.sw-chev i'),{opacity:(i)=>[1,.85,.7][i],xPercent:0,duration:.7,stagger:.08},1)
      .to($$('.sw-text .sw-line > span'),{yPercent:0,duration:.6,stagger:.1},1.2)
      .to($('.sw-cta-row'),{opacity:1,y:0,duration:.6},1.9);
    gsap.delayedCall(2.6, edgePulse);
  }

  /* ---------- запуск ---------- */
  function boot(){
    if(gl){ try{ initGL(); }catch(err){ sw.classList.add('no-gl'); } } else sw.classList.add('no-gl');
    new ResizeObserver(resize).observe(sw); resize();
    const slideActive = () => {
      const slide = sw.closest('[data-carousel-slide]');
      if (!slide) return true;
      const carousel = slide.closest('[data-carousel]');
      if (carousel && getComputedStyle(carousel).display === 'none') return false;
      return slide.classList.contains('is-active');
    };
    const syncLoop = () => { slideActive() ? startLoop() : stopLoop(); };
    new IntersectionObserver(e=>{ e[0].isIntersecting && slideActive() ? startLoop() : stopLoop(); }).observe(sw);
    const slide = sw.closest('[data-carousel-slide]');
    if (slide) new MutationObserver(syncLoop).observe(slide, { attributes: true, attributeFilter: ['class'] });
    let played = false;
    const playWhenActive = () => {
      if (!slideActive()) { stopLoop(); sw.classList.add('is-pre'); played = false; return; }
      if (!played) { played = true; play(); ringsLoop(); }
      syncLoop();
    };
    if (slide) new MutationObserver(playWhenActive).observe(slide, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', playWhenActive);
    playWhenActive();
  }

  const ready = () => (img.complete && img.naturalWidth) ? Promise.resolve() : new Promise(r=>img.addEventListener('load', r, {once:true}));
  Promise.all([ready(), document.fonts ? document.fonts.ready : Promise.resolve()]).then(boot);
}

document.querySelectorAll('.sw').forEach(initSwimBanner);
