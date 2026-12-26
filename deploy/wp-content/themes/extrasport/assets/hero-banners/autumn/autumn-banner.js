/* EXTRASPORT · баннер «Осенняя распродажа»
   Зависимость: GSAP 3 (banner/vendor/gsap.min.js) — подключить ДО этого файла.
   Без GSAP или при prefers-reduced-motion баннер показывается сразу в финальном статичном виде. */

function initAutumnBanner(hero){
  const q = s => hero.querySelectorAll(s);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';


  /* ---------- вступительная анимация ---------- */
  let tl;
  function finalState(){
    hero.classList.remove('is-pre');
    if(hasGsap) gsap.set(q('.es-glow, .es-dots, .es-floor, .es-person, .es-chev, .es-plate, .es-line > span, .es-sub, .es-price, .es-cta-row'),{clearProps:'all'});
    q('.es-glow').forEach(e=>e.style.opacity=1); q('.es-floor')[0].style.opacity=.75; q('.es-dots')[0].style.opacity=.7;
  }
  function play(){
    if(!hasGsap || reduce){ finalState(); return; }
    if(tl) tl.kill();
    hero.classList.remove('is-pre');
    gsap.set(q('.es-glow'),{opacity:0,scale:.75});
    gsap.set(q('.es-floor, .es-dots'),{opacity:0});
    gsap.set(q('.es-person'),{clipPath:'inset(100% 0% 0% 0%)',yPercent:4,opacity:1});
    gsap.set(q('.es-chev'),{xPercent:-120,opacity:0});
    gsap.set(q('.es-plate'),{clipPath:'inset(0% 0% 0% 100%)'});
    gsap.set(q('.es-line > span'),{yPercent:110});
    gsap.set(q('.es-sub'),{opacity:1});
    gsap.set(q('.es-price'),{opacity:0});
    gsap.set(q('.es-cta-row'),{opacity:0,y:12});

    tl = gsap.timeline({defaults:{duration:.6,ease:'expo.out'}});
    tl.to(q('.es-glow'),{opacity:1,scale:1,duration:1.3,ease:'power2.out',stagger:.08},0)
      .to(q('.es-floor'),{opacity:.75,duration:1},.15)
      .to(q('.es-dots'),{opacity:.7,duration:1},.25)
      .to(q('.es-person'),{clipPath:'inset(0% 0% 0% 0%)',yPercent:0,duration:.9},.2)
      .to(q('.es-chev'),{xPercent:0,opacity:(i)=>[1,.75,.5][i],stagger:.08},.38)
      .to(q('.es-plate'),{clipPath:'inset(0% 0% 0% 0%)',duration:.6},.55)
      .to(q('.es-plate .es-line > span'),{yPercent:0,stagger:.12},.7)
      .to(q('.es-sub .es-line > span'),{yPercent:0,stagger:.12},.95)
      // «зажигание» неона
      .to(q('.es-price'),{keyframes:[
          {opacity:.9,duration:.05},{opacity:.1,duration:.07},{opacity:.7,duration:.05},
          {opacity:.15,duration:.12},{opacity:1,duration:.08}],ease:'none'},1.1)
      .to(q('.es-cta-row'),{opacity:1,y:0},1.45);
  }

  /* ---------- «дыхание» неона: редкие мерцания ---------- */
  function flicker(){
    if(!hasGsap || reduce) return;
    const t = q('.es-price .tube');
    flickerCall = gsap.delayedCall(4 + Math.random()*5, ()=>{
      if (!slideIsActive()) return;
      gsap.timeline({onComplete:flicker})
        .to(t,{opacity:.35,duration:.04}).to(t,{opacity:1,duration:.05})
        .to(t,{opacity:.6,duration:.03}).to(t,{opacity:1,duration:.08});
    });
  }

  /* ---------- живой свет: свечения смещаются, тянутся и меняют плотность ---------- */
  function liveLight(){
    if(!hasGsap || reduce || !matchMedia('(pointer:fine)').matches) return;
    // d — глубина/направление смещения, sx/sy — растяжение, rot — поворот, dur — инерция
    const cfg = [
      {d: 2.4, sx: .40, sy:-.22, rot: 16, dur:1.1},
      {d:-1.6, sx:-.30, sy: .34, rot:-20, dur:1.5},
      {d: 1.8, sx: .24, sy: .30, rot: 12, dur:1.8},
      {d:-2.2, sx:-.34, sy:-.18, rot:-14, dur:1.3}
    ];
    const glows = [...q('.es-glow')].map((g,i)=>{
      const el = g.querySelector('i'), c = cfg[i], o = {duration:c.dur, ease:'power3.out'};
      return {g, c, cx:.5, cy:.5,
        x:gsap.quickTo(el,'x',o), y:gsap.quickTo(el,'y',o),
        sX:gsap.quickTo(el,'scaleX',o), sY:gsap.quickTo(el,'scaleY',o),
        r:gsap.quickTo(el,'rotation',o), a:gsap.quickTo(el,'opacity',{duration:c.dur*.8, ease:'power2.out'})};
    });
    const st = {on:false, px:0, py:0, lx:null, ly:null, energy:0};
    const light = {x:60,y:40};
    const setLight = () => { hero.style.setProperty('--mx',light.x+'%'); hero.style.setProperty('--my',light.y+'%'); };

    function measure(){
      const r = hero.getBoundingClientRect();
      glows.forEach(G=>{ const b = G.g.getBoundingClientRect();
        G.cx = (b.left + b.width/2 - r.left)/r.width; G.cy = (b.top + b.height/2 - r.top)/r.height; });
    }
    hero.addEventListener('pointerenter',()=>{ st.on = true; st.lx = null; measure(); });
    hero.addEventListener('pointermove',e=>{
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left)/r.width, ny = (e.clientY - r.top)/r.height;
      if(st.lx !== null){ st.energy = Math.min(1, st.energy + Math.hypot(nx - st.lx, ny - st.ly)*5); }
      st.lx = nx; st.ly = ny; st.px = nx - .5; st.py = ny - .5;
      gsap.to(light,{x:nx*100,y:ny*100,duration:.6,ease:'power2.out',overwrite:true,onUpdate:setLight});
    });
    hero.addEventListener('pointerleave',()=>{
      st.on = false; st.px = 0; st.py = 0;
      gsap.to(light,{x:60,y:40,duration:1.4,ease:'power2.inOut',overwrite:true,onUpdate:setLight});
    });

    gsap.ticker.add(()=>{
      st.energy *= .94;
      const u = hero.clientWidth/100, E = st.energy;
      glows.forEach(G=>{
        const c = G.c;
        if(!st.on){ G.x(0); G.y(0); G.sX(1); G.sY(1); G.r(0); G.a(1); return; }
        // близость курсора к пятну: ближнее разгорается и раздувается, дальние тускнеют
        const dist = Math.hypot((st.px+.5) - G.cx, ((st.py+.5) - G.cy)*.6);
        const prox = Math.max(0, 1 - dist/.75);
        G.x(-st.px*c.d*u + ((st.px+.5)-G.cx)*prox*6*u);
        G.y(-st.py*c.d*u + ((st.py+.5)-G.cy)*prox*4*u);
        G.sX(1 + st.px*c.sx + prox*.18 + E*.28);
        G.sY(1 + st.py*c.sy + prox*.10 - E*.14);
        G.r(st.px*c.rot + E*c.rot*.6);
        G.a(Math.min(1, .5 + prox*.55 + E*.25));
      });
    });
  }

  /* ---------- «фонарь» сам гуляет на тач-устройствах ---------- */
  function idleLight(){
    if(!hasGsap || reduce || matchMedia('(pointer:fine)').matches) return;
    const light = {x:30,y:30};
    gsap.to(light,{x:75,y:70,duration:6,ease:'sine.inOut',yoyo:true,repeat:-1,
      onUpdate:()=>{hero.style.setProperty('--mx',light.x+'%');hero.style.setProperty('--my',light.y+'%');}});
  }

  let started = false;
  let ambient = false;
  let flickerCall;
  const slide = hero.closest('[data-carousel-slide]');
  const slideIsActive = () => {
    if (!slide) return true;
    const carousel = slide.closest('[data-carousel]');
    if (carousel && getComputedStyle(carousel).display === 'none') return false;
    return slide.classList.contains('is-active');
  };
  const start = () => {
    if (started || !slideIsActive()) return;
    started = true;
    play();
    if (!ambient) {
      ambient = true;
      flicker();
      liveLight();
      idleLight();
    }
  };
  const stop = () => {
    if (!started) return;
    started = false;
    if (tl) tl.kill();
    if (flickerCall) flickerCall.kill();
    hero.classList.add('is-pre');
  };
  const sync = () => { slideIsActive() ? start() : stop(); };
  const boot = () => {
    sync();
    if (slide) new MutationObserver(sync).observe(slide, { attributes: true, attributeFilter: ['class'] });
    const carousel = slide && slide.closest('[data-carousel]');
    if (carousel) new MutationObserver(sync).observe(carousel, { attributes: true, attributeFilter: ['class', 'style'] });
    window.addEventListener('resize', sync);
  };
  if(document.fonts && document.fonts.ready){ document.fonts.ready.then(boot); } else { boot(); }
}

document.querySelectorAll('.es-hero').forEach(initAutumnBanner);
