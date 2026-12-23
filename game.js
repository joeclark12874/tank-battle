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
const MAX_BOUNCES = 3;           // how many times a bullet can bounce. The next thing it hits, it disappears

// Explosion (when a tank is hit)
const EXPLOSION_SIZE = 90;       // how big it grows: from the middle of the circle to its edge, in pixels
const EXPLOSION_TIME = 0.6;      // how long it lasts, in seconds
const EXPLOSION_COLOUR = "orange";

// The "Green wins!" message
const MESSAGE_SIZE = 90;         // height of the big letters, in pixels (shrinks to fit small windows)

// Player 1 - green, starts on the left
const PLAYER_1 = {
  name: "Green",                 // used in the "Green wins!" message
  colour: "limegreen",
  barrelColour: "darkgreen",
  startX: 0.15,                  // how far across the arena: 0 = left edge, 0.5 = middle, 1 = right edge
  startY: 0.5,                   // how far down the arena: 0 = top, 0.5 = middle, 1 = bottom
  startAngle: 0,                 // in degrees: 0 = right, 90 = down, 180 = left, -90 = up
  keys: { forward: "KeyW", backward: "KeyS", left: "KeyA", right: "KeyD", fire: "Space" }
};

// Player 2 - orange-red, starts on the right
const PLAYER_2 = {
  name: "Orange",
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

// Walls - each line is one wall. Change the numbers to move or resize it,
// delete a line to remove a wall, or copy a line to add one.
//   x      = how far across the MIDDLE of the wall is (0 = left edge, 0.5 = middle, 1 = right edge)
//   y      = how far down the MIDDLE of the wall is   (0 = top, 0.5 = middle, 1 = bottom)
//   width  = how much of the arena's width it covers  (0.1 = one tenth)
//   height = how much of the arena's height it covers (0.1 = one tenth)
// To keep it fair, give each wall on the left a twin on the right:
// same y, width and height, but with x = 1 minus the left wall's x (0.3 and 0.7, for example).
// Leave the tanks' starting spots clear (startX and startY above).
const WALL_COLOUR = "#5d6678";   // blue-grey
const WALLS = [
  { x: 0.5, y: 0.5,  width: 0.025, height: 0.3 },   // centre
  { x: 0.3, y: 0.25, width: 0.15,  height: 0.045 }, // top left
  { x: 0.7, y: 0.25, width: 0.15,  height: 0.045 }, // top right (twin of top left)
  { x: 0.3, y: 0.75, width: 0.15,  height: 0.045 }, // bottom left
  { x: 0.7, y: 0.75, width: 0.15,  height: 0.045 }  // bottom right (twin of bottom left)
];

// ============================================================
// SETUP - get the canvas ready to draw on
// ============================================================

const canvas = document.getElementById("arena");
const pen = canvas.getContext("2d"); // the "pen" we draw with

let arenaWidth = 0;
let arenaHeight = 0;
let wallBoxes = []; // the WALLS list from the settings, worked out in pixels

// Match the canvas to the window. Runs at the start and whenever the window is resized.
function fitArenaToWindow() {
  arenaWidth = window.innerWidth;
  arenaHeight = window.innerHeight;

  // Some screens pack in extra dots per pixel. This keeps the drawing sharp on them.
  const sharpness = window.devicePixelRatio || 1;
  canvas.width = arenaWidth * sharpness;
  canvas.height = arenaHeight * sharpness;
  pen.setTransform(sharpness, 0, 0, sharpness, 0, 0);

  // Work out where the four sides of each wall are, in pixels
  wallBoxes = WALLS.map(wall => ({
    left: (wall.x - wall.width / 2) * arenaWidth,
    right: (wall.x + wall.width / 2) * arenaWidth,
    top: (wall.y - wall.height / 2) * arenaHeight,
    bottom: (wall.y + wall.height / 2) * arenaHeight
  }));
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
    name: player.name,
    colour: player.colour,
    barrelColour: player.barrelColour,
    keys: player.keys,
    cooldownLeft: 0                  // seconds until it can fire again (0 = ready)
  };
}

let tanks = [];        // the tanks still in the game
let bullets = [];      // every bullet on screen, from both tanks
let explosion = null;  // the explosion being shown (null = there isn't one)
let winner = null;     // the tank that won (null = still playing)

// Put everything back to the start. Used when the page opens and when R is pressed.
function resetGame() {
  tanks = [createTank(PLAYER_1), createTank(PLAYER_2)];
  bullets = [];
  explosion = null;
  winner = null;
}

resetGame();

// ============================================================
// SCREENS - switching between the menu, the game and Teams
// ============================================================

const menuScreen = document.getElementById("menu-screen");
const teamsScreen = document.getElementById("teams-screen");

let currentScreen = "menu"; // which screen we are on: "menu", "game" or "teams"

