/* DEVISION · баннер «Год фитнеса + бассейн»
   Зависимость: GSAP 3 (banner/vendor/gsap.min.js) — подключить ДО этого файла.
   Вода, блики и шевроны на дне рисуются WebGL-шейдером поверх фото по маске (banner/img/pool-mask.png):
     R — сила колыхания (0 — лицо и грудь неподвижны), G — волосы, B — тело, перекрывающее шевроны.
   Если WebGL недоступен, показывается обычное фото (класс .no-gl).
   Без GSAP или при prefers-reduced-motion баннер сразу показывается в финальном статичном виде.
   Анимационный цикл останавливается, когда баннер вне экрана. */

function initPoolBanner(fl){
  const $ = s => fl.querySelector(s), $$ = s => fl.querySelectorAll(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = typeof window.gsap !== 'undefined';
  const rnd = (a,b) => a + Math.random()*(b-a);
  const DPR = Math.min(1.5, window.devicePixelRatio || 1);
  const IMG_AR = 2560/1429;

  /* st.light — проявление сцены, st.waves — сила волн, st.chev — «проектор» шевронов, st.pulse — бегущий свет по шевронам */
  const st = {light:0, waves:0, chev:0, pulse:-1, t:0, inside:false, px:-1, py:-1, vx:0, vy:0};

  const cv = $('.fl-water'), img = $('.fl-photo'), mimg = $('.fl-mask');
  const gl = cv.getContext('webgl', {premultipliedAlpha:false, antialias:false});
  const MAXR = 8, ripples = [];
  let U = {}, crop = [0,0,1,1], CW = 0, CH = 0, CHEV = [0,.62,.42,.15];

  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
  varying vec2 v;
  uniform sampler2D img, msk;
  uniform vec4 crop, chev, rip[${MAXR}];
  uniform float t, waves, light, ar, car, chevOn, pulse;

  /* шеврон в собственных координатах (0..1 по высоте, ширина .42) */
  float chevShape(vec2 s){
    float k = 1. - abs(2.*s.y - 1.);
    float xl = .55*k, xr = .45 + .55*k, e = .012;
    float inside = smoothstep(xl - e, xl + e, s.x) * (1. - smoothstep(xr - e, xr + e, s.x));
    return inside * step(0., s.y) * step(s.y, 1.);
  }

  void main(){
    vec2 uv = crop.xy + v*crop.zw;
    vec4 m0 = texture2D(msk, uv);
    float R = m0.r, hairW = m0.g;
    vec2 P = uv*vec2(ar,1.);

    /* волны сверху: крупные, медленные, без «кипения» */
    vec2 off = vec2(
      sin(P.y*9. + t*.45 + sin(P.x*4. + t*.3)*1.1) + .3*sin(P.y*17. - t*.6 + P.x*3.),
      cos(P.x*8. - t*.4 + sin(P.y*3.5 - t*.25)*1.1) + .3*cos(P.x*16. + t*.55 + P.y*4.)
    )*.0007;
    /* волосы чуть покачиваются в воде */
    off += vec2(sin(t*.4 + uv.y*6.) , cos(t*.35 + uv.x*5.))*.0014*hairW;
    off *= waves;

    /* круги от курсора: мягкий пакет из 2–3 гребней */
    float sh = 0.;
    for(int i=0;i<${MAXR};i++){
      vec4 r = rip[i]; if(r.w<=0.) continue;
      vec2 d = (uv - r.xy)*vec2(ar,1.);
      float dist = length(d), age = r.z, rad = .02 + age*.11, x = dist - rad;
      float env = exp(-pow(x*15.,2.)) * r.w * pow(max(0.,1.-age/3.2),1.5) * smoothstep(0.,.25,age);
      float wv = sin(x*70.)*env;
      off += (dist>0. ? d/dist : vec2(0.)) * vec2(1./ar,1.) * wv * .0045;
      sh += wv;
    }
    vec2 o = off*R;
    vec3 col = texture2D(img, clamp(uv + o, vec2(.001), vec2(.999))).rgb;

    /* блики фото «дышат»: существующий рисунок каустики медленно перетекает по яркости */
    float Lc = dot(col, vec3(.3,.55,.15));
    float hi = smoothstep(.5,.85,Lc);
    float n = sin(P.x*6. + t*.5 + sin(P.y*5. - t*.35)*1.4)*sin(P.y*7. - t*.42 + sin(P.x*4. + t*.3)*1.2);
    col *= 1. + hi*n*.12*waves*R;
    float c = hi;
    col *= 1. + sh*.06*R;

    /* шевроны — свет, спроецированный на дно */
    vec2 cvp = vec2(v.x*car, v.y);                     // экранные координаты, высота = 1
    vec2 fl = cvp;                                       // форма шевронов не искажается
    float L = dot(col, vec3(.3,.55,.15));                   // яркость дна в этой точке: блики светлее, тени темнее
    float occ = texture2D(msk, uv).b;                                   // тело над шевроном закрывает его
    float a = 0., glow = 0.;
    for(int i=0;i<3;i++){
      vec2 s = (fl - vec2(chev.x + float(i)*chev.w, chev.y)) / chev.z;
      s.x /= .42;
      float sh2 = chevShape(s);
      float op = i==0 ? 1. : (i==1 ? .85 : .7);
      float band = exp(-pow((s.x*.42 + float(i)*chev.w/chev.z - pulse)*2.2, 2.));
      a += sh2*op;
      glow += sh2*band;
    }
    a = clamp(a,0.,1.) * chevOn;
    float lit = 1. - occ;
    vec3 orange = vec3(.455, .718, .180);
    float k = a*lit;
    col = mix(col, orange*(.28 + L*1.05), k*.9);            // только зелёный Devision: светлее на бликах, темнее в тенях, без примеси воды
    col += orange*glow*chevOn*lit*.35;
    col *= light;
    gl_FragColor = vec4(col,1.);
  }`;
  function sh(type, src){ const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function tex(unit, image){
    const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(p=>gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(p=>gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  }
  function initGL(){
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog); gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog,'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    ['img','msk','crop','chev','rip','t','waves','light','ar','car','chevOn','pulse'].forEach(n=>U[n]=gl.getUniformLocation(prog,n));
    tex(0, img); tex(1, mimg);
    gl.uniform1i(U.img, 0); gl.uniform1i(U.msk, 1);
  }
  const mobile = () => fl.clientWidth < 640;
  /* какую часть фото видно: на компьютере кадр чуть увеличен и сдвинут влево, чтобы девушка не ушла под панель */
  function fitCrop(){
    const r = cv.getBoundingClientRect(); CW = r.width; CH = r.height;
    cv.width = Math.round(CW*DPR); cv.height = Math.round(CH*DPR);
    if(gl) gl.viewport(0,0,cv.width,cv.height);
    const car = CW/CH;
    if(mobile()){
      const w = car/IMG_AR; crop = [Math.min(1-w, Math.max(0, .5 - w/2)), 0, w, 1];
      CHEV = [-.05, .56, .42, .19];                      // крупнее, на дне под рукой: тело их перекрывает
    } else {
      const s = .86, w = s*Math.min(1, car/IMG_AR), h = s*Math.min(1, IMG_AR/car);
      crop = [.13, (1-h)/2, w, h];
      CHEV = [-.02, .6, .44, .2];
    }
  }
  function screenToImg(x,y){ const a = fl.getBoundingClientRect(), b = cv.getBoundingClientRect();
    return [crop[0] + (x - (b.left-a.left))/CW*crop[2], crop[1] + (y - (b.top-a.top))/CH*crop[3]]; }
  function addRipple(x,y,s){ ripples.push({x,y,t0:st.t,s}); if(ripples.length > MAXR) ripples.shift(); }
  function draw(){
    if(!gl) return;
    gl.uniform4fv(U.crop, crop); gl.uniform4fv(U.chev, CHEV);
    gl.uniform1f(U.t, st.t); gl.uniform1f(U.waves, st.waves); gl.uniform1f(U.light, .2 + .8*st.light);
    gl.uniform1f(U.ar, IMG_AR); gl.uniform1f(U.car, CW/CH); gl.uniform1f(U.chevOn, st.chev); gl.uniform1f(U.pulse, st.pulse);
    const arr = new Float32Array(MAXR*4);
    ripples.forEach((r,i)=>{ const age = st.t - r.t0; arr.set([r.x, r.y, age, age < 3.2 ? r.s : 0], i*4); });
    gl.uniform4fv(U.rip, arr);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /* ---------- цикл ---------- */
  let last = performance.now(), raf, running = false, nextAuto = 4;
  function frame(now){
    const dt = Math.min(2.5, (now - last)/16.67); last = now;
    st.t += dt/60; st.vx *= .9; st.vy *= .9;
    if(mobile() && !st.inside && st.t > nextAuto){ addRipple(rnd(.3,.7), rnd(.3,.9), .6); nextAuto = st.t + rnd(3,6); }
    draw();
    raf = requestAnimationFrame(frame);
  }
  function startLoop(){ if(!running && !reduce){ running = true; last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stopLoop(){ running = false; cancelAnimationFrame(raf); }

  /* ---------- курсор: мягкие круги на воде ---------- */
  let lastRip = 0, lastRx = -999, lastRy = -999;
  fl.addEventListener('pointermove', e=>{
    const r = fl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if(st.px >= 0){ st.vx += (x - st.px)*.35; st.vy += (y - st.py)*.35; }
    st.px = x; st.py = y; st.inside = true;
    const [ix,iy] = screenToImg(x,y), sp = Math.hypot(st.vx, st.vy);
    if(iy >= 0 && iy <= 1 && st.t - lastRip > .32 && Math.hypot(x - lastRx, y - lastRy) > r.width*.04){
      addRipple(ix, iy, Math.min(.8, .35 + sp*.01)); lastRip = st.t; lastRx = x; lastRy = y; }
  });
  fl.addEventListener('pointerleave', ()=>{ st.inside = false; st.px = -1; dotsTo(dHome.x, dHome.y, 1.4); });
  /* точечная сетка подсвечивается вокруг курсора */
  const dots = $('.fl-dots'), dl = {x:72, y:62}, dHome = {x:72, y:62};
  const setDots = () => { dots.style.setProperty('--mx', dl.x+'%'); dots.style.setProperty('--my', dl.y+'%'); };
  function dotsTo(x, y, d){ if(G && !reduce) gsap.to(dl,{x, y, duration:d, ease:'power2.out', overwrite:true, onUpdate:setDots}); }
  fl.addEventListener('pointermove', e=>{ if(fl.clientWidth < 640) return; const r = fl.getBoundingClientRect(); dotsTo((e.clientX-r.left)/r.width*100, (e.clientY-r.top)/r.height*100, .6); });
  function dotsIdle(){                                       /* без мыши (телефон) — свет сам медленно гуляет */
    if(!G || reduce || matchMedia('(pointer:fine)').matches || fl.clientWidth < 640) return;
    gsap.fromTo(dl,{x:dHome.x-12, y:dHome.y-6},{x:dHome.x+8, y:dHome.y+8, duration:6, ease:'sine.inOut', yoyo:true, repeat:-1, onUpdate:setDots});
  }
  fl.addEventListener('pointerdown', e=>{
    const r = fl.getBoundingClientRect(); const [ix,iy] = screenToImg(e.clientX - r.left, e.clientY - r.top);
    if(iy >= 0 && iy <= 1) addRipple(ix, iy, 1);
  });

  /* ---------- бегущий свет по шевронам (проектор) и по диагонали ---------- */
  function chevPulse(){
    if(!G || reduce) return;
    gsap.fromTo(st,{pulse:-.4},{pulse:1.5,duration:2.2,ease:'power1.inOut',onComplete:()=>gsap.delayedCall(rnd(2.5,4), chevPulse)});
  }

  /* ---------- вступление ---------- */
  let tl;
  function finalState(){
    fl.classList.remove('is-pre');
    st.light = 1; st.waves = 1; st.chev = 1;
    if(reduce){ fitCrop(); draw(); }
  }
  function play(){
    if(!G || reduce){ finalState(); return; }
    if(tl) tl.kill(); gsap.killTweensOf(st);
    fl.classList.remove('is-pre');
    st.light = 0; st.waves = 0; st.chev = 0; st.pulse = -1; ripples.length = 0;
    gsap.set($$('.fl-line > span'),{yPercent:110});
    gsap.set($('.fl-cta-row'),{opacity:0,y:14});
    tl = gsap.timeline({defaults:{ease:'expo.out'}});
    tl.to(st,{light:1,duration:1.6,ease:'power2.out'},0)
      .to(st,{waves:1,duration:2,ease:'power2.out'},.3)
      /* проектор включается: два коротких мерцания, затем ровный свет */
      .to(st,{keyframes:[{chev:.7,duration:.06},{chev:.1,duration:.08},{chev:.85,duration:.06},{chev:.3,duration:.1},{chev:1,duration:.4}],ease:'none'},.9)
      .to($$('.fl-text .fl-line > span'),{yPercent:0,duration:.6,stagger:.1},1.1)
      .to($('.fl-cta-row'),{opacity:1,y:0,duration:.6},1.7)
      .add(chevPulse, 1.8);
  }

  function boot(){
    if(gl){ try{ initGL(); }catch(err){ fl.classList.add('no-gl'); } } else fl.classList.add('no-gl');
    new ResizeObserver(fitCrop).observe(fl); fitCrop();
    const slideActive = () => {
      const slide = fl.closest('[data-carousel-slide]');
      if (!slide) return true;
      const carousel = slide.closest('[data-carousel]');
      if (carousel && getComputedStyle(carousel).display === 'none') return false;
      return slide.classList.contains('is-active');
    };
    const syncLoop = () => { slideActive() ? startLoop() : stopLoop(); };
    new IntersectionObserver(e=>{ e[0].isIntersecting && slideActive() ? startLoop() : stopLoop(); }).observe(fl);
    const slide = fl.closest('[data-carousel-slide]');
    if (slide) new MutationObserver(syncLoop).observe(slide, { attributes: true, attributeFilter: ['class'] });
    let played = false;
    const playWhenActive = () => {
      if (!slideActive()) { stopLoop(); fl.classList.add('is-pre'); played = false; return; }
      if (!played) { played = true; play(); dotsIdle(); }
      syncLoop();
    };
    if (slide) new MutationObserver(playWhenActive).observe(slide, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', playWhenActive);
    playWhenActive();
  }

  const loaded = im => (im.complete && im.naturalWidth) ? Promise.resolve() : new Promise(r=>im.addEventListener('load', r, {once:true}));
  Promise.all([loaded(img), loaded(mimg), document.fonts ? document.fonts.ready : Promise.resolve()]).then(boot);
}

document.querySelectorAll('.fl').forEach(initPoolBanner);
