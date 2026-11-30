const requestedVehicle = new URLSearchParams(location.search).get("vehicle");
const vehicle = ["suv", "pickup"].includes(requestedVehicle) ? requestedVehicle : "sedan";
const storageKey = `delwin_sedan_art:${vehicle === "sedan" ? "guest" : vehicle}`;
const game = window.DelWinGameLifecycle;

function starter() {
  const career = game.starter();
  career.tutorialDone = true;
  career.firstDispatchBriefingSeen = true;
  // Put a clean swap first so a phone reviewer can find both views immediately.
  for (let attempt = 0; attempt < 200; attempt++) {
    const job = generateJob();
    if (job.veh.id === vehicle && job.dmg.action === "swap" &&
        job.weather.id === "clear" && !job.isRusted && !job.hasWheelLock) {
      career.jobs = [{...job, timeLimit: 300}, generateJob(), generateJob()];
      break;
    }
  }
  return career;
}

function start() {
  const saved = localStorage.getItem(storageKey);
  game.initialize(saved ? JSON.parse(saved) : starter(), career => {
    localStorage.setItem(storageKey, JSON.stringify(career));
  });
}

if (window.__delwinWriterTab) start();
else window.addEventListener("delwin-save-writer-ready", start, {once: true});
