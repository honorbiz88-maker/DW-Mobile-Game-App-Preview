const params = new URLSearchParams(location.search);
const requestedVehicle = params.get("vehicle");
const garage = params.get("view") === "garage";
const vehicle = ["suv", "pickup", "boxtruck", "semi"].includes(requestedVehicle) ? requestedVehicle : "sedan";
const storageKey = garage ? "delwin_garage_art:guest" : `delwin_sedan_art:${vehicle === "sedan" ? "guest" : vehicle}`;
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
    for (let attempt = 0; attempt < 300; attempt++) {
      const job = generateJob();
      if (job.veh.id === vehicle && job.dmg.action === "swap" &&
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
  const saved = localStorage.getItem(storageKey);
  game.initialize(saved ? JSON.parse(saved) : starter(), career => {
    localStorage.setItem(storageKey, JSON.stringify(career));
  });
  if (garage) goPage("garage");
}

if (window.__delwinWriterTab) start();
else window.addEventListener("delwin-save-writer-ready", start, {once: true});
