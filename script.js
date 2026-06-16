const board = document.getElementById('board');
const statusText = document.getElementById('status');
const restartBtn = document.getElementById('restartBtn');
const newGameBtn = document.getElementById('newGameBtn');
const toggleTheme = document.getElementById('toggleTheme');
const toggleAiBtn = document.getElementById('toggleAiBtn');
const togglePvPBtn = document.getElementById('togglePvPBtn');
const toggleEndlessBtn = document.getElementById('toggleEndlessBtn');
const difficultySelect = document.getElementById('difficulty');
const gridSizeSelect = document.getElementById('gridSize');
const playerXScoreEl = document.getElementById('playerXScore');
const playerOScoreEl = document.getElementById('playerOScore');
const aiScoreEl = document.getElementById('aiScore');
const backgroundUpload = document.getElementById('backgroundUpload');
const uploadBackgroundBtn = document.getElementById('uploadBackgroundBtn');
const resetBackgroundBtn = document.getElementById('resetBackgroundBtn');
const xImageUpload = document.getElementById('xImageUpload');
const uploadXImageBtn = document.getElementById('uploadXImageBtn');
const oImageUpload = document.getElementById('oImageUpload');
const uploadOImageBtn = document.getElementById('uploadOImageBtn');
const xMarkPreset = document.getElementById('xMarkPreset');
const oMarkPreset = document.getElementById('oMarkPreset');
const fpsSelect = document.getElementById('fpsSelect');

let gridSize = 3;
let cells = Array(gridSize * gridSize).fill(null);
let currentPlayer = 'X';
let gameActive = true;
let playerXScore = 0;
let playerOScore = 0;
let aiScore = 0;
let aiEnabled = true;
let pvpEnabled = false;
let endlessEnabled = false;
let aiWaitTimer = null;
let endlessTimer = null;
let winTimeout = null;
let customBackground = '';
let markImages = { X: '', O: '' };
let markPresets = { X: 'X', O: 'O' };
let targetFps = 60;
let lastFrameTime = 0;

// Customization localStorage keys are kept separate from scores/theme to avoid migrations.
const customizationKeys = {
  background: 'ttt_custom_background',
  xImage: 'ttt_custom_x_image',
  oImage: 'ttt_custom_o_image',
  xPreset: 'ttt_custom_x_preset',
  oPreset: 'ttt_custom_o_preset',
  fps: 'ttt_custom_fps'
};

function gameLoop(currentTime) {
  requestAnimationFrame(gameLoop);
  
  const secondsSinceLastFrame = (currentTime - lastFrameTime) / 1000;
  if (secondsSinceLastFrame < 1 / targetFps) return;
  
  lastFrameTime = currentTime;
  // Visual updates are handled by the browser/CSS, 
  // but we can add logic here if we had more manual animations.
}
requestAnimationFrame(gameLoop);

function getWinningCombos(size) {
  const combos = [];
  // Rows
  for (let r = 0; r < size; r++) combos.push([...Array(size)].map((_, i) => r * size + i));
  // Cols
  for (let c = 0; c < size; c++) combos.push([...Array(size)].map((_, i) => i * size + c));
  // Diagonals
  combos.push([...Array(size)].map((_, i) => i * size + i));
  combos.push([...Array(size)].map((_, i) => i * size + (size - 1 - i)));
  return combos;
}

let winningCombos = getWinningCombos(gridSize);

function safeSetStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    alert('That image is too large to save. Try a smaller file.');
  }
}

function readImageFile(file, allowedTypes, onLoad) {
  if (!file) return;

  const extensionTypeMap = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    svg: 'image/svg+xml'
  };
  const extension = file.name.split('.').pop().toLowerCase();
  const extensionType = extensionTypeMap[extension];
  const typeIsAllowed = allowedTypes.includes(file.type);
  const extensionIsAllowed = extensionType && allowedTypes.includes(extensionType);

  if (!typeIsAllowed && !extensionIsAllowed) {
    alert('Please choose a supported image file.');
    return;
  }

  const reader = new FileReader();
  reader.onload = () => onLoad(reader.result);
  reader.readAsDataURL(file);
}

