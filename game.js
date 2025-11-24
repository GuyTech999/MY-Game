// --- Game Config Variables ---
let gameLoop;
let gameSpeed = 3; 
let maxSpeed = 13; // เพิ่ม Max Speed อีกนิดสำหรับท้ายเกม
let score = 0;
let coins = 0;
let fuel = 100;
let isGameOver = false;
let roadPosition = 0;

// --- Player Setup ---
const player = {
    element: document.getElementById('player'),
    y: 220,
    lane: 1, 
    lanes: [140, 220, 300], 
    isUncontrollable: false 
};

// --- UI Elements ---
const gameContainer = document.getElementById('game-container');
const bgElement = document.getElementById('background');
const fuelBar = document.getElementById('fuel-bar');
const distDisplay = document.getElementById('distance');
const coinDisplay = document.getElementById('coins');
const speedDisplay = document.getElementById('speed-display');
const arcusMsg = document.getElementById('arcus-msg');

// --- Game Objects ---
let obstacles = [];
let items = []; 

// --- Main Functions ---

function startGame() {
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('game-over-screen').classList.add('hidden');
    
    // Reset Values
    isGameOver = false;
    gameSpeed = 3; 
    score = 0;
    coins = 0;
    fuel = 100;
    player.lane = 1;
    player.y = player.lanes[1];
    player.isUncontrollable = false;
    
    // Clear Scene
    obstacles.forEach(o => o.element.remove());
    items.forEach(i => i.element.remove());
    obstacles = [];
    items = [];
    
    player.element.style.top = player.y + 'px';
    player.element.style.transform = 'rotate(0deg)';
    
    gameLoop = requestAnimationFrame(update);
    
    // Fuel Loop
    setInterval(() => {
        if(!isGameOver) {
            fuel -= 2; 
            if(fuel <= 0) gameOver("น้ำมันหมด! (Out of Fuel)");
            updateHUD();
        }
    }, 1500); 

    // Speed Increase Loop
    setInterval(() => {
        if(!isGameOver && gameSpeed < maxSpeed) {
            gameSpeed += 0.2; 
        }
    }, 5000);
}

// --- Controls ---
document.addEventListener('keydown', (e) => {
    if (isGameOver) return;
    if (player.isUncontrollable) return;

    if (e.key === 'ArrowUp' || e.key === 'w') {
        movePlayer(-1);
    } else if (e.key === 'ArrowDown' || e.key === 's') {
        movePlayer(1);
    }
});

function movePlayer(direction) {
    const newLane = player.lane + direction;
    if (newLane >= 0 && newLane <= 2) {
        player.lane = newLane;
        player.y = player.lanes[player.lane];
        player.element.style.top = player.y + 'px';
    }
}

function showArcusMessage(text) {
    arcusMsg.innerText = text;
    arcusMsg.style.top = (player.y - 30) + 'px';
    arcusMsg.style.opacity = 1;
    setTimeout(() => {
        arcusMsg.style.opacity = 0;
    }, 1000);
}

// --- Game Loop ---
function update() {
    if (isGameOver) return;

    roadPosition -= gameSpeed;
    bgElement.style.backgroundPosition = `${roadPosition}px 75%`;

    score += gameSpeed * 0.1; 
    
    handleSpawning();
    moveObstacles();
    moveItems();
    updateHUD();

    gameLoop = requestAnimationFrame(update);
}

// --- Spawning System (Endgame Tuned) ---
function handleSpawning() {
    // คำนวณ Gap ตามความยาก
    // ยิ่งคะแนนเยอะ -> baseGap ยิ่งน้อย -> ของเกิดถี่ขึ้น
    let baseGap = 350; 
    if (score > 1500) baseGap = 300;  // เริ่มถี่
    if (score > 3000) baseGap = 250;  // ถี่ขึ้น
    if (score > 5000) baseGap = 200;  // ถี่มากๆ (Endgame)

    const safeGap = baseGap + (gameSpeed * 15); 

    // เช็คระยะห่างของชิ้นล่าสุด
    const lastObstacle = obstacles.length > 0 ? obstacles[obstacles.length - 1].x : 0;
    const lastItem = items.length > 0 ? items[items.length - 1].x : 0;
    
    // ถ้าของชิ้นล่าสุดยังอยู่ในระยะ Gap ห้ามเกิดใหม่ (ป้องกันการทับกัน)
    if (lastObstacle > (800 - safeGap) || lastItem > (800 - safeGap)) {
        return; 
    }

    // --- Phase 1: Warm up (0 - 300m) ---
    if (score < 300) {
        if (Math.random() < 0.02) createItem('coin');
        return;
    }

    // --- Logic คำนวณโอกาสเกิด (Chance) ---
    const rand = Math.random();
    let obstacleChance = 0.015; // เริ่มต้น

    // Scaling Difficulty (เพิ่มความยากตามระยะทาง)
    if (score > 1000) obstacleChance = 0.025;
    if (score > 2500) obstacleChance = 0.035; 
    if (score > 4000) obstacleChance = 0.05;  // ยากมาก
    if (score > 6000) obstacleChance = 0.07;  // โหมดนรก (Endgame)

    // 1. Spawn Obstacle
    if (rand < obstacleChance) {
        createObstacle();
        return; 
    }

    // 2. Spawn Items
    // Oil Slick (เริ่มเกิดที่ 800m และถี่ขึ้นตอนท้ายเกม)
    let oilChance = 0.005;
    if (score > 3000) oilChance = 0.01; // ท้ายเกมเจอน้ำมันบ่อยขึ้น

    if (score > 800 && rand < (obstacleChance + oilChance)) {
        createItem('oil');
        return;
    }

    // Fuel (เกิดคงที่)
    if (rand < (obstacleChance + oilChance + 0.015)) { 
        createItem('fuel');
        return;
    }

    // Coin
    if (rand < (obstacleChance + oilChance + 0.04)) {
        createItem('coin');
    }
}

