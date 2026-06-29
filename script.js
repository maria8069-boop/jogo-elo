const filterButtons = document.querySelectorAll(".filter");
const gameCards = document.querySelectorAll(".game-card");
const playButtons = document.querySelectorAll(".play-button");
const modal = document.querySelector("#gameModal");
const closeGameButton = document.querySelector(".close-game");
const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");
const title = document.querySelector("#activeGameTitle");
const scoreValue = document.querySelector("#scoreValue");
const timeValue = document.querySelector("#timeValue");
const gameTip = document.querySelector("#gameTip");
const controlButtons = document.querySelectorAll("[data-move]");

const gameConfigs = {
  galaxy: {
    title: "Galaxy Blaster",
    mode: "collector",
    time: 35,
    tip: "Use as setas para pegar estrelas e fugir dos meteoros.",
    colors: ["#23084b", "#100316", "#66f7ff", "#ffe66d", "#ff4db8"]
  },
  turbo: {
    title: "Turbo Candy",
    mode: "racer",
    time: 35,
    tip: "Use esquerda e direita para pegar doces e desviar dos cones.",
    colors: ["#391070", "#1a061f", "#ff4db8", "#66f7ff", "#ffe66d"]
  },
  crystal: {
    title: "Crystal Match",
    mode: "clicker",
    time: 30,
    tip: "Clique nos cristais rosa antes que mudem de lugar.",
    colors: ["#2a0836", "#17031d", "#ff9ada", "#66f7ff", "#ffe66d"]
  },
  magic: {
    title: "Magic Quest",
    mode: "catcher",
    time: 35,
    tip: "Mova a cesta para pegar luas e evitar os feiticos.",
    colors: ["#31115e", "#16051b", "#fff7ff", "#ffe66d", "#8b35ff"]
  },
  blocks: {
    title: "Pink Breaker",
    mode: "breaker",
    time: 45,
    tip: "Use esquerda e direita para rebater a bola e quebrar blocos.",
    colors: ["#19051f", "#2a0836", "#ff4db8", "#ffe66d", "#66f7ff"]
  },
  snake: {
    title: "Snake Neon",
    mode: "snake",
    time: 45,
    tip: "Use as setas para comer gemas sem bater nas paredes ou no corpo.",
    colors: ["#180527", "#100316", "#66f7ff", "#ff4db8", "#ffe66d"]
  }
};

let activeConfig = gameConfigs.galaxy;
let state = {};
let keys = {};
let score = 0;
let timeLeft = 30;
let running = false;
let animationId = null;
let lastFrame = 0;

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selectedFilter = button.dataset.filter;

    filterButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");

    gameCards.forEach((card) => {
      const shouldShow = selectedFilter === "todos" || card.dataset.category === selectedFilter;
      card.classList.toggle("is-hidden", !shouldShow);
    });
  });
});

gameCards.forEach((card) => {
  card.addEventListener("click", () => {
    gameCards.forEach((item) => item.classList.remove("selected"));
    card.classList.add("selected");
  });
});

playButtons.forEach((button) => {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    if (!getCurrentUser()) {
      openAuth("login", "Entre ou crie uma conta para jogar e salvar seu perfil.");
      return;
    }
    startGame(button.dataset.game);
  });
});

closeGameButton.addEventListener("click", closeGame);

modal.addEventListener("click", (event) => {
  if (event.target === modal) closeGame();
});

canvas.addEventListener("pointerdown", handleCanvasPointer);

window.addEventListener("keydown", (event) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
    event.preventDefault();
  }

  keys[event.key] = true;

  if (activeConfig.mode === "snake") {
    queueSnakeDirection(event.key);
  }

  if (event.key === "Escape" && modal.classList.contains("is-open")) {
    closeGame();
  }

  if (event.key === "Escape" && authModal.classList.contains("is-open")) {
    closeAuth();
  }
});

window.addEventListener("keyup", (event) => {
  keys[event.key] = false;
});

controlButtons.forEach((button) => {
  const direction = button.dataset.move;

  button.addEventListener("pointerdown", () => {
    setTouchDirection(direction, true);
    if (activeConfig.mode === "snake") queueSnakeDirection(direction);
  });
  button.addEventListener("pointerup", () => setTouchDirection(direction, false));
  button.addEventListener("pointerleave", () => setTouchDirection(direction, false));
  button.addEventListener("pointercancel", () => setTouchDirection(direction, false));
});

function startGame(gameId) {
  cancelAnimationFrame(animationId);
  activeConfig = gameConfigs[gameId] || gameConfigs.galaxy;
  title.textContent = activeConfig.title;
  gameTip.textContent = activeConfig.tip;
  score = 0;
  timeLeft = activeConfig.time;
  keys = {};
  resetMode();
  updateHud();
  running = true;
  lastFrame = performance.now();
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  animationId = requestAnimationFrame(loop);
}

function closeGame() {
  running = false;
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  cancelAnimationFrame(animationId);
}

