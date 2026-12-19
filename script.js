
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 1000;
const H = 550;

canvas.width = W;
canvas.height = H;

const distanceText = document.getElementById("distance");
const speedText = document.getElementById("speed");
const statusText = document.getElementById("status");

const GRAVITY = 0.45;
const FRICTION = 0.985;

let cameraX = 0;
let gameOver = false;
let won = false;
let lastTime = 0;

const ball = {
    x: 100,
    y: 200,
    vx: 3,
    vy: 0,
    radius: 17,
    rotation: 0,
    grounded: false
};

const keys = {};

const terrain = [];

for (let x = 0; x <= 12000; x += 40) {
    const y =
        390 +
        Math.sin(x * 0.004) * 65 +
        Math.sin(x * 0.009) * 28 +
        Math.sin(x * 0.0015) * 35;

    terrain.push({ x, y });
}

function getGround(x) {
    const index = Math.floor(x / 40);

    if (index < 0 || index >= terrain.length - 1) {
        return 500;
    }

    const a = terrain[index];
    const b = terrain[index + 1];
    const t = (x - a.x) / 40;

    return a.y + (b.y - a.y) * t;
}

function resetGame() {
    ball.x = 100;
    ball.y = 200;
    ball.vx = 3;
    ball.vy = 0;
    ball.rotation = 0;
    ball.grounded = false;

    cameraX = 0;
    gameOver = false;
    won = false;

    statusText.textContent = "RUNNING";
}

function jump() {
    if (ball.grounded && !gameOver) {
        ball.vy = -11;
        ball.grounded = false;
    }
}

window.addEventListener("keydown", e => {
    const key = e.key.toLowerCase();

    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        e.preventDefault();
    }

    keys[key] = true;

    if (key === "r") resetGame();

    if (e.code === "Space" || key === "arrowup") {
        jump();
    }
});

window.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
});

document.getElementById("restart").addEventListener("click", resetGame);

function holdButton(id, key) {
    const button = document.getElementById(id);

    button.addEventListener("pointerdown", e => {
        e.preventDefault();
        keys[key] = true;
    });

    const release = e => {
        e.preventDefault();
        keys[key] = false;
    };

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", () => {
        keys[key] = false;
    });
}

holdButton("leftBtn", "arrowleft");
holdButton("rightBtn", "arrowright");

document.getElementById("jumpBtn").addEventListener("pointerdown", e => {
    e.preventDefault();
    jump();
});

function update(dt) {
    if (gameOver) return;

    const step = Math.min(dt / 16.667, 2);

    if (keys["arrowright"]) ball.vx += 0.12 * step;
    if (keys["arrowleft"]) ball.vx -= 0.12 * step;

    ball.vx *= Math.pow(FRICTION, step);
    ball.vx = Math.max(-3, Math.min(ball.vx, 9));

    ball.vy += GRAVITY * step;

    const previousX = ball.x;

    ball.x += ball.vx * step;
    ball.y += ball.vy * step;

    const ground = getGround(ball.x);
    const previousGround = getGround(previousX);

    ball.grounded = false;

    if (ball.y + ball.radius >= ground && ball.vy >= 0) {
        ball.y = ground - ball.radius;
        ball.vy = 0;
        ball.grounded = true;

        const slope = (ground - previousGround) / Math.max(1, ball.x - previousX);
        ball.vx += slope * 0.16 * step;
        ball.vx *= Math.pow(0.995, step);
    }

    ball.rotation += ball.vx * step / ball.radius;

    cameraX = Math.max(0, ball.x - 250);

    if (ball.x >= 11500) {
        won = true;
        gameOver = true;
        statusText.textContent = "FINISHED!";
    }

    if (ball.y > 700) {
        gameOver = true;
        statusText.textContent = "FELL DOWN!";
    }

    distanceText.textContent = Math.floor(ball.x / 10) + " m";
    speedText.textContent = Math.abs(ball.vx).toFixed(1);
}

function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, H);

    gradient.addColorStop(0, "#101b32");
    gradient.addColorStop(1, "#253d52");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 70; i++) {
        const x = ((i * 137 - cameraX * 0.2) % W + W) % W;
        const y = (i * 71) % 280;

        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillRect(x, y, 2, 2);
    }

    ctx.fillStyle = "#172b3e";
    ctx.beginPath();
    ctx.moveTo(0, 400);

    for (let x = 0; x <= W; x += 20) {
        const y = 370 + Math.sin((x + cameraX * 0.3) * 0.008) * 35;
        ctx.lineTo(x, y);
    }

    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();
}

function drawTerrain() {
    ctx.save();
    ctx.translate(-cameraX, 0);

    ctx.beginPath();
    ctx.moveTo(terrain[0].x, H);

    terrain.forEach(point => ctx.lineTo(point.x, point.y));

    ctx.lineTo(12000, H);
    ctx.closePath();

    const gradient = ctx.createLinearGradient(0, 300, 0, H);

    gradient.addColorStop(0, "#287b70");
    gradient.addColorStop(1, "#102d36");

    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();

    terrain.forEach((point, i) => {
        if (i === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
    });

    ctx.strokeStyle = "#60e6c0";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.restore();
}

function drawBall() {
    ctx.save();

    ctx.translate(ball.x - cameraX, ball.y);
    ctx.rotate(ball.rotation);

    ctx.beginPath();
    ctx.ellipse(0, ball.radius + 8, 20, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fill();

    const gradient = ctx.createRadialGradient(-6, -7, 2, 0, 0, ball.radius);

    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.3, "#60e6c0");
    gradient.addColorStop(1, "#087e91");

    ctx.beginPath();
    ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, ball.radius * 0.65, 0, Math.PI);
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
}

function drawFinish() {
    const x = 11500 - cameraX;

    if (x < -100 || x > W + 100) return;

    const y = getGround(11500);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, y - 120, 5, 120);

    ctx.fillStyle = "#60e6c0";
    ctx.fillRect(x + 5, y - 120, 60, 35);

    ctx.fillStyle = "#0b1522";
    ctx.font = "bold 15px Arial";
    ctx.fillText("FINISH", x + 9, y - 97);
}

function drawOverlay() {
    if (!gameOver) return;

    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#60e6c0";
    ctx.textAlign = "center";
    ctx.font = "bold 42px Arial";
    ctx.fillText(won ? "JOURNEY COMPLETE!" : "GAME OVER", W / 2, 250);

    ctx.fillStyle = "white";
    ctx.font = "18px Arial";
    ctx.fillText("Press R or Restart to play again", W / 2, 290);

    ctx.textAlign = "left";
}

function draw() {
    drawBackground();
    drawTerrain();
    drawFinish();
    drawBall();
    drawOverlay();
}

function gameLoop(timestamp) {
    const dt = lastTime ? Math.min(timestamp - lastTime, 33.33) : 16.667;
    lastTime = timestamp;

    update(dt);
    draw();

    requestAnimationFrame(gameLoop);
}

resetGame();
requestAnimationFrame(gameLoop);
