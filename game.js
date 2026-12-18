
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = 480;
const HEIGHT = 640;

const GROUND_HEIGHT = 80;

const CONFIG = {
    gravity: 1500,
    jumpForce: -450,
    pipeSpeed: 190,
    pipeWidth: 75,
    pipeGap: 170,
    spawnInterval: 1.6,
    birdSize: 38
};

// ASSETS

const assets = {};

function loadImage(name, src) {
    const img = new Image();
    img.src = src;
    assets[name] = img;
}

loadImage("bird", "assets/bird.png");
loadImage("background", "assets/background.png");
loadImage("pipe", "assets/pipe.png");
loadImage("ground", "assets/ground.png");

// GAME STATE

let gameState = "ready";
let score = 0;

let bestScore = Number(localStorage.getItem("flappyBest")) || 0;

let lastTime = 0;
let spawnTimer = 0;
let groundOffset = 0;

let pipes = [];

const bird = {
    x: 110,
    y: 280,
    velocity: 0,
    rotation: 0,
    width: CONFIG.birdSize,
    height: CONFIG.birdSize
};

// UI

const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const scoreElement = document.getElementById("score");

const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");

// HELPERS

function random(min, max) {
    return Math.random() * (max - min) + min;
}

function resetBird() {
    bird.x = 110;
    bird.y = 280;
    bird.velocity = 0;
    bird.rotation = 0;
}

function updateScore() {
    scoreElement.textContent = score;
}

// START GAME

function startGame() {
    if (gameState !== "ready") return;

    gameState = "playing";

    startScreen.classList.add("hidden");
    scoreElement.classList.remove("hidden");

    flap();
}

function flap() {
    if (gameState === "ready") {
        startGame();
        return;
    }

    if (gameState !== "playing") return;

    bird.velocity = CONFIG.jumpForce;
}

function restartGame() {
    gameState = "ready";

    score = 0;
    pipes = [];
    spawnTimer = 0;
    groundOffset = 0;

    resetBird();
    updateScore();

    gameOverScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
    scoreElement.classList.add("hidden");
}

// GAME OVER

function gameOver() {
    if (gameState !== "playing") return;

    gameState = "over";

    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem("flappyBest", bestScore);
    }

    document.getElementById("finalScore").textContent = score;
    document.getElementById("bestScore").textContent = bestScore;

    gameOverScreen.classList.remove("hidden");
}

// PIPE GENERATION

function spawnPipe() {
    const minY = 130;
    const maxY = HEIGHT - GROUND_HEIGHT - 130;

    const gapCenter = random(minY, maxY);

    pipes.push({
        x: WIDTH,
        gapCenter: gapCenter,
        passed: false
    });
}

// COLLISION

