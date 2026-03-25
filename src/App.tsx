/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Terminal } from 'lucide-react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };

const TRACKS = [
  { id: 1, title: "DATA_STREAM_01.wav", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: 2, title: "NEURAL_DECAY.mp3", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: 3, title: "SYNTHETIC_ECHO.flac", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
];

export default function App() {
  // Game State
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  // Audio State
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTrack, setCurrentTrack] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  // Refs for game loop to avoid dependency issues
  const directionRef = useRef(direction);
  const snakeRef = useRef(snake);

  useEffect(() => {
    directionRef.current = direction;
    snakeRef.current = snake;
  }, [direction, snake]);

  const generateFood = useCallback((currentSnake: {x: number, y: number}[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      // eslint-disable-next-line no-loop-func
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setFood(generateFood(INITIAL_SNAKE));
    setGameStarted(true);
    setIsPaused(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' && gameStarted && !gameOver) {
        setIsPaused(p => !p);
        return;
      }

      if (!gameStarted || gameOver || isPaused) return;

      const { x, y } = directionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (y !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (y !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (x !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (x !== -1) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, gameOver, isPaused]);

  useEffect(() => {
    if (!gameStarted || gameOver || isPaused) return;

    const moveSnake = () => {
      setSnake(prev => {
        const head = prev[0];
        const newHead = { x: head.x + directionRef.current.x, y: head.y + directionRef.current.y };

        // Wall collision
        if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
          setGameOver(true);
          return prev;
        }

        // Self collision
        if (prev.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prev;
        }

        const newSnake = [newHead, ...prev];

        // Food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const interval = setInterval(moveSnake, 120);
    return () => clearInterval(interval);
  }, [gameStarted, gameOver, isPaused, food, generateFood]);

  // Audio Controls
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(() => setIsPlaying(false));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrack]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const nextTrack = () => setCurrentTrack((prev) => (prev + 1) % TRACKS.length);
  const prevTrack = () => setCurrentTrack((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#00ffff] font-mono flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="scanlines"></div>
      <div className="crt-flicker absolute inset-0 bg-black/10 pointer-events-none z-40"></div>

      {/* Header */}
      <header className="mb-8 text-center z-10">
        <h1 className="text-5xl md:text-7xl font-bold tracking-widest uppercase mb-2">
          <span className="glitch-text" data-text="NEURAL_SNAKE">NEURAL_SNAKE</span>
        </h1>
        <p className="text-[#ff00ff] text-xl tracking-widest uppercase animate-pulse">
          &gt; SYSTEM_READY // CONSUME_DATA
        </p>
      </header>

      <div className="flex flex-col lg:flex-row gap-8 w-full max-w-6xl z-10 items-start justify-center">
        
        {/* Game Container */}
        <div className="border-glitch bg-black/80 p-6 flex-1 w-full max-w-2xl relative">
          <div className="flex justify-between items-center mb-4 border-b border-[#00ffff]/30 pb-2">
            <div className="flex items-center gap-2">
              <Terminal size={20} className="text-[#ff00ff]" />
              <span className="text-xl">TERM_01</span>
            </div>
            <div className="text-2xl font-bold">
              SCORE: <span className="text-[#ff00ff]">{score.toString().padStart(4, '0')}</span>
            </div>
          </div>

          <div 
            className="relative bg-[#0a0a0a] border border-[#00ffff]/20 mx-auto"
            style={{ 
              width: '100%', 
              aspectRatio: '1/1',
              maxWidth: '500px',
              display: 'grid',
              gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
              gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`
            }}
          >
            {!gameStarted && !gameOver && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
                <button 
                  onClick={resetGame}
                  className="px-6 py-3 border-2 border-[#00ffff] text-[#00ffff] hover:bg-[#00ffff] hover:text-black transition-colors text-2xl uppercase tracking-widest font-bold"
                >
                  INITIATE_SEQUENCE
                </button>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-20 border-2 border-[#ff00ff]">
                <h2 className="text-5xl text-[#ff00ff] mb-4 font-bold glitch-text" data-text="FATAL_ERROR">FATAL_ERROR</h2>
                <p className="text-xl mb-6">FINAL_SCORE: {score}</p>
                <button 
                  onClick={resetGame}
                  className="px-6 py-3 border-2 border-[#00ffff] text-[#00ffff] hover:bg-[#00ffff] hover:text-black transition-colors text-xl uppercase tracking-widest"
                >
                  REBOOT_SYSTEM
                </button>
              </div>
            )}

            {isPaused && gameStarted && !gameOver && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-20">
                <span className="text-4xl text-[#ffff00] animate-pulse">SYSTEM_PAUSED</span>
              </div>
            )}

            {/* Grid Cells */}
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);
              const isSnakeHead = snake[0].x === x && snake[0].y === y;
              const isSnakeBody = snake.some((s, idx) => idx !== 0 && s.x === x && s.y === y);
              const isFood = food.x === x && food.y === y;

              return (
                <div 
                  key={i} 
                  className={`
                    w-full h-full border-[0.5px] border-[#00ffff]/5
                    ${isSnakeHead ? 'snake-head' : ''}
                    ${isSnakeBody ? 'snake-body' : ''}
                    ${isFood ? 'food-node' : ''}
                  `}
                />
              );
            })}
          </div>

          <div className="mt-4 text-sm text-center text-[#00ffff]/60">
            USE [W][A][S][D] OR ARROWS TO NAVIGATE. [SPACE] TO PAUSE.
          </div>
        </div>

        {/* Audio Player */}
        <div className="border-glitch bg-black/80 p-6 w-full lg:w-80 flex flex-col gap-6">
          <div className="border-b border-[#ff00ff]/30 pb-2">
            <h2 className="text-2xl font-bold text-[#ff00ff] uppercase tracking-widest">AUDIO_LINK</h2>
          </div>

          <div className="bg-[#0a0a0a] border border-[#00ffff]/20 p-4 relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-[#ff00ff]/20">
              <div className="h-full bg-[#ff00ff] animate-pulse" style={{ width: isPlaying ? '100%' : '0%', transition: 'width 2s linear' }}></div>
            </div>
            
            <div className="text-xs text-[#00ffff]/50 mb-1">CURRENT_TRACK:</div>
            <div className="text-lg truncate font-bold text-[#00ffff] mb-4">
              {TRACKS[currentTrack].title}
            </div>

            <div className="flex items-center justify-between">
              <button onClick={prevTrack} className="p-2 hover:text-[#ff00ff] transition-colors">
                <SkipBack size={24} />
              </button>
              <button 
                onClick={togglePlay} 
                className="p-4 border border-[#00ffff] hover:bg-[#00ffff] hover:text-black transition-colors rounded-none"
              >
                {isPlaying ? <Pause size={24} /> : <Play size={24} />}
              </button>
              <button onClick={nextTrack} className="p-2 hover:text-[#ff00ff] transition-colors">
                <SkipForward size={24} />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-[#00ffff]/60">STATUS: {isPlaying ? 'STREAMING' : 'IDLE'}</span>
            <button onClick={toggleMute} className="hover:text-[#ff00ff] transition-colors">
              {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
          </div>

          <div className="mt-auto pt-4 border-t border-[#00ffff]/20">
            <div className="text-xs text-[#00ffff]/40 space-y-1">
              <p>&gt; ESTABLISHING CONNECTION...</p>
              <p>&gt; BYPASSING FIREWALL...</p>
              <p className="text-[#ff00ff]/60">&gt; WARNING: ANOMALY DETECTED</p>
            </div>
          </div>
        </div>

      </div>

      <audio 
        ref={audioRef} 
        src={TRACKS[currentTrack].url} 
        onEnded={nextTrack}
        loop={false}
      />
    </div>
  );
}
