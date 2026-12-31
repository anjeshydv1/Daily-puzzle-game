const WORDS = [
  "APPLE", "BRAVE", "CHARM", "DREAM", "EARTH", "FLAME", "GLOWN", "HEART",
  "IVORY", "JELLY", "KIOSK", "LEMON", "MAPLE", "NOBLE", "OCEAN", "PIANO",
  "QUEST", "RIVER", "STONE", "TRAIL", "UNITY", "VIVID", "WATER", "YOUNG",
  "ZEBRA", "MANGO", "PLANT", "SPARK", "LIGHT", "CLOUD", "BLOOM", "SMILE"
];

const VALID_WORDS = new Set([
  ...WORDS,
  "ABOUT","ABOVE","ACTOR","ACUTE","ALIVE","ALONG","ANGER","APRON","ARGUE","ARISE","AUDIO","BADGE","BASIN","BEACH","BEGAN","BEGIN","BEING","BLACK","BLEND","BRAIN","BREAD","BREAK","BRICK","BRING","BROWN","BUILD","CABIN","CANDY","CAUSE","CHAIR","CHEST","CHILD","CLEAR","CLOSE","CORAL","CRANE","CROWN","CYCLE","DANCE","DEPOT","DOING","DOVE","DRIVE","ELDER","ENJOY","ENTER","ENTRY","EXACT","FENCE","FIELD","FINAL","FIRST","FLOOD","FOCUS","FORCE","FRAME","FRUIT","GIANT","GLASS","GRADE","GRAPE","GREEN","GROUP","GUARD","GUESS","HAPPY","HORSE","HOTEL","HOUSE","HUMAN","IDEAL","IMAGE","INNER","IRIS","KNIFE","LAUGH","LAYER","LEARN","LEVEL","LOCAL","LUCKY","MAGIC","MARCH","MATCH","METAL","MODEL","MONTH","MOUSE","MOUTH","MOVIE","MUSIC","NIGHT","NURSE","OTHER","PAUSE","PEACE","PHASE","PLACE","POWER","PRICE","PRIDE","PRIZE","PROUD","QUEEN","QUICK","QUIET","RADIO","RAINY","ROAST","ROUND","ROUTE","ROYAL","SCALE","SCENE","SCOPE","SCORE","SHAPE","SHARE","SHARP","SHEET","SHELL","SHIFT","SHINE","SHORE","SHORT","SHOUT","SIGHT","SINCE","SKILL","SLEEP","SLOPE","SMALL","SMART","SOLAR","SOUND","SPACE","SPEAK","SPELL","SPOON","SPORT","STAGE","STAND","START","STEAM","STEEP","STILL","STORM","STORY","STYLE","SUGAR","SUPER","SWEET","TABLE","TASTE","THANK","THEME","THERE","THING","THREE","TIGER","TITLE","TODAY","TOPIC","TOTAL","TOUCH","TOWER","TRAIN","TREND","TRUCK","TRULY","TULIP","UPPER","URBAN","VALUE","VIDEO","VISIT","VOICE","WAVE","WHEEL","WHITE","WHOLE","WOMAN","WORLD","WORTH","WRITE","WRONG"
]);

const board = document.querySelector("#board");
const keyboard = document.querySelector("#keyboard");
const message = document.querySelector("#message");
const attemptNumber = document.querySelector("#attemptNumber");
const helpDialog = document.querySelector("#helpDialog");
const statsDialog = document.querySelector("#statsDialog");

const ROWS = 6;
const COLS = 5;
let currentRow = 0;
let currentGuess = "";
let finished = false;
let tileStates = {};

const today = new Date();
const dateKey = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
const seed = Math.floor(new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() / 86400000);
const solution = WORDS[seed % WORDS.length];

document.querySelector("#puzzleDate").textContent = today.toLocaleDateString("en-US", {
  month: "long", day: "numeric", year: "numeric"
});

function createBoard() {
  for (let i = 0; i < ROWS * COLS; i++) {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.setAttribute("aria-label", "empty");
    board.appendChild(tile);
  }
}

const keyboardRows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
function createKeyboard() {
  keyboardRows.forEach((row, index) => {
    const rowElement = document.createElement("div");
    rowElement.className = "key-row";
    if (index === 2) rowElement.appendChild(makeKey("ENTER", "wide"));
    [...row].forEach(letter => rowElement.appendChild(makeKey(letter)));
    if (index === 2) rowElement.appendChild(makeKey("BACK", "wide"));
    keyboard.appendChild(rowElement);
  });
}

function makeKey(label, extraClass = "") {
  const key = document.createElement("button");
  key.type = "button";
  key.className = `key ${extraClass}`;
  key.dataset.key = label;
  key.textContent = label === "BACK" ? "⌫" : label;
  key.setAttribute("aria-label", label === "BACK" ? "Backspace" : label);
  key.addEventListener("click", () => handleKey(label));
  return key;
}

function handleKey(key) {
  if (finished) return;
  if (key === "ENTER") submitGuess();
  else if (key === "BACK") deleteLetter();
  else if (/^[A-Z]$/.test(key)) addLetter(key);
}

function addLetter(letter) {
  if (currentGuess.length >= COLS) return;
  const index = currentRow * COLS + currentGuess.length;
  const tile = board.children[index];
  tile.textContent = letter;
  tile.classList.add("filled");
  tile.setAttribute("aria-label", letter);
  currentGuess += letter;
}

