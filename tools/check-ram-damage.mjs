import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync("js/06-battle-logic.js", "utf8");
const start = source.indexOf("    function applyRamDamage(");
const end = source.indexOf("    function updateTrackedSpeed(", start);
assert(start >= 0 && end > start, "Ramming and movement functions are missing");

let now = 1000;
let target;
const context = vm.createContext({
  performance: { now: () => now },
  tankIsAlive: (tank) => tank.health > 0,
  getTerrainSpeedMultiplier: () => 1,
  damageTank: (tank, damage) => { tank.health = Math.max(0, tank.health - damage); },
  tankMobilityIsBroken: () => false,
  tankCollides: () => true,
  getTankCollisionRect: (tank) => tank,
  getAllBattleTanks: () => [target],
  rotatedRectsIntersect: () => true
});
vm.runInContext(source.slice(start, end), context);

function makeTank(mass, speed, team, x) {
  return { mass, currentSpeed: speed, speed: 200, health: 1000, maxHealth: 1000,
    team, x, y: 0, angle: 0 };
}

const heavy = makeTank(60, 100, "ally", 0);
target = makeTank(20, 0, "enemy", 10);
assert.equal(context.moveTank(heavy, 1), false);
assert(1000 - target.health > 1000 - heavy.health, "Lighter target should take more damage");
assert.equal(heavy.x, 0, "Blocked movement should restore position");

const afterFirstHit = target.health;
context.moveTank(heavy, 1);
assert.equal(target.health, afterFirstHit, "Continuous contact should not deal damage every frame");

now += 800;
const slow = makeTank(60, 20, "ally", 0);
target = makeTank(20, 0, "enemy", 10);
context.applyRamDamage(slow, target);
assert.equal(target.health, 1000, "Low speed contact should not cause damage");

const parallel = makeTank(60, 100, "ally", 0);
target = makeTank(20, 100, "enemy", 10);
context.applyRamDamage(parallel, target);
assert.equal(target.health, 1000, "Matching velocity should not cause damage");

target.currentSpeed = -100;
context.applyRamDamage(parallel, target);
assert(target.health < 1000, "Head-on collision should cause damage");

now += 800;
const friendly = makeTank(60, 100, "ally", 0);
target = makeTank(20, 0, "ally", 10);
context.applyRamDamage(friendly, target);
assert.equal(target.health, 1000, "Friendly contact should not cause damage");

console.log("Ramming: mass, closing speed, damage split, cooldown, movement and friendly contact passed.");
