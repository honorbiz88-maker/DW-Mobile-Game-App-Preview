// DelWin Mobile: Roadside Tire Rescue
// Full Build with:
// - Hub-aligned Tool Tiers (Hubs 1-6 map directly to Tool Tiers 1-6 across 24 zones)
// - Calibrated Gradual Milestone Curve: Early Hook (4-5 calls) -> Early-Mid (8-10) -> Mid (20-25) -> Upper-Mid (50-60) -> Late (150-200) -> Endgame (300-350)
// - Scarce Gold Gear progression: one 20-clean-call streak reward; career and contract milestones
// - Zero broken-image text flash (empty alt + cached src swap)
// - Press-and-Hold smooth PSI inflation & bleeding (eliminates mobile double-tap zoom)
// - Top currency pills ($ Cash, ⚙️ Gold Gears, ⚡ Tokens) linked directly to Dispatch Shop
// - 2X Surge Ad Charges (3 max, 1 ad = +1 charge, 8h recharge per charge, or 3 ⚡ instant surge)
// - Token Ad Drop (3 max, 1 ad = +3 ⚡, 6h recharge per charge)
// - Per-call Fleet Operating Overhead based on Rig Tier & Zone Multiplier
// - Preserves all exact asset filenames: rig-t1..t6, tool-impact/jack/comp/radar-t1..t6, veh-*, bay-tire-*, bay-hd-tire-*

const SoundFX = (() => {
  let enabled = true;
  let ctx = null;
  function beep(freq, dur = 0.08, type = 'triangle', gainVal = 0.08) {
    if (!enabled) return;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = gainVal;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (e) {}
  }
  return {
    toggle() { enabled = !enabled; return enabled; },
    chock() { beep(180, 0.07, 'square', 0.07); },
    jack() { beep(130, 0.11, 'sawtooth', 0.08); },
    impact() { beep(240, 0.06, 'square', 0.09); setTimeout(() => beep(310, 0.05, 'square', 0.07), 45); },
    scan() { beep(520, 0.09, 'sine', 0.07); setTimeout(() => beep(740, 0.12, 'sine', 0.07), 80); },
    air() { beep(420, 0.06, 'sine', 0.045); },
    torqueClick() { beep(640, 0.06, 'triangle', 0.09); },
    success() { beep(523, 0.09); setTimeout(() => beep(659, 0.09), 90); setTimeout(() => beep(784, 0.16), 180); },
    error() { beep(140, 0.18, 'sawtooth', 0.1); }
  };
})();

const TIER_NAMES = ['Novice', 'Intermediate', 'Pro', 'Commercial', 'Heavy-Duty', 'Master'];

const HUB_TIERS = [
  { hubNum: 1, key: 'HUB 1 · ATLANTA METRO', name: 'Atlanta Metro', toolTier: 1, levels: 'Lvl 1–4', entryRep: 0 },
  { hubNum: 2, key: 'HUB 2 · GEORGIA FREIGHT', name: 'Georgia Freight', toolTier: 2, levels: 'Lvl 5–8', entryRep: 1800 },
  { hubNum: 3, key: 'HUB 3 · COASTAL PORTS', name: 'Coastal Ports', toolTier: 3, levels: 'Lvl 9–12', entryRep: 7500 },
  { hubNum: 4, key: 'HUB 4 · SOUTHEAST EXPRESS', name: 'Southeast Express', toolTier: 4, levels: 'Lvl 13–16', entryRep: 21000 },
  { hubNum: 5, key: 'HUB 5 · GULF CORRIDOR', name: 'Gulf Corridor', toolTier: 5, levels: 'Lvl 17–20', entryRep: 45000 },
  { hubNum: 6, key: 'HUB 6 · APEX SYNDICATE', name: 'Apex Syndicate', toolTier: 6, levels: 'Lvl 21–24', entryRep: 80000 }
];

const RIG_TIERS = [
  { tier: 1, name: 'Tier 1: Novice Roadside Van', img: 'assets/rig-t1.webp', color: '#cbd5e1', reqLvl: 1, req: 'Starting Rig', cashCost: 0, partCost: 0, tokenCost: 0, mult: 1.00, capPlugs: 6, capStd: 3, capHd: 1, perk: 'Standard highway response rig (1.00x Payouts).' },
  { tier: 2, name: 'Tier 2: Intermediate Utility Pickup', img: 'assets/rig-t2.webp', color: '#38bdf8', reqLvl: 5, req: 'All Tools Lvl 5+', cashCost: 1800, partCost: 1, tokenCost: 0, mult: 1.12, capPlugs: 9, capStd: 4, capHd: 2, perk: '1.12x Base Payouts & Twin Amber Strobes.' },
  { tier: 3, name: 'Tier 3: Pro Extended Tire Truck', img: 'assets/rig-t3.webp', color: '#f59e0b', reqLvl: 9, req: 'All Tools Lvl 9+', cashCost: 9500, partCost: 2, tokenCost: 0, mult: 1.25, capPlugs: 12, capStd: 6, capHd: 3, perk: '1.25x Base Payouts & Exterior Spare Tire Rack.' },
  { tier: 4, name: 'Tier 4: Commercial Dually Rig', img: 'assets/rig-t4.webp', color: '#a855f7', reqLvl: 13, req: 'All Tools Lvl 13+', cashCost: 36000, partCost: 3, tokenCost: 0, mult: 1.40, capPlugs: 16, capStd: 8, capHd: 4, perk: '1.40x Base Payouts & Dual-Wheel Hydraulic Lift.' },
  { tier: 5, name: 'Tier 5: Heavy-Duty Fleet Rescue Box', img: 'assets/rig-t5.webp', color: '#ef4444', reqLvl: 17, req: 'All Tools Lvl 17+', cashCost: 108000, partCost: 4, tokenCost: 0, mult: 1.56, capPlugs: 22, capStd: 10, capHd: 6, perk: '1.56x Base Payouts & Commercial Fleet Priority.' },
  { tier: 6, name: 'Tier 6: Master Apex Syndicate Flagship', img: 'assets/rig-t6.webp', color: '#fde047', reqLvl: 21, req: 'All Tools Lvl 21+', cashCost: 360000, partCost: 5, tokenCost: 0, mult: 1.74, capPlugs: 30, capStd: 14, capHd: 8, perk: '1.74x Base Payouts & Maximum Corridor Prestige.' }
];

const ZONES = [
  // Hub 1 (Atlanta Metro · Tool Tier 1 · Lvl 1-4)
  { id: 'z1', hubNum: 1, hub: 'HUB 1 · ATLANTA METRO', name: 'I-285 North Perimeter', mult: 1.00, unlockRep: 0, rustChance: 0.15, desc: 'Steady commuter flats and shoulder punctures.' },
  { id: 'z2', hubNum: 1, hub: 'HUB 1 · ATLANTA METRO', name: 'I-75 Downtown Connector', mult: 1.07, unlockRep: 450, rustChance: 0.20, desc: 'High-density commuter & SUV roadside calls.' },
  { id: 'z3', hubNum: 1, hub: 'HUB 1 · ATLANTA METRO', name: 'GA-400 Buckhead Express', mult: 1.14, unlockRep: 900, rustChance: 0.22, desc: 'Luxury sedans and evening rush-hour flats.' },
  { id: 'z4', hubNum: 1, hub: 'HUB 1 · ATLANTA METRO', name: 'I-285 Airport South Loop', mult: 1.22, unlockRep: 1350, rustChance: 0.28, desc: 'Shuttle vans, pickups, and cargo sprinters.' },
  // Hub 2 (Georgia Freight · Tool Tier 2 · Lvl 5-8)
  { id: 'z5', hubNum: 2, hub: 'HUB 2 · GEORGIA FREIGHT', name: 'I-20 West Freight Corridor', mult: 1.30, unlockRep: 1800, rustChance: 0.35, desc: 'Commercial box trucks and highway blowouts.' },
  { id: 'z6', hubNum: 2, hub: 'HUB 2 · GEORGIA FREIGHT', name: 'I-85 Gwinnett Logistics', mult: 1.38, unlockRep: 3200, rustChance: 0.38, desc: 'Distribution hub semi-trailers & duals.' },
  { id: 'z7', hubNum: 2, hub: 'HUB 2 · GEORGIA FREIGHT', name: 'I-75 Macon Bypass', mult: 1.47, unlockRep: 4650, rustChance: 0.40, desc: 'Long-haul freight and heavy pickup rescues.' },
  { id: 'z8', hubNum: 2, hub: 'HUB 2 · GEORGIA FREIGHT', name: 'I-16 Central Freightway', mult: 1.56, unlockRep: 6100, rustChance: 0.44, desc: 'High-speed interstate retread delaminations.' },
  // Hub 3 (Coastal Ports · Tool Tier 3 · Lvl 9-12)
  { id: 'z9', hubNum: 3, hub: 'HUB 3 · COASTAL PORTS', name: 'Savannah Port Gate 1', mult: 1.65, unlockRep: 7500, rustChance: 0.55, desc: 'Salt-air 18-wheeler port containers & seized lugs.' },
  { id: 'z10', hubNum: 3, hub: 'HUB 3 · COASTAL PORTS', name: 'Talmadge Bridge Approach', mult: 1.75, unlockRep: 10900, rustChance: 0.58, desc: 'Heavy container tractor-trailers.' },
  { id: 'z11', hubNum: 3, hub: 'HUB 3 · COASTAL PORTS', name: 'Brunswick Auto Terminal', mult: 1.85, unlockRep: 14250, rustChance: 0.60, desc: 'Fleet carriers and multi-axle haulers.' },
  { id: 'z12', hubNum: 3, hub: 'HUB 3 · COASTAL PORTS', name: 'Pooler Logistics Park', mult: 1.95, unlockRep: 17600, rustChance: 0.62, desc: '24/7 commercial warehouse dispatch grid.' },
  // Hub 4 (Southeast Express · Tool Tier 4 · Lvl 13-16)
  { id: 'z13', hubNum: 4, hub: 'HUB 4 · SOUTHEAST EXPRESS', name: 'I-95 Coastal Freightway', mult: 2.06, unlockRep: 21000, rustChance: 0.65, desc: 'Interstate night-shift emergency fleet calls.' },
  { id: 'z14', hubNum: 4, hub: 'HUB 4 · SOUTHEAST EXPRESS', name: 'I-26 Charleston Spur', mult: 2.17, unlockRep: 27000, rustChance: 0.65, desc: 'Port-to-inland heavy commercial rigs.' },
  { id: 'z15', hubNum: 4, hub: 'HUB 4 · SOUTHEAST EXPRESS', name: 'I-77 Charlotte Corridor', mult: 2.28, unlockRep: 33000, rustChance: 0.68, desc: 'High-speed regional freight & VIP calls.' },
  { id: 'z16', hubNum: 4, hub: 'HUB 4 · SOUTHEAST EXPRESS', name: 'I-40 Piedmont Ridge', mult: 2.39, unlockRep: 39000, rustChance: 0.70, desc: 'Steep-grade heavy truck tire blowouts.' },
  // Hub 5 (Gulf Corridor · Tool Tier 5 · Lvl 17-20)
  { id: 'z17', hubNum: 5, hub: 'HUB 5 · GULF CORRIDOR', name: 'I-10 Jacksonville Interchange', mult: 2.51, unlockRep: 45000, rustChance: 0.72, desc: 'Cross-country 18-wheeler hub.' },
  { id: 'z18', hubNum: 5, hub: 'HUB 5 · GULF CORRIDOR', name: 'I-65 Mobile Bayway', mult: 2.63, unlockRep: 53750, rustChance: 0.75, desc: 'Coastal bridge heavy-duty rescue.' },
  { id: 'z19', hubNum: 5, hub: 'HUB 5 · GULF CORRIDOR', name: 'I-10 Baton Rouge Refinery', mult: 2.75, unlockRep: 62500, rustChance: 0.76, desc: 'Industrial tanker & commercial fleet calls.' },
  { id: 'z20', hubNum: 5, hub: 'HUB 5 · GULF CORRIDOR', name: 'I-45 Houston Ship Channel', mult: 2.87, unlockRep: 71250, rustChance: 0.78, desc: 'Maximum-volume freight tire emergencies.' },
  // Hub 6 (Apex Syndicate · Tool Tier 6 · Lvl 21-24)
  { id: 'z21', hubNum: 6, hub: 'HUB 6 · APEX SYNDICATE', name: 'Apex Night-Shift Sector A', mult: 2.99, unlockRep: 80000, rustChance: 0.80, desc: 'Executive fleet & high-priority contracts.' },
  { id: 'z22', hubNum: 6, hub: 'HUB 6 · APEX SYNDICATE', name: 'Apex Heavy Convoy Lane', mult: 3.12, unlockRep: 87000, rustChance: 0.82, desc: 'Multi-rig commercial rescue operations.' },
  { id: 'z23', hubNum: 6, hub: 'HUB 6 · APEX SYNDICATE', name: 'Apex Interstate Command', mult: 3.25, unlockRep: 94000, rustChance: 0.85, desc: 'Elite zero-margin-for-error dispatches.' },
  { id: 'z24', hubNum: 6, hub: 'HUB 6 · APEX SYNDICATE', name: 'Apex Pinnacle Terminal', mult: 3.40, unlockRep: 101000, rustChance: 0.88, desc: 'Top-tier syndicate payouts across all classes.' }
];

const VEHICLES = [
  { id: 'sedan', label: 'COMMUTER SEDAN', heavy: false, basePay: 75, targetPsi: 35, timeSec: 64, axleWeight: 1.0, lockChance: 0.25, bodyColor: '#64748b', img: 'assets/veh-sedan.webp' },
  { id: 'suv', label: 'FAMILY SUV', heavy: false, basePay: 88, targetPsi: 36, timeSec: 60, axleWeight: 1.15, lockChance: 0.45, bodyColor: '#475569', img: 'assets/veh-suv.webp' },
  { id: 'pickup', label: 'LIFTED 4X4 PICKUP', heavy: false, basePay: 100, targetPsi: 40, timeSec: 58, axleWeight: 1.30, lockChance: 0.35, bodyColor: '#b91c1c', img: 'assets/veh-pickup.webp' },
  { id: 'boxtruck', label: 'COMMERCIAL BOX TRUCK', heavy: true, basePay: 155, targetPsi: 95, timeSec: 70, axleWeight: 1.75, lockChance: 0.15, bodyColor: '#cbd5e1', img: 'assets/veh-boxtruck.webp' },
  { id: 'semi', label: '18-WHEELER TRACTOR', heavy: true, basePay: 195, targetPsi: 105, timeSec: 76, axleWeight: 2.10, lockChance: 0.15, bodyColor: '#1d4ed8', img: 'assets/veh-semi.webp' }
];

const WEATHER_CONDITIONS = [
  { id: 'clear', label: '☀️ CLEAR DAY', mult: 1.00 },
  { id: 'night', label: '🌙 NIGHT SHIFT (+20%)', mult: 1.20 },
  { id: 'rain', label: '🌧️ GA DOWNPOUR (+35%)', mult: 1.35 }
];

const DAMAGES = [
  {
    key: 'center_nail',
    title: 'Center-Tread Nail Puncture',
    action: 'plug',
    fileKey: 'nail',
    verdict: 'REPAIRABLE · PLUG ONLY',
    desc: 'Steel nail embedded cleanly in center tread crown. Safe to ream & vulcanize plug.'
  },
  {
    key: 'bulge',
    title: 'Sidewall Impact Bulge',
    action: 'swap',
    fileKey: 'bulge',
    verdict: 'UNREPAIRABLE · TIRE SWAP ONLY',
    desc: 'Internal sidewall cords ruptured. Bubble will blow at highway speed—must swap tire.'
  },
  {
    key: 'blowout',
    title: 'High-Speed Sidewall Blowout',
    action: 'swap',
    fileKey: 'blowout',
    verdict: 'UNREPAIRABLE · TIRE SWAP ONLY',
    desc: 'Violently ruptured sidewall casing with exposed steel plies. Full tire swap required.'
  },
  {
    key: 'gash',
    title: 'Outer Shoulder Curb Gash',
    action: 'swap',
    fileKey: 'gash',
    verdict: 'UNREPAIRABLE · TIRE SWAP ONLY',
    desc: 'Deep structural slash across the non-repairable outer shoulder. Must swap tire.'
  },
  {
    key: 'shredded',
    title: 'Shredded / Delaminated Tread',
    action: 'swap',
    fileKey: 'shredded',
    verdict: 'UNREPAIRABLE · TIRE SWAP ONLY',
    desc: 'Separated tread strips and frayed steel belts. Full tire swap required.'
  }
];

const CONTRACT_POOL = [
  { id: 'c_clean4', title: 'Zero-Penalty Streak', desc: 'Complete 4 calls with $0 protocol or safety penalties.', type: 'clean_streak', target: 4, rewardCash: 185, rewardTokens: 2, rewardPart: 0, rewardRep: 95 },
  { id: 'c_plug3', title: 'Crown Plug Specialist', desc: 'Properly plug 3 center-tread nail punctures.', type: 'plugs', target: 3, rewardCash: 150, rewardTokens: 1, rewardPart: 0, rewardRep: 80 },
  { id: 'c_swap3', title: 'Casing Replacement Pro', desc: 'Complete 3 tire swaps (Standard or Heavy-Duty).', type: 'swaps', target: 3, rewardCash: 210, rewardTokens: 2, rewardPart: 0, rewardRep: 105 },
  { id: 'c_fast3', title: 'Rapid Highway Response', desc: 'Finish 3 calls with ≥45% SLA timer remaining.', type: 'fast', target: 3, rewardCash: 225, rewardTokens: 2, rewardPart: 0, rewardRep: 120 },
  { id: 'c_heavy2', title: 'Commercial Fleet Rescue', desc: 'Service 2 Box Trucks or 18-Wheelers with HD tires.', type: 'heavy', target: 2, rewardCash: 280, rewardTokens: 3, rewardPart: 0, rewardRep: 145 }
];

const LUG_COORDS = [
  { id: 1, x: 50, y: 24 },
  { id: 2, x: 75, y: 42 },
  { id: 3, x: 65, y: 72 },
  { id: 4, x: 35, y: 72 },
  { id: 5, x: 25, y: 42 }
];
const STAR_ORDER = [1, 3, 5, 2, 4];
const AVATAR_PRESETS = ['🛞', '🚛', '🔧', '⚡', '🏆', '🔥', '🛡️', '👑'];

const MAX_DISPATCH_SCANS = 2;
const SCAN_RECHARGE_MS = 4 * 60 * 60 * 1000;

const MAX_SURGE_CHARGES = 3;
const SURGE_RECHARGE_MS = 12 * 60 * 60 * 1000;


// Gold Gears are a scarce progression currency: reward only a sustained 20-call clean streak.
const CLEAN_STREAK_GEAR_INTERVAL = 20;
const STREAK_GEAR_MILESTONES = { 20: 1 };
const MAX_STREAK_ROLLOVER = 20;

let state = {
  bizName: 'DelWin Mobile Tire Rescue',
  avatarEmoji: '🛞',
  avatarImg: '',
  cash: 140,
  tokens: 8,
  parts: 0, // Represents Gold Gears (⚙️)
  rep: 0,
  unlockedRigTier: 1,
  dispatchScans: 2,
  lastScanRechargeAt: Date.now(),
  surgeCharges: 3,
  lastSurgeRechargeAt: Date.now(),
  streak: 0,
  jobsCompleted: 0,
  zoneId: 'z1',
  surgeJobs: 0,
  plugs: 4,
  stdTires: 2,
  hdTires: 1,
  ratings: [5.0, 5.0, 5.0, 5.0, 5.0],
  tutorialDone: false,
  firstDispatchBriefingSeen: null,
  contract: {
    id: 'c_clean4',
    title: 'Zero-Penalty Streak',
    desc: 'Complete 4 calls with $0 protocol or safety penalties.',
    type: 'clean_streak',
    target: 4,
    progress: 0,
    rewardCash: 185,
    rewardTokens: 2,
    rewardPart: 0,
    rewardRep: 95
  },
  tools: {
    impact: { name: 'Pneumatic Impact Wrench', level: 1, baseCost: 75, prefix: 'tool-impact', icon: '🔫' },
    jack: { name: 'Hydraulic Floor Jack', level: 1, baseCost: 70, prefix: 'tool-jack', icon: '🏗️' },
    comp: { name: 'Portable Air Compressor', level: 1, baseCost: 80, prefix: 'tool-comp', icon: '💨' },
    radar: { name: 'Dispatch GPS Radar', level: 1, baseCost: 90, prefix: 'tool-radar', icon: '📡' }
  },
  customerLedger: {},
  rigCondition: 100,
  contractsCompleted: 0,
  claimedCareerGearMilestones: [],
  jobs: [],
  activeJob: null
};

const initialCareerTemplate = JSON.stringify(state);
let managedCareer = false;
let managedCareerReady = false;
let managedCheckpoint = null;
let previewRigTier = null;
let previewToolTiers = {};
let bayTimerInterval = null;
let dispatchCooldownInterval = null;
let spinClearTimeout = null;
let holdPsiInterval = null;

