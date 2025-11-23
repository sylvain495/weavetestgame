'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

interface Position {
  x: number;
  y: number;
}

interface Bullet {
  x: number;
  y: number;
  speed: number;
}

interface Enemy {
  x: number;
  y: number;
  width: number;
  height: number;
  alive: boolean;
  type: number; // 0, 1, or 2 for different alien types
}

interface Explosion {
  x: number;
  y: number;
  particles: Particle[];
  life: number;
  maxLife: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const PLAYER_WIDTH = 50;
const PLAYER_HEIGHT = 30;
const PLAYER_SPEED = 5;
const BULLET_SPEED = 7;
const ENEMY_ROWS = 6;
const ENEMY_COLS = 12;
const ENEMY_WIDTH = 40;
const ENEMY_HEIGHT = 30;
const ENEMY_SPACING = 10;
const ENEMY_SPEED = 0.5;
const ENEMY_DROP = 20;

export default function SpaceInvaders() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  const playerRef = useRef<Position>({ x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT - 50 });
  const bulletsRef = useRef<Bullet[]>([]);
  const enemiesRef = useRef<Enemy[]>([]);
  const explosionsRef = useRef<Explosion[]>([]);
  const enemyDirectionRef = useRef<number>(1);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const lastShotRef = useRef<number>(0);
  const animationFrameRef = useRef<number>();
  const animationFrameRef2 = useRef<number>(0);

