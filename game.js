// ============================================================
// SETTINGS - change these numbers and colours, save the file,
// then refresh the browser to see what happens!
// ============================================================

// Tank movement
const TANK_SPEED = 200;          // how fast it drives, in pixels per second
const TANK_TURN_SPEED = 150;     // how fast it turns, in degrees per second (360 = full circle)

// Tank size (in pixels)
const TANK_LENGTH = 50;          // front to back
const TANK_WIDTH = 36;           // side to side
const BARREL_LENGTH = 40;        // measured from the middle of the tank
const BARREL_WIDTH = 8;

// Tank colours
const TANK_COLOUR = "limegreen";
const BARREL_COLOUR = "darkgreen";

// Arena
const ARENA_COLOUR = "#1b1e24";  // dark grey
const BORDER_COLOUR = "#8a93a6"; // light grey
const BORDER_THICKNESS = 8;      // in pixels

// ============================================================
// SETUP - get the canvas ready to draw on
// ============================================================

const canvas = document.getElementById("arena");
const pen = canvas.getContext("2d"); // the "pen" we draw with

let arenaWidth = 0;
let arenaHeight = 0;

// Match the canvas to the window. Runs at the start and whenever the window is resized.
function fitArenaToWindow() {
  arenaWidth = window.innerWidth;
  arenaHeight = window.innerHeight;

  // Some screens pack in extra dots per pixel. This keeps the drawing sharp on them.
  const sharpness = window.devicePixelRatio || 1;
  canvas.width = arenaWidth * sharpness;
  canvas.height = arenaHeight * sharpness;
  pen.setTransform(sharpness, 0, 0, sharpness, 0, 0);
}

fitArenaToWindow();
window.addEventListener("resize", fitArenaToWindow);

// ============================================================
// THE TANK - where it is and which way it's facing
// ============================================================

const tank = {
  x: arenaWidth / 2,   // distance from the left of the window
  y: arenaHeight / 2,  // distance from the TOP of the window (bigger = lower down)
  angle: -90           // in degrees: 0 = right, 90 = down, 180 = left, -90 = up
};

// ============================================================
// KEYBOARD - remember which keys are being held down
// ============================================================

const keysHeld = {};

window.addEventListener("keydown", function (event) {
  // Ignore browser shortcuts such as Cmd+S
  if (event.metaKey || event.ctrlKey) return;
  keysHeld[event.code] = true;
});

window.addEventListener("keyup", function (event) {
  keysHeld[event.code] = false;
});

// If you click away to another window, let go of every key,
// so the tank doesn't keep driving by itself.
window.addEventListener("blur", function () {
  for (const key in keysHeld) {
    keysHeld[key] = false;
  }
});

// ============================================================
// MOVING THE TANK
// "seconds" is the tiny amount of time since the last frame.
// ============================================================

// The computer's sin and cos maths uses "radians" instead of degrees
function toRadians(degrees) {
  return degrees * Math.PI / 180;
}

function moveTank(seconds) {
  // A and D turn the tank
  if (keysHeld["KeyA"]) tank.angle -= TANK_TURN_SPEED * seconds;
  if (keysHeld["KeyD"]) tank.angle += TANK_TURN_SPEED * seconds;

  // W and S drive forward and backward
  let distance = 0;
  if (keysHeld["KeyW"]) distance += TANK_SPEED * seconds;
  if (keysHeld["KeyS"]) distance -= TANK_SPEED * seconds;

  // cos and sin split that distance into "how far across" and "how far down"
  tank.x += Math.cos(toRadians(tank.angle)) * distance;
  tank.y += Math.sin(toRadians(tank.angle)) * distance;

  keepTankInArena();
}

// If any part of the tank (including the barrel) pokes past the border, push it back in
function keepTankInArena() {
  const cos = Math.cos(toRadians(tank.angle));
  const sin = Math.sin(toRadians(tank.angle));

  // The outer corners of the tank, as [distance forward, distance sideways] from its middle
  const corners = [
    [TANK_LENGTH / 2, -TANK_WIDTH / 2],
    [TANK_LENGTH / 2, TANK_WIDTH / 2],
    [-TANK_LENGTH / 2, -TANK_WIDTH / 2],
    [-TANK_LENGTH / 2, TANK_WIDTH / 2],
    [BARREL_LENGTH, -BARREL_WIDTH / 2],
    [BARREL_LENGTH, BARREL_WIDTH / 2]
  ];

  for (const [forward, sideways] of corners) {
    // Where this corner is in the arena, now that the tank has turned
    const cornerX = tank.x + forward * cos - sideways * sin;
    const cornerY = tank.y + forward * sin + sideways * cos;

    const leftEdge = BORDER_THICKNESS;
    const rightEdge = arenaWidth - BORDER_THICKNESS;
    const topEdge = BORDER_THICKNESS;
    const bottomEdge = arenaHeight - BORDER_THICKNESS;

    if (cornerX < leftEdge) tank.x += leftEdge - cornerX;
    if (cornerX > rightEdge) tank.x -= cornerX - rightEdge;
    if (cornerY < topEdge) tank.y += topEdge - cornerY;
    if (cornerY > bottomEdge) tank.y -= cornerY - bottomEdge;
  }
}

// ============================================================
// DRAWING
// ============================================================

function drawArena() {
  // Fill the window with the border colour, then paint a smaller dark area on top
  pen.fillStyle = BORDER_COLOUR;
  pen.fillRect(0, 0, arenaWidth, arenaHeight);

  pen.fillStyle = ARENA_COLOUR;
  pen.fillRect(
    BORDER_THICKNESS,
    BORDER_THICKNESS,
    arenaWidth - BORDER_THICKNESS * 2,
    arenaHeight - BORDER_THICKNESS * 2
  );
}

function drawTank() {
  pen.save(); // remember the normal pen position

  // Move the pen to the tank and turn it, so we can draw as if the tank faces right
  pen.translate(tank.x, tank.y);
  pen.rotate(toRadians(tank.angle));

  pen.fillStyle = TANK_COLOUR;
  pen.fillRect(-TANK_LENGTH / 2, -TANK_WIDTH / 2, TANK_LENGTH, TANK_WIDTH);

  pen.fillStyle = BARREL_COLOUR;
  pen.fillRect(0, -BARREL_WIDTH / 2, BARREL_LENGTH, BARREL_WIDTH);

  pen.restore(); // put the pen back to normal
}

// ============================================================
// GAME LOOP - move a little, draw, repeat
// ============================================================

let lastTime = performance.now();

function gameLoop(now) {
  // Time since the last frame, in seconds. We cap it at 0.05 so the tank
  // doesn't leap across the arena if the browser pauses for a moment.
  const seconds = Math.min(Math.max(now - lastTime, 0) / 1000, 0.05);
  lastTime = now;

  moveTank(seconds);
  drawArena();
  drawTank();

  requestAnimationFrame(gameLoop); // ask the browser to run this again for the next frame
}

requestAnimationFrame(gameLoop);