function loadState(payload) {
  try {
    const raw = payload === undefined ? localStorage.getItem('delwin_save_testing:delwin_v4_save') : JSON.stringify(payload);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.tires === 'number' && typeof parsed.stdTires !== 'number') {
          parsed.stdTires = parsed.tires;
        }
        const savedTools = parsed.tools && typeof parsed.tools === 'object' ? parsed.tools : null;
        delete parsed.tools;
        Object.assign(state, parsed);
        if (savedTools) {
          Object.keys(state.tools).forEach((k) => {
            if (savedTools[k] && typeof savedTools[k].level === 'number') {
              state.tools[k].level = Math.max(1, Math.min(24, Math.floor(savedTools[k].level)));
            }
          });
        }
      }
    }
    if (typeof state.firstDispatchBriefingSeen !== 'boolean') state.firstDispatchBriefingSeen = (state.jobsCompleted || 0) > 0;
    if (!Array.isArray(state.ratings) || state.ratings.length === 0) state.ratings = [5.0];
    if (!state.customerLedger || typeof state.customerLedger !== 'object' || Array.isArray(state.customerLedger)) state.customerLedger = {};
    if (!Number.isFinite(state.rigCondition)) state.rigCondition = 100;
    state.rigCondition = Math.max(0, Math.min(100, state.rigCondition));
    if (!Number.isFinite(state.contractsCompleted)) state.contractsCompleted = 0;
    // Mark already-reached milestones as claimed in legacy saves to prevent duplicate grants.
    if (!Array.isArray(state.claimedCareerGearMilestones) || (state.claimedCareerGearMilestones.length === 0 && (state.jobsCompleted || 0) > 0)) state.claimedCareerGearMilestones = [10,30,60,100,175,275].filter((m) => (state.jobsCompleted || 0) >= m);
    if (!Array.isArray(state.jobs)) state.jobs = [];
    state.jobs = state.jobs.filter((j) => j && j.veh && typeof j.veh === 'object' && j.dmg && typeof j.dmg === 'object');
    if (state.activeJob && (!state.activeJob.veh || typeof state.activeJob.veh !== 'object' || !state.activeJob.dmg || typeof state.activeJob.dmg !== 'object')) {
      state.activeJob = null;
    }
    if (!ZONES.some((z) => z.id === state.zoneId)) state.zoneId = 'z1';
    if (!state.contract || typeof state.contract !== 'object') rollNewContract();
    // Heavy-fleet objectives are only assigned after freight dispatch is unlocked.
    // Replace an untouched legacy objective that cannot yet be completed.
    if (state.contract && state.contract.type === 'heavy' && !canDispatchHeavyJobs() && (state.contract.progress || 0) === 0) {
      rollNewContract();
    }
    // Backfill reward snapshots for contracts already in existing player saves.
    if (!Number.isFinite(state.contract.rewardZoneMult)) state.contract.rewardZoneMult = getZone().mult;
    if (!Number.isFinite(state.contract.rewardContractRank)) state.contract.rewardContractRank = Math.max(1, (state.contractsCompleted || 0) + 1);
    if (!Number.isFinite(state.contract.rewardBonusRate)) {
      state.contract.rewardBonusRate = Math.min(0.30, Math.floor((state.contract.rewardContractRank - 1) / 2) * 0.05);
    }
    if (!state.bizName) state.bizName = 'DelWin Mobile Tire Rescue';
    if (!state.avatarEmoji) state.avatarEmoji = '🛞';
    if (!state.unlockedRigTier) state.unlockedRigTier = 1;
    if (typeof state.dispatchScans !== 'number') state.dispatchScans = MAX_DISPATCH_SCANS;
    if (!state.lastScanRechargeAt) state.lastScanRechargeAt = Date.now();
    if (typeof state.surgeCharges !== 'number') state.surgeCharges = MAX_SURGE_CHARGES;
    if (!state.lastSurgeRechargeAt) state.lastSurgeRechargeAt = Date.now();
  } catch (e) {
    if (payload !== undefined) throw e;
    state.jobs = [];
    state.activeJob = null;
  }
}

function saveState(checkpointType = 'gameplay') {
  try {
    if (managedCareer) {
      if (!managedCareerReady || window.__delwinWriterTab !== true) return;
      managedCheckpoint(JSON.parse(JSON.stringify(state)), checkpointType);
      return;
    }
    // A second tab is read-only while another tab owns the active career lock.
    // The lock owner flushes any boot-time save after it acquires the writer role.
    if (window.__delwinWriterTab === false) {
      window.__delwinPendingSaveCheckpoint = checkpointType;
      return;
    }
    // During an accepted cloud restore, Firebase owns the save decision.
    // Do not let startup normalization or boot-time mutations overwrite it.
    if (window.DelWinCloud?.isRestorePending?.()) return;
    localStorage.setItem('delwin_save_testing:delwin_v4_save', JSON.stringify(state));
    if (window.DelWinCloud && typeof window.DelWinCloud.queueSave === 'function') {
      window.DelWinCloud.queueSave(state, { checkpointType });
    }
  } catch (e) {
    // A failed local write is a gameplay-critical error. Never silently hide it:
    // purchases and career changes must not appear safely saved when storage failed.
    try { window.DelWinCloud?.reportLocalSaveError?.(e); } catch {}
    console.error("DelWin local career save failed", e);
    if (managedCareer) throw e;
  }
}

// Account controls live in the cloud module; expose the synchronous local-first
// checkpoint so sign-in, account creation, and sign-out can preserve live state.
window.saveState = saveState;

function flushPendingSaveAfterWriterLock() {
  if (window.__delwinWriterTab !== true || !window.__delwinPendingSaveCheckpoint) return;
  const checkpointType = window.__delwinPendingSaveCheckpoint;
  window.__delwinPendingSaveCheckpoint = null;
  saveState(checkpointType);
}
window.addEventListener('delwin-save-writer-ready', flushPendingSaveAfterWriterLock);
flushPendingSaveAfterWriterLock();

// Cloud updates may be applied in-place only at a safe gameplay boundary.
// Never replace an in-progress repair or a modal interaction.
window.DelWinApplyCloudSave = function applyCloudSave(payload) {
  try {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
    if (state.activeJob) return false;
    const modal = document.getElementById('modal-overlay');
    if (modal && !modal.classList.contains('hidden')) return false;
    const incoming = JSON.parse(JSON.stringify(payload));
    const savedTools = incoming.tools && typeof incoming.tools === 'object' ? incoming.tools : null;
    delete incoming.tools;
    Object.assign(state, incoming);
    if (savedTools) {
      Object.keys(state.tools || {}).forEach((key) => {
        if (savedTools[key] && Number.isFinite(savedTools[key].level)) {
          state.tools[key].level = Math.max(1, Math.min(24, Math.floor(savedTools[key].level)));
        }
      });
    }
    if (!Array.isArray(state.jobs)) state.jobs = [];
    if (!Array.isArray(state.ratings) || state.ratings.length === 0) state.ratings = [5.0];
    if (!state.customerLedger || typeof state.customerLedger !== 'object' || Array.isArray(state.customerLedger)) state.customerLedger = {};
    localStorage.setItem('delwin_save_testing:delwin_v4_save', JSON.stringify(state));
    try { updateHUD(); } catch (e) {}
    try { renderJobs(); } catch (e) {}
    const activePage = document.querySelector('.page.active');
    const pageId = activePage?.id?.replace(/^page-/, '');
    if (pageId) {
      try { goPage(pageId); } catch (e) {}
    }
    try { updateHUD(); } catch (e) {}
    return true;
  } catch (e) {
    return false;
  }
};

function syncPoolRecharge(countKey, tsKey, maxVal, intervalMs) {
  if (state[countKey] >= maxVal) {
    state[countKey] = maxVal;
    return 0;
  }
  const now = Date.now();
  const elapsed = now - state[tsKey];
  if (elapsed >= intervalMs) {
    const gained = Math.floor(elapsed / intervalMs);
    state[countKey] = Math.min(maxVal, state[countKey] + gained);
    if (state[countKey] >= maxVal) {
      state[tsKey] = now;
      return 0;
    } else {
      state[tsKey] += gained * intervalMs;
    }
  }
  return Math.max(0, intervalMs - (Date.now() - state[tsKey]));
}

function syncDispatchScanRecharge() {
  return syncPoolRecharge('dispatchScans', 'lastScanRechargeAt', MAX_DISPATCH_SCANS, SCAN_RECHARGE_MS);
}

function syncSurgeRecharge() {
  return syncPoolRecharge('surgeCharges', 'lastSurgeRechargeAt', MAX_SURGE_CHARGES, SURGE_RECHARGE_MS);
}

