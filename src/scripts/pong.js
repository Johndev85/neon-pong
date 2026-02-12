/**
 * NEON PONG - Juego Retro 80s
 * Lógica principal del juego
 */

// Configuración del juego
const GAME_CONFIG = {
  WINNING_SCORE: 10,
  PADDLE_SPEED: 8,
  INITIAL_BALL_SPEED: 3,      // Más lento al inicio
  MAX_BALL_SPEED: 16,         // Permite más progresión
  CPU_SPEED: 4.2,             // CPU más lenta inicialmente
  PADDLE_HEIGHT: 80,
  PADDLE_HEIGHT_LARGE: 120,   // 50% más alto para power-up
  PADDLE_WIDTH: 12,
  BALL_SIZE: 10,
  SPEED_INCREMENT: 1.025,     // Incremento más gradual (2.5% vs 5%)
  TRAIL_LENGTH: 25,           // Rastro más largo
  SCREEN_SHAKE_THRESHOLD: 10, // Umbral para activar screen shake
  POWERUP_SPAWN_INTERVAL: 15000, // Spawn cada 15 segundos
  POWERUP_SIZE: 20            // Tamaño de los power-ups
};

// Configuración de efectos visuales
const VISUAL_EFFECTS = {
  screenShake: 0,
  shakeDecay: 0.9,
  maxShake: 15,
  glowIntensity: 1,
  particleMultiplier: 1.5
};

// Estado del juego
const gameState = {
  isRunning: false,
  isPaused: false,
  playerScore: 0,
  cpuScore: 0,
  winner: null,
  particles: [],
  balls: [],                  // Array de pelotas (para multi-ball)
  powerUps: [],              // Power-ups activos en pantalla
  activePowerUps: {          // Power-ups temporalmente activos
    largePaddle: { active: false, endTime: 0 },
    slowMotion: { active: false, endTime: 0 },
    shield: { active: false, endTime: 0, used: false },
    magnetic: { active: false, endTime: 0 }
  },
  lastPowerUpSpawn: 0
};

// Tipos de power-ups
const POWERUP_TYPES = {
  MULTI_BALL: {
    type: 'MULTI_BALL',
    color: '#ffff00',
    symbol: '●●●',
    duration: null // Permanente hasta perder las pelotas
  },
  LARGE_PADDLE: {
    type: 'LARGE_PADDLE',
    color: '#00ff00',
    symbol: '═',
    duration: 10000 // 10 segundos
  },
  SLOW_MOTION: {
    type: 'SLOW_MOTION',
    color: '#00ffff',
    symbol: '◷',
    duration: 5000 // 5 segundos
  },
  SHIELD: {
    type: 'SHIELD',
    color: '#ff00ff',
    symbol: '🛡',
    duration: 30000 // 30 segundos o hasta usarlo
  },
  MAGNETIC: {
    type: 'MAGNETIC',
    color: '#ff6600',
    symbol: '🧲',
    duration: 8000 // 8 segundos
  }
};

// Referencias a elementos del DOM
const canvas = document.getElementById('pong-canvas');
const ctx = canvas.getContext('2d');
const gameOverlay = document.getElementById('game-overlay');
const gameOverScreen = document.getElementById('game-over');
const pauseScreen = document.getElementById('pause-screen');
const playerScoreEl = document.getElementById('player-score');
const cpuScoreEl = document.getElementById('cpu-score');
const winnerTextEl = document.getElementById('winner-text');

// Dimensiones base del juego
const BASE_WIDTH = 800;
const BASE_HEIGHT = 400;
let scaleFactor = 1;

// Ajustar canvas para pantallas HiDPI y responsive
function setupCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const container = canvas.parentElement;
  const containerWidth = container.clientWidth;
  
  // Calcular escala manteniendo aspect ratio
  scaleFactor = Math.min(containerWidth / BASE_WIDTH, window.innerHeight / BASE_HEIGHT * 0.6);
  scaleFactor = Math.max(scaleFactor, 0.4); // Mínimo 40% del tamaño original
  
  const displayWidth = BASE_WIDTH * scaleFactor;
  const displayHeight = BASE_HEIGHT * scaleFactor;

  canvas.width = displayWidth * dpr;
  canvas.height = displayHeight * dpr;
  canvas.style.width = displayWidth + 'px';
  canvas.style.height = displayHeight + 'px';
  
  ctx.scale(dpr * scaleFactor, dpr * scaleFactor);
}

// Objetos del juego
const paddle = {
  player: { 
    x: 30, 
    y: 160, 
    width: GAME_CONFIG.PADDLE_WIDTH, 
    height: GAME_CONFIG.PADDLE_HEIGHT, 
    color: '#00ffff',
    originalHeight: GAME_CONFIG.PADDLE_HEIGHT
  },
  cpu: { 
    x: 758, 
    y: 160, 
    width: GAME_CONFIG.PADDLE_WIDTH, 
    height: GAME_CONFIG.PADDLE_HEIGHT, 
    color: '#ff00ff' 
  }
};

const ball = {
  x: 400,
  y: 200,
  width: GAME_CONFIG.BALL_SIZE,
  height: GAME_CONFIG.BALL_SIZE,
  speedX: GAME_CONFIG.INITIAL_BALL_SPEED,
  speedY: GAME_CONFIG.INITIAL_BALL_SPEED * 0.5,
  color: '#39ff14',
  trail: []
};