function applyCustomBackground() {
  if (customBackground) {
    document.body.classList.add('custom-background');
    document.body.style.backgroundImage = `url("${customBackground}")`;
  } else {
    document.body.classList.remove('custom-background');
    document.body.style.backgroundImage = '';
  }
}

function getMarkDisplay(player) {
  if (markImages[player]) {
    return { type: 'image', value: markImages[player] };
  }

  return { type: 'text', value: markPresets[player] || player };
}

function renderCellMark(cell, player) {
  cell.replaceChildren();

  if (!player) return;

  const mark = getMarkDisplay(player);
  if (mark.type === 'image') {
    const img = document.createElement('img');
    img.className = 'mark-image';
    img.src = mark.value;
    img.alt = `${player} mark`;
    cell.appendChild(img);
    return;
  }

  const span = document.createElement('span');
  span.className = 'mark';
  span.textContent = mark.value;
  cell.appendChild(span);
}

function saveCustomization() {
  safeSetStorage(customizationKeys.background, customBackground);
  safeSetStorage(customizationKeys.xImage, markImages.X);
  safeSetStorage(customizationKeys.oImage, markImages.O);
  safeSetStorage(customizationKeys.xPreset, markPresets.X);
  safeSetStorage(customizationKeys.oPreset, markPresets.O);
  safeSetStorage(customizationKeys.fps, targetFps);
}

function loadCustomization() {
  customBackground = localStorage.getItem(customizationKeys.background) || '';
  markImages.X = localStorage.getItem(customizationKeys.xImage) || '';
  markImages.O = localStorage.getItem(customizationKeys.oImage) || '';
  markPresets.X = localStorage.getItem(customizationKeys.xPreset) || 'X';
  markPresets.O = localStorage.getItem(customizationKeys.oPreset) || 'O';
  targetFps = parseInt(localStorage.getItem(customizationKeys.fps)) || 60;

  xMarkPreset.value = markPresets.X;
  oMarkPreset.value = markPresets.O;
  fpsSelect.value = targetFps;
  applyCustomBackground();
}

fpsSelect.onchange = () => {
  targetFps = parseInt(fpsSelect.value);
  saveCustomization();
};

function updateBoardLayout() {
  const layoutBySize = {
    3: { gap: '12px', radius: '20px', mark: '4.5rem' },
    4: { gap: '10px', radius: '16px', mark: '3.4rem' },
    5: { gap: '8px', radius: '13px', mark: '2.7rem' }
  };
  const layout = layoutBySize[gridSize] || layoutBySize[3];

  board.style.setProperty('--grid-size', gridSize);
  board.style.setProperty('--board-gap', layout.gap);
  board.style.setProperty('--cell-radius', layout.radius);
  board.style.setProperty('--mark-size', layout.mark);
}

function renderBoard() {
  if (board.children.length !== cells.length) {
    board.innerHTML = '';
    cells.forEach((val, i) => {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.index = i;
      board.appendChild(cell);
    });
  }
  
  cells.forEach((val, i) => {
    const cell = board.children[i];
    if (val) cell.dataset.value = val;
    else delete cell.dataset.value;
    renderCellMark(cell, val);
    cell.classList.remove('winner', 'draw', 'fade-out');
  });
}

function checkWinner(boardState = cells) {
  for (let combo of winningCombos) {
    const first = boardState[combo[0]];
    if (first && combo.every(i => boardState[i] === first)) {
      return { winner: first, combo };
    }
  }
  if (boardState.every(cell => cell)) return { winner: 'Draw' };
  return null;
}