function deleteLetter() {
  if (!currentGuess.length) return;
  currentGuess = currentGuess.slice(0, -1);
  const index = currentRow * COLS + currentGuess.length;
  const tile = board.children[index];
  tile.textContent = "";
  tile.classList.remove("filled");
  tile.setAttribute("aria-label", "empty");
}

function submitGuess() {
  if (currentGuess.length !== COLS) {
    showMessage("Not enough letters");
    shakeRow();
    return;
  }
  if (!VALID_WORDS.has(currentGuess)) {
    showMessage("Not in the word list");
    shakeRow();
    return;
  }

  const result = evaluateGuess(currentGuess, solution);
  const start = currentRow * COLS;
  result.forEach((state, col) => {
    const tile = board.children[start + col];
    setTimeout(() => {
      tile.classList.add("reveal", state);
      tile.setAttribute("aria-label", `${tile.textContent}, ${state}`);
      updateKey(currentGuess[col], state);
    }, col * 140);
  });

  const delay = COLS * 140 + 80;
  setTimeout(() => {
    if (currentGuess === solution) {
      finished = true;
      showMessage(["Great start!", "Impressive!", "Well done!", "Nicely solved!", "Close call!", "Just in time!"][currentRow]);
      updateStats(true);
      setTimeout(() => statsDialog.showModal(), 700);
    } else if (currentRow === ROWS - 1) {
      finished = true;
      showMessage(`The word was ${solution}`);
      updateStats(false);
      setTimeout(() => statsDialog.showModal(), 700);
    } else {
      currentRow++;
      currentGuess = "";
      attemptNumber.textContent = currentRow + 1;
    }
  }, delay);
}

function evaluateGuess(guess, answer) {
  const states = Array(COLS).fill("absent");
  const remaining = answer.split("");
  for (let i = 0; i < COLS; i++) {
    if (guess[i] === answer[i]) {
      states[i] = "correct";
      remaining[i] = null;
    }
  }
  for (let i = 0; i < COLS; i++) {
    if (states[i] === "correct") continue;
    const match = remaining.indexOf(guess[i]);
    if (match !== -1) {
      states[i] = "present";
      remaining[match] = null;
    }
  }
  return states;
}

function updateKey(letter, state) {
  const key = [...document.querySelectorAll(".key")].find(element => element.dataset.key === letter);
  if (!key) return;
  const priority = { absent: 1, present: 2, correct: 3 };
  if (!priority[key.dataset.state] || priority[state] > priority[key.dataset.state]) {
    key.className = `key ${state}`;
    key.dataset.state = state;
  }
  tileStates[letter] = state;
}

function shakeRow() {
  for (let col = 0; col < COLS; col++) {
    board.children[currentRow * COLS + col].classList.add("shake");
  }
  setTimeout(() => {
    for (let col = 0; col < COLS; col++) {
      board.children[currentRow * COLS + col].classList.remove("shake");
    }
  }, 320);
}

let messageTimer;
function showMessage(text) {
  clearTimeout(messageTimer);
  message.textContent = text;
  messageTimer = setTimeout(() => { message.textContent = ""; }, 2200);
}

function getStats() {
  return JSON.parse(localStorage.getItem("dailyPuzzleStats") || '{"played":0,"wins":0,"streak":0,"best":0,"lastDate":""}');
}

function updateStats(won) {
  const stats = getStats();
  stats.played++;
  if (won) {
    stats.wins++;
    stats.streak = stats.lastDate ? stats.streak + 1 : 1;
    stats.best = Math.max(stats.best, stats.streak);
  } else {
    stats.streak = 0;
  }
  stats.lastDate = dateKey;
  localStorage.setItem("dailyPuzzleStats", JSON.stringify(stats));
  renderStats();
}

function renderStats() {
  const stats = getStats();
  document.querySelector("#playedStat").textContent = stats.played;
  document.querySelector("#winStat").textContent = stats.played ? Math.round(stats.wins / stats.played * 100) : 0;
  document.querySelector("#streakStat").textContent = stats.streak;
  document.querySelector("#bestStat").textContent = stats.best;
}

document.querySelector("#helpButton").addEventListener("click", () => helpDialog.showModal());
document.querySelector("#statsButton").addEventListener("click", () => statsDialog.showModal());
document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => button.closest("dialog").close());
});
document.querySelectorAll("dialog").forEach(dialog => {
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
});

document.querySelector("#shareButton").addEventListener("click", async () => {
  const text = `Daily Puzzle ${today.toLocaleDateString("en-US", { month: "numeric", day: "numeric" })}\n${finished ? "Solved" : "In progress"} — ${currentRow + 1}/6`;
  try {
    await navigator.clipboard.writeText(text);
    showMessage("Result copied");
  } catch {
    showMessage("Unable to copy");
  }
  statsDialog.close();
});

document.addEventListener("keydown", event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === "Enter") handleKey("ENTER");
  else if (event.key === "Backspace") handleKey("BACK");
  else if (/^[a-zA-Z]$/.test(event.key)) handleKey(event.key.toUpperCase());
});

createBoard();
createKeyboard();
renderStats();