function resetMode() {
  if (activeConfig.mode === "collector") resetCollector();
  if (activeConfig.mode === "racer") resetRacer();
  if (activeConfig.mode === "clicker") resetClicker();
  if (activeConfig.mode === "catcher") resetCatcher();
  if (activeConfig.mode === "breaker") resetBreaker();
  if (activeConfig.mode === "snake") resetSnake();
}

function loop(now) {
  if (!running) return;

  const dt = Math.min((now - lastFrame) / 1000, 0.04);
  lastFrame = now;
  timeLeft -= dt;

  if (timeLeft <= 0) {
    timeLeft = 0;
    updateHud();
    drawCurrent();
    drawGameOver("Fim de jogo");
    running = false;
    return;
  }

  updateCurrent(dt);
  drawCurrent();
  updateHud();
  animationId = requestAnimationFrame(loop);
}

function updateCurrent(dt) {
  if (activeConfig.mode === "collector") updateCollector(dt);
  if (activeConfig.mode === "racer") updateRacer(dt);
  if (activeConfig.mode === "clicker") updateClicker(dt);
  if (activeConfig.mode === "catcher") updateCatcher(dt);
  if (activeConfig.mode === "breaker") updateBreaker(dt);
  if (activeConfig.mode === "snake") updateSnake(dt);
}

function drawCurrent() {
  drawBackground();
  if (activeConfig.mode === "collector") drawCollector();
  if (activeConfig.mode === "racer") drawRacer();
  if (activeConfig.mode === "clicker") drawClicker();
  if (activeConfig.mode === "catcher") drawCatcher();
  if (activeConfig.mode === "breaker") drawBreaker();
  if (activeConfig.mode === "snake") drawSnake();
}

function resetCollector() {
  state = {
    player: { x: 360, y: 210, size: 25, speed: 250 },
    star: randomPoint(35),
    enemy: { x: 540, y: 260, size: 27, vx: 170, vy: 125 }
  };
}

function updateCollector(dt) {
  moveFree(state.player, dt);
  const enemy = state.enemy;
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;

  if (enemy.x < enemy.size || enemy.x > canvas.width - enemy.size) enemy.vx *= -1;
  if (enemy.y < enemy.size || enemy.y > canvas.height - enemy.size) enemy.vy *= -1;

  if (hitCircle(state.player, state.star, state.player.size + 18)) {
    score += 10;
    state.star = randomPoint(35);
    state.player.speed = Math.min(state.player.speed + 7, 340);
  }

  if (hitCircle(state.player, enemy, state.player.size + enemy.size)) {
    score = Math.max(0, score - 5);
    enemy.x = canvas.width - enemy.x;
    enemy.y = canvas.height - enemy.y;
  }
}

function drawCollector() {
  drawGrid(40);
  drawCircle(state.star.x, state.star.y, 18, activeConfig.colors[3], 22);
  drawCircle(state.enemy.x, state.enemy.y, state.enemy.size, activeConfig.colors[4], 20);
  drawShip(state.player.x, state.player.y, state.player.size, activeConfig.colors[2]);
}

function resetRacer() {
  state = {
    car: { x: 360, y: 350, w: 52, h: 74, speed: 330 },
    items: [],
    spawn: 0
  };
}

function updateRacer(dt) {
  const car = state.car;
  if (keys.ArrowLeft || keys.a) car.x -= car.speed * dt;
  if (keys.ArrowRight || keys.d) car.x += car.speed * dt;
  car.x = clamp(car.x, 155, canvas.width - 155);
  state.spawn -= dt;

  if (state.spawn <= 0) {
    state.items.push({
      x: randomBetween(170, canvas.width - 170),
      y: -30,
      size: 22,
      good: Math.random() > 0.38,
      speed: randomBetween(170, 260)
    });
    state.spawn = 0.55;
  }

  state.items.forEach((item) => {
    item.y += item.speed * dt;
    if (rectCircle(car.x - car.w / 2, car.y - car.h / 2, car.w, car.h, item.x, item.y, item.size)) {
      score = item.good ? score + 8 : Math.max(0, score - 8);
      item.dead = true;
    }
    if (item.y > canvas.height + 40) item.dead = true;
  });

  state.items = state.items.filter((item) => !item.dead);
}

function drawRacer() {
  drawRoad();
  state.items.forEach((item) => {
    drawCircle(item.x, item.y, item.size, item.good ? activeConfig.colors[3] : activeConfig.colors[4], 14);
  });
  drawCar(state.car);
}

function resetClicker() {
  state = { crystals: [], pulse: 0, change: 0 };
  spawnCrystals();
}

function updateClicker(dt) {
  state.pulse += dt;
  state.change -= dt;
  if (state.change <= 0) spawnCrystals();
}

function drawClicker() {
  drawGrid(52);
  state.crystals.forEach((crystal) => {
    const size = crystal.size + Math.sin(state.pulse * 5 + crystal.x) * 3;
    drawDiamond(crystal.x, crystal.y, size, crystal.good ? activeConfig.colors[2] : activeConfig.colors[3]);
  });
}