function formatMs(ms) {
  const totalSec = Math.ceil(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

function getRigTier() {
  const maxByTools = Math.min(6, Math.floor((getMinToolLevel() - 1) / 4) + 1);
  return Math.min(state.unlockedRigTier || 1, maxByTools);
}

function getActiveRigObj() {
  return RIG_TIERS[getRigTier() - 1] || RIG_TIERS[0];
}

function getMinToolLevel() {
  return Math.min(...Object.values(state.tools).map((t) => t.level));
}

function getZone() {
  return ZONES.find((z) => z.id === state.zoneId) || ZONES[0];
}

function getCurrentHubTier() {
  const z = getZone();
  return HUB_TIERS.find((h) => h.hubNum === (z.hubNum || Math.floor((ZONES.indexOf(z)) / 4) + 1)) || HUB_TIERS[0];
}

function getStockPricing() {
  const rig = getActiveRigObj();
  const z = getZone();
  const supplyScale = 1 + ((rig.mult * z.mult) - 1) * 0.55;
  return {
    plugPackCost: Math.round(20 * supplyScale),
    plugPackQty: 3,
    stdCost: Math.round(45 * supplyScale),
    hdCost: Math.round(95 * supplyScale)
  };
}

function getSupplyReplacementCost(job) {
  if (!job || !job.dmg) return 0;
  const rig = getActiveRigObj();
  const pricing = getStockPricing();
  if (job.dmg.action === 'plug') {
    // Estimate the actual marginal restock cost after this call consumes one kit.
    // Small remaining cargo space can force a partial pack, which costs more per kit.
    const remainingAfterUse = Math.max(0, (Number(state.plugs) || 0) - 1);
    const availableSpace = Math.max(0, rig.capPlugs - remainingAfterUse);
    const restockQty = Math.min(pricing.plugPackQty, availableSpace);
    if (restockQty <= 0) return 0;
    const restockCost = Math.ceil(pricing.plugPackCost * restockQty / pricing.plugPackQty);
    return restockCost / restockQty;
  }
  return job.veh && job.veh.heavy ? pricing.hdCost : pricing.stdCost;
}

function getRigConditionSurcharge() {
  const savedCondition = Number.isFinite(state.rigCondition) ? state.rigCondition : 100;
  const condition = Math.max(0, Math.min(100, savedCondition));
  if (condition >= 80) return 0;
  if (condition >= 60) return 0.05;
  if (condition >= 40) return 0.10;
  if (condition >= 20) return 0.15;
  return 0.20;
}

function getRigServiceCost(condition = state.rigCondition) {
  const safeCondition = Math.max(0, Math.min(100, Number.isFinite(condition) ? condition : 100));
  return Math.ceil((100 - safeCondition) * 1.5);
}

function getFleetOverheadFee(job) {
  // Once a dispatch is generated, preserve its quoted operating overhead,
  // including the rig-condition surcharge in effect when the call was offered.
  if (job && Number.isFinite(job.operatingOverhead)) return job.operatingOverhead;
  const rig = getActiveRigObj();
  const z = getZone();
  const heavyFactor = job && job.veh && job.veh.heavy ? 1.25 : 1.0;
  const conditionMultiplier = 1 + getRigConditionSurcharge();
  return Math.round(12 * rig.mult * z.mult * heavyFactor * conditionMultiplier);
}

function getRatingAvg() {
  return state.ratings.reduce((a, b) => a + b, 0) / state.ratings.length;
}

function getRatingTierInfo() {
  const avg = getRatingAvg();
  if (avg >= 4.8) return { label: 'ELITE 5-STAR', mult: 1.15, bonusPct: '+15%', vipChance: 0.45, color: '#10b981' };
  if (avg >= 4.4) return { label: 'TRUSTED PRO', mult: 1.08, bonusPct: '+8%', vipChance: 0.30, color: '#38bdf8' };
  if (avg >= 4.0) return { label: 'STANDARD', mult: 1.00, bonusPct: '0%', vipChance: 0.15, color: '#cbd5e1' };
  return { label: 'PROBATION', mult: 0.85, bonusPct: '-15%', vipChance: 0.0, color: '#ef4444' };
}

function getStreakGearReward(streakVal) {
  if (!streakVal || streakVal <= 0 || streakVal % CLEAN_STREAK_GEAR_INTERVAL !== 0) return 0;
  return STREAK_GEAR_MILESTONES[streakVal] || 1;
}

function getCallsUntilNextGear(streakVal) {
  const s = streakVal || 0;
  const rem = s % CLEAN_STREAK_GEAR_INTERVAL;
  return rem === 0 ? CLEAN_STREAK_GEAR_INTERVAL : (CLEAN_STREAK_GEAR_INTERVAL - rem);
}

function getToolUpgradeSpec(key) {
  const tool = state.tools[key];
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

function getToolEffectSummary(key, level) {
  if (key === 'impact') {
    const breakPower = 1 + Math.floor((level - 1) / 4);
    return `Breaks ${breakPower} rust layer${breakPower > 1 ? 's' : ''}/tap · Fast spin-off`;
  }
  if (key === 'jack') {
    const liftForce = 26 + level * 4;
    return `Lift Force: ${liftForce}%/pump (Crushes heavy commercial axles)`;
  }
  if (key === 'comp') {
    const psiStep = 4 + Math.floor((level - 1) / 3);
    const tol = 2 + Math.floor((level - 1) / 8);
    return `+${psiStep} PSI/tick (Hold) · ±${tol} PSI green band`;
  }
  if (key === 'radar') {
    const extraSec = (level - 1) * 2;
    return `+${extraSec}s SLA Buffer · Previews rusted lugs, locks & weather`;
  }
  return '';
}

function injectCustomStyles() {
  if (document.getElementById('delwin-v44-styles')) return;
  const st = document.createElement('style');
  st.id = 'delwin-v44-styles';
  st.textContent = `
    .stage-cones {
      position: absolute; bottom: 28px; right: 16px;
      display: flex; gap: 6px; z-index: 6;
      opacity: 0.25; transition: all 0.25s ease;
    }
    .stage-cones.set { opacity: 1; transform: scale(1.06); }
    .cone-item {
      width: 12px; height: 18px;
      background: linear-gradient(180deg, #f97316 0%, #f97316 42%, #f8fafc 42%, #f8fafc 64%, #f97316 64%);
      clip-path: polygon(35% 0%, 65% 0%, 95% 100%, 5% 100%);
      border-bottom: 2px solid #090c12;
    }
    .stage-cones.set .cone-item { box-shadow: 0 0 8px rgba(249, 115, 22, 0.7); }

    .dw-stock-btn {
      background: #0f172a !important;
      color: #f8fafc !important;
      border: 1px solid #334155 !important;
      border-radius: 10px !important;
      padding: 8px 4px !important;
      font-size: 11px !important;
      font-weight: 700 !important;
      line-height: 1.35 !important;
      cursor: pointer;
      transition: border-color 0.2s, background 0.2s;
      text-align: center;
    }
    .dw-stock-btn:active { background: #1e293b !important; transform: scale(0.98); }
    .dw-stock-btn.low { border-color: #ef4444 !important; background: rgba(239, 68, 68, 0.12) !important; }
    .dw-stock-btn.full { border-color: #10b981 !important; opacity: 0.85; }

    .lug-btn.rusted {
      background: radial-gradient(circle, #9a3412 30%, #431407 95%) !important;
      border: 2px dashed #f97316 !important;
      color: #ffedd5 !important;
      box-shadow: 0 0 8px rgba(234, 88, 12, 0.65);
    }

    .rig-visual-box {
      position: relative; width: 100%; height: clamp(142px, 44vw, 184px);
      display: flex; align-items: center; justify-content: center;
      background: radial-gradient(circle at 50% 70%, rgba(245, 158, 11, 0.12), transparent 72%);
      border-radius: 10px; margin: 6px 0; overflow: hidden;
    }
    .rig-visual-box img {
      position: absolute; inset: 0; width: 100%; height: 100%;
      object-fit: contain; z-index: 2;
    }
    .tool-thumb-hybrid {
      position: relative; width: 54px; height: 54px; border-radius: 10px;
      background: #090c12; border: 1px solid #334155;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0; overflow: hidden;
    }
    .tool-thumb-hybrid img {
      position: absolute; inset: 0; width: 100%; height: 100%;
      object-fit: contain; z-index: 2; background: #090c12;
    }

    .player-hud-left {
      display: flex; align-items: center; gap: 8px;
      cursor: pointer; min-width: 0; flex: 1;
    }
    .hud-avatar {
      width: 34px; height: 34px; border-radius: 50%;
      background: #1e293b; border: 1.5px solid var(--amber);
      display: flex; align-items: center; justify-content: center;
      font-size: 17px; overflow: hidden; flex-shrink: 0;
    }
    .hud-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .hud-curr-row {
      display: flex; align-items: center; gap: 5px; flex-shrink: 0;
    }
    .hud-pill-compact {
      background: #0f172a; border: 1px solid #334155;
      padding: 4px 7px; border-radius: 8px;
      font-size: 11px; font-weight: 800; white-space: nowrap;
      cursor: pointer;
    }
    .hud-pill-compact:hover { border-color: var(--amber); }

    .profile-pill {
      display: flex; align-items: center; gap: 8px;
      background: #0f172a; border: 1px solid var(--border);
      padding: 8px 10px; border-radius: 10px; margin-bottom: 8px;
    }
    .emoji-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 8px 0; }
    .emoji-opt {
      padding: 8px; font-size: 20px; border-radius: 8px;
      background: #0f172a; border: 1px solid var(--border); cursor: pointer;
    }
    .emoji-opt.active { border-color: var(--amber); background: #1e293b; }
  `;
  document.head.appendChild(st);
}

// --- TOP HEADER PLAYER COMMAND BAR (Currency pills open Dispatch Shop) ---
function ensureTopBarElement() {
  let topBar = document.querySelector('.top-bar, header, #top-bar, .hud-bar, .app-header, #hud-header');
  if (!topBar && document.body) {
    topBar = document.createElement('header');
    topBar.className = 'top-bar';
    topBar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;background:#0b1120;border-bottom:1px solid #1e293b;position:sticky;top:0;z-index:40;';
    const appRoot = document.querySelector('.app, #app, main') || document.body;
    appRoot.insertBefore(topBar, appRoot.firstChild);
  }
  return topBar;
}

function ensureMenuDrawerElements() {
  if (!document.body) return;
  let backdrop = document.getElementById('drawer-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'drawer-backdrop';
    backdrop.className = 'drawer-backdrop hidden';
    backdrop.onclick = () => toggleDrawer(false);
    document.body.appendChild(backdrop);
  }
  let drawer = document.getElementById('menu-drawer');
  if (!drawer) {
    drawer = document.createElement('aside');
    drawer.id = 'menu-drawer';
    drawer.className = 'menu-drawer hidden';
    drawer.innerHTML = `
      <div class="drawer-header" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <strong>DELWIN MOBILE</strong>
        <button type="button" class="icon-btn" onclick="toggleDrawer(false)">✕</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;">
        <div class="item-card" style="padding:8px 10px;">
          <div>Gold Gears: <strong id="drawer-parts" style="color:var(--amber);">0 ⚙️</strong></div>
          <div>Fleet Rating: <strong id="drawer-rating" style="color:var(--green);">5.0 ★</strong></div>
          <div>Corridor: <strong id="drawer-zone">I-285 North Perimeter</strong></div>
        </div>
        <button type="button" class="secondary-btn" onclick="toggleDrawer(false); goPage('zones');">🗺️ Highway Corridors & Hubs</button>
        <button type="button" class="secondary-btn" onclick="toggleDrawer(false); goPage('shop');">🛒 Dispatch Supply Shop</button>
        <button type="button" class="secondary-btn" id="sound-toggle-btn" onclick="toggleSound()">🔊 Mechanical Audio: ON</button>
        <button type="button" class="ghost-btn" style="color:#f87171;border-color:#7f1d1d;" onclick="if(confirm('Reset all DelWin Mobile progress?')) resetSave();">⚠️ Reset Save Data</button>
      </div>
    `;
    document.body.appendChild(drawer);
  }
}

function renderTopHeader() {
  ensureMenuDrawerElements();
  const topBar = ensureTopBarElement();
  if (!topBar) return;
  const avatarHtml = state.avatarImg
    ? `<img src="${state.avatarImg}" alt="" />`
    : `<span>${state.avatarEmoji}</span>`;
  const ratingAvg = getRatingAvg().toFixed(1);

  topBar.innerHTML = `
    <div class="player-hud-left" onclick="openProfileEditor()" title="Tap to edit Business Name & Logo">
      <div class="hud-avatar">${avatarHtml}</div>
      <div style="min-width:0;">
        <div style="font-size:12px;font-weight:900;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:118px;">
          ${state.bizName}
        </div>
        <div style="font-size:10px;font-weight:700;color:var(--amber);">
          T${getRigTier()} · ${ratingAvg} ★
        </div>
      </div>
    </div>
    <div class="hud-curr-row">
      <button type="button" class="hud-pill-compact" style="color:var(--green);" onclick="goPage('shop')" title="Open Dispatch Supply Shop">$<span id="hud-cash">${state.cash.toLocaleString()}</span>+</button>
      <button type="button" class="hud-pill-compact" style="color:var(--amber);" onclick="goPage('shop')" title="Open Dispatch Supply Shop"><span id="hud-parts">${state.parts}</span> ⚙️+</button>
      <button type="button" class="hud-pill-compact" style="color:#38bdf8;" onclick="goPage('shop')" title="Open Dispatch Supply Shop"><span id="hud-tokens">${state.tokens}</span> ⚡+</button>
      <button type="button" class="icon-btn" onclick="toggleDrawer(true)" style="padding:6px 9px;font-size:15px;">☰</button>
    </div>
  `;
}

function renderProfileCard() {
  const drawer = document.getElementById('menu-drawer');
  if (!drawer) return;
  const drawerTitle = drawer.querySelector('.drawer-header strong') || drawer.querySelector('.drawer-header h3');
  if (drawerTitle) {
    drawerTitle.innerHTML = `DELWIN MOBILE<br><span style="font-size:10px;color:var(--amber);font-weight:700;">ROADSIDE TIRE RESCUE</span>`;
  }
  let card = document.getElementById('biz-profile-card');
  if (!card) {
    card = document.createElement('div');
    card.id = 'biz-profile-card';
    const header = drawer.querySelector('.drawer-header');
    if (header && header.nextSibling) drawer.insertBefore(card, header.nextSibling);
    else drawer.prepend(card);
  }
  const avatarHtml = state.avatarImg
    ? `<img src="${state.avatarImg}" alt="" />`
    : `<span>${state.avatarEmoji}</span>`;
  card.innerHTML = `
    <div class="profile-pill">
      <div class="hud-avatar">${avatarHtml}</div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${state.bizName}</div>
        <div style="font-size:11px;color:var(--amber);">Tier ${getRigTier()} Rig · ${state.rep.toLocaleString()} REP</div>
      </div>
      <button class="ghost-btn" style="padding:4px 8px;font-size:11px;" onclick="toggleDrawer(false); openProfileEditor();">Edit</button>
    </div>`;
}

function openProfileEditor() {
  const presetBtns = AVATAR_PRESETS.map((em) =>
    `<button type="button" class="emoji-opt ${!state.avatarImg && state.avatarEmoji === em ? 'active' : ''}" onclick="selectAvatarEmoji('${em}')">${em}</button>`
  ).join('');
  openModal(`
    <span class="badge">COMPANY IDENTITY</span>
    <h3>Edit Business Name & Logo</h3>
    <label style="font-size:12px;color:var(--muted);">Business / Fleet Name</label>
    <input id="edit-biz-input" type="text" maxlength="28" value="${state.bizName.replace(/"/g, '&quot;')}"
      style="width:100%;padding:10px;border-radius:8px;border:1px solid var(--border);background:#090c12;color:var(--text);font-weight:700;" />
    <label style="font-size:12px;color:var(--muted);margin-top:4px;">Choose Fleet Badge</label>
    <div class="emoji-grid">${presetBtns}</div>
    <label style="font-size:12px;color:var(--muted);">Or Upload Custom Logo / Photo</label>
    <input type="file" accept="image/*" onchange="handleAvatarUpload(event)" style="font-size:12px;color:var(--muted);" />
    <div class="ctrl-grid-2" style="margin-top:6px;">
      <button class="secondary-btn" onclick="closeModal()">CANCEL</button>
      <button class="primary-btn" onclick="saveProfileEdits()">SAVE PROFILE</button>
    </div>
  `);
}

function selectAvatarEmoji(em) {
  state.avatarEmoji = em;
  state.avatarImg = '';
  openProfileEditor();
}

function handleAvatarUpload(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    const img = new Image();
    img.onload = function () {
      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 96;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 96, 96);
      state.avatarImg = canvas.toDataURL('image/jpeg', 0.8);
      saveState();
      updateHUD();
      if (document.getElementById('page-league').classList.contains('active')) renderLeague();
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function saveProfileEdits() {
  const inp = document.getElementById('edit-biz-input');
  if (inp && inp.value.trim()) {
    state.bizName = inp.value.trim();
  }
  saveState();
  updateHUD();
  if (document.getElementById('page-league').classList.contains('active')) renderLeague();
  closeModal();
}

// --- CONTRACTS ---
function canDispatchHeavyJobs() {
  const zone = getZone();
  return zone.hubNum >= 2 && getRigTier() >= 2;
}

function isContractAvailable(contract) {
  return contract && (contract.type !== 'heavy' || canDispatchHeavyJobs());
}

function rollNewContract() {
  const currentId = state.contract ? state.contract.id : '';
  const options = CONTRACT_POOL.filter((c) => c.id !== currentId && isContractAvailable(c));
  const pick = options[Math.floor(Math.random() * options.length)];
  const contractRank = Math.max(1, (state.contractsCompleted || 0) + 1);
  const contractBonusRate = Math.min(0.30, Math.floor((contractRank - 1) / 2) * 0.05);
  state.contract = {
    ...pick,
    progress: 0,
    // Lock reward economics when the contract is issued, not when it is claimed.
    rewardZoneMult: getZone().mult,
    rewardContractRank: contractRank,
    rewardBonusRate: contractBonusRate
  };
}

function claimContract() {
  const c = state.contract;
  if (!c || c.progress < c.target) return;
  SoundFX.success();
  // Older saves may contain a contract issued before reward snapshots existed.
  // Preserve their current-zone value once as a migration fallback.
  const zMult = Number.isFinite(c.rewardZoneMult) ? c.rewardZoneMult : getZone().mult;
  const contractRank = Number.isFinite(c.rewardContractRank)
    ? c.rewardContractRank
    : Math.max(1, (state.contractsCompleted || 0) + 1);
  const contractBonusRate = Number.isFinite(c.rewardBonusRate)
    ? c.rewardBonusRate
    : Math.min(0.30, Math.floor((contractRank - 1) / 2) * 0.05);
  const cashWon = Math.round(c.rewardCash * zMult * (1 + contractBonusRate));
  const repWon = Math.round(c.rewardRep * zMult * (1 + contractBonusRate));
  state.cash += cashWon;
  state.tokens += c.rewardTokens;
  state.parts += c.rewardPart || 0;
  state.rep += repWon;
  state.contractsCompleted = (state.contractsCompleted || 0) + 1;
  // A scarce career reward: one Gold Gear every sixth completed contract.
  const contractCareerGear = state.contractsCompleted % 6 === 0 ? 1 : 0;
  if (contractCareerGear) state.parts += contractCareerGear;
  rollNewContract();
  saveState('milestone');
  updateHUD();
  renderContractBanner();
  openModal(`
    <span class="badge">DELWIN MOBILE CONTRACT CLEARED</span>
    <h3>${c.title}</h3>
    <div style="background:#090c12;padding:12px;border-radius:10px;font-size:13px;display:flex;flex-direction:column;gap:6px;">
      <div style="display:flex;justify-content:space-between;"><span>Contract Cash Bonus:</span><strong style="color:var(--green);">+$${cashWon}</strong></div>
      <div style="display:flex;justify-content:space-between;"><span>Dispatch Tokens:</span><strong style="color:var(--amber);">+${c.rewardTokens} ⚡</strong></div>
      ${c.rewardPart ? `<div style="display:flex;justify-content:space-between;"><span>Gold Gear:</span><strong style="color:var(--amber);">+${c.rewardPart} ⚙️</strong></div>` : ''}
      <div style="display:flex;justify-content:space-between;"><span>Corridor Reputation:</span><strong style="color:var(--blue);">+${repWon} REP</strong></div>
      <div style="display:flex;justify-content:space-between;"><span>Contract career rank:</span><strong style="color:var(--amber);">#${contractRank}</strong></div>
      ${contractCareerGear ? `<div style="display:flex;justify-content:space-between;"><span>Contract career milestone:</span><strong style="color:var(--green);">+1 ⚙️ Gold Gear</strong></div>` : ''}
      ${contractBonusRate ? `<div style="color:var(--green);font-size:11px;">Career contract bonus: +${Math.round(contractBonusRate*100)}%</div>` : ''}
    </div>
    <button class="primary-btn" onclick="closeModal()">NEXT CONTRACT ASSIGNED</button>
  `);
}

function renderContractBanner() {
  const dispatchPage = document.getElementById('page-dispatch');
  if (!dispatchPage) return;
  let box = document.getElementById('delwin-contract-card');
  if (!box) {
    box = document.createElement('div');
    box.id = 'delwin-contract-card';
    box.className = 'item-card';
    box.style.borderColor = 'var(--amber)';
    box.style.marginBottom = '8px';
    const jobList = document.getElementById('job-list');
    dispatchPage.insertBefore(box, jobList);
  }
  const c = state.contract;
  const ready = c.progress >= c.target;
  const pct = Math.min(100, Math.round((c.progress / c.target) * 100));
  // Make the claim action unmistakable: an unclaimed contract blocks the next assignment.
  box.style.borderColor = ready ? 'var(--green)' : 'var(--amber)';
  box.style.background = ready ? 'linear-gradient(135deg, rgba(34,197,94,0.13), rgba(15,23,42,0.96))' : '';
  box.style.boxShadow = ready ? '0 0 0 1px rgba(34,197,94,0.22), 0 8px 24px rgba(0,0,0,0.22)' : '';
  // Display the exact reward locked when this contract was assigned.
  const zMult = Number.isFinite(c.rewardZoneMult) ? c.rewardZoneMult : getZone().mult;
  const contractRank = Number.isFinite(c.rewardContractRank)
    ? c.rewardContractRank
    : Math.max(1, (state.contractsCompleted || 0) + 1);
  const contractBonus = Number.isFinite(c.rewardBonusRate)
    ? c.rewardBonusRate
    : Math.min(0.30, Math.floor((contractRank - 1) / 2) * 0.05);
  const displayedContractCash = Math.round(c.rewardCash * zMult * (1 + contractBonus));
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span class="badge">${ready ? '✅ CONTRACT COMPLETE' : '📋 CONTRACT'}</span>
      <strong style="font-size:12px;color:var(--amber);">
        ${displayedContractCash} + ${c.rewardTokens}⚡${c.rewardPart ? ` + ${c.rewardPart}⚙️` : ''}
      </strong>
    </div>
    <div class="contract-career-rank"><span>CAREER CONTRACTS COMPLETED</span><strong>${state.contractsCompleted || 0}</strong><em>Next reward bonus: +${Math.min(30,Math.floor(((state.contractsCompleted||0)+1)/2)*5)}% · Next Gear: ${6-((state.contractsCompleted||0)%6)} contracts</em></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:2px;">
      <strong style="font-size:14px;">${c.title}</strong>
      <span style="font-size:12px;font-weight:800;color:${ready ? 'var(--green)' : 'var(--muted)'};">${c.progress}/${c.target}</span>
    </div>
    <p style="font-size:12px;color:var(--muted);">${c.desc}</p>
    <div style="height:6px;background:#090c12;border-radius:99px;overflow:hidden;">
      <div style="height:100%;width:${pct}%;background:${ready ? 'var(--green)' : 'var(--amber)'};"></div>
    </div>
    ${ready
      ? `<div role="status" aria-live="polite" style="margin-top:10px;padding:10px;border-radius:9px;background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.35);color:var(--green);font-size:12px;font-weight:800;text-align:center;">REWARD READY — CLAIM IT TO UNLOCK YOUR NEXT CONTRACT</div>
         <button class="primary-btn" style="width:100%;min-height:48px;margin-top:8px;font-size:14px;font-weight:900;box-shadow:0 4px 16px rgba(34,197,94,0.2);" onclick="claimContract()">CLAIM REWARD · UNLOCK NEXT CONTRACT</button>`
      : `<div style="margin-top:7px;font-size:11px;color:var(--muted);">Complete this objective to collect your reward and unlock the next contract.</div>`}
  `;
}

// --- HIGH-DETAIL VECTOR GRAPHICS (Fallback when PNGs aren't uploaded yet) ---
function renderRigSVG(tierObj) {
  const t = tierObj.tier;
  const isBox = t >= 5;
  const isDually = t >= 4;
  return `
    <svg viewBox="0 0 280 100" width="260" height="92">
      <ellipse cx="140" cy="90" rx="116" ry="6" fill="rgba(0,0,0,0.65)"/>
      ${isBox
        ? `<rect x="28" y="20" width="144" height="54" rx="6" fill="#1e293b" stroke="${tierObj.color}" stroke-width="2.5"/>
           <line x1="34" y1="36" x2="166" y2="36" stroke="${tierObj.color}" stroke-width="1.5" opacity="0.6"/>`
        : `<rect x="34" y="34" width="136" height="40" rx="7" fill="#1e293b" stroke="${tierObj.color}" stroke-width="2.5"/>
           ${t >= 3 ? `<circle cx="58" cy="28" r="11" fill="#0f172a" stroke="#94a3b8" stroke-width="2.5"/><circle cx="84" cy="28" r="11" fill="#0f172a" stroke="#94a3b8" stroke-width="2.5"/>` : ''}`
      }
      <path d="M172 34 L216 34 L236 54 L236 74 L172 74 Z" fill="#0f172a" stroke="${tierObj.color}" stroke-width="2.5"/>
      <polygon points="178,39 211,39 225,53 178,53" fill="#38bdf8" opacity="0.5"/>
      <rect x="178" y="26" width="28" height="6" rx="3" fill="#f59e0b"/>
      <text x="50" y="56" fill="#f8fafc" font-size="13" font-weight="900" font-family="sans-serif">DELWIN T${t}</text>
      <text x="50" y="68" fill="${tierObj.color}" font-size="9" font-weight="800" font-family="sans-serif">${tierObj.mult.toFixed(2)}X FLEET</text>
      <circle cx="68" cy="76" r="15" fill="#090c12" stroke="#94a3b8" stroke-width="3"/>
      <circle cx="68" cy="76" r="6" fill="${tierObj.color}"/>
      ${isDually ? `<circle cx="102" cy="76" r="15" fill="#090c12" stroke="#94a3b8" stroke-width="3"/><circle cx="102" cy="76" r="6" fill="${tierObj.color}"/>` : ''}
      <circle cx="204" cy="76" r="15" fill="#090c12" stroke="#94a3b8" stroke-width="3"/>
      <circle cx="204" cy="76" r="6" fill="${tierObj.color}"/>
    </svg>`;
}

function renderToolSVG(key, tier) {
  const colors = ['#cbd5e1', '#38bdf8', '#f59e0b', '#a855f7', '#ef4444', '#fde047'];
  const c = colors[(tier - 1) % colors.length];
  if (key === 'impact') {
    return `<svg viewBox="0 0 60 60" width="46" height="46">
      <rect x="12" y="16" width="30" height="14" rx="4" fill="#1e293b" stroke="${c}" stroke-width="2.5"/>
      <rect x="42" y="20" width="10" height="6" rx="2" fill="${c}"/>
      <path d="M20 30 L16 48 L26 48 L29 30 Z" fill="#334155" stroke="${c}" stroke-width="2"/>
    </svg>`;
  }
  if (key === 'jack') {
    return `<svg viewBox="0 0 60 60" width="46" height="46">
      <rect x="10" y="42" width="36" height="7" rx="3" fill="#1e293b" stroke="${c}" stroke-width="2.5"/>
      <line x1="22" y1="42" x2="36" y2="24" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
      <rect x="30" y="19" width="12" height="5" rx="2" fill="#f8fafc"/>
      <line x1="12" y1="42" x2="6" y2="16" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`;
  }
  if (key === 'comp') {
    return `<svg viewBox="0 0 60 60" width="46" height="46">
      <rect x="12" y="22" width="36" height="22" rx="10" fill="#1e293b" stroke="${c}" stroke-width="2.5"/>
      <circle cx="30" cy="15" r="6" fill="#0f172a" stroke="${c}" stroke-width="2"/>
      <line x1="30" y1="15" x2="33" y2="12" stroke="#f8fafc" stroke-width="1.5"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 60 60" width="46" height="46">
    <circle cx="30" cy="30" r="18" fill="#0f172a" stroke="${c}" stroke-width="2.5"/>
    <circle cx="30" cy="30" r="10" fill="none" stroke="${c}" stroke-width="1.5" stroke-dasharray="4 3"/>
    <circle cx="30" cy="30" r="3" fill="#f8fafc"/>
    <line x1="30" y1="30" x2="43" y2="19" stroke="#10b981" stroke-width="2"/>
  </svg>`;
}

function renderVehicleSVG(veh) {
  const color = veh.bodyColor || '#64748b';
  const glass = '#10243a';
  const wheel = (x) => `<g><circle cx="${x}" cy="103" r="19" fill="#080d14" stroke="#64748b" stroke-width="4"/><circle cx="${x}" cy="103" r="8" fill="#cbd5e1" stroke="#475569" stroke-width="3"/><circle cx="${x}" cy="103" r="2.5" fill="#f59e0b"/></g>`;
  let body = '';
  if (veh.id === 'sedan') body = `<path d="M22 91 L27 68 Q31 59 55 56 L91 31 Q101 23 119 23 H190 Q204 24 218 45 L245 59 Q257 63 261 77 L260 91Z" fill="${color}" stroke="#cbd5e1" stroke-width="2.5"/><path d="M99 31 H133 V55 H70Z M141 31 H187 Q197 33 210 55 H141Z" fill="${glass}" stroke="#94a3b8" stroke-width="1.5"/>`;
  else if (veh.id === 'suv') body = `<path d="M20 91 L25 62 Q30 54 57 52 L78 29 Q85 22 103 22 H194 Q210 24 221 48 L249 57 Q260 62 263 77 L261 91Z" fill="${color}" stroke="#cbd5e1" stroke-width="2.5"/><path d="M87 29 H132 V52 H67Z M141 29 H190 Q201 31 214 52 H141Z" fill="${glass}" stroke="#94a3b8" stroke-width="1.5"/><path d="M137 27 V89" stroke="#334155" stroke-width="2"/>`;
  else if (veh.id === 'pickup') body = `<path d="M18 91 L24 62 Q30 54 62 52 L82 28 Q89 22 108 22 H157 V55 H206 L238 63 Q257 66 262 79 L260 91Z" fill="${color}" stroke="#cbd5e1" stroke-width="2.5"/><path d="M91 29 H151 V53 H69Z" fill="${glass}" stroke="#94a3b8" stroke-width="1.5"/><path d="M164 59 H225 L239 76 H164Z" fill="#111827" stroke="#94a3b8" stroke-width="1.5"/><path d="M165 57 V87" stroke="#f8fafc" opacity=".5" stroke-width="2"/>`;
  else if (veh.id === 'boxtruck') body = `<path d="M20 91 V45 Q20 37 30 37 H183 V91Z" fill="${color}" stroke="#cbd5e1" stroke-width="2.5"/><path d="M183 91 V56 Q183 48 194 48 H228 L256 70 V91Z" fill="#64748b" stroke="#cbd5e1" stroke-width="2.5"/><path d="M198 54 H225 L246 72 H198Z" fill="${glass}" stroke="#94a3b8" stroke-width="1.5"/><path d="M35 48 H168 V81 H35Z" fill="none" stroke="#e2e8f0" opacity=".28" stroke-width="2"/>`;
  else body = `<path d="M15 91 V51 Q15 43 27 43 H112 V91Z" fill="${color}" stroke="#cbd5e1" stroke-width="2.5"/><path d="M112 91 V62 Q112 52 124 52 H168 L190 72 V91Z" fill="#475569" stroke="#cbd5e1" stroke-width="2.5"/><path d="M126 57 H163 L180 73 H126Z" fill="${glass}" stroke="#94a3b8" stroke-width="1.5"/><path d="M192 76 H264 V91 H192Z" fill="#334155" stroke="#94a3b8" stroke-width="2"/><path d="M203 76 V91 M228 76 V91 M252 76 V91" stroke="#94a3b8" stroke-width="2"/>`;
  return `<svg class="vehicle-art vehicle-${veh.id}" viewBox="0 0 280 125" role="img" aria-label="${veh.label}" xmlns="http://www.w3.org/2000/svg"><ellipse cx="142" cy="111" rx="124" ry="7" fill="#020617" opacity=".65"/>${body}<path d="M25 80 H255" stroke="#f8fafc" stroke-width="2" opacity=".22"/><path d="M26 85 H40 M244 85 H258" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>${wheel(76)}${wheel(220)}<path d="M18 93 H263" stroke="#0f172a" stroke-width="3"/></svg>`;
}

function renderDispatchVehicle(veh) {
  const fallback = renderVehicleSVG(veh);
  if (!['sedan', 'suv', 'pickup', 'boxtruck', 'semi'].includes(veh.id)) return fallback;
  return `<div class="dispatch-sprite-art" data-vehicle="${veh.id}">
    <img class="vehicle-art" src="assets/dispatch-${veh.id}.webp" alt="${veh.label}" hidden
      onload="this.hidden=false;this.nextElementSibling.hidden=true"
      onerror="this.hidden=true;this.nextElementSibling.hidden=false" />
    <div>${fallback}</div>
  </div>`;
}

function renderTireSVG(job, size = 130) {
  const dmg = job.dmg.key;
  let dmgLayer = '';
  if (!job.fixed) {
    if (dmg === 'center_nail') {
      dmgLayer = `
        <circle cx="65" cy="14" r="12" fill="rgba(239,68,68,0.3)" stroke="#ef4444" stroke-width="2"/>
        <line x1="65" y1="2" x2="65" y2="18" stroke="#f8fafc" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="59" y1="2" x2="71" y2="2" stroke="#f8fafc" stroke-width="3"/>`;
    } else if (dmg === 'bulge') {
      dmgLayer = `
        <ellipse cx="17" cy="70" rx="13" ry="19" fill="#334155" stroke="#ef4444" stroke-width="2.5"/>
        <text x="17" y="74" text-anchor="middle" fill="#fecaca" font-size="10" font-weight="900">!</text>`;
    } else if (dmg === 'blowout') {
      dmgLayer = `
        <polygon points="12,54 27,63 15,74 28,85 10,89 5,69" fill="#ef4444" stroke="#fecaca" stroke-width="1.5"/>`;
    } else if (dmg === 'gash') {
      dmgLayer = `
        <line x1="20" y1="22" x2="42" y2="44" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/>`;
    } else if (dmg === 'shredded') {
      dmgLayer = `
        <path d="M22 22 L11 11 M44 10 L40 1 M86 10 L92 1 M108 24 L119 15" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>`;
    }
  }
  return `
    <svg viewBox="0 0 130 130" width="${size}" height="${size}">
      <circle cx="65" cy="65" r="56" fill="#111827" stroke="${job.fixed ? '#10b981' : '#334155'}" stroke-width="6"/>
      <circle cx="65" cy="65" r="46" fill="none" stroke="#1f2937" stroke-width="6" stroke-dasharray="8 6"/>
      <circle cx="65" cy="65" r="32" fill="#1e293b" stroke="#94a3b8" stroke-width="2.5"/>
      <circle cx="65" cy="65" r="11" fill="#0f172a" stroke="#f59e0b" stroke-width="2"/>
      ${dmgLayer}
    </svg>`;
}

// --- INVENTORY & RIG CARGO CAPACITY BAR ---
function renderDispatchRecoveryAdvisor() {
  const page = document.getElementById('page-dispatch');
  const jobs = (state.jobs || []).filter((job) => job && !job.vip && job.dmg && job.veh);
  if (!page) return;
  let panel = document.getElementById('dispatch-recovery-advisor');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'dispatch-recovery-advisor';
    panel.style.cssText = 'margin:0 0 9px;padding:10px;border:1px solid var(--border);border-radius:9px;background:var(--panel);font-size:12px;';
    page.insertBefore(panel, document.getElementById('job-list'));
  }
  if (state.activeJob || !jobs.length) { panel.style.display = 'none'; return; }
  const stockReady = jobs.some((job) => job.dmg.action === 'plug' ? state.plugs > 0 : job.veh.heavy ? state.hdTires > 0 : state.stdTires > 0);
  if (stockReady) { panel.style.display = 'none'; return; }
  panel.style.display = 'block';
  panel.textContent = 'DISPATCH RECOVERY: All regular calls currently require supplies that are not in your cargo. Review the stock cards above for the lowest-cost restock and cash shortfall.';
}

function renderStockBar() {
  const dispatchPage = document.getElementById('page-dispatch');
  if (!dispatchPage) return;
  let bar = document.getElementById('delwin-stock-grid');
  const legacyBar = dispatchPage.querySelector('.stock-bar:not(#delwin-stock-grid)');
  if (legacyBar) legacyBar.style.display = 'none';

  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'delwin-stock-grid';
    bar.style.display = 'grid';
    bar.style.gridTemplateColumns = '1fr 1fr 1fr';
    bar.style.gap = '6px';
    bar.style.marginBottom = '8px';
    const targetAnchor = document.getElementById('delwin-contract-card') || document.getElementById('job-list');
    dispatchPage.insertBefore(bar, targetAnchor);
  }
  const rig = getActiveRigObj();
  const sp = getStockPricing();
  const plugQty = Math.min(sp.plugPackQty, Math.max(0, rig.capPlugs - state.plugs));
  const plugCost = Math.ceil(sp.plugPackCost * plugQty / sp.plugPackQty);
  const stdCost = sp.stdCost;
  const hdCost = sp.hdCost;
  const stockCard = (type, label, count, capacity, cost, qty, full) => {
    const shortfall = Math.max(0, cost - state.cash);
    const status = full ? 'CARGO FULL' : shortfall > 0 ? `NEED $${shortfall.toLocaleString()} MORE` : `+${qty} · $${cost.toLocaleString()}`;
    const tone = full ? 'var(--muted)' : shortfall > 0 ? '#fbbf24' : 'var(--amber)';
    const stateClass = full ? 'full' : shortfall > 0 || count === 0 ? 'low' : '';
    const accessible = full
      ? `${label}: cargo full, ${count} of ${capacity}`
      : shortfall > 0
        ? `${label}: ${count} of ${capacity}; costs $${cost}; need $${shortfall} more cash`
        : `Restock ${label}: ${count} of ${capacity}; buy ${qty} for $${cost}`;
    return `<button class="dw-stock-btn ${stateClass}" aria-label="${accessible}" title="${accessible}" onclick="buyStock('${type}')">
      ${label}: <strong>${count}/${capacity}</strong><br><span style="color:${tone};">${status}</span>
    </button>`;
  };
  bar.innerHTML =
    stockCard('plug', 'Plugs', state.plugs, rig.capPlugs, plugCost, plugQty, plugQty <= 0) +
    stockCard('std', 'Std Tires', state.stdTires, rig.capStd, stdCost, 1, state.stdTires >= rig.capStd) +
    stockCard('hd', 'HD Tires', state.hdTires, rig.capHd, hdCost, 1, state.hdTires >= rig.capHd);
}

function renderDispatchScanControl() {
  const dispatchPage = document.getElementById('page-dispatch');
  if (!dispatchPage) return;

  dispatchPage.querySelectorAll('button').forEach((btn) => {
    if (btn.getAttribute('onclick') === 'refreshJobs()' && btn.id !== 'dispatch-scan-btn') {
      btn.style.display = 'none';
    }
  });

  let scanBox = document.getElementById('dispatch-scan-panel');
  if (!scanBox) {
    scanBox = document.createElement('div');
    scanBox.id = 'dispatch-scan-panel';
    scanBox.style.cssText = 'display:flex;flex-direction:column;gap:6px;margin-bottom:8px;';
    const jobList = document.getElementById('job-list');
    dispatchPage.insertBefore(scanBox, jobList);
  }

  const remainMs = syncDispatchScanRecharge();
  const hasFreeScan = state.dispatchScans > 0;
  const cdText = hasFreeScan
    ? (state.dispatchScans < MAX_DISPATCH_SCANS ? `Next charge in ${formatMs(remainMs)}` : 'Full Capacity')
    : `Next free scan in ${formatMs(remainMs)}`;

  if (hasFreeScan) {
    scanBox.innerHTML = `
      <button id="dispatch-scan-btn" class="secondary-btn" onclick="triggerDispatchScan('free')" style="display:flex;justify-content:space-between;align-items:center;">
        <span>📡 SCAN FOR NEW CALLS (${state.dispatchScans}/${MAX_DISPATCH_SCANS} FREE)</span>
        <span style="font-size:10px;color:var(--amber);">${cdText}</span>
      </button>`;
  } else {
    scanBox.innerHTML = `
      <div style="font-size:11px;color:var(--amber);text-align:center;font-weight:700;">
        📡 Radar Recharging · ${cdText}
      </div>
      <button class="primary-btn" onclick="triggerDispatchScan('token')" style="font-size:11px;padding:9px 4px;">
        ⚡ INSTANT SCAN (2 ⚡ TOKENS)
      </button>`;
  }
}

function triggerDispatchScan(mode) {
  syncDispatchScanRecharge();
  if (mode === 'free') {
    if (state.dispatchScans <= 0) {
      renderDispatchScanControl();
      return;
    }
    if (state.dispatchScans === MAX_DISPATCH_SCANS) {
      state.lastScanRechargeAt = Date.now();
    }
    state.dispatchScans -= 1;
    SoundFX.scan();
    refreshJobs();
    saveState();
    updateHUD();
    return;
  }
  if (mode === 'token') {
    if (state.tokens < 2) {
      showAlert('INSUFFICIENT TOKENS', 'Instant Radar Scan requires 2 ⚡ Dispatch Tokens.');
      goPage('shop');
      return;
    }
    state.tokens -= 2;
    SoundFX.scan();
    refreshJobs();
    saveState();
    updateHUD();
    return;
  }
}

function triggerSurgeAction() {
  const remMs = syncSurgeRecharge();
  const hasFreeCharge = state.surgeCharges > 0;
  openModal(`
    <span class="badge">2X SURGE DISPATCH MULTIPLIER</span>
    <h3>Boost Next Call Payout (2x)</h3>
    <p style="font-size:12px;color:var(--muted);">
      Active queued Surges: <strong style="color:var(--amber);">${state.surgeJobs}</strong> · Free charges: <strong style="color:var(--green);">${state.surgeCharges}/${MAX_SURGE_CHARGES}</strong>
      ${state.surgeCharges < MAX_SURGE_CHARGES ? `<br>Next free charge in <strong>${formatMs(remMs)}</strong> (12-hour recharge).` : ''}
    </p>
    <button class="secondary-btn" ${!hasFreeCharge ? 'disabled' : ''} onclick="closeModal(); activateFreeSurge();">
      ${hasFreeCharge ? `⚡ USE FREE SURGE CHARGE (${state.surgeCharges} LEFT)` : `⏳ FREE SURGE RECHARGING (${formatMs(remMs)})`}
    </button>
    <button class="primary-btn" onclick="closeModal(); activateInstantSurgeToken();">
      ⚡ INSTANT +1 SURGE (3 ⚡ TOKENS)
    </button>
    <button class="ghost-btn" onclick="closeModal()">CLOSE</button>
  `);
}

function activateFreeSurge() {
  syncSurgeRecharge();
  if (state.surgeCharges <= 0) {
    showAlert('SURGE RECHARGING', 'Your free Surge charges are depleted. They recharge automatically every 12 hours.');
    return;
  }
  if (state.surgeCharges === MAX_SURGE_CHARGES) {
    state.lastSurgeRechargeAt = Date.now();
  }
  state.surgeCharges -= 1;
  state.surgeJobs += 1;
  SoundFX.success();
  saveState();
  updateHUD();
  renderJobs();
}

function activateInstantSurgeToken() {
  if (state.tokens < 3) {
    showAlert('INSUFFICIENT TOKENS', 'Instant 2X Surge requires 3 ⚡ Dispatch Tokens.');
    goPage('shop');
    return;
  }
  state.tokens -= 3;
  state.surgeJobs += 1;
  SoundFX.success();
  saveState();
  updateHUD();
  renderJobs();
}

function startDispatchCooldownTicker() {
  if (dispatchCooldownInterval) clearInterval(dispatchCooldownInterval);
  dispatchCooldownInterval = setInterval(() => {
    if (document.getElementById('page-dispatch').classList.contains('active')) {
      renderDispatchScanControl();
      updateHUD();
    }
    if (document.getElementById('page-shop').classList.contains('active')) {
      renderShop();
    }
  }, 1000);
}

function renderRatingPerkBanner() {
  const dispatchPage = document.getElementById('page-dispatch');
  if (!dispatchPage) return;
  let pill = document.getElementById('rating-perk-pill');
  if (!pill) {
    pill = document.createElement('div');
    pill.id = 'rating-perk-pill';
    pill.style.cssText = 'display:flex;justify-content:space-between;align-items:center;background:#0f172a;border:1px solid var(--border);border-radius:8px;padding:6px 10px;font-size:11px;margin-bottom:6px;';
    const anchor = document.getElementById('delwin-stock-grid') || document.getElementById('job-list');
    dispatchPage.insertBefore(pill, anchor);
  }
  const avg = getRatingAvg().toFixed(2);
  const info = getRatingTierInfo();
  const nextGearIn = getCallsUntilNextGear(state.streak || 0);
  const hubObj = getCurrentHubTier();
  pill.innerHTML = `
    <span>Rating: <strong style="color:${info.color};">${avg} ★</strong> · Hub ${hubObj.hubNum} (T${hubObj.toolTier}) · Clean: <strong style="color:var(--amber);">${state.streak || 0}</strong> (${nextGearIn}→⚙️)</span>
    <span style="color:${info.color};font-weight:800;">Pay ${info.bonusPct}</span>
  `;
}

function updateHUD() {
  syncSurgeRecharge();
  renderTopHeader();
  const drawerParts = document.getElementById('drawer-parts');
  if (drawerParts) drawerParts.textContent = `${state.parts} ⚙️`;
  const avg = getRatingAvg().toFixed(1);
  const rInfo = getRatingTierInfo();
  const drawerRating = document.getElementById('drawer-rating');
  if (drawerRating) drawerRating.textContent = `${avg} ★ (${rInfo.bonusPct})`;
  const z = getZone();
  const hubObj = getCurrentHubTier();
  const drawerZone = document.getElementById('drawer-zone');
  if (drawerZone) drawerZone.textContent = `${z.name} · Hub ${hubObj.hubNum} (T${hubObj.toolTier})`;
  const zoneLbl = document.getElementById('dispatch-zone-label');
  if (zoneLbl) zoneLbl.textContent = `${z.name.toUpperCase()} (${z.mult}x · H${hubObj.hubNum} T${hubObj.toolTier})`;
  const boostLbl = document.getElementById('dispatch-boost-label');
  if (boostLbl) {
    boostLbl.textContent = state.surgeJobs > 0
      ? `2X SURGE: ${state.surgeJobs} ACTIVE · ${state.surgeCharges}/${MAX_SURGE_CHARGES} FREE`
      : `2X SURGE (${state.surgeCharges}/${MAX_SURGE_CHARGES} FREE)`;
  }
  renderContractBanner();
  renderStockBar();
  renderDispatchRecoveryAdvisor();
  renderRatingPerkBanner();
  renderDispatchScanControl();
  renderProfileCard();
}

function showFirstDispatchBriefing() {
  if (!state.tutorialDone || state.firstDispatchBriefingSeen) return;
  state.firstDispatchBriefingSeen = true;
  saveState();
  openModal(`
    <span class="badge">YOUR FIRST LIVE CALL</span>
    <h3>Welcome to live dispatch.</h3>
    <p style="font-size:13px;color:var(--muted);">Training taught you the repair. Now build your roadside business one completed call at a time.</p>
    <div style="display:grid;gap:9px;margin:12px 0;">
      <div style="background:var(--panel);border:1px solid var(--border);border-radius:9px;padding:10px;">
        <strong style="color:var(--green);">1. Choose your call carefully</strong>
        <p style="font-size:12px;color:var(--muted);margin:4px 0 0;">Compare the NET EST. AFTER SUPPLIES amount and check the vehicle, damage, and job risks before accepting.</p>
      </div>
      <div style="background:var(--panel);border:1px solid var(--border);border-radius:9px;padding:10px;">
        <strong style="color:var(--blue);">2. Work safely and follow the stages</strong>
        <p style="font-size:12px;color:var(--muted);margin:4px 0 0;">Set cones and chocks first. Scan the tire, choose the correct repair, calibrate PSI, torque in star order, then lower and stow.</p>
      </div>
      <div style="background:var(--panel);border:1px solid var(--border);border-radius:9px;padding:10px;">
        <strong style="color:var(--amber);">3. Protect your earnings</strong>
        <p style="font-size:12px;color:var(--muted);margin:4px 0 0;">Calls consume supplies and include operating overhead. Avoid mistakes and penalties to keep more of each payout.</p>
      </div>
    </div>
    <p style="font-size:11px;color:var(--muted);">Your dispatch estimate is not a guaranteed final payout; speed bonuses and any penalties affect the result.</p>
    <button type="button" class="primary-btn" onclick="closeModal()">GOT IT · SHOW DISPATCH</button>
  `);
}

function goPage(pageId) {
  stopHoldPsi();
  document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
  document.getElementById(`page-${pageId}`).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
  const nav = document.getElementById(`nav-${pageId}`);
  if (nav) nav.classList.add('active');
  if (pageId === 'dispatch') {
    renderContractBanner();
    renderStockBar();
    renderRatingPerkBanner();
    renderDispatchScanControl();
    showFirstDispatchBriefing();
  }
  if (pageId === 'garage') {
    previewRigTier = getRigTier();
    renderGarage();
  }
  if (pageId === 'league') renderLeague();
  if (pageId === 'zones') renderZones();
  if (pageId === 'bay') renderBay();
  if (pageId === 'shop') renderShop();
}

function toggleDrawer(open) {
  ensureMenuDrawerElements();
  renderProfileCard();
  const backdrop = document.getElementById('drawer-backdrop');
  const drawer = document.getElementById('menu-drawer');
  if (backdrop) backdrop.classList.toggle('hidden', !open);
  if (drawer) drawer.classList.toggle('hidden', !open);
}

function toggleSound() {
  const on = SoundFX.toggle();
  document.getElementById('sound-toggle-btn').textContent = `🔊 Mechanical Audio: ${on ? 'ON' : 'OFF'}`;
}

// --- DISPATCH & JOB GENERATION ---
function generateJob(vip = false) {
  const z = getZone();
  const rig = RIG_TIERS[getRigTier() - 1] || RIG_TIERS[0];
  // Keep freight-class calls out of early metro zones and gate them behind
  // the first upgraded rig, even if a player reaches a freight zone early on REP.
  const canDispatchHeavy = canDispatchHeavyJobs();
  // VIP commercial contracts are freight-only and unlock with the freight fleet.
  vip = vip && canDispatchHeavy;
  const standardPool = canDispatchHeavy ? VEHICLES : VEHICLES.filter((vehicle) => !vehicle.heavy);
  const pool = vip ? VEHICLES.filter((vehicle) => vehicle.heavy) : standardPool;
  const veh = pool[Math.floor(Math.random() * pool.length)];
  const dmg = DAMAGES[Math.floor(Math.random() * DAMAGES.length)];
  const weather = WEATHER_CONDITIONS[Math.floor(Math.random() * WEATHER_CONDITIONS.length)];
  const mile = Math.floor(Math.random() * 65) + 4;
  const rInfo = getRatingTierInfo();
  const callProfiles = veh.heavy
    ? [
        { type: 'FLEET CONTRACT', customer: 'Regional Logistics', location: 'Freight access road' },
        { type: 'COMMERCIAL RESCUE', customer: 'Independent Haulage', location: 'Warehouse district' },
        { type: 'ROADSIDE PRIORITY', customer: 'Fleet Operations', location: 'Highway service lane' }
      ]
    : [
        { type: 'CUSTOMER ASSIST', customer: 'Private Motorist', location: 'Local connector road' },
        { type: 'ROADSIDE RESCUE', customer: 'Verified Driver', location: 'Highway shoulder' },
        { type: 'MOBILE SERVICE', customer: 'Walk-up Customer', location: 'Retail corridor' }
      ];
  const profile = callProfiles[Math.floor(Math.random() * callProfiles.length)];
  const callCode = 'DW-' + Math.floor(1000 + Math.random() * 9000);

  const isRusted = Math.random() < (z.rustChance + (vip ? 0.15 : 0));
  const rustLayers = isRusted ? (z.mult >= 2.0 ? 3 : 2) : 0;

  const hasWheelLock = Math.random() < veh.lockChance;
  const lockLugId = hasWheelLock ? (Math.floor(Math.random() * 5) + 1) : null;

  const basePay = Math.round(
    veh.basePay * z.mult * rig.mult * rInfo.mult * weather.mult *
    (vip ? 1.65 : 1) * (isRusted ? 1.12 : 1) * (hasWheelLock ? 1.08 : 1)
  );
  const radarBonusSec = (state.tools.radar.level - 1) * 2;
  const swapTimeAdj = dmg.action === 'swap' ? 4 : -4;
  const hazardTimeAdj = (isRusted ? 3 : 0) + (hasWheelLock ? 3 : 0) - (vip ? 5 : 0);
  const timeLimit = Math.max(42, veh.timeSec + swapTimeAdj + hazardTimeAdj + radarBonusSec);

  const actionRepBase = dmg.action === 'swap' ? 32 : 24;
  const vehRepBonus = veh.id === 'semi' ? 16 : (veh.id === 'boxtruck' ? 11 : (veh.id === 'pickup' ? 5 : (veh.id === 'suv' ? 3 : 0)));
  const hazardRepBonus = (isRusted ? 5 : 0) + (hasWheelLock ? 5 : 0) + (weather.id === 'rain' ? 6 : (weather.id === 'night' ? 3 : 0)) + (vip ? 14 : 0);
  const baseRepValue = Math.round((actionRepBase + vehRepBonus + hazardRepBonus) * z.mult);

  return {
    id: 'job_' + Math.random().toString(36).slice(2, 8),
    callType: vip ? 'PRIORITY CONTRACT' : profile.type,
    customer: vip ? 'Commercial Dispatch Desk' : profile.customer,
    locationLabel: profile.location,
    callCode,
    title: `${z.name.split(' ')[0]} Mile ${mile} — Stranded ${veh.label.split(' ')[1]}`,
    veh,
    dmg,
    weather,
    isRusted,
    rustLayers,
    hasWheelLock,
    lockLugId,
    pay: basePay,
    baseRep: baseRepValue,
    // Lock operating overhead to the same rig and territory used to quote this call.
    operatingOverhead: getFleetOverheadFee({ veh }),
    timeLimit,
    vip,
    snipeCost: vip ? 4 : 0
  };
}

function refreshJobs() {
  const rInfo = getRatingTierInfo();
  const z = getZone();
  const canOfferVip = canDispatchHeavyJobs();
  const hasVipSlot = canOfferVip && Math.random() < rInfo.vipChance;
  state.jobs = [
    generateJob(false),
    generateJob(false),
    generateJob(false),
    generateJob(hasVipSlot)
  ];
  renderJobs();
}

function getDispatchRiskScore(job) {
  const weather = job.weather || WEATHER_CONDITIONS[0];
  return (job.isRusted ? 2 : 0) +
    (job.hasWheelLock ? 1 : 0) +
    (weather.id === 'rain' || weather.id === 'night' ? 1 : 0) +
    (job.veh && job.veh.heavy ? 1 : 0) +
    (job.vip ? 2 : 0);
}

function getDispatchRiskDetails(job, radarLevel = 0) {
  const weather = job.weather || WEATHER_CONDITIONS[0];
  const details = [];
  if (job.isRusted) details.push(radarLevel >= 2 ? 'Seized lugs detected' : 'Possible lug corrosion');
  if (job.hasWheelLock) details.push('Wheel-lock key required');
  if (weather.id === 'rain') details.push('Rain conditions');
  if (weather.id === 'night') details.push('Night visibility');
  if (job.veh && job.veh.heavy) details.push('Heavy-duty vehicle');
  if (job.vip) details.push('VIP response pressure');
  return details;
}

function renderJobs() {
  const wrap = document.getElementById('job-list');
  if (!wrap) return;
  const radarLvl = state.tools.radar.level;
  const firstCallRecommendation = (!state.jobsCompleted && state.tutorialDone)
    ? state.jobs.map((job, index) => {
        const heavyJob = !!job.veh.heavy;
        const needsTireStock = job.dmg && job.dmg.action === 'swap';
        const hasRequiredStock = needsTireStock
          ? (heavyJob ? state.hdTires > 0 : state.stdTires > 0)
          : state.plugs > 0;
        return { job, index, hasRequiredStock, risk: getDispatchRiskScore(job) };
      })
        .filter((item) => item.hasRequiredStock && !item.job.vip && !item.job.veh.heavy && item.risk <= 2)
        .sort((a, b) => a.risk - b.risk || (b.job.timeLimit || 0) - (a.job.timeLimit || 0))[0] || null
    : null;
  wrap.innerHTML = state.jobs.map((j, jobIndex) => {
    const w = j.weather || WEATHER_CONDITIONS[0];
    const heavy = !!j.veh.heavy;
    const needsTire = j.dmg && j.dmg.action === 'swap';
    const stockReady = needsTire
      ? (heavy ? state.hdTires > 0 : state.stdTires > 0)
      : state.plugs > 0;
    const overhead = getFleetOverheadFee(j);
    const supplyCost = getSupplyReplacementCost(j);
    // This estimate includes the actual marginal restock cost of the consumed supply,
    // but excludes performance bonuses and penalties.
    const grossEstimate = j.pay * (state.surgeJobs > 0 ? 2 : 1);
    const fastBonusEstimate = Math.round(j.pay * 0.08);
    const projected = Math.max(0, grossEstimate - overhead - supplyCost);
    const risk = getDispatchRiskScore(j);
    const riskDetails = getDispatchRiskDetails(j, radarLvl);
    const riskDetailText = riskDetails.length ? riskDetails.join(' · ') : 'No additional risk flags';
    const isRecommendedFirstCall = !!firstCallRecommendation && firstCallRecommendation.index === jobIndex;
    const riskLabel = risk >= 5 ? 'HIGH RISK' : risk >= 3 ? 'MODERATE' : 'ROUTINE';
    const riskColor = risk >= 5 ? '#fb7185' : risk >= 3 ? '#fbbf24' : '#34d399';
    const hazardBadge = radarLvl >= 2 && j.isRusted
      ? `<span style="color:#f97316;font-weight:800;"> · 🔩 SEIZED LUGS DETECTED</span>`
      : (j.isRusted ? '<span style="color:#f97316;font-weight:800;"> · POSSIBLE RUST</span>' : '');
    const lockBadge = j.hasWheelLock
      ? '<span style="color:#f59e0b;font-weight:800;"> · 🔑 WHEEL LOCK</span>'
      : '';
    const prepText = !stockReady
      ? (needsTire ? (heavy ? 'Restock a Heavy-Duty Tire before accepting' : 'Restock a Standard Tire before accepting') : 'Restock Plug Kits before accepting')
      : (j.isRusted && radarLvl < 2 ? 'Allow extra time: lug corrosion may be present' : j.hasWheelLock ? 'Bring the wheel-lock key for this call' : 'Cargo check passed · ready to roll');
    return `
      <div class="job-card dispatch-intel-card ${j.vip ? 'vip' : ''}">
        <div class="job-top">
          <div>
            <span class="badge">${j.vip ? '⚡ VIP COMMERCIAL SNIPE' : j.veh.label}</span>
            <span class="badge" style="margin-left:4px;">${w.label}</span>
            ${isRecommendedFirstCall ? '<span class="badge" style="margin-left:4px;color:#34d399;border-color:#34d399;">★ RECOMMENDED FIRST CALL</span>' : ''}
            <h3 style="font-size:14px;margin-top:5px;">${j.title}</h3>
          </div>
          <div class="job-pay">$ ${j.pay}${state.surgeJobs > 0 ? ' · 2X' : ''}</div>
        </div>
        <div class="dispatch-vehicle-art">${renderDispatchVehicle(j.veh)}<span class="vehicle-class-tag">${heavy ? 'HEAVY-DUTY FLEET' : 'ROAD SERVICE'}</span></div>
        <div class="dispatch-customer-line"><span>${j.customer || 'Roadside Customer'}</span><strong>${j.callCode || 'DW-0000'}</strong></div>
        <div class="dispatch-location-line">📍 ${j.locationLabel || 'Service area'} · ${j.callType || 'ROAD SERVICE'}</div>
        <div class="dispatch-intel-strip">
          <span style="color:${riskColor};">● ${riskLabel}</span>
          <span>EST. CASH AFTER COST RESERVE <strong>${Math.round(projected)}</strong></span>
          <span>⏱ ${j.timeLimit}s SLA</span>
        </div>
        <div class="dispatch-risk-details" style="font-size:10px;color:var(--muted);margin:3px 0 6px;" aria-label="Dispatch risk factors">Risk factors: ${riskDetailText}</div>
        <div class="dispatch-net-breakdown" style="display:flex;flex-wrap:wrap;gap:6px 12px;padding:7px 9px;margin:5px 0;background:rgba(15,23,42,.42);border-radius:7px;font-size:10px;color:var(--muted);">
          <span>Gross payout if accepted now: <strong style="color:var(--text);">${Math.round(grossEstimate)}</strong></span>
          <span>Supply reserve (not deducted from payout): <strong style="color:var(--text);">−${Math.round(supplyCost)}</strong></span>
          <span>Service payout after overhead: <strong style="color:var(--text);">${Math.max(0, Math.round(grossEstimate - overhead))}</strong></span>
          <span>Fast-finish bonus if eligible: <strong style="color:var(--green);">+${fastBonusEstimate}</strong></span>
          <span style="width:100%;font-size:9px;">Cash estimate after overhead and reserving supply replacement: ${Math.round(projected)}. Supplies are paid separately when restocked; the reserve is not a payout deduction. Fast bonus is conditional and penalties may reduce the invoice. Surge applies only to the next accepted call.</span>
        </div>
        <div class="job-meta">
          <span>🛞 ${heavy ? 'HD Tire' : 'Std Tire'} · ${j.veh.targetPsi} PSI${hazardBadge}${lockBadge}</span>
          <span>⭐ +${j.baseRep || 30} REP</span>
        </div>
        <div class="dispatch-prep-note ${stockReady ? 'ready' : 'warning'}">${stockReady ? '✓' : '⚠'} ${prepText}</div>
        ${isRecommendedFirstCall ? '<p style="font-size:11px;color:#34d399;margin:5px 0 0;">Good starter choice: required supplies are on hand and this is one of your lowest-risk calls.</p>' : ''}
        <button class="primary-btn" ${!stockReady ? 'disabled' : ''} onclick="acceptJob('${j.id}')">
          ${!stockReady ? 'RESTOCK REQUIRED' : j.vip ? `SNIPE DISPATCH (${j.snipeCost} ⚡)` : 'ACCEPT & ROLL RIG'}
        </button>
      </div>
    `;
  }).join('');
}

// --- LIVE COUNTDOWN TIMER ---
function startBayTimer() {
  if (bayTimerInterval) clearInterval(bayTimerInterval);
  bayTimerInterval = setInterval(() => {
    const job = state.activeJob;
    if (!job || job.isTutorial) return;
    if (typeof job.timeLeft !== 'number' || isNaN(job.timeLeft)) {
      job.timeLeft = job.timeLimit || job.veh.timeSec || 85;
    }
    if (job.timeLeft > 0) {
      job.timeLeft -= 1;
      const timerEl = document.getElementById('bay-timer-badge');
      if (timerEl) {
        timerEl.textContent = `⏱️ ${job.timeLeft}s`;
        timerEl.style.color = job.timeLeft <= 20 ? '#ef4444' : '#f59e0b';
      }
      if (job.timeLeft > 0 && job.timeLeft % 5 === 0) saveState('repair-action');
      if (job.timeLeft === 0) {
        addBayPenalty(job, 25, 'SLA Response Timeout: Exceeded dispatch window', 12);
        showAlert('SLA TIMER EXPIRED (-$25 / -12 REP)', 'Dispatch response window expired! Finish the repair immediately to avoid further rating loss.');
        renderBay();
      }
    }
  }, 1000);
}

function acceptJob(jobId) {
  if (state.activeJob) {
    goPage('bay');
    return;
  }
  const job = state.jobs.find((j) => j.id === jobId);
  if (!job) return;
  if (job.vip) {
    if (state.tokens < job.snipeCost) {
      showAlert('INSUFFICIENT TOKENS', `VIP Commercial Snipe requires ${job.snipeCost} ⚡ Dispatch Tokens.`);
      goPage('shop');
      return;
    }
    state.tokens -= job.snipeCost;
  }
  state.jobs = state.jobs.filter((j) => j.id !== jobId);
  const startSec = job.timeLimit || job.veh.timeSec || 85;
  const lugHealth = {};
  LUG_COORDS.forEach((l) => {
    lugHealth[l.id] = job.isRusted ? (job.rustLayers || 2) : 1;
  });

  const acceptedSurgeMultiplier = state.surgeJobs > 0 ? 2 : 1;
  if (acceptedSurgeMultiplier > 1) state.surgeJobs -= 1;
  state.activeJob = {
    ...job,
    surgeMultiplier: acceptedSurgeMultiplier,
    weather: job.weather || WEATHER_CONDITIONS[0],
    timeLimit: startSec,
    timeLeft: startSec,
    step: 1,
    conesSet: false,
    chocked: false,
    floodlightsOn: false,
    lockKeyApplied: !job.hasWheelLock,
    liftPct: 0,
    lugHealth,
    lugsRemoved: [],
    lastSpunLug: null,
    scanned: false,
    fixed: false,
    psi: 12,
    torqueIdx: 0,
    jackLowered: false,
    penalties: 0,
    repPenalties: 0,
    penaltyLog: []
  };
  saveState();
  updateHUD();
  renderJobs();
  startBayTimer();
  goPage('bay');
}

function startTutorial() {
  state.activeJob = {
    id: 'tut_call',
    isTutorial: true,
    title: 'I-285 Mile 14 — Guided Training Call',
    veh: VEHICLES[0],
    dmg: DAMAGES[0],
    weather: WEATHER_CONDITIONS[0],
    isRusted: false,
    rustLayers: 0,
    hasWheelLock: false,
    lockLugId: null,
    lockKeyApplied: true,
    floodlightsOn: true,
    lugHealth: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 },
    pay: 80,
    timeLimit: 120,
    timeLeft: 120,
    vip: false,
    snipeCost: 0,
    step: 1,
    conesSet: false,
    chocked: false,
    liftPct: 0,
    lugsRemoved: [],
    lastSpunLug: null,
    scanned: false,
    fixed: false,
    psi: 14,
    torqueIdx: 0,
    jackLowered: false,
    penalties: 0,
    repPenalties: 0,
    penaltyLog: []
  };
  dismissAlert();
  goPage('bay');
}

function skipTutorial() {
  state.tutorialDone = true;
  state.activeJob = null;
  saveState();
  updateHUD();
  goPage('dispatch');
}

function getTutorialCoaching(job) {
  if (job.step === 1 && !job.conesSet) {
    return { step: 1, action: 'Place the traffic cones', detail: 'Protect the work area before touching the vehicle.' };
  }
  if (job.step === 1 && !job.chocked) {
    return { step: 2, action: 'Set the wheel chocks', detail: 'Secure the opposite wheels so the vehicle cannot roll.' };
  }
  if (job.step === 1) {
    return { step: 3, action: 'Raise the hydraulic jack', detail: 'Pump until the lift reaches 100% before removing any lugs.' };
  }
  if (job.step === 2) {
    return { step: 4, action: 'Remove all five wheel lugs', detail: 'Tap the glowing lug nuts on the hub. The wheel comes off after all five.' };
  }
  if (job.step === 3 && !job.scanned) {
    return { step: 5, action: 'Scan the tire', detail: 'Inspect the tread and sidewall before choosing a repair.' };
  }
  if (job.step === 3) {
    return { step: 5, action: 'Plug the center-tread puncture', detail: 'This center-tread nail is repairable with a plug. A full tire swap is not needed.' };
  }
  if (job.step === 4) {
    return { step: 6, action: 'Set the correct tire pressure', detail: 'Hold Inflate in the green 33–37 PSI band, then lock pressure.' };
  }
  if (job.step === 5 && job.torqueIdx < 5) {
    return { step: 7, action: `Torque lug #${STAR_ORDER[job.torqueIdx]} next`, detail: 'Follow the star pattern: 1 → 3 → 5 → 2 → 4.' };
  }
  return { step: 8, action: 'Lower the jack and stow the cones', detail: 'Release the vehicle only after all five lugs are torqued.' };
}
function addBayPenalty(job, cashAmt, reason, repAmt = null) {
  if (!job || job.isTutorial) return;
  if (!job.penaltyLog) job.penaltyLog = [];
  // A repeated tap must not charge the same violation multiple times in one call.
  // Different safety/protocol violations remain independently penalized.
  if (job.penaltyLog.some(entry => entry.reason === reason)) return;
  const repLoss = repAmt !== null ? repAmt : Math.max(4, Math.round(cashAmt * 0.4));
  job.penalties += cashAmt;
  job.repPenalties = (job.repPenalties || 0) + repLoss;
  job.penaltyLog.push({ reason, amount: cashAmt, repLoss });
  saveState('repair-action');
}

function showAlert(title, msg) {
  SoundFX.error();
  document.getElementById('diag-alert-title').textContent = title;
  document.getElementById('diag-alert-msg').textContent = msg;
  document.getElementById('diag-alert').classList.remove('hidden');
}

function dismissAlert() {
  document.getElementById('diag-alert').classList.add('hidden');
}

function showBayActionHint(action, requiredStep) {
  const job = state.activeJob;
  if (!job) return;
  const stages = {
    1: 'Set traffic cones, place wheel chocks, then raise the jack fully.',
    2: 'Remove all five wheel lugs, then take off the wheel.',
    3: 'Run the tire scan, then choose the correct repair.',
    4: 'Inflate or bleed the tire into the target PSI range, then lock pressure.',
    5: 'Torque all five lugs in the star pattern, then lower and stow the jack.'
  };
  const current = stages[job.step] || 'Follow the active repair-bay instructions.';
  const needed = stages[requiredStep] || 'Follow the active repair-bay instructions.';
  showAlert('NOT READY YET', `${action} is available during repair stage ${requiredStep}. You're currently on stage ${job.step}. ${current} Next: ${needed}`);
}

function getTireSpritePath(job) {
  const prefix = job.veh.heavy ? 'assets/bay-hd-tire-' : 'assets/bay-tire-';
  const suffix = job.fixed ? 'good.png' : `${job.dmg.fileKey}.png`;
  return prefix + suffix;
}

function toggleBayFloodlights() {
  const job = state.activeJob;
  if (!job) return;
  job.floodlightsOn = !job.floodlightsOn;
  saveState('repair-action');
  SoundFX.torqueClick();
  renderBay();
}

function applyWheelLockKey() {
  const job = state.activeJob;
  if (!job) return;
  if (job.step !== 2) { showBayActionHint('The wheel-lock key', 2); return; }
  if (!job.hasWheelLock) { showAlert('NO SECURITY LOCK', 'This wheel does not have a locking lug. Continue removing the regular wheel lugs.'); return; }
  if (job.lockKeyApplied) { showAlert('KEY ALREADY SEATED', 'The security key adapter is already applied. Continue removing the wheel lugs.'); return; }
  job.lockKeyApplied = true;
  saveState('repair-action');
  dismissAlert();
  SoundFX.torqueClick();
  renderBay();
}

// --- SAFE SPRITE SYNC (Prevents broken-image text flash on click) ---
function syncSpriteSrc(imgEl, fbEl, newSrc, svgHtml) {
  if (!imgEl && !fbEl) return;
  if (imgEl && !fbEl && imgEl.parentNode) {
    fbEl = document.createElement('div');
    fbEl.id = imgEl.id ? `${imgEl.id}-fallback` : '';
    fbEl.style.cssText = 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;';
    imgEl.parentNode.insertBefore(fbEl, imgEl.nextSibling);
  }
  if (fbEl && (!fbEl.dataset.initialized || fbEl.dataset.svgKey !== svgHtml)) {
    fbEl.innerHTML = svgHtml;
    fbEl.dataset.initialized = '1';
    fbEl.dataset.svgKey = svgHtml;
  }
  if (imgEl && imgEl.dataset.currentSrc !== newSrc) {
    imgEl.dataset.currentSrc = newSrc;
    imgEl.alt = '';
    imgEl.style.display = 'none';
    if (fbEl) fbEl.style.display = 'block';
    imgEl.onload = () => {
      imgEl.style.display = 'block';
      if (fbEl) fbEl.style.display = 'none';
    };
    imgEl.onerror = () => {
      imgEl.style.display = 'none';
      if (fbEl) fbEl.style.display = 'block';
    };
    imgEl.src = newSrc;
    if (imgEl.complete && imgEl.naturalWidth > 0) {
      imgEl.style.display = 'block';
      if (fbEl) fbEl.style.display = 'none';
    }
  }
}

// --- 5-STEP REPAIR BAY ---
function renderBay() {
  const job = state.activeJob;
  document.getElementById('bay-empty').classList.toggle('hidden', !!job);
  document.getElementById('bay-active').classList.toggle('hidden', !job);
  if (!job) {
    stopHoldPsi();
    return;
  }

  if (typeof job.timeLeft !== 'number' || isNaN(job.timeLeft)) {
    job.timeLimit = job.timeLimit || job.veh.timeSec || 85;
    job.timeLeft = job.timeLimit;
    if (!job.isTutorial) startBayTimer();
  }
  if (!job.lugHealth) {
    job.lugHealth = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };
  }
  const w = job.weather || WEATHER_CONDITIONS[0];

  let tutEl = document.getElementById('tut-coach-box');
  if (!tutEl) {
    tutEl = document.createElement('div');
    tutEl.id = 'tut-coach-box';
    const bayActive = document.getElementById('bay-active');
    bayActive.insertBefore(tutEl, bayActive.firstChild);
  }
  if (job.isTutorial) {
    const coach = getTutorialCoaching(job);
    const progress = Math.round((coach.step / 8) * 100);
    tutEl.className = 'tut-banner';
    tutEl.setAttribute('role', 'status');
    tutEl.setAttribute('aria-live', 'polite');
    tutEl.innerHTML = `
      <div class="tut-banner-top">
        <span class="tut-stage-label">GUIDED TRAINING · ${coach.step} OF 8</span>
        <span class="tut-reward">+12 ⚡ TRAINING REWARD</span>
        <button class="ghost-btn tut-skip-btn" onclick="skipTutorial()" aria-label="Skip guided training">Skip</button>
      </div>
      <div class="tut-progress-track" role="progressbar" aria-label="Training progress" aria-valuemin="0" aria-valuemax="8" aria-valuenow="${coach.step}">
        <div class="tut-progress-fill" style="width:${progress}%;"></div>
      </div>
      <p class="tut-action">${coach.action}</p>
      <p class="tut-detail">${coach.detail}</p>`;
  } else {
    tutEl.className = 'hidden';
  }

  document.getElementById('bay-veh-tag').textContent = `${job.veh.label}${job.isRusted ? ' · 🔩 RUSTED LUGS' : ''}${job.hasWheelLock ? ' · 🔑 WHEEL LOCK' : ''}`;
  document.getElementById('bay-job-title').textContent = job.title;
  const finalPay = job.pay * (state.surgeJobs > 0 ? 2 : 1);
  const payoutBox = document.getElementById('bay-payout');
  payoutBox.innerHTML = `
    <div>$${finalPay}${job.penalties > 0 ? ` <span style="font-size:11px;color:var(--red);">(-$${job.penalties})</span>` : ''}</div>
    <div id="bay-timer-badge" style="font-size:12px;font-weight:800;color:${job.isTutorial ? '#38bdf8' : job.timeLeft <= 20 ? '#ef4444' : '#f59e0b'};">
      ${job.isTutorial ? 'TRAINING' : `⏱️ ${job.timeLeft}s`}
    </div>`;

  const stage = document.getElementById('bay-stage');
  stage.classList.toggle('night-shift', w.id === 'night');
  stage.classList.toggle('floodlights-on', !!job.floodlightsOn);

  const weatherLayer = document.getElementById('weather-layer');
  if (weatherLayer) weatherLayer.classList.toggle('raining', w.id === 'rain');

  const nightShade = document.getElementById('night-shade');
  if (nightShade) nightShade.classList.toggle('hidden', !(w.id === 'night' && !job.floodlightsOn));

  const condPill = document.getElementById('stage-cond-pill');
  if (condPill) {
    condPill.className = `cond-pill ${w.id}`;
    condPill.textContent = w.label;
  }
  const floodBtn = document.getElementById('stage-flood-btn');
  if (floodBtn) {
    floodBtn.textContent = `🔦 FLOODLIGHTS: ${job.floodlightsOn ? 'ON' : 'OFF'}`;
    floodBtn.classList.toggle('on', !!job.floodlightsOn);
  }

  if (!document.getElementById('mag-tray')) {
    const tray = document.createElement('div');
    tray.id = 'mag-tray';
    tray.className = 'mag-tray';
    tray.textContent = 'MAG TRAY';
    stage.appendChild(tray);
  }
  if (!document.getElementById('stage-cones')) {
    const cones = document.createElement('div');
    cones.id = 'stage-cones';
    cones.className = 'stage-cones';
    cones.innerHTML = '<div class="cone-item"></div><div class="cone-item"></div><div class="cone-item"></div>';
    stage.appendChild(cones);
  }
  document.getElementById('stage-cones').classList.toggle('set', !!job.conesSet);

  const jackBox = document.getElementById('stage-jack');
  if (!jackBox.querySelector('.jack-saddle')) {
    const saddle = document.createElement('div');
    saddle.className = 'jack-saddle';
    jackBox.insertBefore(saddle, jackBox.firstChild);
  }

  const vehImg = document.getElementById('stage-veh-img');
  const vehFb = document.getElementById('stage-veh-fallback');
  const vehicleId = job.veh.id;
  stage.dataset.vehicleArt = vehicleId;
  // Resolve current art by ID so older queued and active jobs get the same sprite.
  const chassisSprite = VEHICLES.find(veh => veh.id === vehicleId)?.img ?? job.veh.img;
  syncSpriteSrc(vehImg, vehFb, chassisSprite, renderVehicleSVG(job.veh));

  const tireImg = document.getElementById('stage-tire-img');
  const tireFb = document.getElementById('stage-tire-fallback');
  syncSpriteSrc(tireImg, tireFb, getTireSpritePath(job), renderTireSVG(job, 132));

  const effectiveLift = job.jackLowered ? 0 : job.liftPct;
  const liftPx = Math.round((effectiveLift / 100) * 26);
  const wheelLiftPx = Math.round((effectiveLift / 100) * 16);
  document.getElementById('stage-chock').classList.toggle('set', job.chocked && !job.jackLowered);
  document.getElementById('jack-arm').style.height = `${12 + Math.round((effectiveLift / 100) * 44)}px`;
  document.getElementById('stage-chassis').style.transform = `translateX(-50%) translateY(-${liftPx}px)`;
  document.getElementById('stage-wheel-wrap').style.transform = `translateX(-50%) translateY(-${wheelLiftPx}px)`;
  document.getElementById('scan-beam').classList.toggle('hidden', !(job.step === 3 && !job.scanned));

  for (let i = 1; i <= 5; i++) {
    const el = document.getElementById(`sp-${i}`);
    el.className = 'sp' + (job.step === i ? ' active' : job.step > i ? ' done' : '');
  }

  const canSpin = job.step === 2 || (job.step === 5 && job.torqueIdx < 5);
  const lugRing = document.getElementById('lug-ring');
  lugRing.innerHTML = LUG_COORDS.map((l) => {
    const isRemoved = job.lugsRemoved.includes(l.id) && job.step < 5;
    const isTorqued = job.step === 5 && STAR_ORDER.slice(0, job.torqueIdx).includes(l.id);
    const isSpinning = canSpin && job.lastSpunLug === l.id;
    const remHealth = job.lugHealth[l.id] || 1;
    const isSeized = job.step === 2 && !isRemoved && remHealth > 1;
    const isSecLock = job.hasWheelLock && job.lockLugId === l.id;
    const pulseLug = job.isTutorial && (
      (job.step === 2 && !isRemoved) ||
      (job.step === 5 && job.torqueIdx < 5 && STAR_ORDER[job.torqueIdx] === l.id)
    );
    const lockClass = isSecLock ? (job.lockKeyApplied ? 'lock-unlocked' : 'security-lock') : '';
    const iconTxt = isSecLock && !job.lockKeyApplied ? '🔑' : isSeized ? '🔩' : l.id;
    return `<button type="button" class="lug-btn ${isRemoved ? 'removed' : ''} ${isTorqued ? 'torqued' : ''} ${isSpinning ? 'spinning' : ''} ${isSeized ? 'rusted' : ''} ${lockClass} ${pulseLug ? 'tut-pulse' : ''}"
      style="left:${l.x}%;top:${l.y}%;"
      aria-label="${isSecLock && !job.lockKeyApplied ? 'Wheel lock key lug ' : 'Wheel lug '}${l.id}${isRemoved ? ', removed' : isTorqued ? ', torqued' : ''}"
      onclick="tapLug(${l.id})">${iconTxt}</button>`;
  }).join('');

  const svg = document.getElementById('star-lines-svg');
  if (job.step === 5 && job.torqueIdx > 1) {
    const pts = STAR_ORDER.slice(0, job.torqueIdx).map((id) => {
      const c = LUG_COORDS.find((x) => x.id === id);
      return `${(c.x / 100) * 120},${(c.y / 100) * 120}`;
    }).join(' ');
    svg.innerHTML = `<polyline points="${pts}" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" />`;
  } else {
    svg.innerHTML = '';
  }

  const ctrl = document.getElementById('bay-controls');
  if (job.step === 1) {
    const weightNote = job.veh.heavy ? ' · Heavy Commercial Axle' : '';
    const nightWarn = w.id === 'night' && !job.floodlightsOn
      ? `<p style="font-size:11px;color:#a5b4fc;font-weight:700;">🌙 Night Shift: Toggle LED Floodlights ON at top of stage before unbolting!</p>`
      : '';
    ctrl.innerHTML = `
      <strong>Step 1: Perimeter & Hydraulic Lift (${job.liftPct}%)${weightNote}</strong>
      ${nightWarn}
      <div class="ctrl-grid-3">
        <button type="button" class="secondary-btn ${job.isTutorial && !job.conesSet ? 'tut-pulse' : ''}" onclick="setCones()" style="font-size:11px;padding:9px 4px;">
          ${job.conesSet ? '✓ CONES SET' : '1. SET CONES'}
        </button>
        <button type="button" class="secondary-btn ${job.isTutorial && job.conesSet && !job.chocked ? 'tut-pulse' : ''}" onclick="setChocks()" style="font-size:11px;padding:9px 4px;">
          ${job.chocked ? '✓ CHOCKED' : '2. CHOCKS'}
        </button>
        <button type="button" class="primary-btn ${job.isTutorial && job.conesSet && job.chocked ? 'tut-pulse' : ''}" onclick="pumpJack()" style="font-size:11px;padding:9px 4px;">
          3. PUMP JACK
        </button>
      </div>`;
  } else if (job.step === 2) {
    const breakPower = 1 + Math.floor((state.tools.impact.level - 1) / 4);
    const lockUi = job.hasWheelLock && !job.lockKeyApplied
      ? `<button type="button" class="primary-btn tut-pulse" onclick="applyWheelLockKey()" style="margin-top:4px;">🔑 SEAT WHEEL LOCK KEY ON LUG #${job.lockLugId}</button>`
      : job.hasWheelLock
        ? `<div style="font-size:11px;color:var(--blue);font-weight:800;">✓ Security Lock Key Adapter Seated on Lug #${job.lockLugId}</div>`
        : '';
    ctrl.innerHTML = `
      <strong>Step 2: Unbolt All 5 Lugs (${job.lugsRemoved.length}/5) · Impact Power: ${breakPower}x</strong>
      <p style="font-size:12px;color:var(--muted);">
        ${job.isRusted ? '🔩 Seized rusted lugs detected! Hammer each rusted lug with your Impact Wrench to break corrosion.' : 'Tap each lug nut directly on the wheel hub to spin it off.'}
      </p>
      ${lockUi}`;
  } else if (job.step === 3) {
    if (!job.scanned) {
      ctrl.innerHTML = `
        <strong>Step 3: Diagnostic Tire Inspection</strong>
        <p style="font-size:12px;color:var(--muted);">Run diagnostic laser scan to verify puncture vs. structural casing failure.</p>
        <button type="button" class="primary-btn ${job.isTutorial ? 'tut-pulse' : ''}" onclick="runScan()">SCAN TIRE TREAD & SIDEWALL</button>`;
    } else {
      const tireSprite = getTireSpritePath(job);
      const swapLabel = job.veh.heavy
        ? `SWAP HD TIRE (${state.hdTires})`
        : `SWAP STD TIRE (${state.stdTires})`;
      ctrl.innerHTML = `
        <div class="diag-scan-card">
          <div class="diag-tire-preview">
            <img src="${tireSprite}" alt="" style="display:none;" onload="this.style.display='block';if(this.nextElementSibling)this.nextElementSibling.style.display='none';" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='block';" />
            <div>${renderTireSVG(job, 72)}</div>
          </div>
          <div>
            <span class="badge">${job.dmg.verdict}</span>
            <strong style="color:var(--text);font-size:13px;display:block;margin-top:4px;">${job.dmg.title}</strong>
            <p style="font-size:11px;color:var(--muted);margin-top:2px;">${job.dmg.desc}</p>
          </div>
        </div>
        <div class="ctrl-grid-2">
          <button type="button" class="secondary-btn ${job.isTutorial ? 'tut-pulse' : ''}" onclick="performRepair('plug')">PLUG PUNCTURE (${state.plugs})</button>
          <button type="button" class="primary-btn" onclick="performRepair('swap')">${swapLabel}</button>
        </div>
        <button type="button" class="ghost-btn" onclick="droneDrop()">🚁 Drone ${job.veh.heavy ? 'HD' : 'Std'} Tire Drop (${job.veh.heavy ? 5 : 3} ⚡)</button>`;
    }
  } else if (job.step === 4) {
    renderPsiStepControls(ctrl, job);
  } else if (job.step === 5) {
    if (job.torqueIdx < 5) {
      ctrl.innerHTML = `
        <strong>Step 5: Star-Pattern Torque (${job.torqueIdx}/5)</strong>
        <p style="font-size:12px;color:var(--muted);">Tap the lugs directly on the wheel in crisscross star order: <strong>1 → 3 → 5 → 2 → 4</strong>.</p>`;
    } else {
      ctrl.innerHTML = `
        <strong>Step 5 Complete: All 5 Lugs Torqued to Spec!</strong>
        <p style="font-size:12px;color:var(--green);">Lower the hydraulic floor jack and stow traffic cones to release the vehicle.</p>
        <button type="button" class="primary-btn tut-pulse" style="background:var(--green);" onclick="lowerJackAndFinish()">⬇️ LOWER JACK & STOW CONES</button>`;
    }
  }

  const stepNames = ['Safety setup', 'Remove wheel', 'Diagnose & repair', 'Calibrate PSI', 'Torque & release'];
  const currentStep = Math.max(1, Math.min(5, job.step || 1));
  const completedSteps = currentStep - 1;
  let progressEl = document.getElementById('repair-progress-panel');
  if (!progressEl) {
    progressEl = document.createElement('section');
    progressEl.id = 'repair-progress-panel';
    progressEl.className = 'repair-progress-panel';
    ctrl.after(progressEl);
  }
  const issueCount = (job.penaltyLog || []).length;
  progressEl.innerHTML = `
    <div class="repair-progress-head">
      <div><span class="badge">SERVICE CHECKLIST</span><strong>Stage ${currentStep} of 5</strong></div>
      <span class="repair-issue-count ${issueCount ? 'has-issues' : ''}">${issueCount ? issueCount + ' ISSUE' + (issueCount === 1 ? '' : 'S') : 'NO PENALTIES'}</span>
    </div>
    <div class="repair-progress-track">${stepNames.map((name, idx) => `<span class="${idx < completedSteps ? 'done' : idx === completedSteps ? 'active' : ''}"></span>`).join('')}</div>
    <div class="repair-progress-foot"><span>${stepNames[currentStep - 1]}</span><span>${completedSteps}/5 complete</span></div>
    ${issueCount ? `<div class="repair-issue-detail">${(job.penaltyLog || []).slice(-2).map(p => `<div><span>${p.reason}</span><strong>-${p.amount}</strong></div>`).join('')}</div>` : '<div class="repair-clean-note">Keep the workflow clean to protect your customer rating and clean-call streak.</div>'}
  `;
}

// --- PRESS & HOLD AIR INFLATION / BLEEDING ---
function renderPsiStepControls(ctrl, job) {
  const t = job.veh.targetPsi;
  const tol = 2 + Math.floor((state.tools.comp.level - 1) / 8);
  const inSpec = Math.abs(job.psi - t) <= tol;
  const fillPct = Math.min(100, Math.round((job.psi / (t + 20)) * 100));
  const bandLeft = Math.round(((t - tol) / (t + 20)) * 100);
  const bandWidth = Math.max(8, Math.round(((tol * 2) / (t + 20)) * 100));
  const psiStep = 4 + Math.floor((state.tools.comp.level - 1) / 3);

  ctrl.innerHTML = `
    <strong>Step 4: Hold to Calibrate Pressure (Target: ${t - tol}–${t + tol} PSI)</strong>
    <div class="psi-meter">
      <div id="psi-live-val" class="psi-val ${inSpec ? 'in-spec' : ''}">${job.psi} PSI ${inSpec ? '· IN SPEC' : ''}</div>
      <div class="psi-bar-track">
        <div class="psi-target-band" style="left:${bandLeft}%;width:${bandWidth}%;"></div>
        <div id="psi-live-fill" class="psi-fill" style="width:${fillPct}%;background:${inSpec ? 'var(--green)' : 'var(--blue)'};"></div>
      </div>
    </div>
    <div class="ctrl-grid-2">
      <button type="button" class="secondary-btn hold-btn"
        onpointerdown="startHoldPsi(-2)"
        onpointerup="stopHoldPsi()"
        onpointerleave="stopHoldPsi()"
        onpointercancel="stopHoldPsi()">
        🔽 HOLD BLEED (-2)
      </button>
      <button type="button" class="primary-btn hold-btn ${job.isTutorial && !inSpec ? 'tut-pulse' : ''}"
        onpointerdown="startHoldPsi(${psiStep})"
        onpointerup="stopHoldPsi()"
        onpointerleave="stopHoldPsi()"
        onpointercancel="stopHoldPsi()">
        🔼 HOLD INFLATE (+${psiStep})
      </button>
    </div>
    <button type="button" class="primary-btn ${job.isTutorial && inSpec ? 'tut-pulse' : ''}" onclick="stopHoldPsi(); lockPsi();">
      LOCK PRESSURE & CONTINUE
    </button>`;
}

function updateLivePsiMeter(job) {
  const t = job.veh.targetPsi;
  const tol = 2 + Math.floor((state.tools.comp.level - 1) / 8);
  const inSpec = Math.abs(job.psi - t) <= tol;
  const fillPct = Math.min(100, Math.round((job.psi / (t + 20)) * 100));
  const valEl = document.getElementById('psi-live-val');
  const fillEl = document.getElementById('psi-live-fill');
  if (valEl) {
    valEl.textContent = `${job.psi} PSI ${inSpec ? '· IN SPEC' : ''}`;
    valEl.className = `psi-val ${inSpec ? 'in-spec' : ''}`;
  }
  if (fillEl) {
    fillEl.style.width = `${fillPct}%`;
    fillEl.style.background = inSpec ? 'var(--green)' : 'var(--blue)';
  }
}

function startHoldPsi(deltaPerTick) {
  const job = state.activeJob;
  if (!job || job.step !== 4 || !Number.isFinite(deltaPerTick) || deltaPerTick === 0) {
    stopHoldPsi();
    return;
  }
  stopHoldPsi();
  applyPsiTick(deltaPerTick);
  if (!state.activeJob || state.activeJob !== job || job.step !== 4) return;
  holdPsiInterval = setInterval(() => {
    applyPsiTick(deltaPerTick);
  }, 115);
}

function stopHoldPsi() {
  if (holdPsiInterval) {
    clearInterval(holdPsiInterval);
    holdPsiInterval = null;
  }
}

// Stop continuous PSI input if the app loses focus or is backgrounded.
if (typeof window !== 'undefined' && !window.__delwinPsiFocusGuard) {
  window.__delwinPsiFocusGuard = true;
  window.addEventListener('blur', stopHoldPsi);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopHoldPsi();
  });
}