// Every change of screen goes through here
function showScreen(name) {
  currentScreen = name;

  // Hide each screen unless it is the one we want.
  // On "game" both are hidden, so you can see the arena underneath.
  menuScreen.hidden = name !== "menu";
  teamsScreen.hidden = name !== "teams";

  releaseAllKeys(); // so a key held on one screen does nothing on the next
}

// Start a fresh 1v1 game
function startOneVsOne() {
  resetGame();
  showScreen("game");
}

document.getElementById("one-v-one-button").addEventListener("click", startOneVsOne);
document.getElementById("teams-button").addEventListener("click", () => showScreen("teams"));
document.getElementById("back-button").addEventListener("click", () => showScreen("menu"));

// Share the colours from the settings with style.css, so the menu matches the game
const pageStyle = document.documentElement.style;
pageStyle.setProperty("--arena-colour", ARENA_COLOUR);
pageStyle.setProperty("--border-colour", BORDER_COLOUR);
pageStyle.setProperty("--green-colour", PLAYER_1.colour);
pageStyle.setProperty("--orange-colour", PLAYER_2.colour);

// ============================================================
// KEYBOARD - remember which keys are being held down
// ============================================================

const keysHeld = {};

window.addEventListener("keydown", function (event) {
  // Ignore browser shortcuts such as Cmd+S
  if (event.metaKey || event.ctrlKey) return;

  // Escape always goes back to the menu
  if (event.code === "Escape") showScreen("menu");

  // The rest of the keys only do something during a game
  if (currentScreen !== "game") return;

  // Stop the arrow keys and Space from scrolling the page
  if (event.code.startsWith("Arrow") || event.code === "Space") event.preventDefault();

  keysHeld[event.code] = true;

  if (event.code === "KeyR") resetGame();
});

window.addEventListener("keyup", function (event) {
  keysHeld[event.code] = false;
});

// Forget every key that was being held down
function releaseAllKeys() {
  for (const key in keysHeld) {
    keysHeld[key] = false;
  }
}

// If you click away to another window, let go of every key,
// so the tanks don't keep driving by themselves.
window.addEventListener("blur", releaseAllKeys);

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
  // If the window has changed size, bring the tank back to a clear spot first
  pushTankOutOfWalls(tank);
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

// Turn and drive a tank, but undo it if that makes it hit the other tank or get jammed in a wall
function tryToMove(tank, turn, distance) {
  const otherTank = tanks.find(other => other !== tank);

  // Remember how things were, in case we need to undo
  const oldX = tank.x;
  const oldY = tank.y;
  const oldAngle = tank.angle;
  const oldGap = distanceBetween(tank, otherTank);
  const wereTouching = tanksTouch(tank, otherTank);
  const wasInWall = tankTouchesWall(tank);

  tank.angle += turn;

  // cos and sin split the distance into "how far across" and "how far down"
  tank.x += Math.cos(toRadians(tank.angle)) * distance;
  tank.y += Math.sin(toRadians(tank.angle)) * distance;

  pushTankOutOfWalls(tank);
  keepTankInArena(tank);

  // Shrinking the window can squash the tanks together. If that has happened,
  // allow moves that take them further apart, so they never get stuck.
  const escaping = wereTouching && distanceBetween(tank, otherTank) > oldGap;

  const hitTank = tanksTouch(tank, otherTank) && !escaping;
  const hitWall = tankTouchesWall(tank) && !wasInWall;

  if (hitTank || hitWall) {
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

// If any part of the tank is inside a wall, slide it out by the shortest way.
// This is what lets a tank scrape along a wall instead of sticking to it.
function pushTankOutOfWalls(tank) {
  for (const box of wallBoxes) {
    for (const i of [0, 1]) { // part 0 is the body, part 1 is the barrel
      const push = findPush(getTankParts(tank)[i], getWallCorners(box));

      if (push) {
        tank.x += push.x;
        tank.y += push.y;
      }
    }
  }
}

// ============================================================
// BULLETS - firing them, moving them, bouncing them and hitting tanks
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

    // Its speed, split into "how fast across" and "how fast down".
    // Bouncing just flips one of these from plus to minus (or back again).
    speedX: Math.cos(toRadians(tank.angle)) * BULLET_SPEED,
    speedY: Math.sin(toRadians(tank.angle)) * BULLET_SPEED,

    tank: tank,             // which tank fired it
    bounces: 0,             // how many times it has bounced so far
    canHitOwnTank: false,   // it starts on the tank's own barrel, so it is harmless to that tank at first
    finished: false         // true when it should disappear
  };
}

