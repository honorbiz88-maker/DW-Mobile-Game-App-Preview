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
    const controls = document.createElement("div");
    controls.className = "damage-review-controls item-card";
    const addPicker = (text, parameter, options, selected) => {
      const label = document.createElement("label");
      label.textContent = text;
      const picker = document.createElement("select");
      for (const [value, title] of options) {
        picker.add(new Option(title, value, false, value === selected));
      }
      picker.addEventListener("change", () => {
        const next = new URL(location.href);
        next.searchParams.set(parameter, picker.value);
        location.assign(next);
      });
      label.append(picker);
      controls.append(label);
    };
    const wheelOptions = [["sedan", "Standard tire · Sedan"], ["semi", "Heavy-duty tire · Tractor"]];
    if (!wheelOptions.some(([id]) => id === vehicle)) {
      const current = VEHICLES.find(entry => entry.id === vehicle);
      wheelOptions.push([current.id, current.label]);
    }
    addPicker("Wheel type", "vehicle", wheelOptions, vehicle);
    addPicker("Damage preview", "damage", DAMAGES.map(entry => [entry.key, entry.title]), damage.key);
    document.querySelector(".app-shell").prepend(controls);
    const job = state.jobs[0];
    if (job?.dmg.key === damage.key) {
      acceptJob(job.id);
      if (!state.activeJob) return;
      Object.assign(state.activeJob, {step: 2, conesSet: true, chocked: true, liftPct: 100});
      renderBay();
    }
  }
}

if (window.__delwinWriterTab) start();
else window.addEventListener("delwin-save-writer-ready", start, {once: true});