function updateStatus(result) {
  clearTimeout(winTimeout);
  if (!result) {
    statusText.textContent = `Player ${currentPlayer}'s turn`;
    return;
  }
  gameActive = false;
  if (result.winner === 'Draw') {
    if (endlessEnabled) {
      triggerAutoEndless();
      return;
    }
    statusText.textContent = "It's a draw!";
    winTimeout = setTimeout(() => document.querySelectorAll('.cell').forEach(c => c.classList.add('draw')), 300);
  } else {
    statusText.textContent = `${result.winner === 'X' ? 'Player X' : (pvpEnabled ? 'Player O' : 'AI')} wins!`;
    if (result.winner === 'X') playerXScore++;
    else if (result.winner === 'O' && pvpEnabled) playerOScore++;
    else aiScore++;

    playerXScoreEl.textContent = playerXScore;
    playerOScoreEl.textContent = playerOScore;
    aiScoreEl.textContent = aiScore;
    
    saveScores();

    winTimeout = setTimeout(() => {
      if (!gameActive) {
        result.combo.forEach(i => {
          const el = document.querySelector(`[data-index="${i}"]`);
          if (el) el.classList.add('winner');
        });
      }
    }, 300);
      
    // Trigger Confetti!
    if (window.confetti) {
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 },
        colors: result.winner === 'X' ? ['#ff7675', '#ff4757'] : ['#0984e3', '#1e90ff']
      });
    }
  }
}

function minimax(boardState, depth, isMaximizing, alpha = -Infinity, beta = Infinity, maxDepth = Infinity) {
  const winner = checkWinner(boardState);
  if (winner?.winner === 'O') return { score: 100 - depth };
  if (winner?.winner === 'X') return { score: depth - 100 };
  if (winner?.winner === 'Draw') return { score: 0 };
  if (depth >= maxDepth) return { score: evaluateBoard(boardState) };

  let bestMove;
  if (isMaximizing) {
    let maxEval = -Infinity;
    for (let i = 0; i < boardState.length; i++) {
      if (!boardState[i]) {
        boardState[i] = 'O';
        const evalScore = minimax(boardState, depth + 1, false, alpha, beta, maxDepth).score;
        boardState[i] = null;
        if (evalScore > maxEval || bestMove === undefined) {
          maxEval = evalScore;
          bestMove = i;
        }
        alpha = Math.max(alpha, evalScore);
        if (beta <= alpha) break;
      }
    }
    return { score: maxEval, index: bestMove };
  } else {
    let minEval = Infinity;
    for (let i = 0; i < boardState.length; i++) {
      if (!boardState[i]) {
        boardState[i] = 'X';
        const evalScore = minimax(boardState, depth + 1, true, alpha, beta, maxDepth).score;
        boardState[i] = null;
        if (evalScore < minEval || bestMove === undefined) {
          minEval = evalScore;
          bestMove = i;
        }
        beta = Math.min(beta, evalScore);
        if (beta <= alpha) break;
      }
    }
    return { score: minEval, index: bestMove };
  }
}

function evaluateBoard(boardState) {
  let score = 0;
  for (let combo of winningCombos) {
    const counts = { X: 0, O: 0, empty: 0 };
    combo.forEach(i => {
      if (boardState[i] === 'X') counts.X++;
      else if (boardState[i] === 'O') counts.O++;
      else counts.empty++;
    });
    
    if (counts.O > 0 && counts.X === 0) score += Math.pow(10, counts.O);
    if (counts.X > 0 && counts.O === 0) score -= Math.pow(10, counts.X);
  }
  return score;
}

function aiMove() {
  if (!aiEnabled || pvpEnabled || !gameActive) return;
  const empty = cells.map((val, i) => val ? null : i).filter(i => i !== null);
  if (empty.length === 0) return;

  let move;
  const difficulty = difficultySelect.value;
  let smartProbability = 0;

  if (difficulty === 'easy') {
    smartProbability = 0.3; 
  } else if (difficulty === 'medium') {
    smartProbability = 0.7;
  } else {
    smartProbability = 1.0;
  }

  const playSmart = Math.random() < smartProbability;

  if (playSmart) {
    if (gridSize === 3) {
      move = minimax(cells, 0, true).index;
    } else {
      // Use depth-limited minimax for larger grids to maintain performance
      const depthLimit = gridSize === 4 ? 4 : 3;
      move = minimax(cells, 0, true, -Infinity, Infinity, depthLimit).index;
    }
  } else {
    move = empty[Math.floor(Math.random() * empty.length)];
  }

  if (move !== undefined && move !== null) {
    cells[move] = 'O';
    renderBoard();
    const result = checkWinner();
    if (!result) currentPlayer = 'X';
    updateStatus(result);
  }
}

