/* ============================================================
   Justin Williams — Portfolio interactions
   ============================================================ */

(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(pointer: coarse)').matches;

  /* ---------- Cursor ---------- */
  (function cursor() {
    if (isTouch) return;
    const ring = document.querySelector('.cursor');
    const dot = document.querySelector('.cursor--dot');
    let rx = window.innerWidth / 2, ry = window.innerHeight / 2;
    let dx = rx, dy = ry;
    let mx = rx, my = ry;

    window.addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
    });

    function tick() {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      requestAnimationFrame(tick);
    }
    tick();

    document.querySelectorAll('a, button, .chip, .work__tab, .timeline__item, .writing__row, input, textarea, .magnetic').forEach(el => {
      el.addEventListener('mouseenter', () => ring.classList.add('cursor--hover'));
      el.addEventListener('mouseleave', () => ring.classList.remove('cursor--hover'));
    });
  })();

  /* ---------- Nav show/hide on scroll ---------- */
  (function nav() {
    const nav = document.querySelector('.nav');
    let lastY = window.scrollY;
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      if (y < 100) {
        nav.classList.remove('nav--hidden');
      } else if (y > lastY + 10) {
        nav.classList.add('nav--hidden');
      } else if (y < lastY - 10) {
        nav.classList.remove('nav--hidden');
      }
      lastY = y;
    }, { passive: true });
  })();

  /* ---------- Hero WebGL noise shader ---------- */
  (function heroShader() {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    resize();
    window.addEventListener('resize', resize);

    const vs = `
      attribute vec2 a_pos;
      void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
    `;
    const fs = `
      precision highp float;
      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform float u_scroll;

      // Simplex noise (Ashima)
      vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
      vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
      vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
      float snoise(vec2 v){
        const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
        vec2 i=floor(v+dot(v,C.yy));
        vec2 x0=v-i+dot(i,C.xx);
        vec2 i1;i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
        vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;
        i=mod289(i);
        vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
        vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0);
        m=m*m;m=m*m;
        vec3 x=2.0*fract(p*C.www)-1.0;
        vec3 h=abs(x)-0.5;
        vec3 ox=floor(x+0.5);
        vec3 a0=x-ox;
        m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
        vec3 g;
        g.x=a0.x*x0.x+h.x*x0.y;
        g.yz=a0.yz*x12.xz+h.yz*x12.yw;
        return 130.0*dot(m,g);
      }

      float fbm(vec2 p){
        float v=0.0;
        float a=0.5;
        for(int i=0;i<5;i++){
          v+=a*snoise(p);
          p*=2.03;
          a*=0.5;
        }
        return v;
      }

      void main(){
        vec2 uv=(gl_FragCoord.xy-0.5*u_res)/min(u_res.x,u_res.y);
        float t=u_time*0.06 + u_scroll*0.0006;
        vec2 mouse=(u_mouse-0.5*u_res)/min(u_res.x,u_res.y);

        vec2 p=uv*1.4;
        p+=mouse*0.12;
        float n=fbm(p+vec2(t,-t*0.7));
        float n2=fbm(p*2.2+vec2(-t*0.5,t*0.3)+n);
        float v=smoothstep(-0.2,0.9,n2);

        // base dark
        vec3 col=mix(vec3(0.040,0.040,0.045), vec3(0.082,0.082,0.094), v);
        // lime accent in distant glow
        float glow=smoothstep(0.55,1.1,fbm(p*0.8+t*0.4));
        col=mix(col, vec3(0.776,0.949,0.306), glow*0.06);
        // violet partner on other side
        float glow2=smoothstep(0.6,1.0,fbm(p*0.6-t*0.3+1.7));
        col=mix(col, vec3(0.486,0.361,1.0), glow2*0.04);

        // vignette
        float vig=smoothstep(1.2,0.3,length(uv));
        col*=mix(0.85,1.0,vig);

        // dither
        float d=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
        col+=(d-0.5)/255.0;

        gl_FragColor=vec4(col,1.0);
      }
    `;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(s));
      }
      return s;
    }
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,  1,-1, -1,1,  -1,1,  1,-1,  1,1]), gl.STATIC_DRAW);
    const locPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    const locRes = gl.getUniformLocation(prog, 'u_res');
    const locTime = gl.getUniformLocation(prog, 'u_time');
    const locMouse = gl.getUniformLocation(prog, 'u_mouse');
    const locScroll = gl.getUniformLocation(prog, 'u_scroll');

    let mouseX = 0, mouseY = 0;
    let tMouseX = 0, tMouseY = 0;
    window.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      tMouseX = (e.clientX - r.left) * (canvas.width / r.width);
      tMouseY = (r.height - (e.clientY - r.top)) * (canvas.height / r.height);
    });

    const start = performance.now();
    let running = true;
    const io = new IntersectionObserver(([entry]) => {
      running = entry.isIntersecting;
      if (running) loop();
    });
    io.observe(canvas);

    function loop() {
      if (!running) return;
      mouseX += (tMouseX - mouseX) * 0.08;
      mouseY += (tMouseY - mouseY) * 0.08;
      gl.uniform2f(locRes, canvas.width, canvas.height);
      gl.uniform1f(locTime, (performance.now() - start) / 1000);
      gl.uniform2f(locMouse, mouseX, mouseY);
      gl.uniform1f(locScroll, window.scrollY);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      requestAnimationFrame(loop);
    }
    loop();
  })();

  /* ---------- Kinetic hero type ---------- */
  (function heroType() {
    const title = document.getElementById('hero-title');
    if (!title) return;
    const words = title.dataset.text.split(' ');
    title.innerHTML = words.map(w =>
      `<span class="word">${[...w].map(c => `<span class="char">${c}</span>`).join('')}</span>`
    ).join(' ');

    const chars = title.querySelectorAll('.char');
    chars.forEach((c, i) => {
      c.style.transition = `transform 1.1s cubic-bezier(0.22,1,0.36,1) ${i * 22}ms, font-variation-settings 0.6s cubic-bezier(0.22,1,0.36,1)`;
    });
    requestAnimationFrame(() => {
      chars.forEach(c => c.style.transform = 'translateY(0)');
    });

    // Variable weight on scroll
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      const h = window.innerHeight;
      const progress = Math.min(1, Math.max(0, y / h));
      const w = 300 + progress * 400;
      chars.forEach(c => {
        c.style.fontVariationSettings = `"wght" ${w}`;
      });
    }, { passive: true });

    // Tagline typewriter
    const tagline = document.getElementById('hero-tagline');
    if (!tagline) return;
    const text = tagline.dataset.text;
    tagline.innerHTML = `<span class="typed"></span><span class="caret"></span>`;
    const typed = tagline.querySelector('.typed');

    setTimeout(() => {
      tagline.style.opacity = '1';
      tagline.style.transition = 'opacity 0.6s cubic-bezier(0.22,1,0.36,1)';
      let i = 0;
      const interval = setInterval(() => {
        typed.textContent = text.slice(0, ++i);
        if (i >= text.length) clearInterval(interval);
      }, 28);
    }, words.join('').length * 22 + 400);
  })();

  /* ---------- Work carousel ---------- */
  (function work() {
    const track = document.getElementById('work-track');
    const tabs = document.querySelectorAll('.work__tab');
    const bars = document.querySelectorAll('.work__progress__bar');
    const prev = document.getElementById('work-prev');
    const next = document.getElementById('work-next');
    const count = document.getElementById('work-count');
    let active = 0;
    const total = tabs.length;

    function render() {
      track.style.transform = `translateX(-${active * 100}%)`;
      tabs.forEach((t, i) => t.classList.toggle('work__tab--active', i === active));
      bars.forEach((b, i) => {
        b.classList.toggle('work__progress__bar--active', i === active);
        b.classList.toggle('work__progress__bar--done', i < active);
      });
      if (count) count.textContent = `${String(active + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    }
    render();

    tabs.forEach((t, i) => t.addEventListener('click', () => { active = i; render(); }));
    prev && prev.addEventListener('click', () => { active = (active - 1 + total) % total; render(); });
    next && next.addEventListener('click', () => { active = (active + 1) % total; render(); });

    document.addEventListener('keydown', (e) => {
      // Only navigate carousel if NOT typing
      if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      if (e.key === 'ArrowRight') { active = (active + 1) % total; render(); }
      if (e.key === 'ArrowLeft') { active = (active - 1 + total) % total; render(); }
    });
  })();

  /* ---------- Scene 1: Promptomize — token force graph ---------- */
  (function sceneOne() {
    const canvas = document.getElementById('scene-promptomize');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    const labels = ['prompt','tokenize','split','rank','test','mutate','A/B','embed','score','optimize','accept','reject','merge','align','ship'];
    const N = 40;
    const nodes = [];
    for (let i = 0; i < N; i++) {
      nodes.push({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
        r: 1.5 + Math.random() * 2.2,
        label: Math.random() < 0.35 ? labels[Math.floor(Math.random() * labels.length)] : null,
        hot: Math.random() < 0.2,
      });
    }

    let running = true;
    const io = new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) tick(); });
    io.observe(canvas);

    function tick() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);

      // background grid
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.025)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      ctx.restore();

      // accuracy curve (bottom right)
      const curveX = w * 0.55, curveY = h * 0.68;
      const curveW = w * 0.35, curveH = h * 0.2;
      ctx.save();
      ctx.strokeStyle = 'rgba(198, 242, 78, 0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 4]);
      ctx.strokeRect(curveX, curveY - curveH, curveW, curveH);
      ctx.setLineDash([]);
      ctx.strokeStyle = '#C6F24E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= curveW; x += 2) {
        const t = x / curveW;
        const y = curveY - curveH * (0.2 + 0.75 * (1 - Math.exp(-t * 3.5)));
        if (x === 0) ctx.moveTo(curveX + x, y);
        else ctx.lineTo(curveX + x, y);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(181,181,176,0.6)';
      ctx.font = '9px "JetBrains Mono", monospace';
      ctx.fillText('ACCURACY · 30-DAY', curveX, curveY - curveH - 8);
      ctx.fillStyle = '#C6F24E';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText('+35.0%', curveX + curveW - 52, curveY - curveH + 12);
      ctx.restore();

      // force sim
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        // soft attraction to gentle rotating center
        const t = performance.now() * 0.0003;
        const cx = w * 0.35 + Math.cos(t) * 30;
        const cy = h * 0.45 + Math.sin(t * 1.1) * 20;
        n.vx += (cx - n.x) * 0.00015;
        n.vy += (cy - n.y) * 0.00015;
        n.x += n.vx;
        n.y += n.vy;
        n.vx *= 0.99;
        n.vy *= 0.99;
        if (n.x < 10 || n.x > w - 10) n.vx *= -1;
        if (n.y < 10 || n.y > h - 10) n.vy *= -1;
      }

      // edges
      ctx.strokeStyle = 'rgba(181,181,176,0.15)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 90) {
            ctx.globalAlpha = 1 - d / 90;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;

      // nodes
      for (const n of nodes) {
        ctx.fillStyle = n.hot ? '#C6F24E' : '#F5F5F2';
        ctx.globalAlpha = n.hot ? 1 : 0.7;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
        if (n.label) {
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = '#B5B5B0';
          ctx.font = '9px "JetBrains Mono", monospace';
          ctx.fillText(n.label, n.x + 6, n.y - 4);
        }
      }
      ctx.globalAlpha = 1;

      requestAnimationFrame(tick);
    }
    tick();
  })();

  /* ---------- Scene 2: ProEstimate — before/after drag slider ---------- */
  (function sceneTwo() {
    const canvas = document.getElementById('scene-proestimate');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    // striped placeholder room — two renderings
    function drawRoom(side, x0, y0, w0, h0) {
      // vanishing point perspective room
      const vx = x0 + w0 / 2, vy = y0 + h0 * 0.42;
      // floor
      ctx.fillStyle = side === 'before' ? '#2a2826' : '#2f2a20';
      ctx.beginPath();
      ctx.moveTo(x0, y0 + h0);
      ctx.lineTo(x0 + w0, y0 + h0);
      ctx.lineTo(vx + 60, vy);
      ctx.lineTo(vx - 60, vy);
      ctx.closePath();
      ctx.fill();
      // floor stripes
      ctx.strokeStyle = side === 'before' ? 'rgba(255,255,255,0.04)' : 'rgba(198,242,78,0.08)';
      ctx.lineWidth = 1;
      for (let k = 1; k < 8; k++) {
        const t = k / 8;
        const lyA = y0 + h0 + (vy - (y0 + h0)) * t;
        const lxA1 = x0 + (vx - 60 - x0) * t;
        const lxA2 = x0 + w0 + ((vx + 60) - (x0 + w0)) * t;
        ctx.beginPath();
        ctx.moveTo(lxA1, lyA); ctx.lineTo(lxA2, lyA);
        ctx.stroke();
      }
      // walls
      ctx.fillStyle = side === 'before' ? '#1c1a18' : '#28241c';
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + h0);
      ctx.lineTo(vx - 60, vy); ctx.lineTo(vx - 60, vy - 40);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x0 + w0, y0); ctx.lineTo(x0 + w0, y0 + h0);
      ctx.lineTo(vx + 60, vy); ctx.lineTo(vx + 60, vy - 40);
      ctx.closePath(); ctx.fill();
      // back wall
      ctx.fillStyle = side === 'before' ? '#232220' : '#2d2a22';
      ctx.fillRect(vx - 60, vy - 40, 120, 80);
      // window
      ctx.fillStyle = side === 'before' ? 'rgba(200,200,210,0.5)' : 'rgba(255,235,150,0.6)';
      ctx.fillRect(vx - 40, vy - 30, 80, 50);
      ctx.strokeStyle = '#0A0A0B';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(vx, vy - 30); ctx.lineTo(vx, vy + 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(vx - 40, vy - 5); ctx.lineTo(vx + 40, vy - 5); ctx.stroke();
      // furniture accent
      if (side === 'after') {
        ctx.fillStyle = '#C6F24E';
        ctx.globalAlpha = 0.7;
        ctx.fillRect(vx - 28, vy + 25, 56, 18);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = '#3a3835';
        ctx.fillRect(vx - 24, vy + 28, 48, 14);
      }
    }

    let split = 0.5;
    let targetSplit = 0.5;
    let dragging = false;
    canvas.addEventListener('pointerdown', (e) => { dragging = true; update(e); });
    window.addEventListener('pointermove', (e) => { if (dragging) update(e); });
    window.addEventListener('pointerup', () => { dragging = false; });
    function update(e) {
      const r = canvas.getBoundingClientRect();
      targetSplit = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    }

    // auto-animate split subtly
    let autoT = 0;

    let running = true;
    const io = new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) tick(); });
    io.observe(canvas);

    function tick() {
      if (!running) return;
      autoT += 0.005;
      if (!dragging) targetSplit = 0.5 + Math.sin(autoT) * 0.22;
      split += (targetSplit - split) * 0.08;

      ctx.clearRect(0, 0, w, h);

      // BEFORE (left)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w * split, h);
      ctx.clip();
      drawRoom('before', 40, 40, w - 80, h - 80);
      // label
      ctx.fillStyle = 'rgba(181,181,176,0.8)';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText('BEFORE', 56, 64);
      ctx.restore();

      // AFTER (right)
      ctx.save();
      ctx.beginPath();
      ctx.rect(w * split, 0, w - w * split, h);
      ctx.clip();
      drawRoom('after', 40, 40, w - 80, h - 80);
      ctx.fillStyle = '#C6F24E';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText('REMODELED', w - 56, 64);
      ctx.textAlign = 'left';
      ctx.restore();

      // split handle
      const sx = w * split;
      ctx.strokeStyle = '#F5F5F2';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, 20); ctx.lineTo(sx, h - 20);
      ctx.stroke();
      // handle knob
      ctx.fillStyle = '#0A0A0B';
      ctx.strokeStyle = '#F5F5F2';
      ctx.beginPath();
      ctx.arc(sx, h / 2, 18, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // arrows
      ctx.strokeStyle = '#F5F5F2';
      ctx.beginPath();
      ctx.moveTo(sx - 5, h / 2 - 4); ctx.lineTo(sx - 8, h / 2); ctx.lineTo(sx - 5, h / 2 + 4);
      ctx.moveTo(sx + 5, h / 2 - 4); ctx.lineTo(sx + 8, h / 2); ctx.lineTo(sx + 5, h / 2 + 4);
      ctx.stroke();

      // live material quote
      ctx.fillStyle = 'rgba(17,17,20,0.8)';
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      const qx = w - 220, qy = h - 90;
      ctx.fillRect(qx, qy, 180, 60);
      ctx.strokeRect(qx, qy, 180, 60);
      ctx.fillStyle = 'rgba(107,107,104,1)';
      ctx.font = '9px "JetBrains Mono", monospace';
      ctx.fillText('EST. MATERIAL · LIVE', qx + 12, qy + 18);
      ctx.fillStyle = '#F5F5F2';
      ctx.font = '22px "Inter", sans-serif';
      const cost = 12400 + Math.floor((1 - split) * 9000);
      ctx.fillText(String.fromCharCode(36) + cost.toLocaleString(), qx + 12, qy + 44);
      ctx.fillStyle = '#C6F24E';
      ctx.font = '9px "JetBrains Mono", monospace';
      ctx.fillText('+2.3%', qx + 110, qy + 44);

      requestAnimationFrame(tick);
    }
    tick();
  })();

  /* ---------- Scene 3: CarCampro — procedural terrain + stars (Three.js) ---------- */
  (function sceneThree() {
    const container = document.getElementById('scene-carcampro');
    if (!container || !window.THREE) return;
    const THREE = window.THREE;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0A0A0B, 6, 24);
    const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 100);
    camera.position.set(0, 3.6, 7);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    function resize() {
      const r = container.getBoundingClientRect();
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    // terrain
    const segs = 96;
    const geo = new THREE.PlaneGeometry(20, 20, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    function h2d(x, y) {
      return (
        Math.sin(x * 0.4) * 0.6 +
        Math.cos(y * 0.3) * 0.5 +
        Math.sin((x + y) * 0.22) * 0.3 +
        Math.sin(x * 1.1 + y * 0.9) * 0.15
      );
    }
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i, h2d(x, z) - 0.4);
    }
    geo.computeVertexNormals();

    // wireframe terrain for that minimal look
    const terrainMat = new THREE.MeshBasicMaterial({
      color: 0x1A1A1F,
      wireframe: true,
      transparent: true,
      opacity: 0.55,
    });
    const terrain = new THREE.Mesh(geo, terrainMat);
    scene.add(terrain);

    // glowing accent dots on ridges (campsites)
    const campGeo = new THREE.BufferGeometry();
    const campPts = [];
    for (let i = 0; i < 6; i++) {
      const x = (Math.random() - 0.5) * 14;
      const z = (Math.random() - 0.5) * 14;
      campPts.push(x, h2d(x, z) - 0.4 + 0.1, z);
    }
    campGeo.setAttribute('position', new THREE.Float32BufferAttribute(campPts, 3));
    const campMat = new THREE.PointsMaterial({ color: 0xC6F24E, size: 0.15, transparent: true, opacity: 1 });
    const camps = new THREE.Points(campGeo, campMat);
    scene.add(camps);

    // van marker — simple box
    const vanGroup = new THREE.Group();
    const vanBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.3, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xF5F5F2 })
    );
    vanGroup.add(vanBody);
    const vanTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.16, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xC6F24E })
    );
    vanTop.position.set(-0.06, 0.23, 0);
    vanGroup.add(vanTop);
    vanGroup.position.set(1.2, h2d(1.2, 0.8) - 0.4 + 0.2, 0.8);
    scene.add(vanGroup);

    // stars (instanced)
    const starCount = 1200;
    const starGeo = new THREE.BufferGeometry();
    const stars = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 18 + Math.random() * 6;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.6);
      stars[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      stars[i * 3 + 1] = Math.abs(r * Math.cos(phi));
      stars[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xF5F5F2, size: 0.05, transparent: true, opacity: 0.8 });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // damped orbit
    let targetRotY = 0;
    let rotY = 0;
    container.addEventListener('pointermove', (e) => {
      const r = container.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width;
      targetRotY = (nx - 0.5) * 0.9;
    });

    let running = true;
    const io = new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) loop(); });
    io.observe(container);

    function loop() {
      if (!running) return;
      rotY += (targetRotY - rotY) * 0.05;
      scene.rotation.y = rotY;
      starField.rotation.y += 0.0005;
      // twinkle
      const t = performance.now() * 0.001;
      campMat.opacity = 0.6 + Math.sin(t * 2) * 0.3;
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    }
    loop();
  })();

  /* ---------- Stack cloud (Three.js) ---------- */
  (function stackCloud() {
    const container = document.getElementById('stack-cloud');
    if (!container || !window.THREE) return;
    const THREE = window.THREE;

    const items = [
      { t: 'PYTHON', c: 0xC6F24E }, { t: 'TS', c: 0xF5F5F2 }, { t: 'SWIFT', c: 0xF5F5F2 },
      { t: 'GO', c: 0xF5F5F2 }, { t: 'RUST', c: 0xF5F5F2 }, { t: 'JAVA', c: 0xF5F5F2 },
      { t: 'REACT', c: 0x7C5CFF }, { t: 'NEXT', c: 0xF5F5F2 }, { t: 'NODE', c: 0xF5F5F2 },
      { t: 'FASTAPI', c: 0xF5F5F2 }, { t: 'DJANGO', c: 0xF5F5F2 }, { t: 'SPRING', c: 0xF5F5F2 },
      { t: 'AWS', c: 0xF5F5F2 }, { t: 'GCP', c: 0xF5F5F2 }, { t: 'DOCKER', c: 0xF5F5F2 },
      { t: 'K8S', c: 0xF5F5F2 }, { t: 'TERRAFORM', c: 0xF5F5F2 },
      { t: 'PYTORCH', c: 0xC6F24E }, { t: 'LANGCHAIN', c: 0xC6F24E }, { t: 'RAG', c: 0xC6F24E },
      { t: 'POSTGRES', c: 0xF5F5F2 }, { t: 'MONGO', c: 0xF5F5F2 }, { t: 'REDIS', c: 0xF5F5F2 },
      { t: 'SOLIDITY', c: 0x7C5CFF }, { t: 'ETHEREUM', c: 0x7C5CFF }, { t: 'SOLANA', c: 0x7C5CFF },
      { t: 'EIP-7702', c: 0x7C5CFF }, { t: 'IMMUNEFI', c: 0x7C5CFF },
    ];

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 10);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    function resize() {
      const r = container.getBoundingClientRect();
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    // Sphere of text sprites
    const group = new THREE.Group();
    scene.add(group);

    function makeTextTexture(text, color) {
      const cvs = document.createElement('canvas');
      cvs.width = 512; cvs.height = 128;
      const cctx = cvs.getContext('2d');
      cctx.clearRect(0, 0, cvs.width, cvs.height);
      cctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
      cctx.font = 'bold 72px "JetBrains Mono", monospace';
      cctx.textAlign = 'center';
      cctx.textBaseline = 'middle';
      cctx.fillText(text, 256, 64);
      const tex = new THREE.CanvasTexture(cvs);
      tex.needsUpdate = true;
      return tex;
    }

    items.forEach((it, i) => {
      const phi = Math.acos(-1 + (2 * i) / items.length);
      const theta = Math.sqrt(items.length * Math.PI) * phi;
      const r = 3.2;
      const x = r * Math.cos(theta) * Math.sin(phi);
      const y = r * Math.sin(theta) * Math.sin(phi);
      const z = r * Math.cos(phi);

      const mat = new THREE.SpriteMaterial({ map: makeTextTexture(it.t, it.c), transparent: true });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x, y, z);
      const s = 1.6;
      sprite.scale.set(s, s * 0.25, 1);
      group.add(sprite);
    });

    // dots between
    const dotGeo = new THREE.BufferGeometry();
    const dotPts = [];
    for (let i = 0; i < 100; i++) {
      const phi = Math.acos(-1 + (2 * i) / 100);
      const theta = Math.sqrt(100 * Math.PI) * phi;
      const r = 3.2;
      dotPts.push(
        r * Math.cos(theta) * Math.sin(phi),
        r * Math.sin(theta) * Math.sin(phi),
        r * Math.cos(phi)
      );
    }
    dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(dotPts, 3));
    const dotMat = new THREE.PointsMaterial({ color: 0x6B6B68, size: 0.04 });
    const dots = new THREE.Points(dotGeo, dotMat);
    group.add(dots);

    let tx = 0, ty = 0, rx = 0, ry = 0;
    let dragging = false; let lastX = 0, lastY = 0;
    container.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
    window.addEventListener('pointerup', () => { dragging = false; });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      tx += (e.clientX - lastX) * 0.005;
      ty += (e.clientY - lastY) * 0.005;
      lastX = e.clientX; lastY = e.clientY;
    });

    let running = true;
    const io = new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) loop(); });
    io.observe(container);

    function loop() {
      if (!running) return;
      if (!dragging) tx += 0.002;
      rx += (tx - rx) * 0.06;
      ry += (ty - ry) * 0.06;
      group.rotation.y = rx;
      group.rotation.x = ry;
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    }
    loop();
  })();

  /* ---------- Reveal on scroll ---------- */
  (function reveal() {
    const els = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('reveal--in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '-10% 0px' });
    els.forEach(el => io.observe(el));
  })();

  /* ---------- Magnetic buttons ---------- */
  (function magnetic() {
    if (isTouch) return;
    document.querySelectorAll('.magnetic').forEach(el => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px)`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = '';
      });
    });
  })();

  /* ---------- Clock ---------- */
  (function clock() {
    const el = document.getElementById('clock');
    if (!el) return;
    function tick() {
      const d = new Date();
      const opts = { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'America/Chicago', hour12: false };
      el.textContent = d.toLocaleTimeString('en-US', opts) + ' CST · ST. PAUL, MN';
    }
    tick();
    setInterval(tick, 1000);
  })();

  /* ---------- Terminal ---------- */
  (function terminal() {
    const term = document.getElementById('terminal');
    const body = term.querySelector('.terminal__body');
    const input = term.querySelector('.terminal__input');
    let open = false;

    function openTerm() {
      open = true;
      term.classList.add('terminal--open');
      setTimeout(() => input.focus(), 300);
    }
    function closeTerm() {
      open = false;
      term.classList.remove('terminal--open');
    }

    document.addEventListener('keydown', (e) => {
      if (document.activeElement && ['INPUT','TEXTAREA'].includes(document.activeElement.tagName) && document.activeElement !== input) return;
      if (e.key === '`' || e.key === '~') {
        e.preventDefault();
        open ? closeTerm() : openTerm();
      }
      if (e.key === 'Escape' && open) closeTerm();
    });

    const hint = document.querySelector('.terminal__hint');
    hint && hint.addEventListener('click', openTerm);

    function print(html, cls) {
      const line = document.createElement('div');
      line.className = 'terminal__line' + (cls ? ' terminal__line--' + cls : '');
      line.innerHTML = html;
      body.appendChild(line);
      body.scrollTop = body.scrollHeight;
    }

    const commands = {
      help: () => {
        print('Available commands:', 'out');
        print('  <em>about</em>    — who is Justin', 'out');
        print('  <em>work</em>     — list featured projects', 'out');
        print('  <em>stack</em>    — tech stack', 'out');
        print('  <em>contact</em>  — how to reach him', 'out');
        print('  <em>sudo hire</em> — spoiler', 'out');
        print('  <em>clear</em>    — clear the scrollback', 'out');
        print('  <em>exit</em>     — close terminal (or press ~)', 'out');
      },
      about: () => {
        print('justin williams · full-stack engineer · technical founder', 'out');
        print('  <em>5+ yrs</em> fintech · saas · ai', 'out');
        print('  ships production ai at startup speed', 'out');
        print('  independent smart-contract security researcher', 'out');
      },
      work: () => {
        print('> promptomize    — ml prompt optimization, <em>+35% accuracy</em>', 'out');
        print('> proestimateai  — ai remodel visualizer, ios', 'out');
        print('> carcampro      — the os for car camping', 'out');
      },
      stack: () => {
        print('lang:    python · ts · swift · go · rust · java', 'out');
        print('web:     react · next · node · fastapi · spring', 'out');
        print('cloud:   aws · gcp · docker · k8s · terraform', 'out');
        print('ai:      torch · langchain · rag · claude code', 'out');
        print('web3:    solidity · eth · sol · eip-7702 · immunefi', 'out');
      },
      contact: () => {
        print('email:   <em>j.williams.33.33.66@gmail.com</em>', 'out');
        print('phone:   (651) 286-9930', 'out');
        print('github:  github.com/jwillz7667','out');
        print('li:      linkedin.com/in/justin-williams767', 'out');
      },
      clear: () => {
        body.innerHTML = '';
      },
      exit: () => closeTerm(),
      whoami: () => print('guest · you\'re the one we\'re hoping to meet', 'out'),
      ls: () => print('about  work  stack  contact  readme.md', 'out'),
      'cat readme.md': () => {
        print('# portfolio.v1', 'out');
        print('# ship date: 2026', 'out');
        print('# motto: <em>systems, shipped. not slides.</em>', 'out');
      },
      'sudo hire': () => {
        print('authenticating...', 'out');
        setTimeout(() => print('✓ access granted. <em>reply to j.williams.33.33.66@gmail.com</em>', 'out'), 500);
      },
    };

    // boot
    print('jw.term · v1.0.0', 'out');
    print('type <em>help</em> to begin. press <em>~</em> to close.', 'out');

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const v = input.value.trim().toLowerCase();
        if (!v) return;
        print('<span style="color:var(--accent)">›</span> ' + v);
        const fn = commands[v];
        if (fn) fn();
        else print('command not found: ' + v + ' (try <em>help</em>)', 'err');
        input.value = '';
      }
    });
  })();

})();