function resetCatcher() {
  state = {
    basket: { x: 360, y: 365, w: 100, h: 24, speed: 340 },
    drops: [],
    spawn: 0
  };
}

function updateCatcher(dt) {
  const basket = state.basket;
  if (keys.ArrowLeft || keys.a) basket.x -= basket.speed * dt;
  if (keys.ArrowRight || keys.d) basket.x += basket.speed * dt;
  basket.x = clamp(basket.x, basket.w / 2, canvas.width - basket.w / 2);
  state.spawn -= dt;

  if (state.spawn <= 0) {
    state.drops.push({
      x: randomBetween(30, canvas.width - 30),
      y: -20,
      size: randomBetween(16, 24),
      good: Math.random() > 0.32,
      speed: randomBetween(140, 230)
    });
    state.spawn = 0.48;
  }

  state.drops.forEach((drop) => {
    drop.y += drop.speed * dt;
    if (rectCircle(basket.x - basket.w / 2, basket.y - basket.h / 2, basket.w, basket.h, drop.x, drop.y, drop.size)) {
      score = drop.good ? score + 10 : Math.max(0, score - 10);
      drop.dead = true;
    }
    if (drop.y > canvas.height + 30) drop.dead = true;
  });

  state.drops = state.drops.filter((drop) => !drop.dead);
}

function drawCatcher() {
  drawGrid(48);
  state.drops.forEach((drop) => {
    if (drop.good) drawMoon(drop.x, drop.y, drop.size);
    else drawCircle(drop.x, drop.y, drop.size, activeConfig.colors[4], 18);
  });
  ctx.fillStyle = activeConfig.colors[2];
  roundRect(state.basket.x - state.basket.w / 2, state.basket.y - state.basket.h / 2, state.basket.w, state.basket.h, 8);
}

function resetBreaker() {
  const bricks = [];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      bricks.push({ x: 58 + col * 76, y: 45 + row * 34, w: 60, h: 22, alive: true });
    }
  }
  state = {
    paddle: { x: 360, y: 382, w: 118, h: 18, speed: 380 },
    ball: { x: 360, y: 250, size: 12, vx: 220, vy: -230 },
    bricks
  };
}

function updateBreaker(dt) {
  const paddle = state.paddle;
  const ball = state.ball;
  if (keys.ArrowLeft || keys.a) paddle.x -= paddle.speed * dt;
  if (keys.ArrowRight || keys.d) paddle.x += paddle.speed * dt;
  paddle.x = clamp(paddle.x, paddle.w / 2, canvas.width - paddle.w / 2);

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.x < ball.size || ball.x > canvas.width - ball.size) ball.vx *= -1;
  if (ball.y < ball.size) ball.vy *= -1;

  if (rectCircle(paddle.x - paddle.w / 2, paddle.y - paddle.h / 2, paddle.w, paddle.h, ball.x, ball.y, ball.size) && ball.vy > 0) {
    ball.vy *= -1;
    ball.vx += (ball.x - paddle.x) * 4;
  }

  state.bricks.forEach((brick) => {
    if (brick.alive && rectCircle(brick.x, brick.y, brick.w, brick.h, ball.x, ball.y, ball.size)) {
      brick.alive = false;
      ball.vy *= -1;
      score += 5;
    }
  });

  if (ball.y > canvas.height + 20) {
    ball.x = 360;
    ball.y = 250;
    ball.vx = 220 * (Math.random() > 0.5 ? 1 : -1);
    ball.vy = -230;
    score = Math.max(0, score - 10);
  }

  if (state.bricks.every((brick) => !brick.alive)) resetBreaker();
}

function drawBreaker() {
  drawGrid(36);
  state.bricks.forEach((brick, index) => {
    if (!brick.alive) return;
    ctx.fillStyle = index % 2 ? activeConfig.colors[2] : activeConfig.colors[3];
    roundRect(brick.x, brick.y, brick.w, brick.h, 6);
  });
  ctx.fillStyle = activeConfig.colors[2];
  roundRect(state.paddle.x - state.paddle.w / 2, state.paddle.y - state.paddle.h / 2, state.paddle.w, state.paddle.h, 8);
  drawCircle(state.ball.x, state.ball.y, state.ball.size, activeConfig.colors[4], 18);
}

function resetSnake() {
  state = {
    cell: 20,
    snake: [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 24, y: 10 },
    step: 0
  };
}

function updateSnake(dt) {
  state.step += dt;
  if (state.step < 0.12) return;
  state.step = 0;
  state.dir = state.nextDir;

  const head = {
    x: state.snake[0].x + state.dir.x,
    y: state.snake[0].y + state.dir.y
  };
  const cols = Math.floor(canvas.width / state.cell);
  const rows = Math.floor(canvas.height / state.cell);
  const bodyHit = state.snake.some((part) => part.x === head.x && part.y === head.y);

  if (head.x < 0 || head.y < 0 || head.x >= cols || head.y >= rows || bodyHit) {
    score = Math.max(0, score - 15);
    resetSnake();
    return;
  }

  state.snake.unshift(head);
  if (head.x === state.food.x && head.y === state.food.y) {
    score += 10;
    placeSnakeFood();
  } else {
    state.snake.pop();
  }
}