// Move every bullet, then throw away the finished ones
function moveBullets(seconds) {
  // Move in several tiny steps instead of one big jump, so a fast bullet can't skip
  // straight through a wall or tank. No step is longer than the bullet's radius.
  const steps = Math.ceil(BULLET_SPEED * seconds / BULLET_RADIUS);

  for (let step = 0; step < steps; step++) {
    for (const bullet of bullets) {
      if (bullet.finished) continue; // skip this one

      moveBulletOneStep(bullet, seconds / steps);
      checkForHit(bullet);

      if (winner) return; // a tank was hit, so the game is over
    }
  }

  bullets = bullets.filter(bullet => !bullet.finished);
}

// Move across, then down. Doing them separately tells us which way to bounce.
function moveBulletOneStep(bullet, seconds) {
  const newX = bullet.x + bullet.speedX * seconds;
  if (bulletIsBlocked(bullet, newX, bullet.y)) {
    bullet.speedX = -bullet.speedX; // hit the side of something: swap left and right
    countBounce(bullet);
  } else {
    bullet.x = newX;
  }

  const newY = bullet.y + bullet.speedY * seconds;
  if (bulletIsBlocked(bullet, bullet.x, newY)) {
    bullet.speedY = -bullet.speedY; // hit the top or bottom of something: swap up and down
    countBounce(bullet);
  } else {
    bullet.y = newY;
  }
}

// Would moving here make the bullet hit a wall or an arena edge?
// It must also be getting CLOSER, so a bullet that is on its way out is never trapped.
function bulletIsBlocked(bullet, newX, newY) {
  const oldGap = gapToNearestSurface(bullet.x, bullet.y);
  const newGap = gapToNearestSurface(newX, newY);

  return newGap < BULLET_RADIUS && newGap < oldGap;
}

function countBounce(bullet) {
  bullet.canHitOwnTank = true; // it's coming back, so watch out!

  if (bullet.bounces >= MAX_BOUNCES) {
    bullet.finished = true; // no bounces left
  } else {
    bullet.bounces += 1;
  }
}

// The distance from a point to the closest wall or arena edge
function gapToNearestSurface(x, y) {
  return Math.min(
    x - BORDER_THICKNESS,                 // left edge
    arenaWidth - BORDER_THICKNESS - x,    // right edge
    y - BORDER_THICKNESS,                 // top edge
    arenaHeight - BORDER_THICKNESS - y,   // bottom edge
    ...wallBoxes.map(box => gapToBox(x, y, box))
  );
}

// The distance from a point to a box (0 if the point is inside it)
function gapToBox(x, y, box) {
  // Find the spot on the box that is closest to the point...
  const closestX = Math.min(Math.max(x, box.left), box.right);
  const closestY = Math.min(Math.max(y, box.top), box.bottom);

  // ...and measure how far away it is
  return Math.hypot(x - closestX, y - closestY);
}

// See if a bullet has hit either tank
function checkForHit(bullet) {
  if (bullet.finished) return;

  for (const tank of tanks) {
    const touching = bulletTouchesTank(bullet, tank);

    if (tank === bullet.tank && !bullet.canHitOwnTank) {
      // Only just fired. Once it is clear of its own tank, it becomes dangerous to it.
      if (!touching) bullet.canHitOwnTank = true;
    } else if (touching) {
      blowUp(tank);
      return;
    }
  }
}

// A bullet touches a tank if the gap between them is smaller than the bullet's radius
function bulletTouchesTank(bullet, tank) {
  const cos = Math.cos(toRadians(tank.angle));
  const sin = Math.sin(toRadians(tank.angle));
  const across = bullet.x - tank.x;
  const down = bullet.y - tank.y;

  // Look at it from the tank driver's seat: how far in front, and how far to the side?
  // From there the tank is never tilted, so it is just two simple boxes.
  const forward = across * cos + down * sin;
  const sideways = down * cos - across * sin;

  const body = { left: -TANK_LENGTH / 2, right: TANK_LENGTH / 2, top: -TANK_WIDTH / 2, bottom: TANK_WIDTH / 2 };
  const barrel = { left: 0, right: BARREL_LENGTH, top: -BARREL_WIDTH / 2, bottom: BARREL_WIDTH / 2 };

  return gapToBox(forward, sideways, body) < BULLET_RADIUS ||
         gapToBox(forward, sideways, barrel) < BULLET_RADIUS;
}

// Remove a tank, start the explosion, and the other tank wins
function blowUp(tank) {
  winner = tanks.find(other => other !== tank);
  tanks = [winner];
  bullets = [];
  explosion = { x: tank.x, y: tank.y, age: 0 }; // age = seconds since it started
}

// ============================================================
// SHAPES - working out whether tanks are touching each other or a wall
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

function tankTouchesWall(tank) {
  return wallBoxes.some(box =>
    getTankParts(tank).some(part => rectanglesOverlap(part, getWallCorners(box)))
  );
}

// The four corners of a wall, in order around it
function getWallCorners(box) {
  return [
    { x: box.left, y: box.top },
    { x: box.right, y: box.top },
    { x: box.right, y: box.bottom },
    { x: box.left, y: box.bottom }
  ];
}

