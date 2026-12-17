/* A Birthday Adventure — page flow, crossword, and platformer */
"use strict";

const pages = [
  "page-welcome", "page-riddle", "page-riddle-reward",
  "page-crossword", "page-crossword-reward", "page-platformer",
  "page-final-reward"
];

function showPage(id) {
  pages.forEach(pageId => document.getElementById(pageId).classList.toggle("active", pageId === id));
  // Stop reward videos when leaving their page.
  ["crossword-reward-video", "final-reward-video"].forEach(videoId => {
    const video = document.getElementById(videoId);
    if (video && !document.getElementById(id).contains(video)) video.pause();
  });
  if (id === "page-platformer") startGameLoop();
  else stopGameLoop();
}

document.getElementById("start-button").addEventListener("click", () => showPage("page-riddle"));

/* PAGE 2: RIDDLE */
document.getElementById("riddle-form").addEventListener("submit", event => {
  event.preventDefault();
  const answer = document.getElementById("riddle-answer").value.trim().toLowerCase();
  const feedback = document.getElementById("riddle-feedback");
  if (answer === "girma") {
    feedback.textContent = "Correct! Your first surprise is waiting. ❤️";
    showPage("page-riddle-reward");
  } else {
    feedback.textContent = "Not quite. Think of the person who always seems to know everything!";
  }
});
document.getElementById("unlock-crossword").addEventListener("click", () => showPage("page-crossword"));
document.getElementById("unlock-platformer").addEventListener("click", () => showPage("page-platformer"));
document.getElementById("open-final-reward").addEventListener("click", () => {
  showPage("page-final-reward");
  const video = document.getElementById("final-reward-video");
  video.play().catch(() => {});
});

/* PAGE 4: REAL INTERSECTING CROSSWORD
   Coordinates are based on a shared grid. Intersections:
   SIGA/PRICE=I, SIGA/ELORA=A, PRICE/ELSA=E,
   ELSA/LIANA=L, ELSA/NAHOM=A, COCA/LIANA=final A.
*/
const crosswordWords = [
  { number: 1, word: "ELSA", direction: "down", x: 6, y: 1, clue: "Angriest person" },
  { number: 2, word: "SIGA", direction: "down", x: 4, y: 0, clue: "Favorite food" },
  { number: 3, word: "COCA", direction: "down", x: 10, y: -1, clue: "Favorite drink" },
  { number: 4, word: "PRICE", direction: "across", x: 2, y: 1, clue: "Favorite game character" },
  { number: 5, word: "LIANA", direction: "across", x: 6, y: 2, clue: "Feisty, sassy, enchanting" },
  { number: 6, word: "ELORA", direction: "across", x: 0, y: 3, clue: "Tender-hearted, radiant, unapologetic" },
  { number: 7, word: "NAHOM", direction: "across", x: 5, y: 4, clue: "Most patient person" }
];

const cellMap = new Map();
const startNumbers = new Map();
const cellValues = new Map();
const cellElements = new Map();

function keyFor(x, y) { return `${x},${y}`; }

crosswordWords.forEach(entry => {
  startNumbers.set(keyFor(entry.x, entry.y), entry.number);
  [...entry.word].forEach((letter, index) => {
    const x = entry.x + (entry.direction === "across" ? index : 0);
    const y = entry.y + (entry.direction === "down" ? index : 0);
    const key = keyFor(x, y);
    if (cellMap.has(key) && cellMap.get(key) !== letter) {
      throw new Error(`Crossword conflict at ${key}`);
    }
    cellMap.set(key, letter);
    if (!cellValues.has(key)) cellValues.set(key, "");
  });
});

const grid = document.getElementById("crossword-grid");
for (let y = -1; y <= 4; y++) {
  for (let x = 0; x <= 10; x++) {
    const key = keyFor(x, y);
    const cell = document.createElement("div");
    if (cellMap.has(key)) {
      cell.className = "crossword-cell";
      const number = startNumbers.get(key);
      if (number) {
        const label = document.createElement("span");
        label.className = "cell-number";
        label.textContent = number;
        cell.appendChild(label);
      }
      const input = document.createElement("input");
      input.type = "text";
      input.maxLength = 1;
      input.autocomplete = "off";
      input.spellcheck = false;
      input.setAttribute("aria-label", `Crossword square ${x + 1}, ${y + 2}`);
      input.dataset.key = key;
      input.addEventListener("input", () => {
        input.value = input.value.replace(/[^a-z]/gi, "").slice(-1).toUpperCase();
        cellValues.set(key, input.value);
        checkCrossword();
        if (input.value) focusNextCell(input, 1);
      });
      input.addEventListener("keydown", event => {
        if (event.key === "Backspace" && !input.value) focusNextCell(input, -1);
        if (["ArrowRight", "ArrowDown"].includes(event.key)) { event.preventDefault(); focusNextCell(input, 1); }
        if (["ArrowLeft", "ArrowUp"].includes(event.key)) { event.preventDefault(); focusNextCell(input, -1); }
      });
      cell.appendChild(input);
      cellElements.set(key, input);
    } else {
      cell.className = "empty-cell";
      cell.style.visibility = "hidden";
    }
    grid.appendChild(cell);
  }
}