function applyPsiTick(delta) {
  const job = state.activeJob;
  if (!job || job.step !== 4) {
    stopHoldPsi();
    return;
  }
  const prevPsi = job.psi;
  const nextPsi = Math.max(0, Math.min(130, job.psi + delta));
  if (nextPsi === prevPsi) return;
  job.psi = nextPsi;
  saveState('repair-action');
  SoundFX.air();
  updateLivePsiMeter(job);

  if (job.psi > job.veh.targetPsi + 10) {
    stopHoldPsi();
    addBayPenalty(job, 15, 'Over-Inflation Hazard: Exceeded safe PSI threshold', 8);
    showAlert('OVER-INFLATION HAZARD (-$15 / -8 REP)', `Pressure spiked above ${job.veh.targetPsi + 10} PSI! Hold BLEED to drop pressure safely.`);
    renderBay();
  }
}

function setCones() {
  const job = state.activeJob;
  if (!job) return;
  if (job.step !== 1) { showBayActionHint('Deploying traffic cones', 1); return; }
  if (job.conesSet) { showAlert('CONES ALREADY DEPLOYED', 'Traffic protection is set. Place the wheel chocks next.'); return; }
  job.conesSet = true;
  job.lastSpunLug = null;
  saveState('repair-action');
  dismissAlert();
  SoundFX.chock();
  renderBay();
}

