/* ==========================================================================
   DESERT STONES - Game Logic, AI & Visual Effects (Wild West / Stone Age)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // --- Game Config & Constants ---
  const BOARD_SIZE = 10;
  
  // Game States
  let board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(0));
  let currentPlayer = 1; // 1 = Player1 (Obsidian/Dark), 2 = Player2/CPU (Sandstone/Light)
  let gameMode = 'vs-cpu';  // 'vs-cpu' | 'vs-player'
  let gameActive = false;
  let moveCount = 0;
  let startTime = null;
  let timerInterval = null;
  let winningCells = [];

  // Audio Context (initialized on first click/interaction)
  let audioCtx = null;

  // --- DOM Elements ---
  const introScreen = document.getElementById('intro-screen');
  const gameScreen = document.getElementById('game-screen');
  const resultScreen = document.getElementById('result-screen');
  const gameBoard = document.getElementById('game-board');
  
  const btnVsCpu    = document.getElementById('btn-vs-cpu');
  const btnVsPlayer = document.getElementById('btn-vs-player');
  const btnReset = document.getElementById('btn-reset');
  const btnHome = document.getElementById('btn-home');
  const btnReplay = document.getElementById('btn-replay');
  const btnResultHome = document.getElementById('btn-result-home');
  
  const playerUser = document.getElementById('player-user');
  const playerCpu = document.getElementById('player-cpu');
  
  const resultTitle = document.getElementById('result-title');
  const resultMessage = document.getElementById('result-message');
  const statTurns = document.getElementById('stat-turns');
  const statTime = document.getElementById('stat-time');

  // --- Background Particle System ---
  const canvas = document.createElement('canvas');
  canvas.className = 'canvas-particles';
  document.getElementById('bg-particles').appendChild(canvas);
  const ctx = canvas.getContext('2d');
  
  let particles = [];
  let animationFrameId = null;

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  class Particle {
    constructor(x, y, color, isConfetti = false) {
      this.x = x || Math.random() * canvas.width;
      this.y = y || (isConfetti ? -10 : Math.random() * canvas.height);
      this.size = isConfetti ? Math.random() * 6 + 4 : Math.random() * 3 + 1;
      this.speedX = isConfetti ? Math.random() * 4 - 2 : Math.random() * 0.4 - 0.2;
      this.speedY = isConfetti ? Math.random() * 3 + 2 : Math.random() * -0.5 - 0.2;
      this.color = color;
      this.alpha = isConfetti ? 1 : Math.random() * 0.5 + 0.1;
      this.isConfetti = isConfetti;
      this.decay = isConfetti ? Math.random() * 0.005 + 0.005 : 0;
      this.rotation = Math.random() * 360;
      this.rotationSpeed = Math.random() * 4 - 2;
    }

    update() {
      this.x += this.speedX;
      this.y += this.speedY;
      
      if (this.isConfetti) {
        this.alpha -= this.decay;
        this.rotation += this.rotationSpeed;
      } else {
        // Slow float up
        if (this.y < 0) {
          this.y = canvas.height;
          this.x = Math.random() * canvas.width;
        }
      }
    }

    draw() {
      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.fillStyle = this.color;
      
      if (this.isConfetti) {
        ctx.translate(this.x, this.y);
        ctx.rotate((this.rotation * Math.PI) / 180);
        ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
      } else {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Populate floating background particles
  function initBackgroundParticles() {
    particles = [];
    const count = Math.min(60, Math.floor((canvas.width * canvas.height) / 25000));
    // Dust particles: warm sand, ember orange, and faint gold tones
    const dustColors = ['#c8a96e', '#d4820a', '#9c7a45', '#e05c00', '#b88e3e'];
    for (let i = 0; i < count; i++) {
      const color = dustColors[Math.floor(Math.random() * dustColors.length)];
      // Make particles tiny and very faint to look like drifting sand
      const p = new Particle(null, null, color, false);
      p.size = Math.random() * 1.8 + 0.4;
      p.alpha = Math.random() * 0.25 + 0.05;
      p.speedX = Math.random() * 0.6 - 0.1;  // slight rightward drift like desert wind
      p.speedY = Math.random() * -0.3 - 0.1;
      particles.push(p);
    }
  }

  function triggerConfetti() {
    // Desert victory: golden coins, amber sparks, sunset orange, bone-white
    const colors = ['#d4a017', '#e05c00', '#ffcc44', '#f5e6c8', '#c8a96e', '#ff8c00'];
    for (let i = 0; i < 160; i++) {
      const color = colors[Math.floor(Math.random() * colors.length)];
      particles.push(new Particle(
        Math.random() * canvas.width,
        Math.random() * (canvas.height * 0.45),
        color,
        true
      ));
    }
  }

  function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.update();
      p.draw();
      
      // Remove dead confetti particles
      if (p.isConfetti && p.alpha <= 0) {
        particles.splice(i, 1);
      }
    }
    
    // Replenish background dust particles
    const bgCount = particles.filter(p => !p.isConfetti).length;
    const targetCount = Math.min(55, Math.floor((canvas.width * canvas.height) / 25000));
    if (bgCount < targetCount) {
      const dustColors = ['#c8a96e', '#d4820a', '#9c7a45', '#e05c00', '#b88e3e'];
      const color = dustColors[Math.floor(Math.random() * dustColors.length)];
      const p = new Particle(null, canvas.height, color, false);
      p.size = Math.random() * 1.8 + 0.4;
      p.alpha = Math.random() * 0.2 + 0.05;
      p.speedX = Math.random() * 0.6 - 0.1;
      p.speedY = Math.random() * -0.3 - 0.1;
      particles.push(p);
    }

    animationFrameId = requestAnimationFrame(animateParticles);
  }

  // --- Audio Synthesis (Web Audio API) ---
  function initAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  // Play natural "clack" stone hit sound
  function playStoneSound() {
    if (!audioCtx) return;
    
    const now = audioCtx.currentTime;
    
    // High-pitched click component
    const clickOsc = audioCtx.createOscillator();
    const clickGain = audioCtx.createGain();
    clickOsc.type = 'sine';
    clickOsc.frequency.setValueAtTime(1400, now);
    clickOsc.frequency.exponentialRampToValueAtTime(800, now + 0.02);
    
    clickGain.gain.setValueAtTime(0.15, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
    
    clickOsc.connect(clickGain);
    clickGain.connect(audioCtx.destination);
    
    // Deep wood resonating component
    const resonanceOsc = audioCtx.createOscillator();
    const resonanceGain = audioCtx.createGain();
    resonanceOsc.type = 'triangle';
    resonanceOsc.frequency.setValueAtTime(320, now);
    resonanceOsc.frequency.exponentialRampToValueAtTime(180, now + 0.08);
    
    resonanceGain.gain.setValueAtTime(0.4, now);
    resonanceGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    
    resonanceOsc.connect(resonanceGain);
    resonanceGain.connect(audioCtx.destination);
    
    clickOsc.start(now);
    clickOsc.stop(now + 0.03);
    resonanceOsc.start(now);
    resonanceOsc.stop(now + 0.15);
  }

  // Play ascending synth chime for win
  function playWinSound() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25]; // C4, E4, G4, C5, E5
    
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      
      const startTime = now + idx * 0.12;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.2, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.4);
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.start(startTime);
      osc.stop(startTime + 0.45);
    });
  }

  // Play descending synthesizer tone for lose
  function playLoseSound() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const notes = [311.13, 277.18, 233.08, 196.00]; // Eb4, Db4, Bb3, G3
    
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.18);
      
      const startTime = now + idx * 0.18;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.15, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.5);
      
      // Low pass filter to make it warmer/melancholic
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 500;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.start(startTime);
      osc.stop(startTime + 0.55);
    });
  }

  // --- Screen Controls ---
  function changeScreen(screenId) {
    // Hide all screens
    document.querySelectorAll('.screen').forEach(scr => {
      scr.classList.remove('active');
    });

    // Show selected screen
    const target = document.getElementById(screenId);
    if (screenId === 'result-screen') {
      // Keep game screen visible underneath result overlay
      gameScreen.classList.add('active');
      target.classList.add('active');
    } else {
      target.classList.add('active');
    }
  }

  // --- Game Engine Helpers ---
  
  // Format elapsed time MM:SS
  function formatElapsedTime() {
    if (!startTime) return "00:00";
    const elapsedMs = Date.now() - startTime;
    const totalSecs = Math.floor(elapsedMs / 1000);
    const mins = String(Math.floor(totalSecs / 60)).padStart(2, '0');
    const secs = String(totalSecs % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  // Initialize board and start a new game
  function initGame() {
    board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(0));
    currentPlayer = 1; // User starts first
    gameActive = true;
    moveCount = 0;
    winningCells = [];
    startTime = Date.now();
    
    // Clear timer
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      // We can output time somewhere or update stats, but simple timer tracking is done.
    }, 1000);

    // Update Turn Indicator UI
    updateTurnIndicatorUI();

    // Render Board Grid
    gameBoard.innerHTML = '';
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const cell = document.createElement('div');
        cell.className = 'board-cell empty user-turn';
        cell.dataset.row = r;
        cell.dataset.col = c;
        cell.id = `cell-${r}-${c}`;
        
        cell.addEventListener('click', () => handleCellClick(r, c));
        gameBoard.appendChild(cell);
      }
    }
  }

  // Toggle active player styling & update sidebar labels
  function updateTurnIndicatorUI() {
    const p1Name  = document.getElementById('p1-name');
    const p1Label = document.getElementById('p1-label');
    const p2Name  = document.getElementById('p2-name');
    const p2Label = document.getElementById('p2-label');

    if (gameMode === 'vs-player') {
      if (p1Name)  p1Name.textContent  = '⚔️ 플레이어 1 (흑)';
      if (p2Name)  p2Name.textContent  = '🤍 플레이어 2 (백)';
      if (p1Label) p1Label.textContent = currentPlayer === 1 ? '🟤 당신의 차례!' : '대기 중...';
      if (p2Label) p2Label.textContent = currentPlayer === 2 ? '⚪ 당신의 차례!' : '대기 중...';
    } else {
      if (p1Name)  p1Name.textContent  = '⚔️ 용사 (YOU)';
      if (p2Name)  p2Name.textContent  = '💀 야만인 (AI)';
      if (p1Label) p1Label.textContent = currentPlayer === 1 ? 'YOUR TURN' : 'WAITING...';
      if (p2Label) p2Label.textContent = currentPlayer === 2 ? 'THINKING...' : 'WAITING...';
    }

    if (currentPlayer === 1) {
      playerUser.classList.add('active');
      playerCpu.classList.remove('active');
      // 플레이어1 턴: user-turn 클래스 (흑돌 미리보기)
      document.querySelectorAll('.board-cell.empty').forEach(cell => {
        cell.classList.add('user-turn');
        cell.classList.remove('player2-turn');
      });
    } else {
      playerUser.classList.remove('active');
      playerCpu.classList.add('active');
      if (gameMode === 'vs-player') {
        // 플레이어2 턴: player2-turn 클래스 (백돌 미리보기) — 클릭 가능!
        document.querySelectorAll('.board-cell.empty').forEach(cell => {
          cell.classList.remove('user-turn');
          cell.classList.add('player2-turn');
        });
      } else {
        // AI 턴: 호버 비활성
        document.querySelectorAll('.board-cell.empty').forEach(cell => {
          cell.classList.remove('user-turn');
          cell.classList.remove('player2-turn');
        });
      }
    }
  }

  // Handles click events on board cells
  function handleCellClick(r, c) {
    if (!gameActive) return;
    if (board[r][c] !== 0) return;
    // vs-cpu 모드에서는 AI 턴(player 2)에 클릭 차단
    if (gameMode === 'vs-cpu' && currentPlayer !== 1) return;

    initAudio();
    placeStone(r, c, currentPlayer);
  }

  // Places a stone, checks for wins, triggers turn changes
  function placeStone(r, c, player) {
    board[r][c] = player;
    moveCount++;
    
    playStoneSound();

    // Render Stone on UI
    const cell = document.getElementById(`cell-${r}-${c}`);
    cell.classList.remove('empty', 'user-turn', 'player2-turn');
    
    const stone = document.createElement('div');
    stone.className = player === 1 ? 'stone stone-cyan' : 'stone stone-magenta';
    cell.appendChild(stone);

    // Check Win
    if (checkWin(r, c, player)) {
      endGame(player);
      return;
    }

    // Check Draw
    if (moveCount >= BOARD_SIZE * BOARD_SIZE) {
      endGame(0);
      return;
    }

    // Next Turn
    currentPlayer = player === 1 ? 2 : 1;
    updateTurnIndicatorUI();

    // Trigger AI only in vs-cpu mode
    if (gameActive && currentPlayer === 2 && gameMode === 'vs-cpu') {
      setTimeout(makeComputerMove, 600);
    }
  }

  // Checks win condition from the last placed stone
  function checkWin(r, c, player) {
    const directions = [
      [0, 1],   // Horizontal (Right)
      [1, 0],   // Vertical (Down)
      [1, 1],   // Diagonal Down-Right
      [1, -1]   // Diagonal Up-Right
    ];

    for (let [dr, dc] of directions) {
      let cellsInLine = [{ r, c }];
      
      // Look forward
      let i = 1;
      while (true) {
        let nr = r + i * dr;
        let nc = c + i * dc;
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === player) {
          cellsInLine.push({ r: nr, c: nc });
          i++;
        } else {
          break;
        }
      }
      
      // Look backward
      i = 1;
      while (true) {
        let nr = r - i * dr;
        let nc = c - i * dc;
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === player) {
          cellsInLine.push({ r: nr, c: nc });
          i++;
        } else {
          break;
        }
      }

      if (cellsInLine.length >= 5) {
        winningCells = cellsInLine;
        return true;
      }
    }
    
    return false;
  }

  // Highlight winning row cells
  function highlightWinningRow() {
    winningCells.forEach(({ r, c }) => {
      const cell = document.getElementById(`cell-${r}-${c}`);
      if (cell) {
        cell.classList.add('winner-cell');
      }
    });
  }

  // End game state and trigger result modals
  function endGame(winner) {
    gameActive = false;
    clearInterval(timerInterval);

    // Disable all hover triggers
    document.querySelectorAll('.board-cell').forEach(cell => {
      cell.classList.remove('user-turn');
    });

    const elapsed = formatElapsedTime();

    // Prepare Result UI
    statTurns.textContent = moveCount;
    statTime.textContent = elapsed;

    const resultIcon = document.getElementById('result-icon');

    if (winner === 1) {
      resultIcon.textContent = '🏆';
      resultTitle.className = "result-title user-won";
      highlightWinningRow();

      if (gameMode === 'vs-player') {
        resultTitle.textContent = "PLAYER 1 WINS!";
        resultMessage.textContent = "플레이어 1이 황야를 제패하였습니다! 🖤 흑돌의 승리!";
      } else {
        resultTitle.textContent = "VICTORY!";
        resultMessage.textContent = "황야를 제패하셨습니다! 전설의 사냥꾼으로 기억될 것입니다.";
      }

      setTimeout(() => {
        playWinSound();
        triggerConfetti();
        changeScreen('result-screen');
      }, 800);

    } else if (winner === 2) {
      resultIcon.textContent = '🏆';
      highlightWinningRow();

      if (gameMode === 'vs-player') {
        resultTitle.textContent = "PLAYER 2 WINS!";
        resultTitle.className = "result-title user-won";
        resultMessage.textContent = "플레이어 2가 황야를 제패하였습니다! 🤍 백돌의 승리!";
        setTimeout(() => {
          playWinSound();
          triggerConfetti();
          changeScreen('result-screen');
        }, 800);
      } else {
        resultTitle.textContent = "DEFEATED!";
        resultTitle.className = "result-title cpu-won";
        resultMessage.textContent = "야만인에게 무릎을 꿇었습니다. 복수의 기회를 노려보세요!";
        resultIcon.textContent = '💀';
        setTimeout(() => {
          playLoseSound();
          changeScreen('result-screen');
        }, 800);
      }

    } else {
      resultIcon.textContent = '🤝';
      resultTitle.textContent = "DRAW!";
      resultTitle.className = "result-title draw";
      resultMessage.textContent = "황야의 땅이 가득 찼습니다. 이번 대결은 무승부입니다.";

      setTimeout(() => {
        changeScreen('result-screen');
      }, 800);
    }
  }

  // --- Computer AI Heuristic Algorithms ---

  function makeComputerMove() {
    if (!gameActive) return;

    let bestScore = -Infinity;
    let bestMoves = [];

    // Evaluate each empty board cell
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (board[r][c] !== 0) continue;

        // Scoring: Computer's offensive potential + defense block potential
        const compOffensive = evaluateCell(r, c, 2);
        const playerDefensive = evaluateCell(r, c, 1);
        
        // Weight self-win/offensive slightly higher than block,
        // but block should still be very strong to prevent user 4s and 3s.
        const combinedScore = compOffensive * 1.0 + playerDefensive * 0.85;

        if (combinedScore > bestScore) {
          bestScore = combinedScore;
          bestMoves = [{ r, c }];
        } else if (combinedScore === bestScore) {
          bestMoves.push({ r, c });
        }
      }
    }

    // Pick one of the best moves (prefer center cells if tied)
    let selectedMove = null;
    if (bestMoves.length > 0) {
      let minDistanceToCenter = Infinity;
      const center = (BOARD_SIZE - 1) / 2;

      bestMoves.forEach(move => {
        const dist = Math.pow(move.r - center, 2) + Math.pow(move.c - center, 2);
        if (dist < minDistanceToCenter) {
          minDistanceToCenter = dist;
          selectedMove = move;
        }
      });
    }

    // Safe fallbacks
    if (!selectedMove && bestMoves.length > 0) {
      selectedMove = bestMoves[Math.floor(Math.random() * bestMoves.length)];
    }

    if (selectedMove) {
      placeStone(selectedMove.r, selectedMove.c, 2);
    }
  }

  /**
   * Evaluate potential score of placing a stone of playerColor at cell (r, c)
   * Sliding window score across 4 directions
   */
  function evaluateCell(r, c, playerColor) {
    const opponentColor = playerColor === 1 ? 2 : 1;
    let totalScore = 0;
    
    const directions = [
      [0, 1],   // Horizontal
      [1, 0],   // Vertical
      [1, 1],   // Diagonal Down-Right
      [1, -1]   // Diagonal Up-Right
    ];

    for (let [dr, dc] of directions) {
      // Check all 5 possible sliding windows of size 5 containing cell (r, c)
      // A window is defined by starting index offset from -4 to 0
      for (let offset = -4; offset <= 0; offset++) {
        let isWindowValid = true;
        let selfStonesCount = 0;
        
        for (let step = 0; step < 5; step++) {
          const checkR = r + (offset + step) * dr;
          const checkC = c + (offset + step) * dc;
          
          // Check boundary
          if (checkR < 0 || checkR >= BOARD_SIZE || checkC < 0 || checkC >= BOARD_SIZE) {
            isWindowValid = false;
            break;
          }
          
          const val = board[checkR][checkC];
          
          // If the cell in the window is occupied by the opponent, this window is blocked
          // (it can never form a consecutive 5 for playerColor)
          if (val === opponentColor) {
            isWindowValid = false;
            break;
          }
          
          // Count stones of the color we are evaluating
          // Note: (r, c) is empty now, so we only count other stones already on the board
          if (val === playerColor) {
            selfStonesCount++;
          }
        }

        if (isWindowValid) {
          // Weight calculation based on count of stones already in the 5-cell window
          // If we place a stone, we will have (selfStonesCount + 1) stones.
          switch (selfStonesCount) {
            case 4: // Will make 5 in a row: WIN IMMEDIATELY
              totalScore += 100000;
              break;
            case 3: // Will make 4 in a row: HIGH PRIORITY (Open/Half-open 4)
              totalScore += 5000;
              break;
            case 2: // Will make 3 in a row: MEDIUM PRIORITY
              totalScore += 200;
              break;
            case 1: // Will make 2 in a row: LOW PRIORITY
              totalScore += 25;
              break;
            case 0: // Empty 5-window
              totalScore += 2;
              break;
          }
        }
      }
    }
    
    return totalScore;
  }

  // --- Button Action Handlers ---

  function startGameWithMode(mode) {
    gameMode = mode;
    initAudio();
    initGame();
    changeScreen('game-screen');
  }

  btnVsCpu.addEventListener('click', () => startGameWithMode('vs-cpu'));
  btnVsPlayer.addEventListener('click', () => startGameWithMode('vs-player'));

  btnReset.addEventListener('click', () => {
    initGame();
  });

  btnHome.addEventListener('click', () => {
    gameActive = false;
    clearInterval(timerInterval);
    changeScreen('intro-screen');
  });

  btnReplay.addEventListener('click', () => {
    initGame();
    changeScreen('game-screen');
  });

  btnResultHome.addEventListener('click', () => {
    changeScreen('intro-screen');
  });

  // --- Startup ---
  initBackgroundParticles();
  animateParticles();
});
