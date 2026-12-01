const params = new URLSearchParams(location.search);
const requestedVehicle = params.get("vehicle");
const garage = params.get("view") === "garage";
const damageReview = params.get("view") === "damage";
const damage = DAMAGES.find(entry => entry.key === params.get("damage")) ?? DAMAGES[0];
const vehicle = ["suv", "pickup", "boxtruck", "semi"].includes(requestedVehicle) ? requestedVehicle : "sedan";
const storageKey = damageReview ? null : garage ? "delwin_garage_art:guest" : `delwin_sedan_art:${vehicle === "sedan" ? "guest" : vehicle}`;
const game = window.DelWinGameLifecycle;

function starter() {
  const career = game.starter();
  career.tutorialDone = true;
  career.firstDispatchBriefingSeen = true;
  const selectedVehicle = VEHICLES.find(entry => entry.id === vehicle);
  if (selectedVehicle.heavy) {
    const freightZone = ZONES.find(zone => zone.hubNum === 2);
    career.zoneId = freightZone.id;
    career.rep = freightZone.unlockRep;
    career.unlockedRigTier = 2;
    for (const tool of Object.values(career.tools)) tool.level = 5;
  }

  // Generate the isolated test calls with the guest career's actual rig and zone.
  const previousState = state;
  state = career;
  try {
    for (let attempt = 0; attempt < 1000; attempt++) {
      const job = generateJob();
      if (job.veh.id === vehicle && (damageReview ? job.dmg.key === damage.key : job.dmg.action === "swap") &&
          job.weather.id === "clear" && !job.isRusted && !job.hasWheelLock) {
        career.jobs = [{...job, timeLimit: 300}, generateJob(), generateJob()];
        break;
      }
    }
  } finally {
    state = previousState;
  }
  return career;
}

function start() {
  const saved = storageKey ? localStorage.getItem(storageKey) : null;
  game.initialize(saved ? JSON.parse(saved) : starter(), career => {
    if (storageKey) localStorage.setItem(storageKey, JSON.stringify(career));
  });
  if (garage) goPage("garage");
  if (damageReview) {
    const label = document.createElement("label");
    label.className = "item-card";
    label.textContent = "Damage preview";
    const picker = document.createElement("select");
    for (const entry of DAMAGES) {
      picker.add(new Option(entry.title, entry.key, false, entry.key === damage.key));
    }
    picker.addEventListener("change", () => {
      const next = new URL(location.href);
      next.searchParams.set("damage", picker.value);
      location.assign(next);
    });
    label.append(picker);
    document.querySelector(".app-shell").prepend(label);
    const job = state.jobs[0];
    if (job?.dmg.key === damage.key) {
      acceptJob(job.id);
      Object.assign(state.activeJob, {step: 3, scanned: true, conesSet: true, chocked: true, liftPct: 100, lugsRemoved: [1,2,3,4,5]});
      renderBay();
    }
  }
}

if (window.__delwinWriterTab) start();
else window.addEventListener("delwin-save-writer-ready", start, {once: true});