function setChocks() {
  const job = state.activeJob;
  if (!job) return;
  if (job.step !== 1) { showBayActionHint('Placing wheel chocks', 1); return; }
  if (job.chocked) { showAlert('WHEEL CHOCKS ALREADY SET', 'The vehicle is secured. Continue raising the jack to 100%.'); return; }
  if (!job.conesSet) {
    addBayPenalty(job, 10, 'DOT Safety Violation: Worked shoulder without traffic cones', 5);
    showAlert('DOT CONE ALERT (-$10 / -5 REP)', 'Deploy reflective highway traffic cones before chocking or lifting on the shoulder!');
    renderBay();
    return;
  }
  if (job.chocked) return;
  job.chocked = true;
  job.lastSpunLug = null;
  saveState('repair-action');
  dismissAlert();
  SoundFX.chock();
  renderBay();
}

function pumpJack() {
  const job = state.activeJob;
  if (!job) return;
  if (job.step !== 1) { showBayActionHint('Operating the hydraulic jack', 1); return; }
  if (job.liftPct >= 100) { showAlert('VEHICLE ALREADY LIFTED', 'The jack has reached full height. Continue with wheel removal.'); return; }
  if (!job.conesSet) {
    addBayPenalty(job, 10, 'DOT Safety Violation: Lifted without traffic cones', 5);
    showAlert('DOT CONE ALERT (-$10 / -5 REP)', 'Deploy highway traffic cones first to protect your roadside bay!');
    renderBay();
    return;
  }
  if (!job.chocked) {
    addBayPenalty(job, 15, 'OSHA Safety Violation: Lifted without wheel chocks', 8);
    showAlert('OSHA SAFETY VIOLATION (-$15 / -8 REP)', 'Set rubber wheel chocks before raising the hydraulic floor jack!');
    renderBay();
    return;
  }
  dismissAlert();
  SoundFX.jack();
  const rawLift = 26 + state.tools.jack.level * 4;
  const weightDivisor = job.veh.axleWeight || 1.0;
  const effectiveBoost = Math.max(12, Math.round(rawLift / weightDivisor));
  job.liftPct = Math.min(100, job.liftPct + effectiveBoost);
  if (job.liftPct >= 100) job.step = 2;
  saveState('repair-action');
  renderBay();
}