function focusNextCell(current, delta) {
  const inputs = [...grid.querySelectorAll("input")];
  const index = inputs.indexOf(current);
  const next = inputs[index + delta];
  if (next) next.focus();
}

function checkCrossword() {
  const allCorrect = crosswordWords.every(entry => [...entry.word].every((letter, index) => {
    const x = entry.x + (entry.direction === "across" ? index : 0);
    const y = entry.y + (entry.direction === "down" ? index : 0);
    return (cellValues.get(keyFor(x, y)) || "") === letter;
  }));
  const feedback = document.getElementById("crossword-feedback");
  if (allCorrect) {
    feedback.textContent = "Every answer is correct! Your second reward is unlocked. 🎉";
    showPage("page-crossword-reward");
    const video = document.getElementById("crossword-reward-video");
    video.play().catch(() => {});
  } else {
    const filled = [...cellValues.values()].filter(Boolean).length;
    feedback.textContent = `${filled} / ${cellValues.size} squares filled. Keep going!`;
  }
}

/* PAGE 6: PLATFORMER
   Optional custom sprites: add assets/player.png and assets/princess.png.
   If they are absent, the game draws temporary pixel-art characters.
*/
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;
const playerSprite = new Image();
playerSprite.src = "assets/player.png";
const princessSprite = new Image();
princessSprite.src = "assets/princess.png";
const cityBg = new Image();
cityBg.src = "assets/vice-city-background.webp";

const keys = {};
window.addEventListener("keydown", event => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", " "].includes(event.key)) event.preventDefault();
  keys[event.key.toLowerCase()] = true;
});
window.addEventListener("keyup", event => { keys[event.key.toLowerCase()] = false; });
// TOUCH / POINTER CONTROLS
function bindTouchControl(buttonId, keyName) {
  const button = document.getElementById(buttonId);
  if (!button) {
    console.warn(`Touch control #${buttonId} was not found.`);
    return;
  }

  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    if (button.setPointerCapture) button.setPointerCapture(event.pointerId);
    keys[keyName] = true;
  });

  const releaseControl = event => {
    if (event) event.preventDefault();
    keys[keyName] = false;
  };

  button.addEventListener("pointerup", releaseControl);
  button.addEventListener("pointercancel", releaseControl);
  button.addEventListener("lostpointercapture", () => releaseControl());
}

bindTouchControl("touch-left", "arrowleft");
bindTouchControl("touch-right", "arrowright");
bindTouchControl("touch-jump", " ");

const world = {
  width: 1500, ground: 495, camera: 0,
  platforms: [
    { x: 205, y: 405, w: 150, h: 16 }, { x: 445, y: 350, w: 150, h: 16 },
    { x: 690, y: 405, w: 155, h: 16 }, { x: 970, y: 345, w: 160, h: 16 }
  ],
  hearts: [
    { x: 270, y: 365, got: false }, { x: 505, y: 310, got: false },
    { x: 760, y: 365, got: false }, { x: 1030, y: 305, got: false },
    { x: 1260, y: 450, got: false }
  ]
};
const player = { x: 55, y: 420, w: 34, h: 58, vx: 0, vy: 0, onGround: false };
const princess = { x: 1390, y: 430, w: 40, h: 64 };
let collected = 0, rescued = false, gameFrame = 0, animationId = null, lastTime = 0;

function drawPixelPerson(x, y, color, hairColor, isPrincess=false) {
  // Simple temporary pixel-art fallback. Replace with the supplied character PNGs.
  ctx.fillStyle = hairColor; ctx.fillRect(x+8, y, 20, 13);
  ctx.fillStyle = color; ctx.fillRect(x+6, y+12, 24, 23);
  ctx.fillStyle = "#f0b98e"; ctx.fillRect(x+9, y+7, 18, 16);
  ctx.fillStyle = "#24203a"; ctx.fillRect(x+12, y+14, 3, 3); ctx.fillRect(x+22, y+14, 3, 3);
  ctx.fillStyle = isPrincess ? "#ff8bcf" : "#64e9f3"; ctx.fillRect(x+5, y+35, 26, 15);
  ctx.fillStyle = "#29233f"; ctx.fillRect(x+8, y+49, 7, 9); ctx.fillRect(x+22, y+49, 7, 9);
  if (isPrincess) { ctx.fillStyle="#ffe38a"; ctx.fillRect(x+10,y-5,16,5); }
}

