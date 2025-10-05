(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const livesEl = document.getElementById('lives');
  const restartBtn = document.getElementById('restart');

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;

  const keys = new Set();
  const touches = new Set();

  // Game state
  let last = 0;
  let score = 0;
  let lives = 3;
  let running = true;
  let spawnTimer = 0;

  const pacman = {
    x: WIDTH * 0.2,
    y: HEIGHT * 0.5,
    r: 24,
    speed: 250, // px/s
    dir: 0,     // radians
    mouth: 0,
    mouthDir: 1,
  };

  const coins = [];
  const particles = [];

  function rand(min, max) { return Math.random() * (max - min) + min; }

  function reset() {
    score = 0; lives = 3; running = true;
    pacman.x = WIDTH*0.2; pacman.y = HEIGHT*0.5; pacman.dir = 0;
    coins.length = 0; particles.length = 0; spawnTimer = 0;
    updateHud();
  }

  function updateHud() {
    scoreEl.textContent = 'Score: ' + score;
    livesEl.textContent = 'Lives: ' + lives;
  }

  function spawnCoin() {
    const r = rand(12, 20);
    const c = {
      x: WIDTH + r + 5,
      y: rand(40, HEIGHT-40),
      r,
      vx: -rand(140, 240),
      rot: rand(0, Math.PI*2),
      rotSpeed: rand(-1, 1) * 1.5,
      missed: false
    };
    coins.push(c);
  }

  function drawPacman() {
    // animate mouth
    pacman.mouth += pacman.mouthDir * 6/60;
    if (pacman.mouth > 0.9) { pacman.mouth = 0.9; pacman.mouthDir = -1; }
    if (pacman.mouth < 0.2) { pacman.mouth = 0.2; pacman.mouthDir = 1; }

    ctx.save();
    ctx.translate(pacman.x, pacman.y);
    ctx.rotate(pacman.dir);

    // Body
    ctx.fillStyle = '#ffd31a';
    ctx.beginPath();
    const open = pacman.mouth * 0.8;
    ctx.moveTo(0,0);
    ctx.arc(0,0,pacman.r, open, Math.PI*2 - open, false);
    ctx.closePath();
    ctx.fill();

    // Eye
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(-pacman.r/4, -pacman.r/2.2, pacman.r/6, 0, Math.PI*2);
    ctx.fill();

    ctx.restore();
  }

  function drawBNBCoin(c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);

    // coin base
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffd31a';
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(0, 0, c.r, 0, Math.PI*2);
    ctx.fill();
    ctx.stroke();

    // Binance logo (approx: diamond + 4 small diamonds)
    ctx.fillStyle = '#ffd31a';
    const s = c.r * 0.35;
    const small = s * 0.45;

    function diamond(size) {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size, 0);
      ctx.lineTo(0, size);
      ctx.lineTo(-size, 0);
      ctx.closePath();
      ctx.fill();
    }

    // central diamond outline (ring)
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    diamond(s);
    ctx.fillStyle = '#000';
    diamond(s*0.55);
    ctx.restore();

    // four small diamonds
    ctx.save();
    ctx.translate(0, -s*1.35); diamond(small); // top
    ctx.restore();
    ctx.save();
    ctx.translate(0, s*1.35); diamond(small); // bottom
    ctx.restore();
    ctx.save();
    ctx.translate(-s*1.35, 0); diamond(small); // left
    ctx.restore();
    ctx.save();
    ctx.translate(s*1.35, 0); diamond(small); // right
    ctx.restore();

    ctx.restore();
  }

  function drawParticles() {
    particles.forEach(p => {
      ctx.fillStyle = '#ffd31a';
      ctx.globalAlpha = p.a;
      ctx.fillRect(p.x, p.y, 3, 3);
      ctx.globalAlpha = 1;
    });
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.a -= dt * 1.5;
      if (p.a <= 0) particles.splice(i,1);
    }
  }

  function chompEffect(x,y) {
    for (let i=0;i<14;i++) {
      particles.push({x, y, vx: rand(-90,90), vy: rand(-90,90), a: 1});
    }
  }

  function inputDir() {
    let dx = 0, dy = 0;
    if (keys.has('ArrowUp') || keys.has('KeyW') || touches.has('up')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS') || touches.has('down')) dy += 1;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || touches.has('left')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD') || touches.has('right')) dx += 1;
    return {dx, dy};
  }

  function update(dt) {
    if (!running) return;

    // spawn coins
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnCoin();
      spawnTimer = Math.max(0.5, 1.2 - score * 0.01); // speed up slightly
    }

    // movement
    const {dx, dy} = inputDir();
    const len = Math.hypot(dx, dy) || 1;
    pacman.x += (dx/len) * pacman.speed * dt;
    pacman.y += (dy/len) * pacman.speed * dt;

    // clamp
    pacman.x = Math.max(pacman.r, Math.min(WIDTH - pacman.r, pacman.x));
    pacman.y = Math.max(pacman.r, Math.min(HEIGHT - pacman.r, pacman.y));

    // direction angle
    if (dx || dy) pacman.dir = Math.atan2(dy, dx);

    // coins update
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.x += c.vx * dt;
      c.rot += c.rotSpeed * dt;

      // collision
      const dist = Math.hypot(c.x - pacman.x, c.y - pacman.y);
      if (dist < c.r + pacman.r * 0.9) {
        chompEffect(c.x, c.y);
        coins.splice(i,1);
        score += 10;
        updateHud();
        continue;
      }

      // missed coin
      if (!c.missed && c.x + c.r < 0) {
        c.missed = true;
        coins.splice(i,1);
        lives -= 1;
        updateHud();
        if (lives <= 0) {
          running = false;
        }
      }
    }

    updateParticles(dt);
  }

  function draw() {
    ctx.clearRect(0,0,WIDTH,HEIGHT);
    // starry bg
    ctx.fillStyle = '#111';
    ctx.fillRect(0,0,WIDTH,HEIGHT);

    coins.forEach(drawBNBCoin);
    drawPacman();
    drawParticles();

    if (!running) {
      ctx.fillStyle = '#ffd31a';
      ctx.textAlign = 'center';
      ctx.font = 'bold 46px system-ui, sans-serif';
      ctx.fillText('Game Over', WIDTH/2, HEIGHT/2 - 20);
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText('Press Restart to play again', WIDTH/2, HEIGHT/2 + 18);
    }
  }

  function loop(ts) {
    const dt = Math.min(0.033, (ts - last) / 1000 || 0);
    last = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // INPUT
  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  // Touch controls
  const touchRoot = document.getElementById('touch-controls');
  touchRoot.addEventListener('touchstart', (e) => {
    const btn = e.target.closest('button[data-dir]');
    if (btn) { touches.add(btn.dataset.dir); e.preventDefault(); }
  }, {passive:false});
  touchRoot.addEventListener('touchend', (e) => {
    const btn = e.target.closest('button[data-dir]');
    if (btn) { touches.delete(btn.dataset.dir); e.preventDefault(); }
  }, {passive:false});
  // Also allow mouse down/up on buttons
  touchRoot.addEventListener('mousedown', (e) => {
    const btn = e.target.closest('button[data-dir]');
    if (btn) { touches.add(btn.dataset.dir); }
  });
  touchRoot.addEventListener('mouseup', (e) => {
    const btn = e.target.closest('button[data-dir]');
    if (btn) { touches.delete(btn.dataset.dir); }
  });

  restartBtn.addEventListener('click', reset);

  // Boot
  reset();
  requestAnimationFrame(loop);
})();