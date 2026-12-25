// ============================================================
// SETTINGS - change these numbers and colours, save the file,
// then refresh the browser to see what happens!
// ============================================================

// Tank movement (both players)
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
const BULLET_COOLDOWN = 0.4;     // how long a player must wait between shots, in seconds
const MAX_BULLETS_PER_TANK = 3;  // how many bullets each tank can have on screen at once
const MAX_BOUNCES = 0;           // how many times a bullet can bounce. The next thing it hits, it disappears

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

// Teams mode - where the two players start (both on the left, facing right)
const TEAMS_START_1 = { startX: 0.15, startY: 0.4, startAngle: 0 };
const TEAMS_START_2 = { startX: 0.15, startY: 0.6, startAngle: 0 };

// Rounds (Teams mode only). Round 1 has 1 bot, round 2 has 2 bots, and so on.
const NUMBER_OF_ROUNDS = 5;      // clear this many rounds to win
const STARTING_ROUND = 1;        // which round a new game starts on. For testing, try 5 to jump to the last round
const COUNTDOWN_TIME = 3;        // how long the "Round X" countdown lasts, in seconds
const BOT_SPEED_INCREASE = 10;   // how much faster bots drive each round, in pixels per second (0 = always the same)
const ROUND_INFO_SIZE = 22;      // height of the "Round 1 of 5" letters in the corner, in pixels

// The bots (Teams mode only)
const BOT = {
  colour: "mediumpurple",
  barrelColour: "indigo",
  startX: 0.85,                  // the first bot starts here. Any others are spread out in BOT_START_AREA
  startY: 0.5,
  startAngle: 180,
  speed: 130,                    // how fast it drives in round 1, in pixels per second (players use TANK_SPEED)
  turnSpeed: 100,                // how fast it turns, in degrees per second (players use TANK_TURN_SPEED)
  cooldown: 1.2                  // time between its shots, in seconds (players use BULLET_COOLDOWN)
};
const BOT_START_AREA = { left: 0.65, right: 0.92, top: 0.1, bottom: 0.9 }; // 0 to 1, like startX and startY
const BOT_AIM_INACCURACY = 12;   // how far off its aim can be, in degrees (0 = perfect aim, bigger = easier to beat)
const BOT_FIRE_ANGLE = 8;        // it fires when its barrel is within this many degrees of where it is aiming
const BOT_KEEP_DISTANCE = 280;   // it stops driving towards you when it is this close (and can see you), in pixels
const BOT_STUCK_TIME = 0.4;      // how long it must be blocked before it tries another way, in seconds
const BOT_DETOUR_TIME = 1.5;     // how long it tries the other way for, in seconds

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

// Makes one tank, using the settings for one player (or the bot).
// Tanks with the same team number are on the same side.
function createTank(player, team) {
  return {
    x: arenaWidth * player.startX,   // distance from the left of the window
    y: arenaHeight * player.startY,  // distance from the TOP of the window (bigger = lower down)
    angle: player.startAngle,
    name: player.name,
    colour: player.colour,
    barrelColour: player.barrelColour,
    team: team,
    keys: player.keys,               // the bot has no keys

    // The bot has its own numbers for these. "||" means "or, if there isn't one, use this"
    speed: player.speed || TANK_SPEED,
    turnSpeed: player.turnSpeed || TANK_TURN_SPEED,
    cooldown: player.cooldown || BULLET_COOLDOWN,

    controls: {},                    // what the driver wants to do right now (see CONTROLS below)
    cooldownLeft: 0                  // seconds until it can fire again (0 = ready)
  };
}

// The bot is an ordinary tank with a few extra things to remember
function createBot() {
  const bot = createTank(BOT, 2);
  bot.isBot = true;
  bot.speed += BOT_SPEED_INCREASE * (round - 1); // a little faster each round
  moveToClearSpot(bot);
  bot.aimError = randomAimError();   // how far off its aim is at the moment, in degrees
  bot.lastX = bot.x;                 // where it was last frame, to notice when it is stuck
  bot.lastY = bot.y;
  bot.stuckTime = 0;                 // how long it has been blocked, in seconds
  bot.detourTimeLeft = 0;            // how much longer to try another way, in seconds (0 = not doing that)
  bot.detourAngle = 0;               // which way to go while doing that
  return bot;
}

