// Rendu image par image (30 i/s) puis encodage MP4 H.264 1080×1920 (tutoriel « Imprimer une fiche préconçue pendant l’essai »)
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const path = require("path");
const DUREE = +(process.argv[2] || 23.5), FPS = 30, SORTIE = process.argv[3] || "examens.mp4";
const apercu = process.argv[4]; // liste de secondes : seulement des captures
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await p.goto("file://" + path.join(__dirname, process.env.PAGE || "video.html"));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  const caler = (t) => p.evaluate((t) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t; }), t);
  if (apercu) {
    for (const s of apercu.split(",")) { await caler(+s * 1000); await p.screenshot({ path: `apercu-${s}.png` }); }
    await b.close(); return;
  }
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-",
    "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "slow", "-crf", "18", "-profile:v", "high", "-c:a", "aac", "-b:a", "128k", "-shortest",
    "-movflags", "+faststart", SORTIE], { stdio: ["pipe", "inherit", "inherit"] });
  const n = Math.round(DUREE * FPS);
  for (let i = 0; i < n; i++) {
    await caler((i / FPS) * 1000);
    const img = await p.screenshot({ type: "png" });
    if (!ff.stdin.write(img)) await new Promise((r) => ff.stdin.once("drain", r));
  }
  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
  await b.close();
  console.log("ok", SORTIE, n, "images");
})();
