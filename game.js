const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const statusEl = document.getElementById('status');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');

const WORLD_WIDTH = 2600;
const GRAVITY = 0.85;
const MAX_FALL_SPEED = 18;

const keys = {
  left: false,
  right: false,
  jump: false,
};

const state = {
  score: 0,
  lives: 3,
  gameOver: false,
  victory: false,
};

const player = {
  x: 60,
  y: 0,
  w: 36,
  h: 44,
  vx: 0,
  vy: 0,
  speed: 4,
  jumpPower: 15,
  onGround: false,
  respawnX: 60,
  respawnY: 0,
};

const platforms = [
  { x: 0, y: 500, w: 620, h: 40 },
  { x: 670, y: 460, w: 190, h: 20 },
  { x: 920, y: 420, w: 220, h: 20 },
  { x: 1220, y: 490, w: 330, h: 40 },
  { x: 1610, y: 430, w: 190, h: 20 },
  { x: 1880, y: 370, w: 220, h: 20 },
  { x: 2150, y: 490, w: 450, h: 40 },
];

const coins = [
  { x: 725, y: 420, r: 10, collected: false },
  { x: 790, y: 420, r: 10, collected: false },
  { x: 975, y: 380, r: 10, collected: false },
  { x: 1060, y: 380, r: 10, collected: false },
  { x: 1680, y: 390, r: 10, collected: false },
  { x: 1950, y: 330, r: 10, collected: false },
  { x: 2040, y: 330, r: 10, collected: false },
  { x: 2310, y: 450, r: 10, collected: false },
];

const enemies = [
  { x: 740, y: 436, w: 32, h: 24, vx: 1.4, minX: 680, maxX: 820, alive: true },
  { x: 1320, y: 466, w: 32, h: 24, vx: 1.6, minX: 1240, maxX: 1500, alive: true },
  { x: 2200, y: 466, w: 32, h: 24, vx: 1.8, minX: 2160, maxX: 2500, alive: true },
];

const flag = { x: 2520, y: 330, w: 20, h: 160 };

function intersects(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function circleRectCollision(circle, rect) {
  const testX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
  const testY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
  const dx = circle.x - testX;
  const dy = circle.y - testY;
  return dx * dx + dy * dy <= circle.r * circle.r;
}

function resetWorld(fullReset = false) {
  player.x = player.respawnX;
  player.y = player.respawnY;
  player.vx = 0;
  player.vy = 0;
  state.gameOver = false;
  state.victory = false;

  if (fullReset) {
    state.score = 0;
    state.lives = 3;
    coins.forEach((coin) => (coin.collected = false));
    enemies.forEach((enemy) => {
      enemy.alive = true;
      enemy.x = enemy.minX;
    });
  }

  updateHud();
}

function loseLife() {
  state.lives -= 1;
  if (state.lives <= 0) {
    state.gameOver = true;
    statusEl.textContent = 'Статус: Поражение! Нажми R для рестарта';
  } else {
    statusEl.textContent = 'Статус: Осторожно! Продолжай!';
    resetWorld(false);
  }
  updateHud();
}

function updateHud() {
  scoreEl.textContent = `Монеты: ${state.score}`;
  livesEl.textContent = `Жизни: ${state.lives}`;

  if (state.victory) {
    statusEl.textContent = 'Статус: Победа! Ты дошёл до флага 🏁 (R — заново)';
  } else if (!state.gameOver) {
    statusEl.textContent = 'Статус: Играем';
  }
}

function updatePlayer() {
  if (state.gameOver || state.victory) return;

  if (keys.left) player.vx = -player.speed;
  else if (keys.right) player.vx = player.speed;
  else player.vx *= 0.75;

  if (Math.abs(player.vx) < 0.05) player.vx = 0;

  if (keys.jump && player.onGround) {
    player.vy = -player.jumpPower;
    player.onGround = false;
  }

  player.vy = Math.min(player.vy + GRAVITY, MAX_FALL_SPEED);

  player.x += player.vx;
  player.y += player.vy;

  player.onGround = false;

  for (const platform of platforms) {
    if (!intersects(player, platform)) continue;

    const prevBottom = player.y + player.h - player.vy;
    const prevTop = player.y - player.vy;
    const prevRight = player.x + player.w - player.vx;
    const prevLeft = player.x - player.vx;

    if (prevBottom <= platform.y) {
      player.y = platform.y - player.h;
      player.vy = 0;
      player.onGround = true;
    } else if (prevTop >= platform.y + platform.h) {
      player.y = platform.y + platform.h;
      player.vy = 0;
    } else if (prevRight <= platform.x) {
      player.x = platform.x - player.w;
      player.vx = 0;
    } else if (prevLeft >= platform.x + platform.w) {
      player.x = platform.x + platform.w;
      player.vx = 0;
    }
  }

  if (player.y > canvas.height + 120) {
    loseLife();
  }

  player.x = Math.max(0, Math.min(player.x, WORLD_WIDTH - player.w));
}

function updateCoins() {
  for (const coin of coins) {
    if (coin.collected) continue;
    if (
      circleRectCollision(coin, {
        x: player.x,
        y: player.y,
        w: player.w,
        h: player.h,
      })
    ) {
      coin.collected = true;
      state.score += 1;
      updateHud();
    }
  }
}

function updateEnemies() {
  if (state.gameOver || state.victory) return;

  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    enemy.x += enemy.vx;

    if (enemy.x <= enemy.minX || enemy.x + enemy.w >= enemy.maxX) {
      enemy.vx *= -1;
    }

    if (intersects(player, enemy)) {
      const playerBottom = player.y + player.h;
      const enemyTop = enemy.y;
      const fallingOnEnemy = player.vy > 0 && playerBottom - enemyTop < 20;

      if (fallingOnEnemy) {
        enemy.alive = false;
        player.vy = -9;
      } else {
        loseLife();
        break;
      }
    }
  }
}