function drawSnake() {
  drawGrid(state.cell);
  state.snake.forEach((part, index) => {
    ctx.fillStyle = index === 0 ? activeConfig.colors[3] : activeConfig.colors[2];
    roundRect(part.x * state.cell + 2, part.y * state.cell + 2, state.cell - 4, state.cell - 4, 5);
  });
  drawCircle(
    state.food.x * state.cell + state.cell / 2,
    state.food.y * state.cell + state.cell / 2,
    state.cell / 2 - 2,
    activeConfig.colors[4],
    14
  );
}

function handleCanvasPointer(event) {
  if (!running || activeConfig.mode !== "clicker") return;
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  const crystal = state.crystals.find((item) => hitCircle({ x, y }, item, item.size + 8));

  if (!crystal) return;
  score = crystal.good ? score + 12 : Math.max(0, score - 8);
  spawnCrystals();
}

function spawnCrystals() {
  state.crystals = [];
  const goodIndex = randomBetween(0, 5);
  for (let i = 0; i < 6; i += 1) {
    state.crystals.push({
      x: randomBetween(70, canvas.width - 70),
      y: randomBetween(70, canvas.height - 70),
      size: randomBetween(24, 34),
      good: i === goodIndex
    });
  }
  state.change = 2.2;
}

function queueSnakeDirection(input) {
  const map = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };
  const next = map[input];
  if (!next || !state.dir) return;
  if (next.x + state.dir.x === 0 && next.y + state.dir.y === 0) return;
  state.nextDir = next;
}

