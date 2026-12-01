// Pure economy calculations shared by gameplay and deterministic tests.
(function(root){
'use strict';
function stockPricing(rig, z) {
  const supplyScale = 1 + ((rig.mult * z.mult) - 1) * 0.55;
  return {
    plugPackCost: Math.round(20 * supplyScale),
    plugPackQty: 3,
    stdCost: Math.round(45 * supplyScale),
    hdCost: Math.round(95 * supplyScale)
  };
}

function conditionSurcharge(value) {
  const savedCondition = Number.isFinite(value) ? value : 100;
  const condition = Math.max(0, Math.min(100, savedCondition));
  if (condition >= 80) return 0;
  if (condition >= 60) return 0.05;
  if (condition >= 40) return 0.10;
  if (condition >= 20) return 0.15;
  return 0.20;
}

function serviceCost(condition) {
  const safeCondition = Math.max(0, Math.min(100, Number.isFinite(condition) ? condition : 100));
  return Math.ceil((100 - safeCondition) * 1.5);
}

function overhead(job, rig, z, surcharge) {
  // Once a dispatch is generated, preserve its quoted operating overhead,
  // including the rig-condition surcharge in effect when the call was offered.
  if (job && Number.isFinite(job.operatingOverhead)) return job.operatingOverhead;
  const heavyFactor = job && job.veh && job.veh.heavy ? 1.25 : 1.0;
  const conditionMultiplier = 1 + surcharge;
  return Math.round(12 * rig.mult * z.mult * heavyFactor * conditionMultiplier);
}

function upgradeSpec(tool) {
  if (!tool) return { cost: 0, gears: 0, isBreakthrough: false, tierIndex: 1 };
  const lvl = tool.level;
  const tierIndex = Math.min(6, Math.floor((lvl - 1) / 4) + 1);
  const isBreakthrough = lvl < 24 && lvl % 4 === 0;
  // Calibrated Gradual Milestone Curve:
  // Early Hook (4-5 calls) -> Early-Mid (8-10) -> Mid (20-25) -> Upper-Mid (50-60) -> Late (150-200) -> Endgame (300-350)
  const tierSteps = Math.floor((lvl - 1) / 4);
  const upperMidBoost = lvl >= 13 ? 1.14 : 1.0;
  // Preserve the established early-game discount and 15% late-game easing.
  const earlyUpgradeDiscount = lvl <= 4 ? 0.80 : 1.0;
  const lateGameDiscount = lvl >= 13 ? 0.85 : 1.0;
  const rawCost =
    tool.baseCost *
    3.68 * earlyUpgradeDiscount * lateGameDiscount *
    Math.pow(1.250, lvl - 1) *
    Math.pow(1.250, tierSteps) *
    upperMidBoost *
    (isBreakthrough ? 1.18 : 1.0);
  const roundStep = rawCost >= 50000 ? 500 : rawCost >= 10000 ? 100 : rawCost >= 1000 ? 50 : 10;
  const cost = Math.round(rawCost / roundStep) * roundStep;

  // Gold Gear costs are milestone-based and intentionally attainable through play.
  // Across four tools, the five major breakthroughs cost 60 Gears total.
  let gears = 0;
  if (isBreakthrough) {
    if (lvl === 4) gears = 1;
    else if (lvl === 8) gears = 2;
    else if (lvl === 12) gears = 3;
    else if (lvl === 16) gears = 4;
    else if (lvl === 20) gears = 5;
    else gears = Math.min(6, Math.floor(lvl / 4) + 1);
  }
  return { cost, gears, isBreakthrough, tierIndex };
}
const api=Object.freeze({stockPricing,conditionSurcharge,serviceCost,overhead,upgradeSpec});
if(typeof module==="object" && module.exports) module.exports=api;
else root.DelWinEconomy=api;
})(typeof globalThis==="object"?globalThis:this);