// Put a new bot somewhere clear on the right side, as far as possible from the other bots.
// It tries lots of spots, skips any that touch a wall, and keeps the best one.
function moveToClearSpot(bot) {
  const otherBots = tanks.filter(tank => tank.isBot);
  let bestSpot = { x: bot.x, y: bot.y };
  let bestGap = -1; // how far the best spot is from the nearest other bot

  for (let i = 0; i < 200; i++) {
    // The first try is the bot's normal starting spot. The rest are random.
    if (i > 0) {
      bot.x = arenaWidth * randomBetween(BOT_START_AREA.left, BOT_START_AREA.right);
      bot.y = arenaHeight * randomBetween(BOT_START_AREA.top, BOT_START_AREA.bottom);
    }
    keepTankInArena(bot);
    if (tankTouchesWall(bot)) continue; // no good, try another

    // With no other bots yet, this is Infinity, so the first clear spot is chosen
    const gap = Math.min(...otherBots.map(other => distanceBetween(bot, other)));
    if (gap > bestGap) {
      bestGap = gap;
      bestSpot = { x: bot.x, y: bot.y };
    }
  }

  bot.x = bestSpot.x;
  bot.y = bestSpot.y;
}

function randomBetween(smallest, biggest) {
  return smallest + Math.random() * (biggest - smallest);
}

let gameMode = "1v1";  // which game we are playing: "1v1" or "teams"
let tanks = [];        // the tanks still in the game
let bullets = [];      // every bullet on screen, from all the tanks
let explosions = [];   // the explosions being shown
let winner = null;     // a tank from the side that won (null = still playing)
let round = 1;         // which round we are on (Teams mode only)
let countdownLeft = 0; // seconds until the round starts (0 = play has started. Always 0 in 1v1)

// Put everything back to the start. Used when the page opens and when R is pressed.
function resetGame() {
  bullets = [];
  explosions = [];
  winner = null;
  countdownLeft = 0;

  if (gameMode === "teams") {
    startRound(STARTING_ROUND);
  } else {
    tanks = [createTank(PLAYER_1, 1), createTank(PLAYER_2, 2)];
  }
}

// Set up one round of Teams mode: two fresh players, the right number of bots, and a countdown
function startRound(newRound) {
  round = newRound;
  bullets = [];
  countdownLeft = COUNTDOWN_TIME;

  // "..." copies all of a player's settings, then the Teams starting spot replaces the normal one
  tanks = [
    createTank({ ...PLAYER_1, ...TEAMS_START_1 }, 1),
    createTank({ ...PLAYER_2, ...TEAMS_START_2 }, 1)
  ];

  // Round 1 adds 1 bot, round 2 adds 2 bots, and so on
  for (let i = 0; i < round; i++) {
    tanks.push(createBot());
  }
}

resetGame();

// ============================================================
// SCREENS - switching between the menu and the game
// ============================================================

const menuScreen = document.getElementById("menu-screen");

let currentScreen = "menu"; // which screen we are on: "menu" or "game"

// Every change of screen goes through here
function showScreen(name) {
  currentScreen = name;

  // Hide the menu during a game, so you can see the arena underneath
  menuScreen.hidden = name !== "menu";

  releaseAllKeys(); // so a key held on one screen does nothing on the next
}

// Start a fresh game. "mode" is "1v1" or "teams"
function startGame(mode) {
  gameMode = mode;
  resetGame();
  showScreen("game");
}

document.getElementById("one-v-one-button").addEventListener("click", () => startGame("1v1"));
document.getElementById("teams-button").addEventListener("click", () => startGame("teams"));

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
// CONTROLS - what each tank's driver wants to do this frame.
// A player's controls come from the keyboard. The bot works out its own.
// After that, every tank moves and fires in exactly the same way.
// ============================================================

function chooseControls(tank, seconds) {
  if (tank.isBot) return chooseBotControls(tank, seconds);

  return {
    forward: keysHeld[tank.keys.forward],
    backward: keysHeld[tank.keys.backward],
    left: keysHeld[tank.keys.left],
    right: keysHeld[tank.keys.right],
    fire: keysHeld[tank.keys.fire]
  };
}