board.addEventListener('click', e => {
  if (!e.target.classList.contains('cell')) return;
  const i = e.target.dataset.index;

  if (!gameActive || cells[i]) return;
  if (currentPlayer === 'X') {
    cells[i] = 'X';
    currentPlayer = 'O';
  } else if (pvpEnabled && currentPlayer === 'O') {
    cells[i] = 'O';
    currentPlayer = 'X';
  } else return;
  renderBoard();
  let result = checkWinner();
  updateStatus(result);
  if (!result && aiEnabled && !pvpEnabled) {
    clearTimeout(aiWaitTimer);
    aiWaitTimer = setTimeout(aiMove, 400);
  }
});

restartBtn.onclick = () => {
  clearTimeout(aiWaitTimer);
  clearTimeout(endlessTimer);
  cells = Array(gridSize * gridSize).fill(null);
  currentPlayer = 'X';
  gameActive = true;
  winningCombos = getWinningCombos(gridSize);
  // Remove existing styles to reset animations properly
  document.querySelectorAll('.cell').forEach(c => {
    c.classList.remove('winner', 'draw', 'fade-out');
    delete c.dataset.value;
    c.replaceChildren();
  });
  renderBoard();
  updateStatus();
};

function saveScores() {
  localStorage.setItem('ttt_scores', JSON.stringify({ playerXScore, playerOScore, aiScore }));
}

function loadScores() {
  const saved = localStorage.getItem('ttt_scores');
  if (saved) {
    const scores = JSON.parse(saved);
    playerXScore = scores.playerXScore || 0;
    playerOScore = scores.playerOScore || 0;
    aiScore = scores.aiScore || 0;
    playerXScoreEl.textContent = playerXScore;
    playerOScoreEl.textContent = playerOScore;
    aiScoreEl.textContent = aiScore;
  }
}

function saveTheme(isDark) {
  localStorage.setItem('ttt_theme', isDark ? 'dark' : 'light');
}

function loadTheme() {
  const saved = localStorage.getItem('ttt_theme');
  if (saved === 'dark') {
    document.body.classList.add('dark');
  }
}

function updateModeUI() {
  toggleAiBtn.textContent = `AI: ${aiEnabled ? 'ON' : 'OFF'}`;
  togglePvPBtn.textContent = `PvP: ${pvpEnabled ? 'ON' : 'OFF'}`;
  
  const playerOBox = playerOScoreEl.parentElement;
  const aiBox = aiScoreEl.parentElement;
  
  playerOBox.style.opacity = pvpEnabled ? '1' : '0.4';
  aiBox.style.opacity = aiEnabled ? '1' : '0.4';
  playerOBox.style.filter = pvpEnabled ? 'none' : 'grayscale(100%)';
  aiBox.style.filter = aiEnabled ? 'none' : 'grayscale(100%)';
}

toggleAiBtn.onclick = () => {
  if (!aiEnabled) {
    aiEnabled = true;
    pvpEnabled = false;
  } else {
    aiEnabled = false;
    pvpEnabled = true;
  }
  updateModeUI();
  restartBtn.click();
};

togglePvPBtn.onclick = () => {
  if (!pvpEnabled) {
    pvpEnabled = true;
    aiEnabled = false;
  } else {
    pvpEnabled = false;
    aiEnabled = true;
  }
  updateModeUI();
  restartBtn.click();
};

toggleEndlessBtn.onclick = () => {
  endlessEnabled = !endlessEnabled;
  toggleEndlessBtn.textContent = `Endless: ${endlessEnabled ? 'ON' : 'OFF'}`;
  restartBtn.click();
};