function intersects(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

function checkCollision() {
    const birdBox = {
        x: bird.x + 5,
        y: bird.y + 5,
        width: bird.width - 10,
        height: bird.height - 10
    };

    // Ground
    if (bird.y + bird.height >= HEIGHT - GROUND_HEIGHT) {
        gameOver();
        return;
    }

    // Ceiling
    if (bird.y < 0) {
        gameOver();
        return;
    }

    // Pipes
    for (const pipe of pipes) {
        const topHeight = pipe.gapCenter - CONFIG.pipeGap / 2;
        const bottomY = pipe.gapCenter + CONFIG.pipeGap / 2;

        const topPipe = {
            x: pipe.x,
            y: 0,
            width: CONFIG.pipeWidth,
            height: topHeight
        };

        const bottomPipe = {
            x: pipe.x,
            y: bottomY,
            width: CONFIG.pipeWidth,
            height: HEIGHT - GROUND_HEIGHT - bottomY
        };

        if (
            intersects(birdBox, topPipe) ||
            intersects(birdBox, bottomPipe)
        ) {
            gameOver();
            return;
        }

        // SCORE
        if (!pipe.passed && pipe.x + CONFIG.pipeWidth < bird.x) {
            pipe.passed = true;
            score++;
            updateScore();
        }
    }
}

// UPDATE

function update(deltaTime) {
    if (gameState !== "playing") return;

    // Bird physics
    bird.velocity += CONFIG.gravity * deltaTime;
    bird.y += bird.velocity * deltaTime;

    // Bird rotation
    const targetRotation = Math.min(
        Math.max(bird.velocity / 700, -0.5),
        1.2
    );

    bird.rotation +=
        (targetRotation - bird.rotation) * deltaTime * 5;

    // Pipe spawning
    spawnTimer += deltaTime;

    if (spawnTimer >= CONFIG.spawnInterval) {
        spawnPipe();
        spawnTimer = 0;
    }

    // Pipe movement
    for (const pipe of pipes) {
        pipe.x -= CONFIG.pipeSpeed * deltaTime;
    }

    pipes = pipes.filter(
        pipe => pipe.x + CONFIG.pipeWidth > 0
    );

    // Ground movement
    groundOffset += CONFIG.pipeSpeed * deltaTime;

    if (groundOffset >= 48) {
        groundOffset = 0;
    }

    checkCollision();
}

// DRAW HELPERS

function drawImage(name, x, y, width, height, flipY = false) {
    const img = assets[name];

    if (!img || !img.complete || !img.naturalWidth) {
        return false;
    }

    if (flipY) {
        ctx.save();
        ctx.translate(x, y + height);
        ctx.scale(1, -1);
        ctx.drawImage(img, 0, 0, width, height);
        ctx.restore();
    } else {
        ctx.drawImage(img, x, y, width, height);
    }

    return true;
}

// BACKGROUND

function drawBackground() {
    if (!drawImage("background", 0, 0, WIDTH, HEIGHT)) {
        ctx.fillStyle = "#70c5ce";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Clouds
        ctx.fillStyle = "#ffffff99";

        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.arc(70 + i * 100, 100 + (i % 2) * 70, 25, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// PIPES

function drawPipes() {
    for (const pipe of pipes) {
        const topHeight = pipe.gapCenter - CONFIG.pipeGap / 2;
        const bottomY = pipe.gapCenter + CONFIG.pipeGap / 2;

        if (!drawImage(
            "pipe",
            pipe.x,
            -10,
            CONFIG.pipeWidth,
            topHeight + 10,
            true
        )) {
            ctx.fillStyle = "#48ad32";
            ctx.fillRect(pipe.x, 0, CONFIG.pipeWidth, topHeight);
            ctx.fillStyle = "#267d23";
            ctx.fillRect(pipe.x - 5, topHeight - 20, CONFIG.pipeWidth + 10, 20);
        }

        if (!drawImage(
            "pipe",
            pipe.x,
            bottomY,
            CONFIG.pipeWidth,
            HEIGHT - GROUND_HEIGHT - bottomY
        )) {
            ctx.fillStyle = "#48ad32";
            ctx.fillRect(
                pipe.x,
                bottomY,
                CONFIG.pipeWidth,
                HEIGHT - GROUND_HEIGHT - bottomY
            );
            ctx.fillStyle = "#267d23";
            ctx.fillRect(pipe.x - 5, bottomY, CONFIG.pipeWidth + 10, 20);
        }
    }
}

// BIRD

function drawBird() {
    ctx.save();

    ctx.translate(
        bird.x + bird.width / 2,
        bird.y + bird.height / 2
    );

    ctx.rotate(bird.rotation);

    if (assets.bird?.complete && assets.bird.naturalWidth) {
        ctx.drawImage(
            assets.bird,
            -bird.width / 2,
            -bird.height / 2,
            bird.width,
            bird.height
        );
    } else {
        ctx.fillStyle = "#ffdf45";
        ctx.beginPath();
        ctx.arc(0, 0, bird.width / 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(8, -5, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#222";
        ctx.beginPath();
        ctx.arc(10, -5, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ff7b32";
        ctx.beginPath();
        ctx.moveTo(12, 3);
        ctx.lineTo(26, 7);
        ctx.lineTo(12, 10);
        ctx.fill();
    }

    ctx.restore();
}

// GROUND

function drawGround() {
    const groundY = HEIGHT - GROUND_HEIGHT;

    if (assets.ground?.complete && assets.ground.naturalWidth) {
        const tileWidth = 480;

        drawImage(
            "ground",
            -groundOffset,
            groundY,
            tileWidth,
            GROUND_HEIGHT
        );

        drawImage(
            "ground",
            tileWidth - groundOffset,
            groundY,
            tileWidth,
            GROUND_HEIGHT
        );
    } else {
        ctx.fillStyle = "#ded895";
        ctx.fillRect(0, groundY, WIDTH, GROUND_HEIGHT);

        ctx.fillStyle = "#72bf35";
        ctx.fillRect(0, groundY, WIDTH, 12);

        ctx.fillStyle = "#b69b54";

        for (let x = -groundOffset; x < WIDTH; x += 48) {
            ctx.fillRect(x, groundY + 25, 24, 5);
        }
    }
}

// MAIN RENDER

function draw() {
    drawBackground();
    drawPipes();
    drawBird();
    drawGround();
}

// GAME LOOP

function gameLoop(timestamp) {
    const deltaTime = Math.min(
        (timestamp - lastTime) / 1000 || 0,
        0.033
    );

    lastTime = timestamp;

    update(deltaTime);
    draw();

    requestAnimationFrame(gameLoop);
}

// CONTROLS

startButton.addEventListener("click", startGame);

restartButton.addEventListener("click", restartGame);

canvas.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    flap();
});

document.addEventListener("keydown", (event) => {
    if (event.code === "Space" || event.code === "ArrowUp") {
        event.preventDefault();
        flap();
    }
});

// INITIALIZATION

resetBird();
updateScore();
requestAnimationFrame(gameLoop);
