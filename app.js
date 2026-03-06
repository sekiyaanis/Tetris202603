const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = {
  I: "#2ec4ff",
  O: "#ffd166",
  T: "#b56dff",
  S: "#5dd39e",
  Z: "#ff6b6b",
  J: "#4d7dff",
  L: "#ff9f43"
};

const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ],
  O: [
    [1, 1],
    [1, 1]
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0]
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0]
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0]
  ]
};

const SCORE_TABLE = [0, 100, 300, 500, 800];

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const linesEl = document.getElementById("lines");
const levelEl = document.getElementById("level");
const statusEl = document.getElementById("status");

let board;
let current;
let score;
let lines;
let level;
let gameOver;
let paused;
let started;
let dropTimer;
let dropInterval;
let lastTime;

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function randomType() {
  const types = Object.keys(SHAPES);
  return types[Math.floor(Math.random() * types.length)];
}

function cloneMatrix(matrix) {
  return matrix.map((row) => row.slice());
}

function spawnPiece() {
  const type = randomType();
  const matrix = cloneMatrix(SHAPES[type]);
  const x = Math.floor((COLS - matrix[0].length) / 2);
  return { type, matrix, x, y: -1 };
}

function rotateMatrix(matrix) {
  const size = matrix.length;
  const rotated = Array.from({ length: size }, () => Array(size).fill(0));
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      rotated[x][size - 1 - y] = matrix[y][x];
    }
  }
  return rotated;
}

function collides(piece, dx = 0, dy = 0, testMatrix = piece.matrix) {
  for (let y = 0; y < testMatrix.length; y += 1) {
    for (let x = 0; x < testMatrix[y].length; x += 1) {
      if (!testMatrix[y][x]) {
        continue;
      }
      const nx = piece.x + x + dx;
      const ny = piece.y + y + dy;
      if (nx < 0 || nx >= COLS || ny >= ROWS) {
        return true;
      }
      if (ny >= 0 && board[ny][nx]) {
        return true;
      }
    }
  }
  return false;
}

function mergePiece() {
  current.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (!value) {
        return;
      }
      const by = current.y + y;
      const bx = current.x + x;
      if (by >= 0) {
        board[by][bx] = current.type;
      }
    });
  });
}

function clearLines() {
  let cleared = 0;
  for (let y = ROWS - 1; y >= 0; y -= 1) {
    if (board[y].every((cell) => cell !== 0)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(0));
      cleared += 1;
      y += 1;
    }
  }

  if (cleared > 0) {
    lines += cleared;
    score += SCORE_TABLE[cleared] * level;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 900 - (level - 1) * 70);
  }
}

function hardDrop() {
  while (!collides(current, 0, 1)) {
    current.y += 1;
    score += 2;
  }
  lockPiece();
}

function lockPiece() {
  mergePiece();
  clearLines();
  current = spawnPiece();
  if (collides(current)) {
    gameOver = true;
    statusEl.textContent = "Game Over (R to restart)";
  }
}

function move(dx) {
  if (!collides(current, dx, 0)) {
    current.x += dx;
  }
}

function softDrop() {
  if (!collides(current, 0, 1)) {
    current.y += 1;
    score += 1;
  } else {
    lockPiece();
  }
}

function rotate() {
  const rotated = rotateMatrix(current.matrix);
  if (!collides(current, 0, 0, rotated)) {
    current.matrix = rotated;
    return;
  }
  if (!collides(current, -1, 0, rotated)) {
    current.x -= 1;
    current.matrix = rotated;
    return;
  }
  if (!collides(current, 1, 0, rotated)) {
    current.x += 1;
    current.matrix = rotated;
  }
}

function drawCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
  ctx.strokeStyle = "rgba(255,255,255,0.15)";
  ctx.strokeRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
}

function drawBoard() {
  ctx.fillStyle = "#0b0f1b";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      if (board[y][x]) {
        drawCell(x, y, COLORS[board[y][x]]);
      }
    }
  }

  current.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (!value) {
        return;
      }
      const px = current.x + x;
      const py = current.y + y;
      if (py >= 0) {
        drawCell(px, py, COLORS[current.type]);
      }
    });
  });
}

function updateHud() {
  scoreEl.textContent = String(score);
  linesEl.textContent = String(lines);
  levelEl.textContent = String(level);
}

function togglePause() {
  if (!started || gameOver) {
    return;
  }
  paused = !paused;
  statusEl.textContent = paused ? "Paused" : "Playing";
}

function resetGame() {
  board = createBoard();
  current = spawnPiece();
  score = 0;
  lines = 0;
  level = 1;
  gameOver = false;
  paused = false;
  started = false;
  dropTimer = 0;
  dropInterval = 900;
  lastTime = 0;
  updateHud();
  drawBoard();
  statusEl.textContent = "Press any arrow key to start";
}

function gameLoop(time = 0) {
  const delta = time - lastTime;
  lastTime = time;

  if (started && !paused && !gameOver) {
    dropTimer += delta;
    if (dropTimer > dropInterval) {
      softDrop();
      dropTimer = 0;
    }
    updateHud();
  }

  drawBoard();
  requestAnimationFrame(gameLoop);
}

document.addEventListener("keydown", (event) => {
  if (event.code === "KeyR") {
    resetGame();
    return;
  }

  if (!started && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.code)) {
    started = true;
    statusEl.textContent = "Playing";
  }

  if (event.code === "KeyP") {
    togglePause();
    return;
  }

  if (!started || paused || gameOver) {
    return;
  }

  switch (event.code) {
    case "ArrowLeft":
      move(-1);
      break;
    case "ArrowRight":
      move(1);
      break;
    case "ArrowDown":
      softDrop();
      dropTimer = 0;
      break;
    case "ArrowUp":
      rotate();
      break;
    case "Space":
      event.preventDefault();
      hardDrop();
      dropTimer = 0;
      break;
    default:
      break;
  }

  updateHud();
});

resetGame();
requestAnimationFrame(gameLoop);
