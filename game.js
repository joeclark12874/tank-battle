// ============================================================
// SETTINGS - change these numbers and colours, save the file,
// then refresh the browser to see what happens!
// ============================================================

// Tank movement (both tanks)
const TANK_SPEED = 200;          // how fast it drives, in pixels per second
const TANK_TURN_SPEED = 150;     // how fast it turns, in degrees per second (360 = full circle)

// Tank size (both tanks, in pixels)
const TANK_LENGTH = 50;          // front to back
const TANK_WIDTH = 36;           // side to side
const BARREL_LENGTH = 40;        // measured from the middle of the tank
const BARREL_WIDTH = 8;

// Bullets (both tanks)
const BULLET_SPEED = 450;        // how fast bullets fly, in pixels per second
const BULLET_RADIUS = 5;         // bullet size: from the middle of the circle to its edge, in pixels
const BULLET_COOLDOWN = 0.4;     // how long a tank must wait between shots, in seconds
const MAX_BULLETS_PER_TANK = 3;  // how many bullets each tank can have on screen at once

// Player 1 - green, starts on the left
const PLAYER_1 = {
  colour: "limegreen",
  barrelColour: "darkgreen",
  startX: 0.15,                  // how far across the arena: 0 = left edge, 0.5 = middle, 1 = right edge
  startY: 0.5,                   // how far down the arena: 0 = top, 0.5 = middle, 1 = bottom
  startAngle: 0,                 // in degrees: 0 = right, 90 = down, 180 = left, -90 = up
  keys: { forward: "KeyW", backward: "KeyS", left: "KeyA", right: "KeyD", fire: "Space" }
};