function triggerAutoEndless() {
  const marksToRemove = gridSize === 3 ? 2 : (gridSize === 4 ? 4 : 6);
  
  statusText.textContent = `Endless! Auto-removing pieces...`;
  
  let xIndices = cells.map((v, i) => v === 'X' ? i : -1).filter(i => i !== -1);
  let oIndices = cells.map((v, i) => v === 'O' ? i : -1).filter(i => i !== -1);
  
  xIndices.sort(() => Math.random() - 0.5);
  oIndices.sort(() => Math.random() - 0.5);
  
  const toRemove = [
    ...xIndices.slice(0, marksToRemove),
    ...oIndices.slice(0, Math.min(marksToRemove, oIndices.length))
  ];
  
  toRemove.forEach(idx => {
    cells[idx] = null;
    const cellEl = document.querySelector(`[data-index="${idx}"]`);
    if(cellEl) cellEl.classList.add('fade-out');
  });
  
  endlessTimer = setTimeout(() => {
    renderBoard();
    gameActive = true;
    
    // Fair turn swapping: If a draw happened, it was O's turn that caused it usually.
    // We swap to give X a fresh start or maintain the flow correctly.
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';

    let result = checkWinner();
    updateStatus(result);
    if (!result && currentPlayer === 'O' && aiEnabled && !pvpEnabled) {
      clearTimeout(aiWaitTimer);
      aiWaitTimer = setTimeout(aiMove, 400);
    }
  }, 600);
}

gridSizeSelect.onchange = () => {
  gridSize = parseInt(gridSizeSelect.value);
  updateBoardLayout();
  restartBtn.click();
};

uploadBackgroundBtn.onclick = () => backgroundUpload.click();

backgroundUpload.onchange = () => {
  readImageFile(
    backgroundUpload.files[0],
    ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'],
    result => {
      customBackground = result;
      applyCustomBackground();
      saveCustomization();
      backgroundUpload.value = '';
    }
  );
};

resetBackgroundBtn.onclick = () => {
  customBackground = '';
  applyCustomBackground();
  saveCustomization();
};

uploadXImageBtn.onclick = () => xImageUpload.click();

xImageUpload.onchange = () => {
  readImageFile(
    xImageUpload.files[0],
    ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml'],
    result => {
      markImages.X = result;
      saveCustomization();
      renderBoard();
      xImageUpload.value = '';
    }
  );
};

uploadOImageBtn.onclick = () => oImageUpload.click();

oImageUpload.onchange = () => {
  readImageFile(
    oImageUpload.files[0],
    ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml'],
    result => {
      markImages.O = result;
      saveCustomization();
      renderBoard();
      oImageUpload.value = '';
    }
  );
};

xMarkPreset.onchange = () => {
  markPresets.X = xMarkPreset.value;
  markImages.X = '';
  saveCustomization();
  renderBoard();
};

oMarkPreset.onchange = () => {
  markPresets.O = oMarkPreset.value;
  markImages.O = '';
  saveCustomization();
  renderBoard();
};

// Navbar toggle
const menuToggle = document.getElementById("menuToggle");
const navbar = document.getElementById("navbar");

menuToggle.onclick = (e) => {
  e.stopPropagation(); // prevent closing immediately when button clicked
  navbar.classList.toggle("show");
  menuToggle.textContent = navbar.classList.contains("show") ? "✖ Close" : "☰ Menu";
};

// Close navbar when clicking outside
document.addEventListener("click", (e) => {
  if (navbar.classList.contains("show") && !navbar.contains(e.target) && e.target !== menuToggle) {
    navbar.classList.remove("show");
    menuToggle.textContent = "☰ Menu";
  }
});

newGameBtn.onclick = () => {
  playerXScore = 0;
  playerOScore = 0;
  aiScore = 0;
  playerXScoreEl.textContent = '0';
  playerOScoreEl.textContent = '0';
  aiScoreEl.textContent = '0';
  saveScores();
  restartBtn.click();
};

toggleTheme.onclick = () => {
  document.body.classList.toggle('dark');
  saveTheme(document.body.classList.contains('dark'));
};

loadTheme();
loadScores();
loadCustomization();
updateModeUI();
updateBoardLayout();
renderBoard();
updateStatus();
