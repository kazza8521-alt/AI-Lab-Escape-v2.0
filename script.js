// ============================================================
// AI LAB ESCAPE - setup
// ============================================================
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = 900;
canvas.height = 700;

const HUD_HEIGHT = 100;
const TILE_SIZE = 50;

// ============================================================
// Game entities
// ============================================================
const player = {
    x: 0,
    y: 0,
    width: 40,
    height: 40,
    speed: 4,
    color: "dodgerblue"
};

const drone = {
    x: 500,
    y: 150,
    width: 40,
    height: 40,
    speed: 2,
    direction: 1
};

const door = {
    x: 600,
    y: 250,
    width: 50,
    height: 100,
    locked: true
};

const keycard = {
    x: 0,
    y: 0,
    width: 30,
    height: 30,
    collected: false
};

const exit = {
    x: 0,
    y: 0,
    width: 40,
    height: 40
};

const walls = [];

// ============================================================
// Level layout
// ============================================================
const level = [
    "##################",
    "#P.......#.......#",
    "#.#####..#..###..#",
    "#.....#..#.......#",
    "#.###.#..####....#",
    "#.....#......#...#",
    "#..#########.#.K.#",
    "#..............E.#",
    "##################"
];

// The keycard can spawn at any of several fixed points around the map
// (rather than always at the "K" tile) to keep runs varied.
const keycardSpawns = [
    { x: 120, y: 160 },
    { x: 760, y: 170 },
    { x: 260, y: 410 },
    { x: 640, y: 520 },
    { x: 420, y: 260 },
    { x: 140, y: 470 }
];

for (let row = 0; row < level.length; row++) {
    for (let col = 0; col < level[row].length; col++) {
        const tile = level[row][col];
        const tileX = col * TILE_SIZE;
        const tileY = row * TILE_SIZE + HUD_HEIGHT;

        switch (tile) {
            case "#":
                walls.push({ x: tileX, y: tileY, width: TILE_SIZE, height: TILE_SIZE });
                break;
            case "P":
                player.x = tileX + 5;
                player.y = tileY + 5;
                break;
            case "K":
                keycard.x = tileX + 10;
                keycard.y = tileY + 10;
                break;
            case "E":
                exit.x = tileX + 5;
                exit.y = tileY + 5;
                break;
        }
    }
}

const spawn = keycardSpawns[Math.floor(Math.random() * keycardSpawns.length)];
keycard.x = spawn.x;
keycard.y = spawn.y;

// ============================================================
// Input
// ============================================================
const keys = {};
document.addEventListener("keydown", (e) => { keys[e.key.toLowerCase()] = true; });
document.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

// ============================================================
// State
// ============================================================
let hasKeycard = false;
let detection = 0;
let walkCycle = 0;

// ============================================================
// Helpers
// ============================================================
function isColliding(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

function gameOver(message) {
    alert(message);
    location.reload();
}

// ============================================================
// Update
// ============================================================
function movePlayer() {
    let nextX = player.x;
    let nextY = player.y;

    if (keys["w"]) nextY -= player.speed;
    if (keys["s"]) nextY += player.speed;
    if (keys["a"]) nextX -= player.speed;
    if (keys["d"]) nextX += player.speed;

    const isMoving = keys["w"] || keys["a"] || keys["s"] || keys["d"];
    if (isMoving) walkCycle += 0.2;

    const futurePlayer = { x: nextX, y: nextY, width: player.width, height: player.height };

    const obstacles = door.locked ? [...walls, door] : walls;
    const hitWall = obstacles.some((obstacle) => isColliding(futurePlayer, obstacle));

    if (!hitWall) {
        player.x = nextX;
        player.y = nextY;
    }
}

function moveDrone() {
    drone.x += drone.speed * drone.direction;
    if (drone.x <= 450 || drone.x >= 750) {
        drone.direction *= -1;
    }
}

function updateDetection() {
    // Steady passive detection buildup, plus a bigger jump if the drone touches you.
    if (isColliding(player, drone)) {
        detection += 2;
    }
    detection = Math.min(detection + 0.03, 100);

    if (detection >= 100) {
        gameOver("AI has fully detected you!");
    }
}

function handlePickupsAndExit() {
    if (!keycard.collected && isColliding(player, keycard)) {
        keycard.collected = true;
        hasKeycard = true;
        door.locked = false;
        detection += 15;
    }

    if (hasKeycard && isColliding(player, exit)) {
        gameOver("Mission Complete!");
    }
}

function update() {
    movePlayer();
    moveDrone();
    handlePickupsAndExit();
    updateDetection();
}

// ============================================================
// Drawing
// ============================================================
function drawHUDBar() {
    ctx.fillStyle = "#161a24";
    ctx.fillRect(0, 0, canvas.width, HUD_HEIGHT);

    ctx.strokeStyle = "#4caf50";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, HUD_HEIGHT);
    ctx.lineTo(canvas.width, HUD_HEIGHT);
    ctx.stroke();
}

