import { chromium } from "playwright-core";
import {
  writeFileSync,
  existsSync,
  mkdirSync,
  renameSync,
  unlinkSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, join } from "node:path";
import { shots } from "./shots.mjs";
const [format, folder, ...prefix] = process.argv.slice(2);
if (!["landscape", "portrait"].includes(format) || !folder)
  throw Error(
    "Usage: node scripts/capture-film.mjs landscape|portrait DIRECTORY [shot numbers]",
  );
const vertical = format === "portrait";
const root = resolve(folder, format),
  out = root,
  w = vertical ? 1080 : 1920,
  h = vertical ? 1440 : 1080;
mkdirSync(root, { recursive: true });
const b = await chromium.launch({
  channel: "chrome",
  executablePath: process.env.CHROME_PATH,
  args: [
    "--enable-gpu",
    "--ignore-gpu-blocklist",
    "--disable-background-timer-throttling",
    "--autoplay-policy=no-user-gesture-required",
  ],
});
try {
  for (const [ix, s] of shots.entries()) {
    const n = ix + 1;
    const portraitSecs = {
      1: 5,
      3: 5,
      6: 8,
      7: 6,
      8: 9,
      11: 5,
      12: 5,
      16: 7,
      18: 17,
      19: 9,
      21: 6,
      23: 8,
      25: 7,
    };
    if (vertical) {
      if (!portraitSecs[n]) continue;
      s.sec = portraitSecs[n];
      if (s.pos && [1, 7, 16, 25].includes(n)) {
        s.fov = 61;
        for (const a of [s.pos, s.end])
          for (const k of [0, 1, 2]) a[k] = s.aim[k] + (a[k] - s.aim[k]) * 1.36;
      }
      if (n === 6) s.fov = 69;
      if (n === 8) s.fov = 89;
      if (n === 3) s.fov = 65;
    }
    if (prefix.length && !prefix.includes(String(n))) continue;
    const dir = join(out, s.chapter);
    mkdirSync(dir, { recursive: true });
    const file = dir + "/" + s.id + ".mp4";
    if (existsSync(file)) continue;
    const p = await b.newPage({
      viewport: { width: w, height: h },
      deviceScaleFactor: 1,
    });
    p.on("pageerror", (e) => console.error("PAGE", s.id, e.message));
    try {
      await p.goto(
        (process.env.STADIUM_URL || "http://127.0.0.1:5173/").replace(
          /\/?$/,
          "/",
        ) +
          "?capture=1&width=" +
          w +
          "&height=" +
          h,
      );
      await p.waitForFunction(() => window.stadiumCapture);
      const click = (sel) =>
        p.evaluate((q) => {
          const el = document.querySelector(q);
          if (!el) throw Error("Missing " + q);
          el.click();
        }, sel);
      const val = (q, v) =>
        p.evaluate(
          ([q, v]) => {
            const el = document.querySelector(q);
            el.value = v;
            el.dispatchEvent(new Event("input", { bubbles: true }));
          },
          [q, v],
        );
      const cmd = (c, v) =>
        click('[data-cmd="' + c + '"][data-val="' + v + '"]');
      const time = async (v) => {
        await click("#environment");
        await cmd("time", v);
        await click("#close");
      };
      const dest = async (menu, id) => {
        await click("#" + menu);
        await cmd("destination", id);
      };
      const moment = async (id) => {
        await click("#moments");
        await cmd("moment", id);
      };
      const eng = (id) => click('[data-eng="' + id + '"]');
      const warm = async (k = 45) =>
        p.evaluate((k) => {
          for (let i = 0; i < k; i++) stadiumCapture.step();
        }, k);
      if ([1, 3, 4, 5, 6, 8, 10, 16].includes(n)) await time("day");
      if ([6, 7, 8, 9, 10].includes(n)) {
        await click("#engineeringEntry");
        if (n === 6) {
          await eng("roof");
          await val("#roofProgress", 1000);
        }
        if (n === 7) {
          await eng("section");
          await val("#cutAxis", "x");
        }
        if (n === 9) {
          await val("#trayProgress", 1000);
          await eng("down");
        }
        if (n === 10) {
          await val("#trayProgress", 1000);
          await eng("venue");
          await eng("basket");
        }
      }
      const place = {
        11: "cups",
        13: "locker",
        14: "suite",
        15: "shop",
        17: "shirts",
      };
      if (place[n])
        await p.evaluate((id) => stadiumCapture.visit(id), place[n]);
      if (n === 13) {
        await p.evaluate(() =>
          stadiumCapture.visit("locker", {
            position: [-83.55, 2.57, -3.28],
            aim: [-83.55, 2.18, -5.57],
            fov: 70,
          }),
        );
        s.pos = undefined;
      }
      if (n === 12) await dest("heritage", "silverware");
      if (n === 16) await dest("heritage", "1947");
      if (n === 19) {
        await moment("europe");
        await click("[data-game=controls]");
        await p.evaluate(() => {
          const el = document.querySelector("#mdPhase");
          el.value = "6";
          el.dispatchEvent(new Event("change", { bubbles: true }));
        });
      }
      if (n === 18 || n === 20 || n === 25)
        await time(n === 18 ? "match" : "night");
      if (n === 21) await moment("rain");
      if (n === 22) await moment("sunset");
      if (n === 23) await dest("madrid", "kitStudio");
      if (n === 24) {
        await dest("madrid", "ticket");
        await val("#visitor", "LUNA");
        await click("[data-tour=name]");
      }
      await warm(n === 9 ? 120 : 75);
      await p.evaluate(() => stadiumCapture.warm());
      if (n === 19)
        await p.evaluate(() => {
          const el = document.querySelector("#mdPhase");
          el.value = "6";
          el.dispatchEvent(new Event("change", { bubbles: true }));
        });
      if (n === 18) await p.evaluate(() => stadiumCapture.entrance());
      if (n === 6) await eng("openRoof");
      if (n === 4) {
        await p.mouse.move(w * 0.68, h * 0.55);
        await p.mouse.down();
      }
      const ui = [12, 23, 24].includes(n);
      if (ui) {
        await p.addStyleTag({
          content:
            "body.capture #tourPanel {visibility:visible!important;position:fixed;left:5%;top:22%;width:300px;} body.capture #tourLocation,body.capture #tourPrompt {display:none!important}",
        });
      }
      const label = (vertical ? "v" : "") + s.id;
      const raw = root + "/" + label + ".h264";
      const bytes = [];
      await p.exposeFunction("emitBytes", (a) =>
        bytes.push(Buffer.from(a, "base64")),
      );
      await p.evaluate(
        async ({ w, h }) => {
          const c = document.querySelector("#stage canvas");
          const chunks = [];
          let error;
          const encoder = new VideoEncoder({
            output: (chunk) => {
              const a = new Uint8Array(chunk.byteLength);
              chunk.copyTo(a);
              chunks.push(a);
            },
            error: (e) => {
              error = e;
            },
          });
          encoder.configure({
            codec: "avc1.64002a",
            width: w,
            height: h,
            bitrate: 23000000,
            framerate: 30,
            latencyMode: "realtime",
            avc: { format: "annexb" },
          });
          window.encode = (i) => {
            const frame = new VideoFrame(c, {
              timestamp: Math.round((i * 1e6) / 30),
            });
            encoder.encode(frame, { keyFrame: i % 60 === 0 });
            frame.close();
          };
          window.drain = async () => {
            await encoder.flush();
            if (error) throw error;
            const blob = new Blob(chunks.splice(0));
            if (!blob.size) return;
            const data = await new Promise((ok) => {
              let r = new FileReader();
              r.onload = () => ok(r.result.split(",")[1]);
              r.readAsDataURL(blob);
            });
            await emitBytes(data);
          };
        },
        { w, h },
      );
      const total = s.sec * 30;
      const events = new Map();
      function at(i, fn) {
        events.set(i, fn);
      }
      if (n === 13)
        at(60, async () => {
          const prompt = await p.locator("#tourPrompt").textContent();
          if (!prompt.includes("储物柜")) throw Error(prompt);
          await p.keyboard.press("e");
        });
      if (n === 5) at(72, () => time("dusk"));
      if (n === 7) at(vertical ? 42 : 75, () => val("#split", 390));
      if (n === 16) at(vertical ? 105 : 144, () => dest("heritage", "modern"));
      if (n === 23) {
        at(vertical ? 18 : 32, () => p.locator("#visitor").fill("LUNA"));
        at(vertical ? 42 : 65, () => p.locator("#jerseyNo").fill("27"));
        at(vertical ? 66 : 94, () => p.locator("#kitColor").selectOption("violet"));
        at(vertical ? 93 : 125, async () => {
          await p.locator("[data-tour=personalSave]").click();
          await p.mouse.move(w*.58,h*.43);
          await p.mouse.down();
        });
      }
      if (n === 12)
        at(vertical ? 65 : 100, () => p.locator("[data-tour=card]").click());
      const stops = new Set([
        0,
        total,
        ...events.keys(),
        ...Array.from({ length: Math.ceil(total / 30) }, (_, i) => i * 30),
      ]);
      if (n === 4 || n === 12) for (let i = 0; i < total; i += 4) stops.add(i);
      const points = [...stops].sort((a, b) => a - b);
      for (let j = 0; j < points.length - 1; j++) {
        const start = points[j],
          end = points[j + 1];
        if (n === 12 && start < 60 && start % 4 === 0) {
          if (start === 0) {
            await p.mouse.move(w * 0.68, h * 0.51);
            await p.mouse.down();
          }
          await p.mouse.move(
            w * 0.68 + 48 * (1 - Math.cos((Math.PI * start) / 60)) * 0.5,
            h * 0.51,
          );
        }
        if (n === 12 && start === 60) await p.mouse.up();
        if (events.has(start)) await events.get(start)();
        if (n === 4 && start % 4 === 0) {
          await p.mouse.move(w * (0.68 - (0.055 * start) / total), h * 0.55);
          if (start === 120) await p.mouse.wheel(0, -30);
        }
        if (ui && (start === 0 || events.has(start))) {
          const el = p.locator("#tourPanel");
          await el.screenshot({
            path: root + "/" + label + "-" + start + ".png",
          });
        }
        await p.evaluate(
          ({ s, n, start, end, total, vertical }) => {
            for (let i = start; i < end; i++) {
              const t = i / (total - 1),
                u = t * t * (3 - 2 * t);
              const mix = (a, b) => a.map((v, k) => v + (b[k] - v) * u);
              let pose = s.pos
                ? {
                    position: mix(s.pos, s.end),
                    aim: mix(s.aim, s.endAim),
                    fov: s.fov,
                  }
                : undefined;
              if (n === 8) {
                const el = document.querySelector("#trayProgress");
                el.value = String(Math.round(t * 1000));
                el.dispatchEvent(new Event("input", { bubbles: true }));
              }
              if(n===23){
                const from=vertical?105:146, to=total-(vertical?22:40);
                const progress=Math.max(0,Math.min(1,(i-from)/(to-from)));
                const rotation=Math.PI*(.5-.5*Math.cos(Math.PI*progress));
                const stage=document.querySelector('#stage');
                stage.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:innerWidth*.58+rotation/.013,clientY:innerHeight*.43}));
              }
              stadiumCapture.step(pose);
              encode(i);
            }
          },
          { s, n, start, end, total, vertical },
        );
        await p.evaluate(() => drain());
      }
      {
        writeFileSync(raw, Buffer.concat(bytes));
        const tmp = file + ".tmp.mp4";
        execFileSync(process.env.FFMPEG || "ffmpeg", [
          "-y",
          "-loglevel",
          "error",
          "-r",
          "30",
          "-i",
          raw,
          "-c",
          "copy",
          "-movflags",
          "+faststart",
          tmp,
        ]);
        renameSync(tmp, file);
        unlinkSync(raw);
      }
      console.log(
        new Date().toISOString(),
        s.id,
        "recorded",
        await p.evaluate(() => stadiumMetrics.zone),
      );
    } finally {
      await p.close();
    }
  }
} finally {
  await b.close();
}