function placeSnakeFood() {
  const cols = Math.floor(canvas.width / state.cell);
  const rows = Math.floor(canvas.height / state.cell);
  let food = { x: randomBetween(0, cols - 1), y: randomBetween(0, rows - 1) };

  while (state.snake.some((part) => part.x === food.x && part.y === food.y)) {
    food = { x: randomBetween(0, cols - 1), y: randomBetween(0, rows - 1) };
  }

  state.food = food;
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, activeConfig.colors[0]);
  gradient.addColorStop(1, activeConfig.colors[1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawGrid(size) {
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += size) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += size) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

function drawRoad() {
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fillRect(130, 0, 8, canvas.height);
  ctx.fillRect(canvas.width - 138, 0, 8, canvas.height);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.setLineDash([28, 24]);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawShip(x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size, size);
  ctx.lineTo(0, size * 0.55);
  ctx.lineTo(-size, size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCar(car) {
  ctx.fillStyle = activeConfig.colors[2];
  roundRect(car.x - car.w / 2, car.y - car.h / 2, car.w, car.h, 10);
  ctx.fillStyle = activeConfig.colors[3];
  roundRect(car.x - 18, car.y - 30, 36, 22, 8);
}

function drawDiamond(x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(-size, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMoon(x, y, size) {
  drawCircle(x, y, size, activeConfig.colors[3], 18);
  ctx.fillStyle = activeConfig.colors[1];
  ctx.beginPath();
  ctx.arc(x + size * 0.35, y - size * 0.2, size * 0.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawCircle(x, y, size, color, glow) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundRect(x, y, width, height, radius) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + safeRadius, y);
  ctx.lineTo(x + width - safeRadius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
  ctx.lineTo(x + width, y + height - safeRadius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height);
  ctx.lineTo(x + safeRadius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - safeRadius);
  ctx.lineTo(x, y + safeRadius);
  ctx.quadraticCurveTo(x, y, x + safeRadius, y);
  ctx.closePath();
  ctx.fill();
}

function drawGameOver(message) {
  ctx.fillStyle = "rgba(9, 2, 12, 0.72)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff7ff";
  ctx.font = "800 46px Poppins, Arial";
  ctx.textAlign = "center";
  ctx.fillText(message, canvas.width / 2, canvas.height / 2 - 16);
  ctx.fillStyle = "#ffe66d";
  ctx.font = "700 24px Poppins, Arial";
  ctx.fillText(`Pontuacao: ${score}`, canvas.width / 2, canvas.height / 2 + 28);
}

function moveFree(piece, dt) {
  if (keys.ArrowLeft || keys.a) piece.x -= piece.speed * dt;
  if (keys.ArrowRight || keys.d) piece.x += piece.speed * dt;
  if (keys.ArrowUp || keys.w) piece.y -= piece.speed * dt;
  if (keys.ArrowDown || keys.s) piece.y += piece.speed * dt;
  piece.x = clamp(piece.x, piece.size, canvas.width - piece.size);
  piece.y = clamp(piece.y, piece.size, canvas.height - piece.size);
}

function updateHud() {
  scoreValue.textContent = score;
  timeValue.textContent = Math.ceil(timeLeft);
}

function setTouchDirection(direction, isPressed) {
  const map = {
    up: "ArrowUp",
    down: "ArrowDown",
    left: "ArrowLeft",
    right: "ArrowRight"
  };
  keys[map[direction]] = isPressed;
}

function hitCircle(first, second, limit) {
  return Math.hypot(first.x - second.x, first.y - second.y) < limit;
}

function rectCircle(rx, ry, rw, rh, cx, cy, radius) {
  const testX = clamp(cx, rx, rx + rw);
  const testY = clamp(cy, ry, ry + rh);
  return Math.hypot(cx - testX, cy - testY) <= radius;
}

function randomPoint(padding) {
  return {
    x: randomBetween(padding, canvas.width - padding),
    y: randomBetween(padding, canvas.height - padding)
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const USERS_KEY = "jogoEloizaUsers";
const SESSION_KEY = "jogoEloizaSession";
const FORUM_KEY = "jogoEloizaForumPosts";
const CHAT_KEY = "jogoEloizaChat";
const authModal = document.querySelector("#authModal");
const authTitle = document.querySelector("#authTitle");
const authMessage = document.querySelector("#authMessage");
const authTabs = document.querySelectorAll(".auth-tab");
const authViews = document.querySelectorAll("[data-auth-view-panel]");
const loginForm = document.querySelector("#loginForm");
const registerForm = document.querySelector("#registerForm");
const profileForm = document.querySelector("#profileForm");
const passwordForm = document.querySelector("#passwordForm");
const accountButton = document.querySelector(".account-button");
const profileButton = document.querySelector(".profile-button");
const profileName = document.querySelector(".profile-name");
const profileAvatarSmall = document.querySelector(".profile-button .profile-avatar");
const profileAvatarLarge = document.querySelector("#profileAvatar");
const profileDisplayName = document.querySelector("#profileDisplayName");
const profileDisplayEmail = document.querySelector("#profileDisplayEmail");
const logoutButton = document.querySelector("#logoutButton");
const deleteAccountButton = document.querySelector("#deleteAccountButton");
const closeAuthButton = document.querySelector(".close-auth");
const openAuthButtons = document.querySelectorAll("[data-open-auth]");
const forumForm = document.querySelector("#forumForm");
const forumList = document.querySelector("#forumList");
const clearForumButton = document.querySelector("#clearForumButton");
const chatToggle = document.querySelector("#chatToggle");
const chatWindow = document.querySelector("#chatWindow");
const chatClose = document.querySelector("#chatClose");
const chatMessages = document.querySelector("#chatMessages");
const chatForm = document.querySelector("#chatForm");
const chatInput = document.querySelector("#chatInput");
const chatSuggestions = document.querySelectorAll("[data-chat-suggestion]");

initializeAuth();
initializeForum();
initializeChatbot();

function initializeAuth() {
  updateAccountHeader();

  openAuthButtons.forEach((button) => {
    button.addEventListener("click", () => openAuth(button.dataset.openAuth));
  });

  profileButton.addEventListener("click", () => openAuth("profile"));
  closeAuthButton.addEventListener("click", closeAuth);

  authModal.addEventListener("click", (event) => {
    if (event.target === authModal) closeAuth();
  });

  authTabs.forEach((tab) => {
    tab.addEventListener("click", () => showAuthView(tab.dataset.authView));
  });

  loginForm.addEventListener("submit", handleLogin);
  registerForm.addEventListener("submit", handleRegister);
  profileForm.addEventListener("submit", handleProfileUpdate);
  passwordForm.addEventListener("submit", handlePasswordUpdate);
  logoutButton.addEventListener("click", logoutUser);
  deleteAccountButton.addEventListener("click", deleteCurrentAccount);
}

function openAuth(view = "login", message = "") {
  const currentUser = getCurrentUser();
  const targetView = view === "profile" && !currentUser ? "login" : view;

  authModal.classList.add("is-open");
  authModal.setAttribute("aria-hidden", "false");
  showAuthView(targetView);
  setAuthMessage(message);

  if (currentUser) fillProfileForm(currentUser);
}

function closeAuth() {
  authModal.classList.remove("is-open");
  authModal.setAttribute("aria-hidden", "true");
  clearFieldErrors(authModal);
  setAuthMessage("");
}

function showAuthView(view) {
  const currentUser = getCurrentUser();
  const safeView = view === "profile" && !currentUser ? "login" : view;
  const titles = {
    login: "Entrar no Jogo Eloiza",
    register: "Criar conta",
    profile: "Alterar informacoes"
  };

  authTitle.textContent = titles[safeView];
  authViews.forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.authViewPanel === safeView);
  });

  authTabs.forEach((tab) => {
    tab.disabled = tab.dataset.authView === "profile" && !currentUser;
    tab.classList.toggle("active", tab.dataset.authView === safeView);
  });

  clearFieldErrors(authModal);
  setAuthMessage("");

  if (safeView === "profile" && currentUser) fillProfileForm(currentUser);
}

function handleLogin(event) {
  event.preventDefault();
  clearFieldErrors(loginForm);

  const data = Object.fromEntries(new FormData(loginForm));
  const users = getUsers();
  const user = users.find((item) => item.email.toLowerCase() === data.email.trim().toLowerCase());

  if (!data.email.trim()) return setFieldError(loginForm.email, "Informe seu email.");
  if (!data.password) return setFieldError(loginForm.password, "Informe sua senha.");
  if (!user || user.password !== encodePassword(data.password)) {
    setAuthMessage("Email ou senha incorretos.", true);
    return;
  }

  saveSession(user.id, data.remember === "on");
  loginForm.reset();
  updateAccountHeader();
  openAuth("profile", "Login realizado com sucesso.");
}

function handleRegister(event) {
  event.preventDefault();
  clearFieldErrors(registerForm);

  const data = Object.fromEntries(new FormData(registerForm));
  const users = getUsers();
  const email = data.email.trim().toLowerCase();

  if (!validateUserForm(registerForm, data)) return;
  if (users.some((user) => user.email.toLowerCase() === email)) {
    setFieldError(registerForm.email, "Este email ja esta cadastrado.");
    return;
  }

  const user = {
    id: createUserId(),
    name: data.name.trim(),
    nickname: data.nickname.trim(),
    email,
    phone: data.phone.trim(),
    birthdate: data.birthdate,
    favoriteGame: data.favoriteGame,
    bio: data.bio.trim(),
    password: encodePassword(data.password),
    createdAt: new Date().toISOString()
  };

  users.push(user);
  saveUsers(users);
  saveSession(user.id);
  registerForm.reset();
  updateAccountHeader();
  openAuth("profile", "Conta criada com sucesso.");
}

function handleProfileUpdate(event) {
  event.preventDefault();
  clearFieldErrors(profileForm);

  const currentUser = getCurrentUser();
  if (!currentUser) return openAuth("login");

  const data = Object.fromEntries(new FormData(profileForm));
  const users = getUsers();
  const email = data.email.trim().toLowerCase();

  if (!validateProfileForm(profileForm, data)) return;
  if (users.some((user) => user.id !== currentUser.id && user.email.toLowerCase() === email)) {
    setFieldError(profileForm.email, "Este email ja esta em uso.");
    return;
  }

  const updatedUser = {
    ...currentUser,
    name: data.name.trim(),
    nickname: data.nickname.trim(),
    email,
    phone: data.phone.trim(),
    birthdate: data.birthdate,
    favoriteGame: data.favoriteGame,
    bio: data.bio.trim(),
    updatedAt: new Date().toISOString()
  };

  saveUsers(users.map((user) => (user.id === currentUser.id ? updatedUser : user)));
  updateAccountHeader();
  fillProfileForm(updatedUser);
  setAuthMessage("Informacoes atualizadas.");
}

function handlePasswordUpdate(event) {
  event.preventDefault();
  clearFieldErrors(passwordForm);

  const currentUser = getCurrentUser();
  const data = Object.fromEntries(new FormData(passwordForm));

  if (!currentUser) return openAuth("login");
  if (!data.currentPassword) return setFieldError(passwordForm.currentPassword, "Informe a senha atual.");
  if (currentUser.password !== encodePassword(data.currentPassword)) {
    setFieldError(passwordForm.currentPassword, "Senha atual incorreta.");
    return;
  }
  if (!data.newPassword || data.newPassword.length < 6) {
    setFieldError(passwordForm.newPassword, "Use no minimo 6 caracteres.");
    return;
  }

  const users = getUsers().map((user) => (
    user.id === currentUser.id ? { ...user, password: encodePassword(data.newPassword) } : user
  ));

  saveUsers(users);
  passwordForm.reset();
  setAuthMessage("Senha alterada com sucesso.");
}

function validateUserForm(form, data) {
  const profileIsValid = validateProfileForm(form, data);
  let valid = profileIsValid;

  if (!data.password || data.password.length < 6) {
    setFieldError(form.password, "Use no minimo 6 caracteres.");
    valid = false;
  }
  if (data.confirmPassword !== data.password) {
    setFieldError(form.confirmPassword, "As senhas precisam ser iguais.");
    valid = false;
  }
  if (!form.terms.checked) {
    setAuthMessage("Aceite a criacao da conta para continuar.", true);
    valid = false;
  }

  return valid;
}

function validateProfileForm(form, data) {
  let valid = true;

  if (!data.name.trim() || data.name.trim().length < 3) {
    setFieldError(form.name, "Informe pelo menos 3 caracteres.");
    valid = false;
  }
  if (!data.nickname.trim() || data.nickname.trim().length < 3) {
    setFieldError(form.nickname, "Informe pelo menos 3 caracteres.");
    valid = false;
  }
  if (!isValidEmail(data.email)) {
    setFieldError(form.email, "Informe um email valido.");
    valid = false;
  }

  return valid;
}

function fillProfileForm(user) {
  profileForm.name.value = user.name;
  profileForm.nickname.value = user.nickname;
  profileForm.email.value = user.email;
  profileForm.phone.value = user.phone || "";
  profileForm.birthdate.value = user.birthdate || "";
  profileForm.favoriteGame.value = user.favoriteGame || "Galaxy Blaster";
  profileForm.bio.value = user.bio || "";

  profileDisplayName.textContent = user.nickname || user.name;
  profileDisplayEmail.textContent = user.email;
  profileAvatarLarge.textContent = getInitial(user);
}

function updateAccountHeader() {
  const user = getCurrentUser();
  const isLogged = Boolean(user);

  accountButton.hidden = isLogged;
  profileButton.hidden = !isLogged;

  if (!user) {
    renderForumPosts();
    return;
  }

  profileName.textContent = user.nickname || user.name;
  profileAvatarSmall.textContent = getInitial(user);
  renderForumPosts();
}

function logoutUser() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  updateAccountHeader();
  closeAuth();
  setAuthMessage("");
}

function deleteCurrentAccount() {
  const currentUser = getCurrentUser();
  if (!currentUser) return;

  const confirmed = window.confirm("Tem certeza que deseja excluir sua conta deste navegador?");
  if (!confirmed) return;

  saveUsers(getUsers().filter((user) => user.id !== currentUser.id));
  saveForumPosts(getForumPosts().filter((post) => post.userId !== currentUser.id));
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  updateAccountHeader();
  closeAuth();
}

function initializeForum() {
  renderForumPosts();

  forumForm.addEventListener("submit", handleForumSubmit);
  clearForumButton.addEventListener("click", clearForumPosts);
}

function handleForumSubmit(event) {
  event.preventDefault();
  clearFieldErrors(forumForm);

  const user = getCurrentUser();
  if (!user) {
    openAuth("login", "Entre ou crie uma conta para publicar no forum.");
    return;
  }

  const data = Object.fromEntries(new FormData(forumForm));
  let valid = true;

  if (!data.title.trim() || data.title.trim().length < 4) {
    setFieldError(forumForm.title, "Informe um titulo com pelo menos 4 caracteres.");
    valid = false;
  }

  if (!data.message.trim() || data.message.trim().length < 8) {
    setFieldError(forumForm.message, "Escreva uma mensagem com pelo menos 8 caracteres.");
    valid = false;
  }

  if (!valid) return;

  const posts = getForumPosts();
  posts.unshift({
    id: createUserId(),
    userId: user.id,
    title: data.title.trim(),
    category: data.category,
    message: data.message.trim(),
    createdAt: new Date().toISOString()
  });

  saveForumPosts(posts);
  forumForm.reset();
  renderForumPosts();
}

function clearForumPosts() {
  const user = getCurrentUser();
  if (!user) {
    openAuth("login", "Entre para gerenciar as publicacoes do forum.");
    return;
  }

  const confirmed = window.confirm("Deseja apagar todas as publicacoes do forum deste navegador?");
  if (!confirmed) return;

  saveForumPosts([]);
  renderForumPosts();
}

function renderForumPosts() {
  if (!forumList) return;

  const posts = getForumPosts();
  const users = getUsers();

  if (!posts.length) {
    forumList.innerHTML = '<div class="empty-forum">Nenhuma publicacao ainda. Seja o primeiro a abrir uma conversa.</div>';
    return;
  }

  forumList.innerHTML = posts.map((post) => {
    const author = users.find((user) => user.id === post.userId);
    const authorName = author ? author.nickname || author.name : "Usuario removido";
    const date = new Date(post.createdAt).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

    return `
      <article class="forum-post">
        <div class="forum-post-header">
          <div>
            <h3>${escapeHtml(post.title)}</h3>
            <div class="forum-post-meta">Por ${escapeHtml(authorName)} em ${date}</div>
          </div>
          <span class="forum-category">${escapeHtml(post.category)}</span>
        </div>
        <p>${escapeHtml(post.message)}</p>
      </article>
    `;
  }).join("");
}

function getForumPosts() {
  try {
    return JSON.parse(localStorage.getItem(FORUM_KEY)) || [];
  } catch (error) {
    return [];
  }
}

function saveForumPosts(posts) {
  localStorage.setItem(FORUM_KEY, JSON.stringify(posts));
}

function initializeChatbot() {
  renderChatMessages();

  if (!getChatMessages().length) {
    addChatMessage("bot", "Oi! Eu sou o EloBot. Posso ajudar com login, cadastro, alteracao de informacoes, jogos, forum e propagandas.");
  }

  chatToggle.addEventListener("click", openChat);
  chatClose.addEventListener("click", closeChat);
  chatForm.addEventListener("submit", handleChatSubmit);

  chatSuggestions.forEach((button) => {
    button.addEventListener("click", () => {
      sendChatQuestion(button.dataset.chatSuggestion);
    });
  });
}

function openChat() {
  chatWindow.classList.add("is-open");
  chatWindow.setAttribute("aria-hidden", "false");
  chatInput.focus();
  scrollChatToBottom();
}

function closeChat() {
  chatWindow.classList.remove("is-open");
  chatWindow.setAttribute("aria-hidden", "true");
}

function handleChatSubmit(event) {
  event.preventDefault();
  const question = chatInput.value.trim();
  if (!question) return;

  sendChatQuestion(question);
  chatInput.value = "";
}

function sendChatQuestion(question) {
  openChat();
  addChatMessage("user", question);

  window.setTimeout(() => {
    addChatMessage("bot", getBotAnswer(question));
  }, 280);
}

function getBotAnswer(question) {
  const text = normalizeText(question);
  const user = getCurrentUser();

  if (hasAny(text, ["login", "entrar", "senha", "acesso"])) {
    return user
      ? `Voce ja esta conectado como ${user.nickname || user.name}. Para trocar de conta, abra suas informacoes e clique em sair.`
      : "Clique em Entrar no topo da pagina, preencha email e senha, ou use Registro para criar uma conta nova.";
  }

  if (hasAny(text, ["cadastro", "registr", "criar conta", "conta"])) {
    return "Use o botao Entrar e depois a aba Registro. Preencha nome, jogador, email, senha e aceite a criacao da conta neste navegador.";
  }

  if (hasAny(text, ["alterar", "editar", "informacoes", "perfil", "telefone", "email"])) {
    return user
      ? "Clique no seu perfil no topo ou no botao Alterar minhas informacoes no forum. La voce pode mudar nome, email, telefone, bio, jogo favorito e senha."
      : "Para alterar informacoes, primeiro entre ou crie uma conta. Depois o botao do perfil aparece no topo.";
  }

  if (hasAny(text, ["forum", "post", "publicar", "mensagem", "comunidade"])) {
    return user
      ? "No forum, escreva titulo, categoria e mensagem. Depois clique em Publicar no forum para aparecer na lista."
      : "O forum pode ser lido por todos, mas para publicar voce precisa entrar ou criar uma conta.";
  }

  if (hasAny(text, ["jogo", "jogar", "games", "ranking", "pontos"])) {
    return user
      ? "Escolha um card na area Jogos e clique em Jogar. Use os filtros para ver acao, corrida ou puzzle."
      : "Voce pode ver os jogos, mas precisa entrar ou registrar uma conta para iniciar uma partida.";
  }

  if (hasAny(text, ["propaganda", "anuncio", "anuncios", "patrocinado"])) {
    return "As propagandas ficam na faixa de anuncios e na lateral da pagina. Elas destacam novidades, setup gamer, ranking e o forum.";
  }

  if (hasAny(text, ["excluir", "apagar", "sair"])) {
    return "Abra suas informacoes pelo perfil no topo. La voce encontra Sair da conta e Excluir conta.";
  }

  return "Posso ajudar com: login, registro, alterar informacoes, postar no forum, jogar, ranking e propagandas. Tente perguntar por um desses assuntos.";
}

function addChatMessage(sender, text) {
  const messages = getChatMessages();
  messages.push({
    sender,
    text,
    createdAt: new Date().toISOString()
  });

  saveChatMessages(messages.slice(-40));
  renderChatMessages();
}

function renderChatMessages() {
  if (!chatMessages) return;

  chatMessages.innerHTML = getChatMessages().map((message) => (
    `<div class="chat-message ${message.sender}">${escapeHtml(message.text)}</div>`
  )).join("");

  scrollChatToBottom();
}

function scrollChatToBottom() {
  if (!chatMessages) return;
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function getChatMessages() {
  try {
    return JSON.parse(localStorage.getItem(CHAT_KEY)) || [];
  } catch (error) {
    return [];
  }
}

function saveChatMessages(messages) {
  localStorage.setItem(CHAT_KEY, JSON.stringify(messages));
}

function normalizeText(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function hasAny(text, words) {
  return words.some((word) => text.includes(normalizeText(word)));
}

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
  } catch (error) {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getCurrentUser() {
  const sessionId = getSessionId();
  if (!sessionId) return null;
  return getUsers().find((user) => user.id === sessionId) || null;
}

function saveSession(userId, shouldPersist = true) {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);

  if (shouldPersist) localStorage.setItem(SESSION_KEY, userId);
  else sessionStorage.setItem(SESSION_KEY, userId);
}

function getSessionId() {
  return localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
}

function createUserId() {
  if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function encodePassword(password) {
  return btoa(unescape(encodeURIComponent(password)));
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function getInitial(user) {
  return (user.nickname || user.name || "U").trim().charAt(0).toUpperCase();
}

function setAuthMessage(message, isError = false) {
  authMessage.textContent = message;
  authMessage.classList.toggle("is-visible", Boolean(message));
  authMessage.classList.toggle("is-error", isError);
}

function setFieldError(input, message) {
  const label = input.closest("label");
  const error = label ? label.querySelector(".field-error") : null;
  if (error) error.textContent = message;
  input.focus();
}

function clearFieldErrors(scope) {
  scope.querySelectorAll(".field-error").forEach((error) => {
    error.textContent = "";
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