function drawHeart(x, y) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = "#ff4f91";
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.bezierCurveTo(-22,-5,-12,-18,0,-8); ctx.bezierCurveTo(12,-18,22,-5,0,8); ctx.fill();
  ctx.restore();
}
function drawScene() {
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0,0,w,h);
  if (cityBg.complete && cityBg.naturalWidth) {
    const offset = (world.camera * .25) % w;
    ctx.drawImage(cityBg, -offset, 0, w+1, h);
    ctx.drawImage(cityBg, w-offset, 0, w+1, h);
    ctx.fillStyle = "rgba(10,12,34,.42)"; ctx.fillRect(0,0,w,h);
  } else {
    const grad = ctx.createLinearGradient(0,0,0,h); grad.addColorStop(0,"#20204c"); grad.addColorStop(1,"#e66ca7");
    ctx.fillStyle=grad; ctx.fillRect(0,0,w,h);
  }
  // Pixel skyline and palm silhouettes
  for (let i=0;i<9;i++) {
    const bx = ((i*180 - world.camera*.55) % (w+180) + (w+180)) % (w+180) - 70;
    ctx.fillStyle = "#202044"; ctx.fillRect(bx, 245+(i%3)*35, 75, 250);
    ctx.fillStyle = "rgba(255,194,116,.7)";
    for(let wy=0;wy<5;wy++) for(let wx=0;wx<3;wx++) ctx.fillRect(bx+12+wx*18,260+(i%3)*35+wy*28,7,10);
  }
  ctx.fillStyle="#17172f"; ctx.fillRect(0, world.ground, w, h-world.ground);
  ctx.fillStyle="#3b3459"; ctx.fillRect(0, world.ground, w, 8);
  ctx.fillStyle="#e8a6cb"; ctx.fillRect(0, world.ground+8, w, 3);
  world.platforms.forEach(p=>{
    const x=p.x-world.camera;
    ctx.fillStyle="#18545d"; ctx.fillRect(x,p.y,p.w,p.h);
    ctx.fillStyle="#65eaff"; ctx.fillRect(x,p.y,p.w,4);
    ctx.fillStyle="#111b39"; ctx.fillRect(x,p.y+p.h-4,p.w,4);
  });
  world.hearts.forEach(heart=>{ if(!heart.got) drawHeart(heart.x-world.camera,heart.y); });
  const px=player.x-world.camera;
  if(playerSprite.complete && playerSprite.naturalWidth) ctx.drawImage(playerSprite,px-9,player.y-7,52,66);
  else drawPixelPerson(px,player.y,"#5ce4ef","#2c2038");
  const princessX=princess.x-world.camera;
  if(princessSprite.complete && princessSprite.naturalWidth) ctx.drawImage(princessSprite,princessX-10,princess.y-5,58,70);
  else drawPixelPerson(princessX,princess.y,"#ff80c8","#40213d",true);
  ctx.fillStyle="#fff"; ctx.font="bold 16px Rajdhani"; ctx.fillText(collected===5?"PRINCESS AHEAD!":"COLLECT ALL FIVE HEARTS",18,28);
}

function updateGame(dt) {
  const speed = 250;
  player.vx = 0;
  if(keys["arrowleft"] || keys["a"]) player.vx = -speed;
  if(keys["arrowright"] || keys["d"]) player.vx = speed;
  if((keys[" "] || keys["arrowup"] || keys["w"]) && player.onGround) { player.vy = -560; player.onGround = false; }
  player.x += player.vx*dt;
  player.x = Math.max(0, Math.min(world.width-player.w, player.x));
  const previousBottom = player.y + player.h;
  player.vy += 1450*dt;
  player.y += player.vy*dt;
  player.onGround = false;
  if(player.y+player.h >= world.ground) { player.y=world.ground-player.h; player.vy=0; player.onGround=true; }
  world.platforms.forEach(p=>{
    const nowBottom=player.y+player.h;
    if(player.x+player.w>p.x && player.x<p.x+p.w && previousBottom<=p.y+8 && nowBottom>=p.y && player.vy>=0) {
      player.y=p.y-player.h; player.vy=0; player.onGround=true;
    }
  });
  world.hearts.forEach(heart=>{
    if(!heart.got && Math.abs((player.x+player.w/2)-heart.x)<31 && Math.abs((player.y+player.h/2)-heart.y)<42) {
      heart.got=true; collected++; document.getElementById("heart-count").textContent=collected;
    }
  });
  world.camera = Math.max(0, Math.min(world.width-canvas.width, player.x-canvas.width*.34));
  if(collected===5 && Math.abs((player.x+player.w/2)-(princess.x+princess.w/2))<65 && !rescued) {
    rescued=true;
    document.getElementById("game-feedback").textContent="You collected all five hearts and rescued the princess! ❤️";
    document.getElementById("open-final-reward").hidden=false;
  }
}
function gameLoop(timestamp) {
  if(!document.getElementById("page-platformer").classList.contains("active")) { animationId=null; return; }
  const dt=Math.min((timestamp-lastTime)/1000 || 0, .035); lastTime=timestamp;
  updateGame(dt); drawScene(); animationId=requestAnimationFrame(gameLoop);
}
function startGameLoop() {
  if(animationId===null) { lastTime=0; animationId=requestAnimationFrame(gameLoop); }
}
function stopGameLoop() {
  if(animationId!==null) { cancelAnimationFrame(animationId); animationId=null; }
}
drawScene();

/* Prevent accidental page reloads when pressing Enter outside forms. */
document.addEventListener("keydown", event => {
  if (event.key === "Enter" && document.activeElement.tagName !== "BUTTON" && document.activeElement.tagName !== "INPUT") event.preventDefault();
});