function triggerLugSpin(job, id) {
  job.lastSpunLug = id;
  if (spinClearTimeout) clearTimeout(spinClearTimeout);
  spinClearTimeout = setTimeout(() => {
    if (state.activeJob) state.activeJob.lastSpunLug = null;
  }, 460);
}

function tapLug(id) {
  const job = state.activeJob;
  if (!job || !Number.isInteger(id) || id < 1 || id > 5) return;
  if (job.step !== 1 && job.step !== 2 && job.step !== 5) {
    showBayActionHint('Working on wheel lugs', job.step < 2 ? 1 : job.step < 5 ? 2 : 5);
    return;
  }
  const w = job.weather || WEATHER_CONDITIONS[0];

  if (job.step === 1) {
    addBayPenalty(job, 10, 'Protocol Error: Impacted lugs before vehicle was lifted', 5);
    showAlert('LIFT VEHICLE FIRST (-$10 / -5 REP)', 'Deploy cones, set chocks, and pump the hydraulic jack to 100% before unbolting lugs.');
    renderBay();
    return;
  }

  if (w.id === 'night' && !job.floodlightsOn) {
    addBayPenalty(job, 8, 'Night Visibility Hazard: Worked wheel hub without LED floodlights', 4);
    showAlert('TURN ON LED FLOODLIGHTS (-$8 / -4 REP)', 'Tap 🔦 FLOODLIGHTS: OFF below the highway stage before working in the dark!');
    renderBay();
    return;
  }

  if (job.step === 2) {
    if (job.hasWheelLock && job.lockLugId === id && !job.lockKeyApplied) {
      addBayPenalty(job, 10, 'Security Wheel Lock Error: Impacted lock lug without key adapter', 5);
      showAlert('SECURITY WHEEL LOCK (-$10 / -5 REP)', `Lug #${id} has a security spline lock! Tap 🔑 SEAT WHEEL LOCK KEY below first.`);
      renderBay();
      return;
    }

    if (w.id === 'rain' && Math.random() < 0.22) {
      SoundFX.error();
      showAlert('🌧️ WET SOCKET SLIP', 'Rain-slicked lug nut slipped! Tap the lug firmly again to seat the socket.');
      return;
    }

    if (!job.lugsRemoved.includes(id)) {
      const breakPower = 1 + Math.floor((state.tools.impact.level - 1) / 4);
      job.lugHealth[id] = Math.max(0, (job.lugHealth[id] || 1) - breakPower);
      triggerLugSpin(job, id);
      SoundFX.impact();
      if (job.lugHealth[id] <= 0) {
        job.lugsRemoved.push(id);
        if (job.lugsRemoved.length >= 5) {
          job.lastSpunLug = null;
          job.step = 3;
        }
      }
      saveState('repair-action');
      renderBay();
    }
  } else if (job.step === 5 && job.torqueIdx < 5) {
    const expected = STAR_ORDER[job.torqueIdx];
    if (id !== expected) {
      addBayPenalty(job, 12, 'Torque Sequence Error: Out-of-order lug torquing', 6);
      showAlert('STAR-PATTERN SEQUENCE ERROR (-$12 / -6 REP)', 'Wrong lug! Follow crisscross star torque sequence (1 → 3 → 5 → 2 → 4).');
      renderBay();
      return;
    }
    dismissAlert();
    SoundFX.torqueClick();
    triggerLugSpin(job, id);
    job.torqueIdx++;
    saveState('repair-action');
    renderBay();
  }
}