// Clase PowerUp
class PowerUp {
  constructor(x, y, powerUpType) {
    this.x = x;
    this.y = y;
    this.type = powerUpType.type;
    this.color = powerUpType.color;
    this.symbol = powerUpType.symbol;
    this.duration = powerUpType.duration;
    this.size = GAME_CONFIG.POWERUP_SIZE;
    this.active = true;
    this.spawnTime = Date.now();
    this.pulsePhase = 0;
  }

  update() {
    this.pulsePhase += 0.05;
  }

  draw(ctx) {
    const pulse = Math.sin(this.pulsePhase) * 0.3 + 0.7;
    const size = this.size * pulse;
    
    ctx.save();
    
    // Glow exterior
    ctx.shadowBlur = 20 * pulse;
    ctx.shadowColor = this.color;
    
    // Fondo del power-up
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.beginPath();
    ctx.arc(this.x, this.y, size, 0, Math.PI * 2);
    ctx.fill();
    
    // Borde brillante
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y, size, 0, Math.PI * 2);
    ctx.stroke();
    
    // Símbolo del power-up
    ctx.fillStyle = this.color;
    ctx.font = `${size}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowBlur = 10;
    ctx.fillText(this.symbol, this.x, this.y + 2);
    
    ctx.restore();
  }

  // Verificar colisión con pelota
  checkCollision(ball) {
    const ballCenterX = ball.x + ball.width / 2;
    const ballCenterY = ball.y + ball.height / 2;
    const distance = Math.sqrt(
      Math.pow(ballCenterX - this.x, 2) + 
      Math.pow(ballCenterY - this.y, 2)
    );
    return distance < (this.size + ball.width / 2);
  }
}

// Entrada del teclado
const keys = {
  w: false,
  s: false,
  ArrowUp: false,
  ArrowDown: false
};

// Event listeners de teclado
document.addEventListener('keydown', (e) => {
  if (e.key === 'w' || e.key === 'W') keys.w = true;
  if (e.key === 's' || e.key === 'S') keys.s = true;
  if (e.key === 'ArrowUp') keys.ArrowUp = true;
  if (e.key === 'ArrowDown') keys.ArrowDown = true;

  // Iniciar juego con espacio
  if (e.code === 'Space') {
    e.preventDefault();
    if (!gameState.isRunning && !gameState.winner) {
      startGame();
    } else if (gameState.winner) {
      resetGame();
    }
  }

  // Pausar con P
  if (e.key === 'p' || e.key === 'P') {
    if (gameState.isRunning && !gameState.winner) {
      togglePause();
    }
  }
});

document.addEventListener('keyup', (e) => {
  if (e.key === 'w' || e.key === 'W') keys.w = false;
  if (e.key === 's' || e.key === 'S') keys.s = false;
  if (e.key === 'ArrowUp') keys.ArrowUp = false;
  if (e.key === 'ArrowDown') keys.ArrowDown = false;
});

// Controles táctiles para móvil
let touchStartY = 0;
let isTouching = false;
let lastTouchTime = 0;
let touchStartX = 0;

// Función para manejar touch en el área de juego
function handleGameTouch(e) {
  e.preventDefault();
  e.stopPropagation();
  
  const touch = e.touches[0] || e.changedTouches[0];
  if (!touch) return;
  
  const rect = canvas.getBoundingClientRect();
  const relativeY = touch.clientY - rect.top;
  
  // Calcular posición Y de la paleta basada en el toque
  const targetY = (relativeY / rect.height) * BASE_HEIGHT - paddle.player.height / 2;
  
  // Mover paleta directamente a la posición del dedo
  paddle.player.y = targetY;
  
  // Limitar a los bordes
  paddle.player.y = Math.max(0, Math.min(BASE_HEIGHT - paddle.player.height, paddle.player.y));
}

// Controles táctiles en el canvas
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  e.stopPropagation();
  
  isTouching = true;
  const touch = e.touches[0];
  touchStartY = touch.clientY;
  touchStartX = touch.clientX;
  
  // Mover paleta inmediatamente al tocar
  handleGameTouch(e);
  
  // Iniciar juego con toque o reiniciar si hay ganador
  if (!gameState.isRunning && !gameState.winner) {
    startGame();
  } else if (gameState.winner) {
    resetGame();
  }
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  e.stopPropagation();
  
  if (!isTouching || !gameState.isRunning || gameState.isPaused) return;
  
  handleGameTouch(e);
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  e.stopPropagation();
  
  isTouching = false;
  
  // Detectar doble toque para pausar
  const currentTime = Date.now();
  const timeDiff = currentTime - lastTouchTime;
  
  if (timeDiff < 300 && timeDiff > 0) {
    // Doble toque detectado
    if (gameState.isRunning && !gameState.winner) {
      togglePause();
    }
  }
  lastTouchTime = currentTime;
}, { passive: false });

// Agregar eventos táctiles a los overlays también
gameOverlay.addEventListener('touchstart', (e) => {
  e.preventDefault();
  e.stopPropagation();
  
  if (!gameState.isRunning && !gameState.winner) {
    startGame();
  }
}, { passive: false });

gameOverScreen.addEventListener('touchstart', (e) => {
  e.preventDefault();
  e.stopPropagation();
  
  if (gameState.winner) {
    resetGame();
  }
}, { passive: false });

pauseScreen.addEventListener('touchstart', (e) => {
  e.preventDefault();
  e.stopPropagation();
  
  if (gameState.isRunning && gameState.isPaused) {
    togglePause();
  }
}, { passive: false });

// Prevenir zoom y scroll en todo el documento en móviles
document.addEventListener('touchmove', (e) => {
  if (e.target === canvas || canvas.contains(e.target) || 
      e.target.closest('.game-area')) {
    e.preventDefault();
  }
}, { passive: false });

document.addEventListener('touchstart', (e) => {
  if (e.target.closest('.game-area')) {
    e.preventDefault();
  }
}, { passive: false });

// Prevenir gestos de zoom
document.addEventListener('gesturestart', (e) => {
  e.preventDefault();
});

document.addEventListener('gesturechange', (e) => {
  e.preventDefault();
});

document.addEventListener('gestureend', (e) => {
  e.preventDefault();
});

// Clase para partículas de efecto mejorada
class Particle {
  constructor(x, y, color, type = 'normal') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.life = 1;
    this.decay = 0.015 + Math.random() * 0.025;
    this.color = color;
    
    // Diferentes comportamientos según el tipo
    switch(type) {
      case 'spark':
        this.vx = (Math.random() - 0.5) * 12;
        this.vy = (Math.random() - 0.5) * 12;
        this.size = 1 + Math.random() * 2;
        this.decay = 0.03 + Math.random() * 0.02;
        break;
      case 'ember':
        this.vx = (Math.random() - 0.5) * 2;
        this.vy = -Math.random() * 3 - 1;
        this.size = 2 + Math.random() * 3;
        this.decay = 0.01 + Math.random() * 0.01;
        break;
      case 'explosion':
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 8 + 2;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.size = 3 + Math.random() * 5;
        this.decay = 0.02 + Math.random() * 0.015;
        break;
      case 'powerup':
        this.vx = (Math.random() - 0.5) * 4;
        this.vy = (Math.random() - 0.5) * 4;
        this.size = 3 + Math.random() * 3;
        this.decay = 0.02 + Math.random() * 0.01;
        break;
      default:
        this.vx = (Math.random() - 0.5) * 6;
        this.vy = (Math.random() - 0.5) * 6;
        this.size = 2 + Math.random() * 4;
    }
    
    this.rotation = Math.random() * Math.PI * 2;
    this.rotationSpeed = (Math.random() - 0.5) * 0.2;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.life -= this.decay;
    this.size *= 0.97;
    this.rotation += this.rotationSpeed;
    
    // Gravedad para ciertos tipos
    if (this.type === 'ember') {
      this.vy *= 0.98;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.life;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    
    // Diferentes formas según el tipo
    switch(this.type) {
      case 'spark':
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.moveTo(-this.size, 0);
        ctx.lineTo(this.size, 0);
        ctx.moveTo(0, -this.size);
        ctx.lineTo(0, this.size);
        ctx.stroke();
        break;
      case 'ember':
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.size);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.3, this.color);
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.shadowBlur = 20;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'powerup':
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      default:
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10 + (1 - this.life) * 20;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
    
    ctx.restore();
  }
}

// Crear explosión de partículas mejorada
function createExplosion(x, y, color, count = 15, type = 'normal') {
  const actualCount = Math.floor(count * VISUAL_EFFECTS.particleMultiplier);
  
  for (let i = 0; i < actualCount; i++) {
    gameState.particles.push(new Particle(x, y, color, type));
  }
}

// Crear explosión épica con múltiples tipos de partículas
function createEpicExplosion(x, y, primaryColor, secondaryColor) {
  // Partículas de explosión principales
  createExplosion(x, y, primaryColor, 20, 'explosion');
  
  // Sparks rápidos
  createExplosion(x, y, '#ffffff', 10, 'spark');
  createExplosion(x, y, secondaryColor || primaryColor, 15, 'spark');
  
  // Embers que flotan
  createExplosion(x, y, primaryColor, 8, 'ember');
}

// Aplicar screen shake
function triggerScreenShake(intensity = 5) {
  VISUAL_EFFECTS.screenShake = Math.min(intensity, VISUAL_EFFECTS.maxShake);
}

// Obtener desplazamiento de shake aleatorio
function getShakeOffset() {
  if (VISUAL_EFFECTS.screenShake <= 0.5) {
    VISUAL_EFFECTS.screenShake = 0;
    return { x: 0, y: 0 };
  }
  
  const offset = {
    x: (Math.random() - 0.5) * 2 * VISUAL_EFFECTS.screenShake,
    y: (Math.random() - 0.5) * 2 * VISUAL_EFFECTS.screenShake
  };
  
  // Decay del shake
  VISUAL_EFFECTS.screenShake *= VISUAL_EFFECTS.shakeDecay;
  
  return offset;
}

// Spawn aleatorio de power-ups
function spawnPowerUp() {
  if (!gameState.isRunning || gameState.isPaused || gameState.winner) return;
  
  const now = Date.now();
  if (now - gameState.lastPowerUpSpawn < GAME_CONFIG.POWERUP_SPAWN_INTERVAL) return;
  
  // No spawnear si ya hay un power-up activo
  if (gameState.powerUps.length > 0) return;
  
  // Elegir tipo de power-up aleatorio
  const types = Object.values(POWERUP_TYPES);
  const randomType = types[Math.floor(Math.random() * types.length)];
  
  // Posición aleatoria en el área de juego (evitando bordes)
  const x = 150 + Math.random() * (BASE_WIDTH - 300);
  const y = 50 + Math.random() * (BASE_HEIGHT - 100);
  
  gameState.powerUps.push(new PowerUp(x, y, randomType));
  gameState.lastPowerUpSpawn = now;
}

// Activar efecto de power-up
function activatePowerUp(powerUpType) {
  const now = Date.now();
  
  switch(powerUpType) {
    case 'MULTI_BALL':
      activateMultiBall();
      break;
    case 'LARGE_PADDLE':
      gameState.activePowerUps.largePaddle.active = true;
      gameState.activePowerUps.largePaddle.endTime = now + POWERUP_TYPES.LARGE_PADDLE.duration;
      paddle.player.height = GAME_CONFIG.PADDLE_HEIGHT_LARGE;
      playSound('powerup');
      break;
    case 'SLOW_MOTION':
      gameState.activePowerUps.slowMotion.active = true;
      gameState.activePowerUps.slowMotion.endTime = now + POWERUP_TYPES.SLOW_MOTION.duration;
      playSound('powerup');
      break;
    case 'SHIELD':
      gameState.activePowerUps.shield.active = true;
      gameState.activePowerUps.shield.endTime = now + POWERUP_TYPES.SHIELD.duration;
      gameState.activePowerUps.shield.used = false;
      playSound('powerup');
      break;
    case 'MAGNETIC':
      gameState.activePowerUps.magnetic.active = true;
      gameState.activePowerUps.magnetic.endTime = now + POWERUP_TYPES.MAGNETIC.duration;
      playSound('powerup');
      break;
  }
  
  // Efecto visual de recolección
  createExplosion(ball.x, ball.y, '#ffffff', 20, 'powerup');
}

// Activar multi-ball
function activateMultiBall() {
  if (gameState.balls.length === 0) {
    // Si no hay pelotas adicionales, crear 2 copias de la pelota actual
    const originalBall = gameState.balls[0] || ball;
    
    for (let i = 0; i < 2; i++) {
      const newBall = {
        x: originalBall.x,
        y: originalBall.y,
        width: GAME_CONFIG.BALL_SIZE,
        height: GAME_CONFIG.BALL_SIZE,
        speedX: originalBall.speedX * (i === 0 ? 1.1 : 0.9),
        speedY: originalBall.speedY * (i === 0 ? 0.9 : 1.1) + (i === 0 ? -2 : 2),
        color: '#39ff14',
        trail: []
      };
      gameState.balls.push(newBall);
    }
  }
  playSound('powerup');
}

// Verificar y actualizar power-ups temporales
function updateActivePowerUps() {
  const now = Date.now();
  
  // Large Paddle
  if (gameState.activePowerUps.largePaddle.active && now > gameState.activePowerUps.largePaddle.endTime) {
    gameState.activePowerUps.largePaddle.active = false;
    paddle.player.height = GAME_CONFIG.PADDLE_HEIGHT;
  }
  
  // Slow Motion
  if (gameState.activePowerUps.slowMotion.active && now > gameState.activePowerUps.slowMotion.endTime) {
    gameState.activePowerUps.slowMotion.active = false;
  }
  
  // Shield
  if (gameState.activePowerUps.shield.active && now > gameState.activePowerUps.shield.endTime) {
    gameState.activePowerUps.shield.active = false;
    gameState.activePowerUps.shield.used = false;
  }
  
  // Magnetic
  if (gameState.activePowerUps.magnetic.active && now > gameState.activePowerUps.magnetic.endTime) {
    gameState.activePowerUps.magnetic.active = false;
  }
}

// Obtener multiplicador de velocidad (para slow motion)
function getSpeedMultiplier() {
  return gameState.activePowerUps.slowMotion.active ? 0.5 : 1;
}

// Iniciar juego
function startGame() {
  gameState.isRunning = true;
  gameState.isPaused = false;
  gameState.lastPowerUpSpawn = Date.now();
  gameOverlay.style.display = 'none';
  resetBall();
  gameLoop();
}

// Pausar/Reanudar
function togglePause() {
  gameState.isPaused = !gameState.isPaused;
  pauseScreen.style.display = gameState.isPaused ? 'flex' : 'none';
}

// Reiniciar juego completo
function resetGame() {
  gameState.playerScore = 0;
  gameState.cpuScore = 0;
  gameState.winner = null;
  gameState.isRunning = false;
  gameState.isPaused = false;
  gameState.balls = [];
  gameState.powerUps = [];
  gameState.lastPowerUpSpawn = 0;
  
  // Resetear power-ups activos
  gameState.activePowerUps.largePaddle.active = false;
  gameState.activePowerUps.slowMotion.active = false;
  gameState.activePowerUps.shield.active = false;
  gameState.activePowerUps.magnetic.active = false;
  gameState.activePowerUps.shield.used = false;
  
  // Resetear paleta
  paddle.player.height = GAME_CONFIG.PADDLE_HEIGHT;

  playerScoreEl.textContent = '0';
  cpuScoreEl.textContent = '0';
  gameOverScreen.style.display = 'none';
  gameOverlay.style.display = 'flex';

  resetBall();
}

// Reiniciar pelota
function resetBall() {
  ball.x = 400;
  ball.y = 200;
  ball.speedX = (Math.random() > 0.5 ? 1 : -1) * GAME_CONFIG.INITIAL_BALL_SPEED;
  ball.speedY = (Math.random() - 0.5) * GAME_CONFIG.INITIAL_BALL_SPEED;
  ball.trail = [];
  
  // Limpiar pelotas adicionales
  gameState.balls = [];
}

// Actualizar paleta del jugador
function updatePlayerPaddle() {
  const speed = GAME_CONFIG.PADDLE_SPEED * getSpeedMultiplier();

  if ((keys.w || keys.ArrowUp) && paddle.player.y > 0) {
    paddle.player.y -= speed;
  }
  if ((keys.s || keys.ArrowDown) && paddle.player.y < 400 - paddle.player.height) {
    paddle.player.y += speed;
  }
}

// IA de la CPU con "humanización"
function updateCPUPaddle() {
  // Usar la pelota principal para la IA
  const targetBall = gameState.balls[0] || ball;
  const paddleCenter = paddle.cpu.y + paddle.cpu.height / 2;
  const ballCenter = targetBall.y + targetBall.height / 2;
  const reactionDelay = 0.85; // La CPU no es perfecta
  const randomError = (Math.random() - 0.5) * 30;

  const targetY = ballCenter + randomError;

  if (paddleCenter < targetY - 10 && paddle.cpu.y < 400 - paddle.cpu.height) {
    paddle.cpu.y += GAME_CONFIG.CPU_SPEED * reactionDelay * getSpeedMultiplier();
  } else if (paddleCenter > targetY + 10 && paddle.cpu.y > 0) {
    paddle.cpu.y -= GAME_CONFIG.CPU_SPEED * reactionDelay * getSpeedMultiplier();
  }
}

// Actualizar una pelota individual
function updateSingleBall(ballObj, isMainBall = false) {
  const speedMultiplier = getSpeedMultiplier();
  
  // Calcular velocidad actual para efectos
  const currentSpeed = Math.sqrt(ballObj.speedX * ballObj.speedX + ballObj.speedY * ballObj.speedY);
  
  // Actualizar intensidad del glow basado en velocidad
  if (isMainBall) {
    VISUAL_EFFECTS.glowIntensity = 1 + (currentSpeed / GAME_CONFIG.MAX_BALL_SPEED) * 2;
  }
  
  // Guardar posición para el trail con información de velocidad
  ballObj.trail.push({ 
    x: ballObj.x, 
    y: ballObj.y, 
    alpha: 1,
    speed: currentSpeed,
    timestamp: Date.now()
  });
  if (ballObj.trail.length > GAME_CONFIG.TRAIL_LENGTH) ballObj.trail.shift();

  // Actualizar trail con fade basado en velocidad
  ballObj.trail.forEach((pos, i) => {
    const age = (ballObj.trail.length - i) / ballObj.trail.length;
    pos.alpha = age * (0.3 + (pos.speed / GAME_CONFIG.MAX_BALL_SPEED) * 0.7);
  });

  // Aplicar efecto magnético
  if (gameState.activePowerUps.magnetic.active && ballObj.speedX < 0) {
    const paddleCenterY = paddle.player.y + paddle.player.height / 2;
    const ballCenterY = ballObj.y + ballObj.height / 2;
    const diff = paddleCenterY - ballCenterY;
    ballObj.speedY += diff * 0.005; // Atraer suavemente hacia el centro de la paleta
  }

  ballObj.x += ballObj.speedX * speedMultiplier;
  ballObj.y += ballObj.speedY * speedMultiplier;

  // Rebote en paredes superior e inferior
  if (ballObj.y <= 0 || ballObj.y >= 400 - ballObj.height) {
    ballObj.speedY = -ballObj.speedY;
    ballObj.y = ballObj.y <= 0 ? 0 : 400 - ballObj.height;
    
    // Screen shake basado en velocidad
    if (currentSpeed > GAME_CONFIG.SCREEN_SHAKE_THRESHOLD && isMainBall) {
      triggerScreenShake(currentSpeed / 2);
    }
    
    if (isMainBall) {
      createExplosion(ballObj.x, ballObj.y, '#00ffff', 8, 'spark');
    }
  }

  // Colisión con paleta del jugador
  if (
    ballObj.x <= paddle.player.x + paddle.player.width &&
    ballObj.x >= paddle.player.x &&
    ballObj.y + ballObj.height >= paddle.player.y &&
    ballObj.y <= paddle.player.y + paddle.player.height &&
    ballObj.speedX < 0
  ) {
    ballObj.speedX = -ballObj.speedX * GAME_CONFIG.SPEED_INCREMENT;
    ballObj.speedY += (ballObj.y - (paddle.player.y + paddle.player.height / 2)) * 0.1;
    
    // Screen shake proporcional a la velocidad
    if (isMainBall) {
      triggerScreenShake(Math.min(currentSpeed, 10));
      createEpicExplosion(ballObj.x, ballObj.y, '#00ffff', '#ffffff');
      playSound('hit');
    }

    // Limitar velocidad máxima
    if (Math.abs(ballObj.speedX) > GAME_CONFIG.MAX_BALL_SPEED) {
      ballObj.speedX = Math.sign(ballObj.speedX) * GAME_CONFIG.MAX_BALL_SPEED;
    }
  }

  // Colisión con paleta de la CPU
  if (
    ballObj.x + ballObj.width >= paddle.cpu.x &&
    ballObj.x <= paddle.cpu.x + paddle.cpu.width &&
    ballObj.y + ballObj.height >= paddle.cpu.y &&
    ballObj.y <= paddle.cpu.y + paddle.cpu.height &&
    ballObj.speedX > 0
  ) {
    ballObj.speedX = -ballObj.speedX * GAME_CONFIG.SPEED_INCREMENT;
    ballObj.speedY += (ballObj.y - (paddle.cpu.y + paddle.cpu.height / 2)) * 0.1;
    
    // Screen shake proporcional a la velocidad
    if (isMainBall) {
      triggerScreenShake(Math.min(currentSpeed, 10));
      createEpicExplosion(ballObj.x, ballObj.y, '#ff00ff', '#ffffff');
      playSound('hit');
    }

    // Limitar velocidad máxima
    if (Math.abs(ballObj.speedX) > GAME_CONFIG.MAX_BALL_SPEED) {
      ballObj.speedX = Math.sign(ballObj.speedX) * GAME_CONFIG.MAX_BALL_SPEED;
    }
  }

  // Retornar resultado de colisión con bordes
  if (ballObj.x < 0) {
    return 'cpu_point';
  }
  if (ballObj.x > 800) {
    return 'player_point';
  }
  
  return null;
}

// Actualizar pelota con efectos visuales mejorados
function updateBall() {
  // Verificar colisiones con power-ups
  gameState.powerUps = gameState.powerUps.filter(powerUp => {
    powerUp.update();
    
    // Verificar colisión con pelota principal
    if (powerUp.checkCollision(ball)) {
      activatePowerUp(powerUp.type);
      return false; // Eliminar power-up
    }
    
    // Verificar colisión con pelotas adicionales
    for (let ballObj of gameState.balls) {
      if (powerUp.checkCollision(ballObj)) {
        activatePowerUp(powerUp.type);
        return false;
      }
    }
    
    return true; // Mantener power-up
  });
  
  // Actualizar pelota principal
  const mainResult = updateSingleBall(ball, true);
  
  // Actualizar pelotas adicionales
  const ballResults = gameState.balls.map((ballObj, index) => {
    const result = updateSingleBall(ballObj, false);
    return { index, result };
  });
  
  // Eliminar pelotas que salieron (puntos)
  const ballsToRemove = ballResults.filter(r => r.result !== null).map(r => r.index);
  gameState.balls = gameState.balls.filter((_, index) => !ballsToRemove.includes(index));
  
  // Manejar punto para CPU
  if (mainResult === 'cpu_point' || ballResults.some(r => r.result === 'cpu_point')) {
    // Verificar escudo
    if (gameState.activePowerUps.shield.active && !gameState.activePowerUps.shield.used) {
      gameState.activePowerUps.shield.used = true;
      gameState.activePowerUps.shield.active = false;
      // Rebote la pelota de vuelta
      ball.speedX = Math.abs(ball.speedX);
      ball.x = 50;
      createEpicExplosion(50, ball.y, '#ff00ff', '#ffffff');
      playSound('hit');
      return;
    }
    
    gameState.cpuScore++;
    cpuScoreEl.textContent = gameState.cpuScore;
    triggerScreenShake(12);
    createEpicExplosion(50, ball.y, '#ff00ff', '#bf00ff');
    playSound('score');
    checkWin();
    resetBall();
    return;
  }
  
  // Manejar punto para jugador
  if (mainResult === 'player_point' || ballResults.some(r => r.result === 'player_point')) {
    gameState.playerScore++;
    playerScoreEl.textContent = gameState.playerScore;
    triggerScreenShake(12);
    createEpicExplosion(750, ball.y, '#00ffff', '#39ff14');
    playSound('score');
    checkWin();
    resetBall();
  }
}

// Verificar ganador
function checkWin() {
  if (gameState.playerScore >= GAME_CONFIG.WINNING_SCORE) {
    gameState.winner = 'PLAYER';
    endGame('¡JUGADOR GANA!');
  } else if (gameState.cpuScore >= GAME_CONFIG.WINNING_SCORE) {
    gameState.winner = 'CPU';
    endGame('CPU GANA');
  }
}

// Finalizar juego
function endGame(message) {
  gameState.isRunning = false;
  winnerTextEl.textContent = message;
  winnerTextEl.className = gameState.winner === 'PLAYER' ? 'neon-text-green' : 'neon-text-pink';
  gameOverScreen.style.display = 'flex';
  playSound('win');
}

// Función de sonido simulada (usando osciladores web audio si está disponible)
let audioContext = null;

function initAudio() {
  if (!audioContext && typeof AudioContext !== 'undefined') {
    audioContext = new AudioContext();
  }
}

function playSound(type) {
  initAudio();
  if (!audioContext) return;

  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  switch (type) {
    case 'hit':
      oscillator.frequency.value = 440;
      oscillator.type = 'square';
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
      break;
    case 'score':
      oscillator.frequency.value = 880;
      oscillator.type = 'square';
      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
      break;
    case 'powerup':
      // Sonido ascendente para power-up
      oscillator.frequency.setValueAtTime(523, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(1047, audioContext.currentTime + 0.2);
      oscillator.type = 'sine';
      gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
      break;
    case 'win':
      // Secuencia de victoria
      [523, 659, 784, 1047].forEach((freq, i) => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.frequency.value = freq;
        osc.type = 'square';
        gain.gain.setValueAtTime(0.15, audioContext.currentTime + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + i * 0.1 + 0.3);
        osc.start(audioContext.currentTime + i * 0.1);
        osc.stop(audioContext.currentTime + i * 0.1 + 0.3);
      });
      break;
  }
}

// Dibujar elementos con efectos visuales mejorados
function draw() {
  // Aplicar screen shake
  const shake = getShakeOffset();
  
  // Limpiar canvas con efecto de fade
  ctx.fillStyle = 'rgba(5, 5, 8, 0.3)';
  ctx.fillRect(0, 0, 800, 400);
  
  // Aplicar transformación de shake
  ctx.save();
  ctx.translate(shake.x, shake.y);

  // Dibujar línea central con efecto neon pulsante
  ctx.save();
  const pulse = Math.sin(Date.now() / 500) * 0.2 + 0.3;
  ctx.strokeStyle = `rgba(0, 255, 255, ${pulse})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.shadowBlur = 10 + VISUAL_EFFECTS.screenShake;
  ctx.shadowColor = '#00ffff';
  ctx.beginPath();
  ctx.moveTo(400, 0);
  ctx.lineTo(400, 400);
  ctx.stroke();
  ctx.restore();