// Player 2 - orange-red, starts on the right
const PLAYER_2 = {
  colour: "orangered",
  barrelColour: "darkred",
  startX: 0.85,
  startY: 0.5,
  startAngle: 180,
  keys: { forward: "ArrowUp", backward: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", fire: "Enter" }
};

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
// THE TANKS - where they are and which way they're facing
// ============================================================

// Makes one tank, using one player's settings
function createTank(player) {
  return {
    x: arenaWidth * player.startX,   // distance from the left of the window
    y: arenaHeight * player.startY,  // distance from the TOP of the window (bigger = lower down)
    angle: player.startAngle,
    colour: player.colour,
    barrelColour: player.barrelColour,
    keys: player.keys,
    cooldownLeft: 0                  // seconds until it can fire again (0 = ready)
  };
}

const tanks = [createTank(PLAYER_1), createTank(PLAYER_2)];

// Every bullet on screen, from both tanks. It starts empty.
let bullets = [];

// ============================================================
// KEYBOARD - remember which keys are being held down
// ============================================================

const keysHeld = {};

window.addEventListener("keydown", function (event) {
  // Ignore browser shortcuts such as Cmd+S
  if (event.metaKey || event.ctrlKey) return;

  // Stop the arrow keys and Space from scrolling the page
  if (event.code.startsWith("Arrow") || event.code === "Space") event.preventDefault();

  keysHeld[event.code] = true;
});

window.addEventListener("keyup", function (event) {
  keysHeld[event.code] = false;
});

// If you click away to another window, let go of every key,
// so the tanks don't keep driving by themselves.
window.addEventListener("blur", function () {
  for (const key in keysHeld) {
    keysHeld[key] = false;
  }
});

// ============================================================
// MOVING A TANK
// "seconds" is the tiny amount of time since the last frame.
// ============================================================

// The computer's sin and cos maths uses "radians" instead of degrees
function toRadians(degrees) {
  return degrees * Math.PI / 180;
}

// Works for either tank: "tank" is whichever one we are moving right now
function moveTank(tank, seconds) {
  // If the window has shrunk, bring the tank back inside first
  keepTankInArena(tank);

  // The left and right keys turn the tank
  let turn = 0;
  if (keysHeld[tank.keys.left]) turn -= TANK_TURN_SPEED * seconds;
  if (keysHeld[tank.keys.right]) turn += TANK_TURN_SPEED * seconds;

  // The forward and backward keys drive it
  let distance = 0;
  if (keysHeld[tank.keys.forward]) distance += TANK_SPEED * seconds;
  if (keysHeld[tank.keys.backward]) distance -= TANK_SPEED * seconds;

  // Two separate steps, so if one is blocked the other can still happen
  tryToMove(tank, turn, 0);
  tryToMove(tank, 0, distance);
}

// Turn and drive a tank, but undo it if that makes it hit the other tank
function tryToMove(tank, turn, distance) {
  const otherTank = tanks.find(other => other !== tank);

  // Remember how things were, in case we need to undo
  const oldX = tank.x;
  const oldY = tank.y;
  const oldAngle = tank.angle;
  const oldGap = distanceBetween(tank, otherTank);
  const wereTouching = tanksTouch(tank, otherTank);

  tank.angle += turn;

  // cos and sin split the distance into "how far across" and "how far down"
  tank.x += Math.cos(toRadians(tank.angle)) * distance;
  tank.y += Math.sin(toRadians(tank.angle)) * distance;

  keepTankInArena(tank);

  // Shrinking the window can squash the tanks together. If that has happened,
  // allow moves that take them further apart, so they never get stuck.
  const escaping = wereTouching && distanceBetween(tank, otherTank) > oldGap;

  if (tanksTouch(tank, otherTank) && !escaping) {
    tank.x = oldX;
    tank.y = oldY;
    tank.angle = oldAngle;
  }
}

// If any part of the tank (including the barrel) pokes past the border, push it back in
function keepTankInArena(tank) {
  const leftEdge = BORDER_THICKNESS;
  const rightEdge = arenaWidth - BORDER_THICKNESS;
  const topEdge = BORDER_THICKNESS;
  const bottomEdge = arenaHeight - BORDER_THICKNESS;

  // Every corner of the body and the barrel, in one list
  const corners = getTankParts(tank).flat();
  const cornerXs = corners.map(corner => corner.x);
  const cornerYs = corners.map(corner => corner.y);

  // How far the tank pokes past each edge (0 = not at all)
  tank.x += Math.max(0, leftEdge - Math.min(...cornerXs));
  tank.x -= Math.max(0, Math.max(...cornerXs) - rightEdge);
  tank.y += Math.max(0, topEdge - Math.min(...cornerYs));
  tank.y -= Math.max(0, Math.max(...cornerYs) - bottomEdge);
}

// ============================================================
// BULLETS - firing them and moving them
// ============================================================

// Fire a bullet if the tank's fire key is down and it is allowed to shoot
function tryToFire(tank, seconds) {
  // Count the cooldown down towards 0
  tank.cooldownLeft = Math.max(0, tank.cooldownLeft - seconds);

  if (!keysHeld[tank.keys.fire]) return; // not pressing fire
  if (tank.cooldownLeft > 0) return;     // still waiting after the last shot

  const bulletsInFlight = bullets.filter(bullet => bullet.tank === tank).length;
  if (bulletsInFlight >= MAX_BULLETS_PER_TANK) return; // too many on screen already

  bullets.push(createBullet(tank));
  tank.cooldownLeft = BULLET_COOLDOWN;
}

// Makes one bullet at the tip of the tank's barrel
function createBullet(tank) {
  return {
    x: tank.x + Math.cos(toRadians(tank.angle)) * BARREL_LENGTH,
    y: tank.y + Math.sin(toRadians(tank.angle)) * BARREL_LENGTH,
    angle: tank.angle, // the bullet keeps this direction, even if the tank turns later
    tank: tank         // which tank fired it
  };
}

// Move every bullet forward, then keep only the ones still inside the arena
function moveBullets(seconds) {
  for (const bullet of bullets) {
    bullet.x += Math.cos(toRadians(bullet.angle)) * BULLET_SPEED * seconds;
    bullet.y += Math.sin(toRadians(bullet.angle)) * BULLET_SPEED * seconds;
  }

  bullets = bullets.filter(isInsideArena);
}

// False as soon as the edge of the bullet reaches the border
function isInsideArena(bullet) {
  const gap = BORDER_THICKNESS + BULLET_RADIUS;

  return bullet.x > gap && bullet.x < arenaWidth - gap &&
         bullet.y > gap && bullet.y < arenaHeight - gap;
}

// ============================================================
// TANK SHAPES - working out whether two tanks are touching
// ============================================================

// A tank is two rectangles: the body and the barrel.
// This gives the four corners of each one, where they are in the arena right now.
function getTankParts(tank) {
  return [
    getCorners(tank, -TANK_LENGTH / 2, TANK_LENGTH / 2, TANK_WIDTH),
    getCorners(tank, 0, BARREL_LENGTH, BARREL_WIDTH)
  ];
}

// The corners of a rectangle on the tank. "back" and "front" are measured from the tank's middle.
function getCorners(tank, back, front, width) {
  const cos = Math.cos(toRadians(tank.angle));
  const sin = Math.sin(toRadians(tank.angle));

  // In order around the rectangle, as [distance forward, distance sideways]
  const corners = [
    [back, -width / 2],
    [front, -width / 2],
    [front, width / 2],
    [back, width / 2]
  ];

  return corners.map(([forward, sideways]) => ({
    x: tank.x + forward * cos - sideways * sin,
    y: tank.y + forward * sin + sideways * cos
  }));
}

function distanceBetween(tankA, tankB) {
  return Math.hypot(tankA.x - tankB.x, tankA.y - tankB.y);
}

// Two tanks touch if any part of one overlaps any part of the other
function tanksTouch(tankA, tankB) {
  return getTankParts(tankA).some(partA =>
    getTankParts(tankB).some(partB => rectanglesOverlap(partA, partB))
  );
}

// If you can see a gap between two rectangles from any side, they aren't overlapping.
// It is enough to look along the sides of each rectangle.
function rectanglesOverlap(rectA, rectB) {
  for (const rect of [rectA, rectB]) {
    // Corner 0 to corner 1 is one side, and corner 1 to corner 2 is the other
    for (const i of [0, 1]) {
      const directionX = rect[i + 1].x - rect[i].x;
      const directionY = rect[i + 1].y - rect[i].y;

      // How far along this direction each corner is
      const positionsA = rectA.map(corner => corner.x * directionX + corner.y * directionY);
      const positionsB = rectB.map(corner => corner.x * directionX + corner.y * directionY);

      const gapFound =
        Math.max(...positionsA) <= Math.min(...positionsB) ||
        Math.max(...positionsB) <= Math.min(...positionsA);

      if (gapFound) return false;
    }
  }

  return true; // no gap from any side, so they overlap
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

function drawTank(tank) {
  pen.save(); // remember the normal pen position

  // Move the pen to the tank and turn it, so we can draw as if the tank faces right
  pen.translate(tank.x, tank.y);
  pen.rotate(toRadians(tank.angle));

  pen.fillStyle = tank.colour;
  pen.fillRect(-TANK_LENGTH / 2, -TANK_WIDTH / 2, TANK_LENGTH, TANK_WIDTH);

  pen.fillStyle = tank.barrelColour;
  pen.fillRect(0, -BARREL_WIDTH / 2, BARREL_LENGTH, BARREL_WIDTH);

  pen.restore(); // put the pen back to normal
}

function drawBullet(bullet) {
  pen.fillStyle = bullet.tank.colour;
  pen.beginPath();
  pen.arc(bullet.x, bullet.y, BULLET_RADIUS, 0, Math.PI * 2); // a full circle
  pen.fill();
}

// ============================================================
// GAME LOOP - move a little, draw, repeat
// ============================================================

let lastTime = performance.now();

function gameLoop(now) {
  // Time since the last frame, in seconds. We cap it at 0.05 so a tank
  // doesn't leap across the arena if the browser pauses for a moment.
  const seconds = Math.min(Math.max(now - lastTime, 0) / 1000, 0.05);
  lastTime = now;

  // Move the bullets already in the air. New ones are added after this,
  // so each bullet first appears right at the tip of the barrel.
  moveBullets(seconds);

  // Do the same jobs for each tank in the list, every frame
  for (const tank of tanks) moveTank(tank, seconds);
  for (const tank of tanks) tryToFire(tank, seconds);

  drawArena();
  for (const tank of tanks) drawTank(tank);
  for (const bullet of bullets) drawBullet(bullet);

  requestAnimationFrame(gameLoop); // ask the browser to run this again for the next frame
}

requestAnimationFrame(gameLoop);