function lowerJackAndFinish() {
  const job = state.activeJob;
  if (!job) return;
  if (job.step !== 5) { showBayActionHint('Lowering the jack', 5); return; }
  if (job.torqueIdx !== 5) { showAlert('TORQUE ALL FIVE LUGS FIRST', `You have torqued ${job.torqueIdx || 0} of 5 lugs. Finish the star pattern before lowering the jack.`); return; }
  if (!job.fixed) { showAlert('REPAIR NOT COMPLETE', 'Complete the tire repair before releasing the vehicle.'); return; }
  if (job.jackLowered) { showAlert('JACK ALREADY LOWERED', 'The vehicle is being released.'); return; }
  job.jackLowered = true;
  saveState('repair-action');
  SoundFX.jack();
  renderBay();
  setTimeout(() => {
    if (state.activeJob === job) completeJob();
  }, 350);
}

function runScan() {
  const job = state.activeJob;
  if (!job) return;
  if (job.step !== 3) { showBayActionHint('Running the tire diagnostic scan', 3); return; }
  if (job.scanned) { showAlert('SCAN ALREADY COMPLETE', 'Review the diagnosis and choose the required repair.'); return; }
  job.lastSpunLug = null;
  SoundFX.scan();
  job.scanned = true;
  saveState('repair-action');
  renderBay();
}

function performRepair(choice) {
  const job = state.activeJob;
  if (!job) return;
  if (job.step !== 3) { showBayActionHint('Repairing the tire', 3); return; }
  if (!job.scanned) { showAlert('SCAN THE TIRE FIRST', 'Run the diagnostic scan so you can choose the safe, correct repair.'); return; }
  if (job.fixed) { showAlert('REPAIR ALREADY COMPLETE', 'Continue to PSI calibration and lock the pressure.'); return; }
  if (choice !== 'plug' && choice !== 'swap') return;
  job.lastSpunLug = null;

  if (job.dmg.action === 'plug' && choice !== 'plug') {
    addBayPenalty(job, 20, 'Diagnostic Error: Swapped repairable center-nail tire', 10);
    showAlert(
      'UNNECESSARY TIRE SWAP (-$20 / -10 REP)',
      'Center-tread nail punctures are ALWAYS Plug Only. Do not waste a new tire!'
    );
    renderBay();
    return;
  }
  if (job.dmg.action === 'swap' && choice !== 'swap') {
    addBayPenalty(job, 30, 'Safety Violation: Attempted to plug unrepairable casing', 15);
    showAlert(
      'UNSAFE REPAIR REJECTED (-$30 / -15 REP)',
      `${job.dmg.title} cannot be plugged safely. You MUST perform a full Tire Swap!`
    );
    renderBay();
    return;
  }

  if (choice === 'plug') {
    if (!job.isTutorial && state.plugs <= 0) {
      showAlert('OUT OF PLUGS', 'Restock plug kits using the Dispatch stock controls, then return to this repair.');
      return;
    }
    if (!job.isTutorial) state.plugs--;
    SoundFX.impact();
  } else {
    if (job.veh.heavy) {
      if (!job.isTutorial && state.hdTires <= 0) {
        showAlert('OUT OF HEAVY-DUTY TIRES', 'Commercial trucks require a Heavy-Duty Tire. Use the Dispatch stock controls or the token-priced emergency drone drop below.');
        return;
      }
      if (!job.isTutorial) state.hdTires--;
    } else {
      if (!job.isTutorial && state.stdTires <= 0) {
        showAlert('OUT OF STANDARD TIRES', 'Restock a Standard Tire using the Dispatch stock controls, or use the token-priced emergency drone drop below.');
        return;
      }
      if (!job.isTutorial) state.stdTires--;
    }
    SoundFX.impact();
    const wrap = document.getElementById('stage-wheel-wrap');
    wrap.classList.add('swapping');
    setTimeout(() => wrap.classList.remove('swapping'), 320);
  }

  dismissAlert();
  job.fixed = true;
  job.step = 4;
  saveState('repair-action');
  updateHUD();
  renderBay();
}

function droneDrop() {
  const job = state.activeJob;
  if (!job || job.step !== 3 || !job.scanned || job.fixed) return;
  if (job.veh.heavy ? state.hdTires > 0 : state.stdTires > 0) {
    showAlert('EMERGENCY DROP NOT NEEDED', 'Use the tire already in your inventory before ordering an emergency drone drop.');
    return;
  }
  const cost = job.veh.heavy ? 5 : 3;
  if (state.tokens < cost) {
    showAlert('INSUFFICIENT TOKENS', `Drone ${job.veh.heavy ? 'Heavy-Duty' : 'Standard'} Tire Drop costs ${cost} ⚡.`);
    goPage('shop');
    return;
  }
  state.tokens -= cost;
  if (job.veh.heavy) state.hdTires += 1;
  else state.stdTires += 1;
  saveState('purchase');
  SoundFX.success();
  updateHUD();
  renderBay();
}

function lockPsi() {
  const job = state.activeJob;
  if (!job) return;
  if (job.step !== 4) { showBayActionHint('Locking tire pressure', 4); return; }
  if (!job.fixed) { showAlert('COMPLETE THE TIRE REPAIR FIRST', 'Finish the plug or tire swap before calibrating and locking PSI.'); return; }
  job.lastSpunLug = null;
  const t = job.veh.targetPsi;
  const tol = 2 + Math.floor((state.tools.comp.level - 1) / 8);
  if (Math.abs(job.psi - t) > tol) {
    addBayPenalty(job, 12, 'PSI Calibration Error: Locked pressure out of spec', 6);
    showAlert('PSI OUT OF SPEC (-$12 / -6 REP)', `Calibrate pressure between ${t - tol} and ${t + tol} PSI before torquing lugs.`);
    renderBay();
    return;
  }
  dismissAlert();
  SoundFX.torqueClick();
  job.step = 5;
  saveState('repair-action');
  renderBay();
}