  // Create explosion
  const createExplosion = useCallback((x: number, y: number) => {
    const particles: Particle[] = [];
    const particleCount = 15;
    
    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 * i) / particleCount;
      const speed = 2 + Math.random() * 3;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        maxLife: 1,
        size: 3 + Math.random() * 4,
      });
    }
    
    explosionsRef.current.push({
      x,
      y,
      particles,
      life: 1,
      maxLife: 1,
    });
  }, []);

  // Draw alien sprite
  const drawAlien = useCallback((ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, type: number, frame: number) => {
    ctx.save();
    ctx.translate(x + width / 2, y + height / 2);
    
    // Different alien types with classic space invader shapes
    if (type === 0) {
      // Top row - squid-like alien
      ctx.fillStyle = '#ff6b9d';
      ctx.beginPath();
      // Body
      ctx.fillRect(-width * 0.3, -height * 0.2, width * 0.6, height * 0.4);
      // Head
      ctx.fillRect(-width * 0.2, -height * 0.4, width * 0.4, height * 0.2);
      // Tentacles (animated)
      const tentacleOffset = Math.sin(frame * 0.3) * 2;
      ctx.fillRect(-width * 0.4, height * 0.2, width * 0.15, height * 0.2 + tentacleOffset);
      ctx.fillRect(-width * 0.1, height * 0.2, width * 0.15, height * 0.2 - tentacleOffset);
      ctx.fillRect(width * 0.1, height * 0.2, width * 0.15, height * 0.2 + tentacleOffset);
      ctx.fillRect(width * 0.25, height * 0.2, width * 0.15, height * 0.2 - tentacleOffset);
      // Eyes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-width * 0.15, -height * 0.3, width * 0.08, height * 0.1);
      ctx.fillRect(width * 0.07, -height * 0.3, width * 0.08, height * 0.1);
    } else if (type === 1) {
      // Middle rows - crab-like alien
      ctx.fillStyle = '#ffaa00';
      ctx.beginPath();
      // Body
      ctx.fillRect(-width * 0.35, -height * 0.15, width * 0.7, height * 0.5);
      // Top antenna
      ctx.fillRect(-width * 0.1, -height * 0.4, width * 0.2, height * 0.15);
      // Claws (animated)
      const clawOffset = Math.sin(frame * 0.3) * 3;
      ctx.fillRect(-width * 0.5, -height * 0.1, width * 0.2, height * 0.2 + clawOffset);
      ctx.fillRect(width * 0.3, -height * 0.1, width * 0.2, height * 0.2 - clawOffset);
      // Legs
      ctx.fillRect(-width * 0.4, height * 0.35, width * 0.12, height * 0.15);
      ctx.fillRect(-width * 0.15, height * 0.35, width * 0.12, height * 0.15);
      ctx.fillRect(width * 0.03, height * 0.35, width * 0.12, height * 0.15);
      ctx.fillRect(width * 0.28, height * 0.35, width * 0.12, height * 0.15);
      // Eyes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-width * 0.2, -height * 0.25, width * 0.1, height * 0.12);
      ctx.fillRect(width * 0.1, -height * 0.25, width * 0.1, height * 0.12);
    } else {
      // Bottom rows - classic invader
      ctx.fillStyle = '#00ff00';
      ctx.beginPath();
      // Body
      ctx.fillRect(-width * 0.4, -height * 0.1, width * 0.8, height * 0.4);
      // Top section
      ctx.fillRect(-width * 0.25, -height * 0.3, width * 0.5, height * 0.2);
      // Side arms (animated)
      const armOffset = Math.sin(frame * 0.3) * 2;
      ctx.fillRect(-width * 0.5, -height * 0.1, width * 0.15, height * 0.2 + armOffset);
      ctx.fillRect(width * 0.35, -height * 0.1, width * 0.15, height * 0.2 - armOffset);
      // Legs
      ctx.fillRect(-width * 0.35, height * 0.3, width * 0.15, height * 0.2);
      ctx.fillRect(-width * 0.1, height * 0.3, width * 0.15, height * 0.2);
      ctx.fillRect(width * 0.1, height * 0.3, width * 0.15, height * 0.2);
      ctx.fillRect(width * 0.35, height * 0.3, width * 0.15, height * 0.2);
      // Eyes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-width * 0.2, -height * 0.2, width * 0.1, height * 0.1);
      ctx.fillRect(width * 0.1, -height * 0.2, width * 0.1, height * 0.1);
    }
    
    ctx.restore();
  }, []);

  // Initialize enemies
  const initEnemies = useCallback(() => {
    const enemies: Enemy[] = [];
    const startX = 100;
    const startY = 50;

    for (let row = 0; row < ENEMY_ROWS; row++) {
      for (let col = 0; col < ENEMY_COLS; col++) {
        // Different types based on row
        const type = row < 2 ? 0 : row < 4 ? 1 : 2;
        enemies.push({
          x: startX + col * (ENEMY_WIDTH + ENEMY_SPACING),
          y: startY + row * (ENEMY_HEIGHT + ENEMY_SPACING),
          width: ENEMY_WIDTH,
          height: ENEMY_HEIGHT,
          alive: true,
          type,
        });
      }
    }
    enemiesRef.current = enemies;
  }, []);

  // Shoot function
  const shoot = useCallback(() => {
    if (!gameStarted || gameOver) return;
    const now = Date.now();
    if (now - lastShotRef.current > 200) {
      bulletsRef.current.push({
        x: playerRef.current.x + PLAYER_WIDTH / 2,
        y: playerRef.current.y,
        speed: -BULLET_SPEED,
      });
      lastShotRef.current = now;
    }
  }, [gameStarted, gameOver]);

  // Reset game
  const resetGame = useCallback(() => {
    playerRef.current = { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT - 50 };
    bulletsRef.current = [];
    explosionsRef.current = [];
    enemyDirectionRef.current = 1;
    animationFrameRef2.current = 0;
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
    initEnemies();
  }, [initEnemies]);

  // Handle keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.key] = true;
      if (e.key === ' ' && gameStarted && !gameOver) {
        e.preventDefault();
        shoot();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameStarted, gameOver, shoot]);

  // Game loop
  useEffect(() => {
    if (!gameStarted || gameOver) {
      // Draw initial canvas even when game hasn't started
      const canvas = canvasRef.current;
      if (canvas && !gameStarted) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#000011';
          ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        }
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gameLoop = () => {
      // Increment animation frame
      animationFrameRef2.current += 1;

      // Clear canvas with stars background
      ctx.fillStyle = '#000011';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      // Draw stars
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 50; i++) {
        const starX = (i * 37) % CANVAS_WIDTH;
        const starY = (i * 53) % CANVAS_HEIGHT;
        const twinkle = Math.sin(animationFrameRef2.current * 0.01 + i) * 0.5 + 0.5;
        ctx.globalAlpha = twinkle * 0.8;
        ctx.fillRect(starX, starY, 1, 1);
      }
      ctx.globalAlpha = 1;

      // Update player position
      if (keysRef.current['ArrowLeft'] && playerRef.current.x > 0) {
        playerRef.current.x -= PLAYER_SPEED;
      }
      if (keysRef.current['ArrowRight'] && playerRef.current.x < CANVAS_WIDTH - PLAYER_WIDTH) {
        playerRef.current.x += PLAYER_SPEED;
      }

      // Draw player ship
      ctx.fillStyle = '#00ff00';
      ctx.beginPath();
      ctx.moveTo(playerRef.current.x + PLAYER_WIDTH / 2, playerRef.current.y);
      ctx.lineTo(playerRef.current.x, playerRef.current.y + PLAYER_HEIGHT);
      ctx.lineTo(playerRef.current.x + PLAYER_WIDTH, playerRef.current.y + PLAYER_HEIGHT);
      ctx.closePath();
      ctx.fill();
      
      // Draw player ship details
      ctx.fillStyle = '#00cc00';
      ctx.fillRect(playerRef.current.x + PLAYER_WIDTH * 0.2, playerRef.current.y + PLAYER_HEIGHT * 0.3, PLAYER_WIDTH * 0.6, PLAYER_HEIGHT * 0.4);

      // Update and draw bullets
      bulletsRef.current = bulletsRef.current.filter((bullet) => {
        bullet.y += bullet.speed;
        if (bullet.y < 0 || bullet.y > CANVAS_HEIGHT) {
          return false;
        }
        // Draw bullet with glow effect
        ctx.fillStyle = '#ffff00';
        ctx.fillRect(bullet.x - 2, bullet.y - 5, 4, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bullet.x - 1, bullet.y - 4, 2, 8);
        return true;
      });

      // Update enemies
      let shouldMoveDown = false;
      let leftmostX = CANVAS_WIDTH;
      let rightmostX = 0;

      enemiesRef.current.forEach((enemy) => {
        if (enemy.alive) {
          if (enemy.x < leftmostX) leftmostX = enemy.x;
          if (enemy.x + enemy.width > rightmostX) rightmostX = enemy.x + enemy.width;
        }
      });

      if (leftmostX <= 0 || rightmostX >= CANVAS_WIDTH) {
        enemyDirectionRef.current *= -1;
        shouldMoveDown = true;
      }

      enemiesRef.current.forEach((enemy) => {
        if (enemy.alive) {
          if (shouldMoveDown) {
            enemy.y += ENEMY_DROP;
          } else {
            enemy.x += ENEMY_SPEED * enemyDirectionRef.current;
          }

          // Check if enemies reached bottom
          if (enemy.y + enemy.height >= playerRef.current.y) {
            setGameOver(true);
          }

          // Draw alien sprite
          drawAlien(ctx, enemy.x, enemy.y, enemy.width, enemy.height, enemy.type, animationFrameRef2.current);
        }
      });

      // Update and draw explosions
      explosionsRef.current = explosionsRef.current.filter((explosion) => {
        explosion.life -= 0.05;
        if (explosion.life <= 0) {
          return false;
        }
        
        explosion.particles.forEach((particle) => {
          particle.x += particle.vx;
          particle.y += particle.vy;
          particle.vy += 0.1; // gravity
          particle.life -= 0.05;
          
          const alpha = Math.max(0, particle.life);
          const size = particle.size * alpha;
          
          // Draw particle with gradient
          const gradient = ctx.createRadialGradient(
            particle.x, particle.y, 0,
            particle.x, particle.y, size
          );
          gradient.addColorStop(0, `rgba(255, 255, 0, ${alpha})`);
          gradient.addColorStop(0.5, `rgba(255, 150, 0, ${alpha * 0.8})`);
          gradient.addColorStop(1, `rgba(255, 0, 0, 0)`);
          
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, size, 0, Math.PI * 2);
          ctx.fill();
        });
        
        return true;
      });

      // Collision detection: bullets vs enemies
      bulletsRef.current = bulletsRef.current.filter((bullet) => {
        let hit = false;
        enemiesRef.current.forEach((enemy) => {
          if (
            enemy.alive &&
            bullet.x >= enemy.x &&
            bullet.x <= enemy.x + enemy.width &&
            bullet.y >= enemy.y &&
            bullet.y <= enemy.y + enemy.height
          ) {
            enemy.alive = false;
            hit = true;
            // Create explosion at enemy center
            createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
            setScore((prev) => prev + 10);
          }
        });
        return !hit;
      });

      // Check win condition
      const aliveEnemies = enemiesRef.current.filter((e) => e.alive);
      if (aliveEnemies.length === 0) {
        setGameOver(true);
      }

      // Draw score with glow
      ctx.shadowColor = '#00ffff';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px Arial';
      ctx.fillText(`Score: ${score}`, 10, 30);
      ctx.shadowBlur = 0;

      animationFrameRef.current = requestAnimationFrame(gameLoop);
    };

    animationFrameRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [gameStarted, gameOver, score, drawAlien, createExplosion]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black p-4">
      <h1 className="text-4xl font-bold text-white mb-4">Space Invaders</h1>
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="border-2 border-white"
        />
        {!gameStarted && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-80 z-10">
            <div className="text-center text-white">
              <h2 className="text-3xl font-bold mb-4">Space Invaders</h2>
              <p className="mb-2">Use Arrow Keys to move</p>
              <p className="mb-4">Press Spacebar to shoot</p>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  resetGame();
                }}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded cursor-pointer active:bg-green-800"
                type="button"
              >
                Start Game
              </button>
            </div>
          </div>
        )}
        {gameOver && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-80 z-10">
            <div className="text-center text-white">
              <h2 className="text-3xl font-bold mb-4">Game Over</h2>
              <p className="text-xl mb-4">Final Score: {score}</p>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  resetGame();
                }}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded cursor-pointer active:bg-green-800"
                type="button"
              >
                Play Again
              </button>
            </div>
          </div>
        )}
      </div>
      {gameStarted && !gameOver && (
        <div className="mt-4 flex gap-4 items-center">
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              shoot();
            }}
            className="px-8 py-4 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold rounded-lg cursor-pointer text-lg shadow-lg transition-all transform active:scale-95"
            type="button"
          >
            🔫 SHOOT
          </button>
        </div>
      )}
      <div className="mt-4 text-white text-center">
        <p className="text-sm">Arrow Keys: Move | Spacebar or Button: Shoot</p>
      </div>
    </div>
  );
}