  // Dibujar power-ups
  gameState.powerUps.forEach(powerUp => {
    powerUp.draw(ctx);
  });

  // Dibujar trail de energía mejorado con gradiente para pelota principal
  if (ball.trail.length > 1) {
    for (let i = 0; i < ball.trail.length - 1; i++) {
      const pos = ball.trail[i];
      const nextPos = ball.trail[i + 1];
      const alpha = pos.alpha;
      
      // Crear gradiente para cada segmento del trail
      const gradient = ctx.createLinearGradient(pos.x, pos.y, nextPos.x, nextPos.y);
      gradient.addColorStop(0, `rgba(57, 255, 20, ${alpha * 0.8})`);
      gradient.addColorStop(0.5, `rgba(0, 255, 255, ${alpha * 0.5})`);
      gradient.addColorStop(1, `rgba(57, 255, 20, ${alpha * 0.3})`);
      
      ctx.save();
      ctx.strokeStyle = gradient;
      ctx.lineWidth = (i / ball.trail.length) * ball.width * 1.5;
      ctx.lineCap = 'round';
      ctx.shadowBlur = 10 * alpha * VISUAL_EFFECTS.glowIntensity;
      ctx.shadowColor = ball.color;
      ctx.beginPath();
      ctx.moveTo(pos.x + ball.width / 2, pos.y + ball.height / 2);
      ctx.lineTo(nextPos.x + ball.width / 2, nextPos.y + ball.height / 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Dibujar trails de pelotas adicionales
  gameState.balls.forEach((ballObj, index) => {
    if (ballObj.trail.length > 1) {
      const colors = ['#ffff00', '#ff00ff'];
      const ballColor = colors[index % colors.length];
      
      for (let i = 0; i < ballObj.trail.length - 1; i++) {
        const pos = ballObj.trail[i];
        const nextPos = ballObj.trail[i + 1];
        const alpha = pos.alpha * 0.6;
        
        ctx.save();
        ctx.strokeStyle = ballColor.replace(')', `, ${alpha})`).replace('rgb', 'rgba');
        ctx.globalAlpha = alpha;
        ctx.lineWidth = (i / ballObj.trail.length) * ballObj.width;
        ctx.lineCap = 'round';
        ctx.shadowBlur = 5;
        ctx.shadowColor = ballColor;
        ctx.beginPath();
        ctx.moveTo(pos.x + ballObj.width / 2, pos.y + ballObj.height / 2);
        ctx.lineTo(nextPos.x + ballObj.width / 2, nextPos.y + ballObj.height / 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  });

  // Dibujar escudo si está activo
  if (gameState.activePowerUps.shield.active && !gameState.activePowerUps.shield.used) {
    ctx.save();
    ctx.strokeStyle = '#ff00ff';
    ctx.lineWidth = 3;
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#ff00ff';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(paddle.player.x - 10, paddle.player.y);
    ctx.lineTo(paddle.player.x - 10, paddle.player.y + paddle.player.height);
    ctx.stroke();
    
    // Indicador de tiempo restante
    const remaining = Math.max(0, gameState.activePowerUps.shield.endTime - Date.now());
    const totalDuration = POWERUP_TYPES.SHIELD.duration;
    const height = (remaining / totalDuration) * paddle.player.height;
    ctx.fillStyle = 'rgba(255, 0, 255, 0.3)';
    ctx.fillRect(paddle.player.x - 15, paddle.player.y + paddle.player.height - height, 5, height);
    ctx.restore();
  }

  // Dibujar paleta del jugador con efecto de energía
  ctx.save();
  ctx.fillStyle = paddle.player.color;
  ctx.shadowBlur = 20 + (VISUAL_EFFECTS.screenShake * 2);
  ctx.shadowColor = paddle.player.color;
  ctx.fillRect(paddle.player.x, paddle.player.y, paddle.player.width, paddle.player.height);
  // Borde brillante con glow dinámico
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.shadowBlur = 30;
  ctx.strokeRect(paddle.player.x, paddle.player.y, paddle.player.width, paddle.player.height);
  // Efecto de energía interna
  ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + Math.sin(Date.now() / 200) * 0.2})`;
  ctx.fillRect(paddle.player.x + 2, paddle.player.y + 2, paddle.player.width - 4, paddle.player.height - 4);
  
  // Indicador de large paddle
  if (gameState.activePowerUps.largePaddle.active) {
    const remaining = Math.max(0, gameState.activePowerUps.largePaddle.endTime - Date.now());
    const totalDuration = POWERUP_TYPES.LARGE_PADDLE.duration;
    const alpha = remaining / totalDuration;
    ctx.fillStyle = `rgba(0, 255, 0, ${alpha * 0.5})`;
    ctx.fillRect(paddle.player.x - 5, paddle.player.y, 3, paddle.player.height);
  }
  ctx.restore();

  // Dibujar paleta de la CPU con efecto de energía
  ctx.save();
  ctx.fillStyle = paddle.cpu.color;
  ctx.shadowBlur = 20 + (VISUAL_EFFECTS.screenShake * 2);
  ctx.shadowColor = paddle.cpu.color;
  ctx.fillRect(paddle.cpu.x, paddle.cpu.y, paddle.cpu.width, paddle.cpu.height);
  // Borde brillante con glow dinámico
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.shadowBlur = 30;
  ctx.strokeRect(paddle.cpu.x, paddle.cpu.y, paddle.cpu.width, paddle.cpu.height);
  // Efecto de energía interna
  ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + Math.sin(Date.now() / 200) * 0.2})`;
  ctx.fillRect(paddle.cpu.x + 2, paddle.cpu.y + 2, paddle.cpu.width - 4, paddle.cpu.height - 4);
  ctx.restore();

  // Dibujar pelota principal con glow dinámico basado en velocidad
  ctx.save();
  const ballCenterX = ball.x + ball.width / 2;
  const ballCenterY = ball.y + ball.height / 2;
  
  // Glow exterior que pulsa con la velocidad
  ctx.shadowBlur = 15 * VISUAL_EFFECTS.glowIntensity;
  ctx.shadowColor = ball.color;
  
  // Degradado radial para la pelota
  const ballGradient = ctx.createRadialGradient(
    ballCenterX - 2, ballCenterY - 2, 0,
    ballCenterX, ballCenterY, ball.width / 2
  );
  ballGradient.addColorStop(0, '#ffffff');
  ballGradient.addColorStop(0.3, ball.color);
  ballGradient.addColorStop(1, '#1a4d0a');
  
  ctx.fillStyle = ballGradient;
  ctx.beginPath();
  ctx.arc(ballCenterX, ballCenterY, ball.width / 2, 0, Math.PI * 2);
  ctx.fill();
  
  // Anillo exterior de energía
  ctx.strokeStyle = `rgba(57, 255, 20, ${0.5 + Math.sin(Date.now() / 100) * 0.3})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ballCenterX, ballCenterY, ball.width / 2 + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Dibujar pelotas adicionales
  gameState.balls.forEach((ballObj, index) => {
    ctx.save();
    const colors = ['#ffff00', '#ff00ff'];
    const ballColor = colors[index % colors.length];
    const objCenterX = ballObj.x + ballObj.width / 2;
    const objCenterY = ballObj.y + ballObj.height / 2;
    
    ctx.shadowBlur = 10;
    ctx.shadowColor = ballColor;
    ctx.fillStyle = ballColor;
    ctx.beginPath();
    ctx.arc(objCenterX, objCenterY, ballObj.width / 2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(objCenterX, objCenterY, ballObj.width / 2 + 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  // Dibujar indicador de slow motion
  if (gameState.activePowerUps.slowMotion.active) {
    const remaining = Math.max(0, gameState.activePowerUps.slowMotion.endTime - Date.now());
    const totalDuration = POWERUP_TYPES.SLOW_MOTION.duration;
    const progress = remaining / totalDuration;
    
    ctx.save();
    ctx.fillStyle = 'rgba(0, 255, 255, 0.2)';
    ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
    
    // Indicador de tiempo
    ctx.fillStyle = '#00ffff';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`SLOW: ${(remaining / 1000).toFixed(1)}s`, BASE_WIDTH - 20, 30);
    ctx.restore();
  }

  // Dibujar indicador de magnético
  if (gameState.activePowerUps.magnetic.active) {
    const remaining = Math.max(0, gameState.activePowerUps.magnetic.endTime - Date.now());
    
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 102, 0, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(paddle.player.x + paddle.player.width / 2, paddle.player.y + paddle.player.height / 2, 
            paddle.player.height, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.fillStyle = '#ff6600';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`MAGNET: ${(remaining / 1000).toFixed(1)}s`, 20, 30);
    ctx.restore();
  }

  // Actualizar y dibujar partículas
  gameState.particles = gameState.particles.filter(p => p.life > 0);
  gameState.particles.forEach(p => {
    p.update();
    p.draw(ctx);
  });
  
  // Restaurar contexto del shake
  ctx.restore();
}

// Loop principal del juego
function gameLoop() {
  if (!gameState.isRunning) return;

  if (!gameState.isPaused) {
    updatePlayerPaddle();
    updateCPUPaddle();
    updateBall();
    spawnPowerUp();
    updateActivePowerUps();
  }

  draw();
  requestAnimationFrame(gameLoop);
}

// Inicialización
function init() {
  setupCanvas();

  // Dibujar estado inicial
  ctx.fillStyle = 'rgba(5, 5, 8, 1)';
  ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

  // Inicializar audio en primer click
  document.addEventListener('click', initAudio, { once: true });
  
  // Manejar resize de ventana para responsive
  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      setupCanvas();
      // Redibujar si el juego no está corriendo
      if (!gameState.isRunning) {
        ctx.fillStyle = 'rgba(5, 5, 8, 1)';
        ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
      }
    }, 250);
  });
}

// Iniciar cuando el DOM esté listo
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