function completeJob() {
  const job = state.activeJob;
  if (!job) return;
  // Keep the completion handler from bypassing the final safety/repair stages.
  if (!job.isTutorial && (job.step !== 5 || job.torqueIdx !== 5 || !job.fixed || !job.jackLowered)) return;
  stopHoldPsi();
  state.activeJob = null;
  SoundFX.success();

  if (job.isTutorial) {
    const firstTime = !state.tutorialDone;
    state.tutorialDone = true;
    if (firstTime) state.tokens += 12;
    saveState('job-complete');
    updateHUD();
    openModal(`
      <span class="badge">TRAINING COMPLETE</span>
      <h3>Certified DelWin Technician!</h3>
      <p style="font-size:13px;color:var(--muted);">
        You mastered traffic cones, wheel chocks, lug removal, center-nail plug diagnostics, hold-to-inflate PSI calibration, star-pattern torquing, and jack stowage.
      </p>
      <div style="background:#090c12;padding:12px;border-radius:10px;text-align:center;color:var(--amber);font-weight:900;">
        ${firstTime ? '+12 DISPATCH TOKENS (⚡) CREDITED!' : 'TRAINING PRACTICE COMPLETE'}
      </div>
      <button type="button" class="primary-btn" onclick="closeModal(); goPage('dispatch');">ENTER LIVE DISPATCH</button>
    `);
    return;
  }

  // A Surge is assigned when the player accepts a call, not retroactively mid-repair.
  const mult = Number.isFinite(job.surgeMultiplier) ? job.surgeMultiplier : 1;
  const gross = job.pay * mult;
  const isFast = job.timeLeft >= Math.round(job.timeLimit * 0.45);
  const speedBonus = isFast ? Math.round(job.pay * 0.08) : 0;
  const overheadFee = getFleetOverheadFee(job);
  const totalDeductions = job.penalties + overheadFee;
  const net = Math.max(0, gross + speedBonus - totalDeductions);
  const z = getZone();
  const fallbackBaseRep = Math.round(((job.dmg && job.dmg.action === 'swap' ? 32 : 24) + (job.veh && job.veh.heavy ? 12 : 0)) * z.mult);
  const rawJobRep = job.baseRep || fallbackBaseRep;
  const fastRepBonus = isFast ? Math.max(6, Math.round(rawJobRep * 0.25)) : 0;
  const baseRep = rawJobRep + fastRepBonus;
  const repDeductions = job.repPenalties || 0;
  const netRep = baseRep - repDeductions;
  state.rep = Math.max(0, state.rep + netRep);

  const isCleanJob = job.penalties === 0;
  state.cash += net;
  state.jobsCompleted = (state.jobsCompleted || 0) + 1;
  const careerGearAwards = {10:1,30:2,60:2,100:3,175:3,275:4};
  const claimed = state.claimedCareerGearMilestones;
  let earnedCareerGear = 0;
  Object.entries(careerGearAwards).forEach(([count, reward]) => {
    const milestone = Number(count);
    if (state.jobsCompleted >= milestone && !claimed.includes(milestone)) { earnedCareerGear += reward; claimed.push(milestone); }
  });
  if (earnedCareerGear > 0) state.parts += earnedCareerGear;
  const currentRigCondition = Number.isFinite(state.rigCondition) ? state.rigCondition : 100;
  state.rigCondition = Math.max(0, currentRigCondition - (job.veh && job.veh.heavy ? 2.5 : 1.5));
  if (isCleanJob) state.streak = (state.streak || 0) + 1;
  else state.streak = 0;

  // One Gold Gear for a full 20-call clean streak; ordinary 3/6/9/12-call streaks grant no Gears.
  const earnedStreakGear = isCleanJob ? getStreakGearReward(state.streak) : 0;
  if (earnedStreakGear > 0) {
    state.parts += earnedStreakGear;
    if (state.streak >= MAX_STREAK_ROLLOVER) {
      state.streak = 0;
    }
  }

  if (state.contract && state.contract.progress < state.contract.target) {
    const ct = state.contract.type;
    // A zero-penalty streak must be consecutive; any penalized call breaks it.
    if (ct === 'clean_streak') {
      state.contract.progress = isCleanJob ? state.contract.progress + 1 : 0;
    }
    if (ct === 'plugs' && job.dmg.action === 'plug') state.contract.progress += 1;
    if (ct === 'swaps' && job.dmg.action === 'swap') state.contract.progress += 1;
    if (ct === 'fast' && isFast) state.contract.progress += 1;
    if (ct === 'heavy' && job.veh.heavy && job.dmg.action === 'swap' && job.fixed) state.contract.progress += 1;
  }

  // Ratings should reflect mistake severity without letting one small fee crater the whole career tier.
  // $10 in penalties = 4.90; $30 = 4.70; severe cumulative penalties bottom out at 3.50.
  const jobRating = isCleanJob ? 5.0 : Math.max(3.5, 5.0 - Math.min(1.5, job.penalties * 0.01));
  state.ratings.push(jobRating);
  if (state.ratings.length > 15) state.ratings.shift();
  if (state.jobs.length < 2) refreshJobs();
  saveState('job-complete');
  updateHUD();

  const logHtml = (job.penaltyLog || []).map((p) =>
    `<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--red);"><span>• ${p.reason}</span><span>-$${p.amount} / -${p.repLoss} REP</span></div>`
  ).join('');

  openModal(`
    <span class="badge">DIGITAL CUSTOMER INVOICE · ${jobRating.toFixed(1)} ★</span>
    <h3>${job.title}</h3>
    <div style="background:#090c12;padding:12px;border-radius:10px;font-size:13px;display:flex;flex-direction:column;gap:6px;">
      <div style="display:flex;justify-content:space-between;"><span>Base + Weather Payout:</span><strong style="color:var(--green);">+$${gross}</strong></div>
      <div style="display:flex;justify-content:space-between;"><span>Fast-Response Bonus:</span><strong style="color:var(--blue);">+${speedBonus}</strong></div>
      <div style="display:flex;justify-content:space-between;"><span>Fleet Fuel & Dispatch Overhead:</span><strong style="color:var(--muted);">-$${overheadFee}</strong></div>
      ${job.penalties > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Bay & SLA Penalties:</span><strong style="color:var(--red);">-$${job.penalties}</strong></div>` : ''}
      ${logHtml}
      <div style="display:flex;justify-content:space-between;border-top:1px solid var(--border);padding-top:6px;"><span>Net Collected:</span><strong style="color:var(--green);">$${net}</strong></div>
      <div style="display:flex;justify-content:space-between;"><span>Corridor REP (${baseRep} - ${repDeductions} pen):</span><strong style="color:${netRep >= 0 ? 'var(--amber)' : 'var(--red)'};">${netRep >= 0 ? '+' : ''}${netRep} REP</strong></div>
      ${earnedStreakGear > 0 ? `<div style="color:var(--amber);font-weight:800;">+${earnedStreakGear} Gold Gear${earnedStreakGear > 1 ? 's' : ''} (⚙️) · Clean Streak Milestone!</div>` : ''}
      ${earnedCareerGear > 0 ? `<div style="color:var(--green);font-weight:800;">+${earnedCareerGear} Gold Gear${earnedCareerGear > 1 ? 's' : ''} (⚙️) · Career Call Milestone!</div>` : ''}
    </div>
    <button type="button" class="primary-btn" onclick="closeModal(); goPage('dispatch');">RETURN TO DISPATCH</button>
  `);
}

function buyStock(type) {
  const rig = getActiveRigObj();
  const sp = getStockPricing();
  if (type === 'plug') {
    if (state.plugs >= rig.capPlugs) {
      showAlert('CARGO CAPACITY FULL', `${rig.name} holds max ${rig.capPlugs} Plug Kits. Upgrade your Rig Tier in the Garage for more cargo space!`);
      return;
    }
    const restockQty = Math.min(sp.plugPackQty, rig.capPlugs - state.plugs);
    const restockCost = Math.ceil(sp.plugPackCost * restockQty / sp.plugPackQty);
    if (state.cash >= restockCost) {
      state.cash -= restockCost;
      state.plugs += restockQty;
      SoundFX.torqueClick();
    } else {
      showAlert('INSUFFICIENT CASH', `Need ${restockCost} to restock +${restockQty} Plug Kits.`);
      return;
    }
  } else if (type === 'std') {
    if (state.stdTires >= rig.capStd) {
      showAlert('CARGO CAPACITY FULL', `${rig.name} holds max ${rig.capStd} Standard Tires. Upgrade your Rig Tier in the Garage for more cargo space!`);
      return;
    }
    if (state.cash >= sp.stdCost) {
      state.cash -= sp.stdCost;
      state.stdTires += 1;
      SoundFX.torqueClick();
    } else {
      showAlert('INSUFFICIENT CASH', `Need $${sp.stdCost} to restock +1 Standard Tire.`);
      return;
    }
  } else if (type === 'hd') {
    if (state.hdTires >= rig.capHd) {
      showAlert('CARGO CAPACITY FULL', `${rig.name} holds max ${rig.capHd} Heavy-Duty Tires. Upgrade your Rig Tier in the Garage for more cargo space!`);
      return;
    }
    if (state.cash >= sp.hdCost) {
      state.cash -= sp.hdCost;
      state.hdTires += 1;
      SoundFX.torqueClick();
    } else {
      showAlert('INSUFFICIENT CASH', `Need $${sp.hdCost} to restock +1 Heavy-Duty Tire.`);
      return;
    }
  }
  saveState('purchase');
  updateHUD();
  renderJobs();
}

// --- GARAGE (Hub-Aligned Tool Tiers) ---
function stepRigPreview(delta) {
  const current = previewRigTier || getRigTier();
  previewRigTier = Math.max(1, Math.min(6, current + delta));
  SoundFX.torqueClick();
  renderGarage();
}

function stepToolPreview(key, delta) {
  const tool = state.tools[key];
  const ownedTier = Math.min(6, Math.floor((tool.level - 1) / 4) + 1);
  const current = previewToolTiers[key] || ownedTier;
  previewToolTiers[key] = Math.max(1, Math.min(6, current + delta));
  SoundFX.torqueClick();
  renderGarage();
}

function purchaseRigTier(tierNum) {
  const rig = RIG_TIERS[tierNum - 1];
  if (!rig) return;
  if (state.unlockedRigTier >= tierNum) return;
  if (state.unlockedRigTier !== tierNum - 1) {
    showAlert('SEQUENTIAL RIG UNLOCK', `Unlock Tier ${tierNum - 1} first before commissioning Tier ${tierNum}.`);
    return;
  }
  if (getMinToolLevel() < rig.reqLvl) {
    showAlert('TOOL MILESTONE REQUIRED', `Upgrade all 4 tools to Level ${rig.reqLvl}+ before unlocking ${rig.name}.`);
    return;
  }
  if (state.cash < rig.cashCost || state.parts < rig.partCost) {
    showAlert(
      'INSUFFICIENT RIG COMMISSION RESOURCES',
      `${rig.name} requires ${rig.cashCost.toLocaleString()} Fleet Cash and ${rig.partCost} ⚙️ Gold Gears.`
    );
    return;
  }
  state.cash -= rig.cashCost;
  state.parts -= rig.partCost;
  state.unlockedRigTier = tierNum;
  SoundFX.success();
  saveState('upgrade');
  updateHUD();
  renderGarage();
  openModal(`
    <span class="badge">NEW SERVICE RIG COMMISSIONED</span>
    <h3>${rig.name}</h3>
    <p style="font-size:13px;color:var(--muted);">${rig.perk} Cargo Cap: ${rig.capStd} Std / ${rig.capHd} HD / ${rig.capPlugs} Plugs.</p>
    <button type="button" class="primary-btn" onclick="closeModal()">ROLL OUT NEW RIG</button>
  `);
}

function serviceActiveRig() {
  const savedCondition = Number.isFinite(state.rigCondition) ? state.rigCondition : 100;
  const condition = Math.max(0, Math.min(100, savedCondition));
  if (condition >= 100) {
    showAlert('FLEET READY', 'Your active rig is already at full condition.');
    return;
  }
  // Maintenance pricing is intentionally affordable; wear has a modest, visible overhead effect.
  const cost = getRigServiceCost(condition);
  if (state.cash < cost) {
    showAlert('SERVICE FUNDING REQUIRED', `This maintenance visit costs ${cost.toLocaleString()}. Complete more calls to build your service reserve.`);
    return;
  }
  state.cash -= cost;
  state.rigCondition = 100;
  saveState();
  updateHUD();
  renderGarage();
  SoundFX.success();
  showAlert('RIG SERVICE COMPLETE', `Your active rig has been restored to 100% condition for ${cost.toLocaleString()}. New dispatches will use the lower operating overhead.`);
}

function renderGarage() {
  const activeRigTier = getRigTier();
  if (!previewRigTier) previewRigTier = activeRigTier;
  const rig = RIG_TIERS[previewRigTier - 1];
  const isUnlocked = previewRigTier <= (state.unlockedRigTier || 1);
  const isNextRig = previewRigTier === (state.unlockedRigTier || 1) + 1;
  const meetsTools = getMinToolLevel() >= rig.reqLvl;
  const currentHub = getCurrentHubTier();
  const activeRig = RIG_TIERS[activeRigTier - 1];
  const payoutDelta = rig.mult - activeRig.mult;
  const cargoDelta = (rig.capStd + rig.capHd + rig.capPlugs) - (activeRig.capStd + activeRig.capHd + activeRig.capPlugs);
  const rigStatusLine = isUnlocked
    ? 'This rig is already in your commissioned fleet.'
    : !isNextRig
      ? `Unlock Tier ${state.unlockedRigTier + 1} first to continue your fleet progression.`
      : !meetsTools
        ? `Upgrade all four tools to Level ${rig.reqLvl}+ to unlock this commission.`
        : 'Next rig in sequence · requirements satisfied; ready for commission.';

  const garagePage = document.getElementById('page-garage');
  let heroCard = garagePage.querySelector('.rig-hero');
  if (!heroCard) {
    heroCard = document.createElement('div');
    heroCard.className = 'item-card rig-hero';
    heroCard.style.marginBottom = '10px';
    garagePage.prepend(heroCard);
  }

  heroCard.innerHTML = `
    <div class="rig-hero-top" style="display:flex;justify-content:space-between;align-items:center;">
      <div>
        <span class="badge">${isUnlocked ? 'COMMISSIONED FLEET RIG' : !isNextRig ? `SEQUENCE LOCKED · TIER ${state.unlockedRigTier + 1} FIRST` : meetsTools ? 'READY TO COMMISSION' : `REQUIRES ${rig.req.toUpperCase()}`}</span>
        <h3 style="font-size:15px;margin-top:4px;">${rig.name}</h3>
      </div>
      <div class="carousel-nav">
        <button type="button" class="arrow-btn" ${previewRigTier <= 1 ? 'disabled' : ''} onclick="stepRigPreview(-1)">◀</button>
        <span class="tier-pill">T${previewRigTier}/6</span>
        <button type="button" class="arrow-btn" ${previewRigTier >= 6 ? 'disabled' : ''} onclick="stepRigPreview(1)">▶</button>
      </div>
    </div>
    <div class="rig-visual-box">
      <img src="${rig.img}" alt="${rig.name}" hidden
        onload="this.hidden=false;this.nextElementSibling.hidden=true"
        onerror="this.hidden=true;this.nextElementSibling.hidden=false" />
      <div aria-hidden="true">${renderRigSVG(rig)}</div>
    </div>
    <p id="rig-perk" style="font-size:12px;color:var(--muted);">${rig.perk} (${rig.req})</p>
    <div class="rig-upgrade-intel">
      <div class="rig-upgrade-stat"><span>PAYOUT MULTIPLIER</span><strong>${rig.mult.toFixed(2)}x</strong><small>${payoutDelta > 0 ? '+' : ''}${payoutDelta.toFixed(2)}x vs active rig</small></div>
      <div class="rig-upgrade-stat"><span>CARGO CAPACITY</span><strong>${rig.capStd + rig.capHd + rig.capPlugs}</strong><small>${cargoDelta > 0 ? '+' : ''}${cargoDelta} total slots vs active</small></div>
    </div>
    <div class="rig-upgrade-status">${rigStatusLine}</div>
    <div class="fleet-condition-panel">
      <div class="fleet-condition-head"><span>ACTIVE RIG CONDITION</span><strong>${Math.round(state.rigCondition)}%</strong></div>
      <div class="fleet-condition-track"><span style="width:${Math.max(0,Math.min(100,state.rigCondition))}%;background:${state.rigCondition < 30 ? '#fb7185' : state.rigCondition < 60 ? '#fbbf24' : '#34d399'}"></span></div>
      <small>${getRigConditionSurcharge() === 0 ? 'Fleet-ready · no condition surcharge' : `Wear surcharge: +${Math.round(getRigConditionSurcharge()*100)}% operating overhead per new call`}</small>
      <small>Condition drops 1.5% per standard call and 2.5% per heavy call. Service restores 100%.</small>
      <button type="button" class="secondary-btn" onclick="serviceActiveRig()" ${state.rigCondition >= 100 ? 'disabled' : ''}>SERVICE ACTIVE RIG · ${getRigServiceCost()}</button>
    </div>
    <div style="font-size:11px;color:var(--amber);font-weight:800;">
      Hub ${currentHub.hubNum} (${currentHub.name}) → Tool Tier ${currentHub.toolTier} (${currentHub.levels}) · Cargo: ${rig.capStd} Std / ${rig.capHd} HD / ${rig.capPlugs} Plugs
    </div>
    <button type="button" id="rig-commission-btn" class="primary-btn" style="margin-top:6px;"
      ${isUnlocked || !meetsTools || previewRigTier !== (state.unlockedRigTier + 1) ? 'disabled' : ''}
      onclick="purchaseRigTier(${previewRigTier})">
      ${isUnlocked
        ? `✓ ACTIVE FLEET RIG (${rig.mult.toFixed(2)}x PAYOUTS)`
        : !isNextRig
          ? `LOCKED · COMMISSION TIER ${state.unlockedRigTier + 1} FIRST`
          : !meetsTools
            ? `LOCKED · ALL TOOLS LVL ${rig.reqLvl}+ (${rig.cashCost.toLocaleString()} + ${rig.partCost}⚙️)`
            : `COMMISSION RIG: ${rig.cashCost.toLocaleString()} + ${rig.partCost} ⚙️`}
    </button>
  `;

  const list = document.getElementById('tool-list');
  list.innerHTML = Object.entries(state.tools).map(([key, tool]) => {
    const ownedTier = Math.min(6, Math.floor((tool.level - 1) / 4) + 1);
    const viewTier = previewToolTiers[key] || ownedTier;
    const viewTierLabel = TIER_NAMES[viewTier - 1];
    const hubForTier = HUB_TIERS[viewTier - 1] || HUB_TIERS[0];
    const isMax = tool.level >= 24;
    const spec = getToolUpgradeSpec(key);
    const needsPart = !isMax && spec.gears > 0;
    const cost = spec.cost;
    const imgPath = `assets/${tool.prefix}-t${viewTier}.png`;
    const isPreviewingFuture = viewTier > ownedTier;
    const effectDesc = getToolEffectSummary(key, tool.level);

    return `
      <div class="item-card">
        <div class="tool-row" style="display:flex;align-items:center;gap:10px;">
          <div class="tool-thumb-hybrid">
            ${renderToolSVG(key, viewTier)}
            <img src="${imgPath}" alt="" style="display:none;" onload="this.style.display='block';" onerror="this.style.display='none';" />
          </div>
          <div style="flex:1;min-width:0;">
            <span class="badge">
              ${isPreviewingFuture ? `PREVIEW T${viewTier}: ${viewTierLabel.toUpperCase()} · HUB ${hubForTier.hubNum}` : `LVL ${tool.level}/24 · T${ownedTier} (${TIER_NAMES[ownedTier - 1].toUpperCase()}) · HUB ${ownedTier}`}
            </span>
            <h3 style="font-size:14px;margin-top:4px;">${tool.name}</h3>
            <div style="font-size:11px;color:var(--amber);margin-top:2px;">${effectDesc}</div>
          </div>
          <div class="carousel-nav">
            <button type="button" class="arrow-btn" ${viewTier <= 1 ? 'disabled' : ''} onclick="stepToolPreview('${key}', -1)">◀</button>
            <button type="button" class="arrow-btn" ${viewTier >= 6 ? 'disabled' : ''} onclick="stepToolPreview('${key}', 1)">▶</button>
          </div>
        </div>
        <button type="button" class="primary-btn" ${isMax ? 'disabled' : ''} onclick="upgradeTool('${key}')" style="margin-top:8px;">
          ${isMax ? 'MAXED OUT (LVL 24)' : `UPGRADE TO LVL ${tool.level + 1} ($${cost.toLocaleString()}${needsPart ? ` + ${spec.gears} ⚙️` : ''})`}
        </button>
      </div>`;
  }).join('');
}

function upgradeTool(key) {
  const tool = state.tools[key];
  if (!tool || tool.level >= 24) return;
  const spec = getToolUpgradeSpec(key);
  const cost = spec.cost;
  const reqGears = spec.gears;
  if (state.cash < cost) {
    showAlert('INSUFFICIENT CASH', `Need $${cost.toLocaleString()} to upgrade ${tool.name}.`);
    return;
  }
  if (reqGears > 0 && state.parts < reqGears) {
    showAlert('GOLD GEARS REQUIRED', `Tool breakthrough upgrades (Lvl ${tool.level}→${tool.level + 1}) require ${reqGears} ⚙️ Gold Gear${reqGears > 1 ? 's' : ''}. Earn Gears through clean-call streaks, career milestones, and contracts.`);
    return;
  }
  state.cash -= cost;
  if (reqGears > 0) state.parts -= reqGears;
  tool.level += 1;
  const newOwnedTier = Math.min(6, Math.floor((tool.level - 1) / 4) + 1);
  previewToolTiers[key] = newOwnedTier;
  SoundFX.success();
  saveState('upgrade');
  updateHUD();
  renderGarage();
}

// --- LEADERBOARD ---
function renderLeague() {
  document.getElementById('league-rep').textContent = state.rep.toLocaleString();

  const divisionIndex = Math.min(5, Math.floor(state.rep / 3000));
  const divisionNames = [
    'BRONZE ROADSIDE DIVISION',
    'SILVER METRO DIVISION',
    'GOLD FREIGHT DIVISION',
    'PLATINUM PORT DIVISION',
    'DIAMOND EXPRESS DIVISION',
    'APEX SYNDICATE DIVISION'
  ];

  const anchor = Math.max(0, divisionIndex * 3000);
  const rivals = [
    { name: 'Southside_Rescue', avatar: '🔧', rep: anchor + 180 },
    { name: 'PeachState_Duals', avatar: '🛞', rep: anchor + 540 },
    { name: 'I285_RoadKing', avatar: '🚛', rep: anchor + 1150 },
    { name: 'NightShift_Mike', avatar: '⚡', rep: anchor + 1950 },
    { name: 'ApexTow_ATL', avatar: '👑', rep: anchor + 2850 },
    {
      name: `${state.bizName} (YOU)`,
      avatar: state.avatarEmoji,
      avatarImg: state.avatarImg,
      rep: state.rep,
      isYou: true
    }
  ].sort((a, b) => b.rep - a.rep);

  const myRank = rivals.findIndex((r) => r.isYou) + 1;
  document.getElementById('league-rank').textContent = `#${myRank}`;

  const headerBanner = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
      <span class="badge">${divisionNames[divisionIndex]}</span>
      <button type="button" class="ghost-btn" style="padding:4px 8px;font-size:11px;" onclick="openProfileEditor()">Edit Name/Logo</button>
    </div>`;

  document.getElementById('leaderboard-list').innerHTML = headerBanner + rivals.map((r, idx) => {
    const iconHtml = r.avatarImg
      ? `<img src="${r.avatarImg}" alt="" style="width:22px;height:22px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:6px;" />`
      : `<span style="margin-right:6px;">${r.avatar}</span>`;
    return `
      <div class="item-card" style="${r.isYou ? 'border-color:var(--amber);background:#172033;' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>#${idx + 1} ${iconHtml}${r.name}</strong>
          <span style="color:var(--amber);font-weight:800;">${r.rep.toLocaleString()} REP</span>
        </div>
      </div>`;
  }).join('');
}

// --- 24 ZONES / 6 HUBS (Each Hub = Tool Tier) ---
function renderZones() {
  const root = document.getElementById('zone-list');
  if (!root) return;
  let html = '';
  for (let hubIndex = 0; hubIndex < 6; hubIndex++) {
    const hubZones = ZONES.slice(hubIndex * 4, hubIndex * 4 + 4);
    if (!hubZones.length) continue;
    const openCount = hubZones.filter(z => state.rep >= z.unlockRep).length;
    const activeZone = hubZones.find(z => z.id === state.zoneId);
    const nextZone = hubZones.find(z => state.rep < z.unlockRep);
    const first = hubZones[0];
    const last = hubZones[hubZones.length - 1];
    const hubMeta = HUB_TIERS[hubIndex] || HUB_TIERS[0];
    const progressStart = first.unlockRep;
    const progressEnd = nextZone ? nextZone.unlockRep : last.unlockRep;
    const progressPct = nextZone
      ? Math.max(0, Math.min(100, ((state.rep - progressStart) / Math.max(1, progressEnd - progressStart)) * 100))
      : 100;
    html += `
      <section class="territory-hub-panel ${activeZone ? 'is-active' : ''}">
        <div class="territory-hub-head">
          <div><span class="badge">REGION ${hubIndex + 1} · TOOL TIER ${hubMeta.toolTier}</span><h3>${first.hub}</h3></div>
          <strong>${openCount}/4 OPEN</strong>
        </div>
        <div class="territory-hub-progress"><span style="width:${progressPct.toFixed(1)}%"></span></div>
        <div class="territory-hub-meta"><span>${activeZone ? 'ACTIVE: ' + activeZone.name : nextZone ? 'NEXT: ' + nextZone.name : 'ALL TERRITORIES OPEN'}</span><strong>${nextZone ? (nextZone.unlockRep - state.rep).toLocaleString() + ' REP TO GO' : 'REGION MASTERED'}</strong></div>
      </section>`;
    hubZones.forEach((z, localIdx) => {
      const idx = hubIndex * 4 + localIdx;
      const unlocked = state.rep >= z.unlockRep;
      const active = state.zoneId === z.id;
      const distanceToUnlock = Math.max(0, z.unlockRep - state.rep);
      html += `
        <div class="item-card territory-zone-card ${active ? 'active-territory' : ''}" style="${!unlocked ? 'opacity:0.82;' : ''}">
          <div class="territory-zone-top">
            <div><span class="badge">ZONE ${idx + 1}/24 · ${z.mult.toFixed(2)}x PAYOUT</span><h3>${z.name}</h3></div>
            <strong class="territory-zone-status ${unlocked ? 'open' : ''}">${active ? 'DEPLOYED' : unlocked ? 'AVAILABLE' : 'LOCKED'}</strong>
          </div>
          <p>${z.desc}</p>
          <div class="territory-zone-details"><span>Rust exposure: ${Math.round(z.rustChance * 100)}%</span><span>${unlocked ? 'No REP gate' : distanceToUnlock.toLocaleString() + ' REP remaining'}</span></div>
          <button type="button" class="primary-btn" ${!unlocked || active ? 'disabled' : ''} onclick="selectZone('${z.id}')">
            ${active ? 'CURRENT OPERATING TERRITORY' : unlocked ? 'DEPLOY TO TERRITORY' : 'UNLOCK AT ' + z.unlockRep.toLocaleString() + ' REP'}
          </button>
        </div>`;
    });
  }
  root.innerHTML = html;
}

function selectZone(id) {
  if (state.activeJob) {
    showAlert('ACTIVE CALL IN PROGRESS', 'Complete or leave the current roadside call before changing operating territories.');
    goPage('bay');
    return;
  }
  const targetZone = ZONES.find((zone) => zone.id === id);
  if (!targetZone || state.rep < targetZone.unlockRep) return;
  state.zoneId = id;
  SoundFX.torqueClick();
  saveState();
  updateHUD();
  refreshJobs();
  goPage('dispatch');
}

// --- SHOP, COOLDOWN AD DROPS & TOKEN-TO-GEAR EXCHANGE ---
function renderShop() {
  const root = document.getElementById('shop-dynamic-root');
  if (!root) return;

  const surgeRemMs = syncSurgeRecharge();
  const surgeCdTxt = state.surgeCharges < MAX_SURGE_CHARGES
    ? `Next free charge: ${formatMs(surgeRemMs)}`
    : 'Fully recharged';
  root.innerHTML = `
    <div class="item-card shop-status-card">
      <span class="badge">DELWIN SUPPLY DEPOT</span>
      <h3>Career resources</h3>
      <p style="font-size:12px;color:var(--muted);">This preview is free to play. No real-money purchases or simulated advertisements are used. Earn resources through completed calls, contracts, clean streaks and natural recharge.</p>
      <div class="ctrl-grid-2" style="margin-top:10px;">
        <div class="shop-resource"><strong>${state.cash.toLocaleString()}</strong><span>Fleet Cash</span></div>
        <div class="shop-resource"><strong>${state.parts}</strong><span>Gold Gears</span></div>
        <div class="shop-resource"><strong>${state.tokens}</strong><span>Dispatch Tokens</span></div>
        <div class="shop-resource"><strong>${state.plugs + state.stdTires + state.hdTires}</strong><span>Total Cargo Units</span></div>
      </div>
    </div>

    <div class="item-card">
      <span class="badge">FREE RECHARGE</span>
      <h3>Dispatch abilities</h3>
      <div class="shop-recharge-row"><span>⚡ 2X Surge charges</span><strong>${state.surgeCharges}/${MAX_SURGE_CHARGES}</strong></div>
      <p style="font-size:11px;color:var(--muted);">${surgeCdTxt} · Recharges automatically.</p>
      <div class="shop-recharge-row"><span>📡 Free dispatch scans</span><strong>${state.dispatchScans}/${MAX_DISPATCH_SCANS}</strong></div>
      <p style="font-size:11px;color:var(--muted);">${state.dispatchScans >= MAX_DISPATCH_SCANS ? 'Fully recharged' : `Next scan: ${formatMs(syncDispatchScanRecharge())}`} · Recharges automatically.</p>
    </div>

    <div class="item-card">
      <span class="badge">FLEET RESTOCK</span>
      <h3>Buy supplies with earned cash</h3>
      <p style="font-size:12px;color:var(--muted);">Restock plugs and tires from the Dispatch screen. Prices scale with your rig and operating zone. Cargo capacity is limited by your current rig tier.</p>
      <button type="button" class="secondary-btn" onclick="goPage('dispatch')">RETURN TO DISPATCH & RESTOCK</button>
    </div>
  `;
}

function watchRewardedAd() {
  showAlert('NOT AVAILABLE IN PREVIEW', 'Rewarded ads are not connected in this build. No simulated rewards will be granted.');
}

function buyPack() {
  showAlert('PURCHASES NOT AVAILABLE', 'Real-money purchases are not connected in this Preview build. No currency has been added.');
}

function openModal(html) {
  document.getElementById('modal-card').innerHTML = html;
  document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
  window.DelWinCloud?.onSafeCheckpoint?.();
}

async function resetSave() {
  if (managedCareer) { showAlert('CAREER PROTECTED', 'Career reset is unavailable while the replacement save system is being tested.'); return; }
  if (window.DelWinCloud && window.DelWinCloud.hasAccount && window.DelWinCloud.hasAccount()) {
    const confirmed = confirm('You are signed in. Reset this device only? This will sign you out first. Your cloud career will remain safely stored in your account and can be restored if you sign in again.');
    if (!confirmed) return;
    try {
      await window.DelWinCloud.signOut();
    } catch (e) {
      alert('Could not sign out, so the save was not reset. Please try again.');
      return;
    }
  }
  localStorage.removeItem('delwin_save_testing:delwin_v4_save');
  location.reload();
}

function bootDelWinMobile(payload) {
  try { injectCustomStyles(); } catch (e) {}
  try { loadState(payload); } catch (e) { if (managedCareer) throw e; }
  try { updateHUD(); } catch (e) {}
  try {
    if (!state.jobs || state.jobs.length === 0) refreshJobs();
    else renderJobs();
  } catch (e) {
    try { refreshJobs(); } catch (e2) {}
  }
  try { updateHUD(); } catch (e) {}
  try { startDispatchCooldownTicker(); } catch (e) {}
  try {
    // An interrupted release can be safely repeated; no payout was committed yet.
    if (state.activeJob?.jackLowered) state.activeJob.jackLowered = false;
    if (state.activeJob && !state.activeJob.isTutorial) startBayTimer();
    if (!state.tutorialDone) startTutorial();
    else if (managedCareer) {
      // Rebuild the Bay and select the newly loaded career's screen, not the outgoing career's screen.
      renderBay();
      goPage(state.activeJob ? 'bay' : 'dispatch');
    }
  } catch (e) {}
  if (state.tutorialDone && !state.firstDispatchBriefingSeen) showFirstDispatchBriefing();
}

// Explicit lifecycle for the replacement controller. Legacy boot remains the
// default until the complete replacement entry point is enabled.
window.DelWinGameLifecycle = Object.freeze({
  starter() {
    const fresh = JSON.parse(initialCareerTemplate);
    fresh.lastScanRechargeAt = fresh.lastSurgeRechargeAt = Date.now();
    return fresh;
  },
  stop() {
    managedCareer = true;
    managedCareerReady = false;
    clearInterval(bayTimerInterval); bayTimerInterval = null;
    clearInterval(dispatchCooldownInterval); dispatchCooldownInterval = null;
    clearInterval(holdPsiInterval); holdPsiInterval = null;
    clearTimeout(spinClearTimeout); spinClearTimeout = null;
  },
  initialize(payload, checkpoint) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || typeof checkpoint !== 'function') throw Error('Invalid managed career');
    if (window.__delwinWriterTab !== true) throw Error('Career writer unavailable');
    this.stop();
    state = this.starter();
    previewRigTier = null;
    previewToolTiers = {};
    managedCheckpoint = checkpoint;
    document.getElementById('modal-overlay')?.classList.add('hidden');
    managedCareerReady = true;
    try { bootDelWinMobile(payload); saveState('career-initialized'); }
    catch (error) { this.stop(); throw error; }
  },
  snapshot() { return JSON.parse(JSON.stringify(state)); }
});
window.addEventListener('pagehide', () => saveState('session-end'));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveState('session-background');
});

if (!window.__delwinManagedStartup) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => bootDelWinMobile());
  } else {
    bootDelWinMobile();
  }
} else {
  window.DelWinGameLifecycle.stop();
}