// The bot's "brain". It runs every frame and decides which controls to press.
function chooseBotControls(bot, seconds) {
  // 1. Who is the nearest player still in the game?
  const target = findNearestEnemy(bot);
  const distance = distanceBetween(bot, target);

  // 2. Which way are they? Add the aim error, so it isn't a perfect shot.
  const angleToTarget = toDegrees(Math.atan2(target.y - bot.y, target.x - bot.x));
  const aimAngle = angleToTarget + bot.aimError;

  // 3. Am I stuck? If so, this starts a detour.
  checkIfStuck(bot, seconds);
  const onDetour = bot.detourTimeLeft > 0;

  // 4. Which way do I need to turn? Minus = left, plus = right.
  const turnNeeded = angleDifference(bot.angle, onDetour ? bot.detourAngle : aimAngle);

  // 5. Should I drive?
  const facingRightWay = Math.abs(turnNeeded) < 45;
  let forward, backward;
  if (onDetour) {
    forward = facingRightWay;    // go the new way...
    backward = !facingRightWay;  // ...but reverse away from the wall while still turning
  } else {
    // Stop once I'm close enough, but only if there is no wall in the way
    const closeEnough = distance < BOT_KEEP_DISTANCE && canSee(bot, target);
    forward = facingRightWay && !closeEnough;
    backward = facingRightWay && closeEnough && distance < BOT_KEEP_DISTANCE * 0.7; // much too close, so back off
  }

  return {
    forward: forward,
    backward: backward,
    left: turnNeeded < -2,       // the 2 degrees of slack stops it wobbling from side to side
    right: turnNeeded > 2,
    fire: Math.abs(angleDifference(bot.angle, aimAngle)) < BOT_FIRE_ANGLE
  };
}

// The closest tank that is on a different team
function findNearestEnemy(bot) {
  const enemies = tanks.filter(tank => tank.team !== bot.team);
  enemies.sort((a, b) => distanceBetween(bot, a) - distanceBetween(bot, b)); // closest first
  return enemies[0];
}

// Is there a clear line between two tanks? Checks 50 spots along it to see if any are inside a wall.
function canSee(tankA, tankB) {
  for (let i = 0; i <= 50; i++) {
    const x = tankA.x + (tankB.x - tankA.x) * i / 50;
    const y = tankA.y + (tankB.y - tankA.y) * i / 50;
    if (wallBoxes.some(box => gapToBox(x, y, box) === 0)) return false;
  }
  return true;
}

// If the bot has been trying to drive but hardly moving, pick another direction for a while
function checkIfStuck(bot, seconds) {
  bot.detourTimeLeft = Math.max(0, bot.detourTimeLeft - seconds);

  // bot.controls still holds what it decided last frame
  const wasDriving = bot.controls.forward || bot.controls.backward;
  const distanceMoved = Math.hypot(bot.x - bot.lastX, bot.y - bot.lastY);
  const hardlyMoved = distanceMoved < bot.speed * seconds * 0.25; // under a quarter of normal

  bot.stuckTime = wasDriving && hardlyMoved ? bot.stuckTime + seconds : 0;
  bot.lastX = bot.x;
  bot.lastY = bot.y;

  if (bot.stuckTime >= BOT_STUCK_TIME) {
    const side = Math.random() < 0.5 ? -90 : 90; // flip a coin: left or right
    bot.detourAngle = bot.angle + side;
    bot.detourTimeLeft = BOT_DETOUR_TIME;
    bot.stuckTime = 0;
  }
}

// A random number between minus BOT_AIM_INACCURACY and plus BOT_AIM_INACCURACY
function randomAimError() {
  return (Math.random() * 2 - 1) * BOT_AIM_INACCURACY;
}

// The shortest turn from one angle to another, always between -180 and 180.
// Without this, the bot might turn nearly all the way round instead of a tiny bit the other way.
function angleDifference(from, to) {
  const difference = (to - from) % 360;
  if (difference > 180) return difference - 360;
  if (difference < -180) return difference + 360;
  return difference;
}