function checkVictory() {
  if (intersects(player, flag)) {
    state.victory = true;
    updateHud();
  }
}

function drawBackground(cameraX) {
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, '#79c9ff');
  sky.addColorStop(1, '#b6ecff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#6bbf59';
  ctx.fillRect(0, 505, canvas.width, 35);

  for (let i = 0; i < 7; i++) {
    const x = ((i * 400 - cameraX * 0.4) % 1700) - 120;
    ctx.fillStyle = '#4ca44b';
    ctx.beginPath();
    ctx.arc(x + 80, 510, 80, Math.PI, 0);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 8; i++) {
    const cx = ((i * 260 - cameraX * 0.2) % 1600) - 120;
    const cy = 70 + (i % 3) * 45;
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.arc(cx + 18, cy - 8, 18, 0, Math.PI * 2);
    ctx.arc(cx + 36, cy, 20, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWorld() {
  const cameraX = Math.max(0, Math.min(player.x - canvas.width / 3, WORLD_WIDTH - canvas.width));
  drawBackground(cameraX);

  ctx.save();
  ctx.translate(-cameraX, 0);

  ctx.fillStyle = '#8b5a2b';
  for (const p of platforms) {
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#a06a34';
    ctx.fillRect(p.x + 2, p.y + 2, p.w - 4, 8);
    ctx.fillStyle = '#8b5a2b';
  }

  for (const coin of coins) {
    if (coin.collected) continue;
    ctx.fillStyle = '#ffd84a';
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, coin.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0a900';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    ctx.fillStyle = '#8e2f2f';
    ctx.fillRect(enemy.x, enemy.y, enemy.w, enemy.h);
    ctx.fillStyle = '#fff';
    ctx.fillRect(enemy.x + 6, enemy.y + 6, 6, 6);
    ctx.fillRect(enemy.x + 20, enemy.y + 6, 6, 6);
  }

  ctx.fillStyle = '#e7e7e7';
  ctx.fillRect(flag.x, flag.y, 6, flag.h);
  ctx.fillStyle = '#ff4949';
  ctx.beginPath();
  ctx.moveTo(flag.x + 6, flag.y + 10);
  ctx.lineTo(flag.x + 70, flag.y + 35);
  ctx.lineTo(flag.x + 6, flag.y + 60);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ff5b37';
  ctx.fillRect(player.x, player.y, player.w, player.h);
  ctx.fillStyle = '#143c8a';
  ctx.fillRect(player.x, player.y + player.h - 14, player.w, 14);
  ctx.fillStyle = '#f5d2b0';
  ctx.fillRect(player.x + 8, player.y + 9, 20, 14);

  ctx.restore();

  if (state.gameOver || state.victory) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 46px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(state.victory ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА', canvas.width / 2, canvas.height / 2);
    ctx.font = '24px Segoe UI';
    ctx.fillText('Нажми R для рестарта', canvas.width / 2, canvas.height / 2 + 40);
  }
}

function tick() {
  updatePlayer();
  updateEnemies();
  updateCoins();
  checkVictory();
  drawWorld();
  requestAnimationFrame(tick);
}

window.addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'a', 'A'].includes(event.key)) keys.left = true;
  if (['ArrowRight', 'd', 'D'].includes(event.key)) keys.right = true;
  if (['ArrowUp', 'w', 'W', ' '].includes(event.key)) keys.jump = true;
  if (event.key.toLowerCase() === 'r') resetWorld(true);
});

window.addEventListener('keyup', (event) => {
  if (['ArrowLeft', 'a', 'A'].includes(event.key)) keys.left = false;
  if (['ArrowRight', 'd', 'D'].includes(event.key)) keys.right = false;
  if (['ArrowUp', 'w', 'W', ' '].includes(event.key)) keys.jump = false;
});

resetWorld(true);
tick();