function drawFloorTiles() {
    for (let y = 0; y < canvas.height; y += TILE_SIZE) {
        for (let x = 0; x < canvas.width; x += TILE_SIZE) {
            // Base tile
            ctx.fillStyle = "#1f2430";
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

            // Inner panel
            ctx.fillStyle = "#2b3242";
            ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);

            // Pulsing center light
            const glow = 120 + Math.sin((Date.now() + x + y) * 0.003) * 30;
            ctx.fillStyle = `rgba(0,255,255,${glow / 1000})`;
            ctx.fillRect(x + 20, y + 20, 10, 10);

            // Outer border
            ctx.strokeStyle = "#10141d";
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);

            // Energy strips
            ctx.strokeStyle = "#00ffff";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x + 8, y + 25);
            ctx.lineTo(x + 42, y + 25);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x + 25, y + 8);
            ctx.lineTo(x + 25, y + 42);
            ctx.stroke();

            // Corner bolts
            ctx.fillStyle = "#8d99ae";
            const corners = [
                [x + 6, y + 6], [x + 44, y + 6],
                [x + 6, y + 44], [x + 44, y + 44]
            ];
            for (const [bx, by] of corners) {
                ctx.beginPath();
                ctx.arc(bx, by, 2, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
}

function drawWalls() {
    for (const wall of walls) {
        // Main metal panel
        ctx.fillStyle = "#505866";
        ctx.fillRect(wall.x, wall.y, wall.width, wall.height);

        // Border
        ctx.strokeStyle = "#00e5ff";
        ctx.lineWidth = 3;
        ctx.strokeRect(wall.x, wall.y, wall.width, wall.height);

        // Inner panel
        ctx.fillStyle = "#687280";
        ctx.fillRect(wall.x + 5, wall.y + 5, wall.width - 10, wall.height - 10);

        // Glowing center line
        ctx.strokeStyle = "#00ffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wall.x + 10, wall.y + 25);
        ctx.lineTo(wall.x + 40, wall.y + 25);
        ctx.stroke();

        // Corner bolts
        ctx.fillStyle = "#cfd8dc";
        const corners = [
            [wall.x + 6, wall.y + 6], [wall.x + 44, wall.y + 6],
            [wall.x + 6, wall.y + 44], [wall.x + 44, wall.y + 44]
        ];
        for (const [bx, by] of corners) {
            ctx.beginPath();
            ctx.arc(bx, by, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

function drawSecurityDoor() {
    ctx.fillStyle = "#2b2f3a";
    ctx.fillRect(door.x, door.y, door.width, door.height);

    ctx.strokeStyle = door.locked ? "#9aa5b1" : "#00ff88";
    ctx.lineWidth = 3;
    ctx.strokeRect(door.x, door.y, door.width, door.height);

    // Left / right panels
    ctx.fillStyle = "#5d6775";
    ctx.fillRect(door.x + 4, door.y + 4, 18, door.height - 8);
    ctx.fillRect(door.x + 28, door.y + 4, 18, door.height - 8);

    // Center seam
    ctx.strokeStyle = "#1b1f25";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(door.x + 25, door.y);
    ctx.lineTo(door.x + 25, door.y + door.height);
    ctx.stroke();

    // Security light
    if (door.locked) {
        const blink = Math.sin(Date.now() * 0.01);
        ctx.fillStyle = blink > 0 ? "#ff3333" : "#661111";
    } else {
        ctx.fillStyle = "#00ff88";
    }
    ctx.beginPath();
    ctx.arc(door.x + 25, door.y + 18, 5, 0, Math.PI * 2);
    ctx.fill();

    // Keypad
    ctx.fillStyle = "#111";
    ctx.fillRect(door.x + 17, door.y + 55, 16, 24);

    ctx.fillStyle = "#00ffff";
    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 2; c++) {
            ctx.fillRect(door.x + 19 + c * 6, door.y + 58 + r * 6, 3, 3);
        }
    }

    // Status label
    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Arial";
    ctx.fillText(door.locked ? "LOCK" : "OPEN", door.x + 8, door.y + 95);
}

function drawPortal() {
    const pulse = Math.sin(Date.now() * 0.006);
    const centerX = exit.x + 20;
    const centerY = exit.y + 20;

    // Outer glow ring
    ctx.shadowColor = "#00ffcc";
    ctx.shadowBlur = 25;
    ctx.strokeStyle = "#00ffcc";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 18 + pulse * 2, 0, Math.PI * 2);
    ctx.stroke();

    // Inner ring
    ctx.strokeStyle = "#66ffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Energy core
    ctx.fillStyle = "#00ffff";
    ctx.beginPath();
    ctx.arc(centerX, centerY, 5 + pulse, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting particles
    ctx.fillStyle = "#aaffff";
    for (let i = 0; i < 4; i++) {
        const angle = Date.now() * 0.002 + i * Math.PI / 2;
        const px = centerX + Math.cos(angle) * 16;
        const py = centerY + Math.sin(angle) * 16;
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawKeycard() {
    if (keycard.collected) return;

    const floatY = Math.sin(Date.now() * 0.004) * 6;
    const glow = 18 + Math.sin(Date.now() * 0.01) * 6;

    ctx.shadowColor = "gold";
    ctx.shadowBlur = glow;

    ctx.fillStyle = "#f1c40f";
    ctx.fillRect(keycard.x, keycard.y + floatY, 30, 20);

    ctx.fillStyle = "#2c3e50";
    ctx.fillRect(keycard.x + 5, keycard.y + 5 + floatY, 10, 8);

    ctx.fillStyle = "white";
    ctx.fillRect(keycard.x + 20, keycard.y + 8 + floatY, 5, 2);

    ctx.shadowBlur = 0;
}

function drawDrone() {
    const hover = Math.sin(Date.now() * 0.005) * 3;
    const centerX = drone.x + 20;
    const centerY = drone.y + 18 + hover;

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(drone.x + 20, drone.y + 38, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main body
    ctx.fillStyle = "#5b6573";
    ctx.beginPath();
    ctx.arc(centerX, centerY, 16, 0, Math.PI * 2);
    ctx.fill();

    // Metal highlight
    ctx.fillStyle = "#808c9d";
    ctx.beginPath();
    ctx.arc(drone.x + 15, drone.y + 13 + hover, 6, 0, Math.PI * 2);
    ctx.fill();

    // Glowing eye
    const eyeGlow = 6 + Math.sin(Date.now() * 0.02);
    ctx.shadowColor = "#00ffff";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#00ffff";
    ctx.beginPath();
    ctx.arc(centerX, centerY, eyeGlow, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Arms
    ctx.strokeStyle = "#b8c2cf";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(drone.x + 6, centerY);
    ctx.lineTo(drone.x - 5, centerY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(drone.x + 34, centerY);
    ctx.lineTo(drone.x + 45, centerY);
    ctx.stroke();

    // Antenna
    ctx.beginPath();
    ctx.moveTo(drone.x + 20, drone.y + hover);
    ctx.lineTo(drone.x + 20, drone.y - 8 + hover);
    ctx.stroke();

    ctx.fillStyle = "#ff4444";
    ctx.beginPath();
    ctx.arc(drone.x + 20, drone.y - 10 + hover, 2, 0, Math.PI * 2);
    ctx.fill();
}

function drawPlayer() {
    // walkCycle drives a gentle back-and-forth leg swing while moving.
    const legSwing = Math.sin(walkCycle) * 5;

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(player.x + 20, player.y + 36, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.strokeStyle = "#9ecfff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(player.x + 16, player.y + 32);
    ctx.lineTo(player.x + 13 + legSwing, player.y + 40);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(player.x + 24, player.y + 32);
    ctx.lineTo(player.x + 27 - legSwing, player.y + 40);
    ctx.stroke();

    // Body
    ctx.fillStyle = "#2f7fe6";
    ctx.fillRect(player.x + 10, player.y + 14, 20, 18);

    // Chest panel
    ctx.fillStyle = "#00ffff";
    ctx.fillRect(player.x + 16, player.y + 19, 8, 6);

    // Arms
    ctx.strokeStyle = "#7fb8ff";
    ctx.beginPath();
    ctx.moveTo(player.x + 10, player.y + 18);
    ctx.lineTo(player.x + 5, player.y + 26);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(player.x + 30, player.y + 18);
    ctx.lineTo(player.x + 35, player.y + 26);
    ctx.stroke();

    // Helmet
    ctx.fillStyle = "#d9d9d9";
    ctx.beginPath();
    ctx.arc(player.x + 20, player.y + 10, 9, 0, Math.PI * 2);
    ctx.fill();

    // Visor
    ctx.fillStyle = "#00ffff";
    ctx.beginPath();
    ctx.arc(player.x + 20, player.y + 10, 5, 0, Math.PI * 2);
    ctx.fill();

    // Visor glow
    ctx.shadowColor = "#00ffff";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(player.x + 20, player.y + 10, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
}

function drawHUDText() {
    ctx.fillStyle = "#00e5ff";
    ctx.font = "bold 32px Arial";
    ctx.fillText("AI LAB ESCAPE", 20, 40);

    ctx.fillStyle = "white";
    ctx.font = "22px Arial";
    ctx.fillText(hasKeycard ? "Mission: Escape!" : "Mission: Find the Keycard", 20, 72);
    ctx.fillText(hasKeycard ? "\ud83d\udd11 Keycard: Collected" : "\ud83d\udd11 Keycard: Missing", 420, 72);

    ctx.font = "bold 24px Arial";
    if (detection < 40) {
        ctx.fillStyle = "#00ff88";
    } else if (detection < 70) {
        ctx.fillStyle = "gold";
    } else {
        ctx.fillStyle = "#ff4444";
    }
    ctx.fillText(`AI Detection: ${Math.floor(detection)}%`, 600, 40);
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawHUDBar();
    drawFloorTiles();
    drawWalls();
    drawSecurityDoor();
    drawPortal();
    drawKeycard();
    drawDrone();
    drawPlayer();
    drawHUDText();
}

// ============================================================
// Main loop
// ============================================================
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

gameLoop();