// ============================================================
// MOVING A TANK
// "seconds" is the tiny amount of time since the last frame.
// ============================================================

// The computer's sin and cos maths uses "radians" instead of degrees
function toRadians(degrees) {
  return degrees * Math.PI / 180;
}

// ...and this turns them back into degrees
function toDegrees(radians) {
  return radians * 180 / Math.PI;
}

// Works for any tank: "tank" is whichever one we are moving right now
function moveTank(tank, seconds) {
  // If the window has changed size, bring the tank back to a clear spot first
  pushTankOutOfWalls(tank);
  keepTankInArena(tank);

  // The left and right controls turn the tank
  let turn = 0;
  if (tank.controls.left) turn -= tank.turnSpeed * seconds;
  if (tank.controls.right) turn += tank.turnSpeed * seconds;

  // The forward and backward controls drive it
  let distance = 0;
  if (tank.controls.forward) distance += tank.speed * seconds;
  if (tank.controls.backward) distance -= tank.speed * seconds;

  // Two separate steps, so if one is blocked the other can still happen
  tryToMove(tank, turn, 0);
  tryToMove(tank, 0, distance);
}

// Turn and drive a tank, but undo it if that makes it hit another tank or get jammed in a wall
function tryToMove(tank, turn, distance) {
  const otherTanks = tanks.filter(other => other !== tank);

  // Remember how things were, in case we need to undo
  const oldX = tank.x;
  const oldY = tank.y;
  const oldAngle = tank.angle;
  const oldGaps = otherTanks.map(other => distanceBetween(tank, other));
  const wereTouching = otherTanks.map(other => tanksTouch(tank, other));
  const wasInWall = tankTouchesWall(tank);

  tank.angle += turn;

  // cos and sin split the distance into "how far across" and "how far down"
  tank.x += Math.cos(toRadians(tank.angle)) * distance;
  tank.y += Math.sin(toRadians(tank.angle)) * distance;

  pushTankOutOfWalls(tank);
  keepTankInArena(tank);

  // Check each of the other tanks. "i" is its place in the lists above.
  const hitTank = otherTanks.some((other, i) => {
    // Shrinking the window can squash the tanks together. If that has happened,
    // allow moves that take them further apart, so they never get stuck.
    const escaping = wereTouching[i] && distanceBetween(tank, other) > oldGaps[i];

    return tanksTouch(tank, other) && !escaping;
  });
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

// Fire a bullet if the tank's driver wants to and it is allowed to shoot
function tryToFire(tank, seconds) {
  // Count the cooldown down towards 0
  tank.cooldownLeft = Math.max(0, tank.cooldownLeft - seconds);

  if (!tank.controls.fire) return;   // not pressing fire
  if (tank.cooldownLeft > 0) return; // still waiting after the last shot

  const bulletsInFlight = bullets.filter(bullet => bullet.tank === tank).length;
  if (bulletsInFlight >= MAX_BULLETS_PER_TANK) return; // too many on screen already

  bullets.push(createBullet(tank));
  tank.cooldownLeft = tank.cooldown;
  if (tank.isBot) tank.aimError = randomAimError(); // aim slightly differently next time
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

      if (bullets.length === 0) return; // that hit ended the round or the game, so the bullets were cleared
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

// See if a bullet has hit any tank
function checkForHit(bullet) {
  if (bullet.finished) return;

  for (const tank of tanks) {
    // In Teams mode, bullets pass harmlessly through everyone on the shooter's team
    if (gameMode === "teams" && tank.team === bullet.tank.team) continue;

    const touching = bulletTouchesTank(bullet, tank);

    if (tank === bullet.tank && !bullet.canHitOwnTank) {
      // Only just fired. Once it is clear of its own tank, it becomes dangerous to it.
      if (!touching) bullet.canHitOwnTank = true;
    } else if (touching) {
      bullet.finished = true;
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

// Remove a tank and start its explosion. If only one team is left, the round or game is over.
function blowUp(tank) {
  tanks = tanks.filter(other => other !== tank);
  explosions.push({ x: tank.x, y: tank.y, age: 0 }); // age = seconds since it started

  const oneTeamLeft = tanks.every(other => other.team === tanks[0].team);
  if (!oneTeamLeft) return; // keep fighting

  // In Teams mode, if the players are the ones left, they cleared the round
  const clearedRound = gameMode === "teams" && !tanks[0].isBot;

  if (clearedRound && round < NUMBER_OF_ROUNDS) {
    startRound(round + 1);
  } else {
    winner = tanks[0];
    bullets = [];
  }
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
function drawExplosion(explosion) {
  const progress = explosion.age / EXPLOSION_TIME; // 0 = just started, 1 = finished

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
  drawOutlinedText(winner.name + " wins!", arenaHeight / 2, size, winner.colour); // "Green wins!" or "Orange wins!"
  drawOutlinedText("Press R to play again", arenaHeight / 2 + size, size / 3, "white");
}

// The end of a Teams game: "Victory!" or "Defeated on round 3"
function drawTeamsResult() {
  const text = winner.isBot ? "Defeated on round " + round : "Victory!";
  const size = Math.min(MESSAGE_SIZE, arenaWidth / 12); // smaller than in 1v1, because the text is longer

  pen.textAlign = "center";
  pen.textBaseline = "middle";
  drawOutlinedText(text, arenaHeight / 2, size, "white");
  drawOutlinedText("Press R to play again", arenaHeight / 2 + size, size / 3, "white");
  drawOutlinedText("Press Escape for the menu", arenaHeight / 2 + size * 1.5, size / 3, "white");
}

// "Round 2" with 3, 2, 1 underneath
function drawCountdown() {
  const size = Math.min(MESSAGE_SIZE, arenaWidth / 8);

  pen.textAlign = "center";
  pen.textBaseline = "middle";
  drawOutlinedText("Round " + round, arenaHeight / 2 - size / 2, size, "white");
  drawOutlinedText(Math.ceil(countdownLeft), arenaHeight / 2 + size / 2, size, "white"); // ceil rounds up: 2.4 shows as 3
}

// The round and the number of bots left, in the top left corner
function drawRoundInfo() {
  const botsLeft = tanks.filter(tank => tank.isBot).length;
  const gap = BORDER_THICKNESS + 12; // how far from the edges of the window

  pen.textAlign = "left";
  pen.textBaseline = "top";
  pen.font = "bold " + ROUND_INFO_SIZE + "px sans-serif";
  pen.fillStyle = "white";
  pen.fillText("Round " + round + " of " + NUMBER_OF_ROUNDS, gap, gap);
  pen.fillText("Bots left: " + botsLeft, gap, gap + ROUND_INFO_SIZE * 1.3);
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

// Tanks and bullets stay still during a countdown, and once the game is over
function isFrozen() {
  return winner !== null || countdownLeft > 0;
}

// One frame of the game (1v1 or Teams)
function playOneFrame(seconds) {
  countdownLeft = Math.max(0, countdownLeft - seconds);

  // Move the bullets already in the air. New ones are added after this,
  // so each bullet first appears right at the tip of the barrel.
  if (!isFrozen()) moveBullets(seconds);

  // Do the same jobs for each tank in the list, every frame.
  // We check again, because a bullet may have just ended the round or the game.
  if (!isFrozen()) {
    for (const tank of tanks) tank.controls = chooseControls(tank, seconds);
    for (const tank of tanks) moveTank(tank, seconds);
    for (const tank of tanks) tryToFire(tank, seconds);
  }

  // Age the explosions, then throw away the finished ones
  for (const explosion of explosions) explosion.age += seconds;
  explosions = explosions.filter(explosion => explosion.age < EXPLOSION_TIME);

  if (gameMode === "teams") drawRoundInfo(); // drawn first, so tanks and bullets show up on top of it
  for (const tank of tanks) drawTank(tank);
  for (const bullet of bullets) drawBullet(bullet);
  for (const explosion of explosions) drawExplosion(explosion);

  if (countdownLeft > 0) drawCountdown();
  if (winner && gameMode === "teams") drawTeamsResult();
  if (winner && gameMode === "1v1") drawWinMessage();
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