function createObstacle() {
    const lane = Math.floor(Math.random() * 3);
    const obs = document.createElement('div');
    obs.classList.add('obstacle');
    obs.style.left = '900px';
    obs.style.top = player.lanes[lane] + 'px';
    obs.style.width = '40px';
    obs.style.height = '40px';
    obs.innerHTML = "🚧"; 
    obs.style.fontSize = "24px";
    obs.style.textAlign = "center";
    obs.style.lineHeight = "40px";
    obs.style.backgroundColor = "transparent";
    obs.style.border = "none";

    gameContainer.appendChild(obs);
    obstacles.push({ element: obs, lane: lane, x: 900 });
}

function createItem(type) {
    const lane = Math.floor(Math.random() * 3);
    const item = document.createElement('div');
    
    if(type === 'coin') item.classList.add('coin');
    if(type === 'fuel') item.classList.add('fuel-tank');
    if(type === 'oil') item.classList.add('oil-slick');

    item.style.left = '900px';
    item.style.top = (type === 'oil' ? player.lanes[lane] + 20 : player.lanes[lane]) + 'px';
    
    gameContainer.appendChild(item);
    items.push({ element: item, lane: lane, x: 900, type: type });
}

// --- Collision & Movement ---
function moveObstacles() {
    for (let i = 0; i < obstacles.length; i++) {
        let obs = obstacles[i];
        obs.x -= gameSpeed;
        obs.element.style.left = obs.x + 'px';

        if (
            obs.x < 60 && obs.x > 40 && 
            player.lane === obs.lane
        ) {
            gameOver("ชนสิ่งกีดขวาง!");
        }

        if (obs.x < -100) {
            obs.element.remove();
            obstacles.splice(i, 1);
            i--;
        }
    }
}

function moveItems() {
    for (let i = 0; i < items.length; i++) {
        let item = items[i];
        item.x -= gameSpeed;
        item.element.style.left = item.x + 'px';

        if (
            item.x < 60 && item.x > 40 &&
            player.lane === item.lane
        ) {
            if (item.type === 'coin') {
                coins += 10;
                showArcusMessage("+10");
            } else if (item.type === 'fuel') {
                fuel = Math.min(fuel + 25, 100);
                showArcusMessage("Fuel Up!");
            } else if (item.type === 'oil') {
                hitOilSlick();
            }

            item.element.remove();
            items.splice(i, 1);
            i--;
            continue;
        }

        if (item.x < -100) {
            item.element.remove();
            items.splice(i, 1);
            i--;
        }
    }
}

function hitOilSlick() {
    if(player.isUncontrollable) return;
    
    showArcusMessage("ลื่นนน!");
    player.isUncontrollable = true; 
    player.element.style.transform = 'rotate(360deg)';
    player.element.style.transition = 'transform 0.8s'; 
    
    setTimeout(() => {
        let randomLane = Math.floor(Math.random() * 3);
        if(randomLane === player.lane) randomLane = (player.lane + 1) % 3;
        
        player.lane = randomLane;
        player.y = player.lanes[player.lane];
        player.element.style.top = player.y + 'px';
        
        setTimeout(() => {
            player.element.style.transform = 'rotate(0deg)';
            player.element.style.transition = 'top 0.2s';
            player.isUncontrollable = false; 
        }, 200);
    }, 600);
}

function updateHUD() {
    distDisplay.innerText = Math.floor(score);
    coinDisplay.innerText = coins;
    speedDisplay.innerText = Math.floor(gameSpeed * 10);
    fuelBar.style.width = fuel + '%';
    
    if (fuel < 20) fuelBar.style.background = 'red';
    else fuelBar.style.background = '#ffcc00';
}

function gameOver(reason) {
    isGameOver = true;
    cancelAnimationFrame(gameLoop);
    document.getElementById('game-over-screen').classList.remove('hidden');
    document.getElementById('final-score').innerText = Math.floor(score);
    document.getElementById('death-reason').innerText = reason;
}