function rectanglesOverlap(rectA, rectB) {
  return findPush(rectA, rectB) !== null;
}

// Finds the shortest push that would move rectangle A out of rectangle B.
// Gives null if they aren't overlapping, so no push is needed.
//
// If you can see a gap between two rectangles from any side, they aren't overlapping.
// It is enough to look along the sides of each rectangle.
function findPush(rectA, rectB) {
  let shortest = Infinity;
  let push = null;

  for (const rect of [rectA, rectB]) {
    // Corner 0 to corner 1 is one side, and corner 1 to corner 2 is the other
    for (const i of [0, 1]) {
      const sideX = rect[i + 1].x - rect[i].x;
      const sideY = rect[i + 1].y - rect[i].y;
      const sideLength = Math.hypot(sideX, sideY);

      // The direction of this side, as a step exactly 1 pixel long
      const directionX = sideX / sideLength;
      const directionY = sideY / sideLength;

      // How far along this direction each corner is
      const positionsA = rectA.map(corner => corner.x * directionX + corner.y * directionY);
      const positionsB = rectB.map(corner => corner.x * directionX + corner.y * directionY);

      // How far A would have to move to get clear, going forwards or backwards
      const forwards = Math.max(...positionsB) - Math.min(...positionsA);
      const backwards = Math.max(...positionsA) - Math.min(...positionsB);

      if (forwards <= 0 || backwards <= 0) return null; // found a gap

      const distance = Math.min(forwards, backwards);
      if (distance < shortest) {
        shortest = distance;

        // The extra 0.01 of a pixel makes sure they end up properly apart
        const amount = forwards < backwards ? distance + 0.01 : -distance - 0.01;
        push = { x: directionX * amount, y: directionY * amount };
      }
    }
  }

  return push; // no gap from any side, so they overlap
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

  pen.fillStyle = WALL_COLOUR;
  for (const box of wallBoxes) {
    pen.fillRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
  }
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

// A circle that grows and fades away
function drawExplosion() {
  const progress = explosion.age / EXPLOSION_TIME; // 0 = just started, 1 = finished
  if (progress >= 1) return;

  pen.globalAlpha = 1 - progress; // how see-through: 1 = solid, 0 = invisible
  pen.fillStyle = EXPLOSION_COLOUR;
  pen.beginPath();
  pen.arc(explosion.x, explosion.y, EXPLOSION_SIZE * progress, 0, Math.PI * 2);
  pen.fill();
  pen.globalAlpha = 1; // back to solid for everything else
}

function drawWinMessage() {
  const size = Math.min(MESSAGE_SIZE, arenaWidth / 8);

  pen.textAlign = "center";
  pen.textBaseline = "middle";
  drawOutlinedText(winner.name + " wins!", arenaHeight / 2, size, winner.colour);
  drawOutlinedText("Press R to play again", arenaHeight / 2 + size, size / 3, "white");
}

// Text in the middle of the screen, with a dark outline so it shows up on top of walls
function drawOutlinedText(text, y, size, colour) {
  pen.font = "bold " + size + "px sans-serif";
  pen.lineJoin = "round";
  pen.lineWidth = size / 5;
  pen.strokeStyle = ARENA_COLOUR;
  pen.strokeText(text, arenaWidth / 2, y);
  pen.fillStyle = colour;
  pen.fillText(text, arenaWidth / 2, y);
}

// ============================================================
// GAME LOOP - move a little, draw, repeat
// ============================================================

// One frame of the 1v1 game
function playOneFrame(seconds) {
  // Move the bullets already in the air. New ones are added after this,
  // so each bullet first appears right at the tip of the barrel.
  if (!winner) moveBullets(seconds);

  // Do the same jobs for each tank in the list, every frame.
  // Once somebody has won, everything stays still until R is pressed.
  if (!winner) {
    for (const tank of tanks) moveTank(tank, seconds);
    for (const tank of tanks) tryToFire(tank, seconds);
  }

  if (explosion) explosion.age += seconds;

  for (const tank of tanks) drawTank(tank);
  for (const bullet of bullets) drawBullet(bullet);
  if (explosion) drawExplosion();
  if (winner) drawWinMessage();
}

let lastTime = performance.now();

function gameLoop(now) {
  // Time since the last frame, in seconds. We cap it at 0.05 so a tank
  // doesn't leap across the arena if the browser pauses for a moment.
  const seconds = Math.min(Math.max(now - lastTime, 0) / 1000, 0.05);
  lastTime = now;

  drawArena(); // always drawn, so it is the background for the menu too
  if (currentScreen === "game") playOneFrame(seconds);

  requestAnimationFrame(gameLoop); // ask the browser to run this again for the next frame
}

requestAnimationFrame(gameLoop);
