// jnoud-live-data — periodic-by-request updater for جنود الخفاء.
// Gold (iSagha), Cairo prayer times (Aladhan) and today's matches
// (predictions board) are fetched fresh and cached for 10 minutes;
// posts/news come from the static live-data.json (daily نشرة).
// `updated`/`goldUpdated` are the fetch time in Cairo, so the stamp
// advances with every refresh instead of manual one-off edits.

const CACHE_MS = 10 * 60 * 1000;
let cache = { at: 0, body: null };

function cairoNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
}

function stamp(d) {
  const p = (n) => String(n).padStart(2, "0");
  // Cairo is UTC+2 (UTC+3 in DST); derive offset from the real instant.
  const offsetMin = Math.round(
    (new Date(d.toLocaleString("en-US", { timeZone: "Africa/Cairo" })) -
      new Date(d.toLocaleString("en-US", { timeZone: "UTC" }))) / 60000
  );
  const sign = offsetMin >= 0 ? "+" : "-";
  const oh = p(Math.floor(Math.abs(offsetMin) / 60));
  const om = p(Math.abs(offsetMin) % 60);
  const c = cairoNow();
  return `${c.getFullYear()}-${p(c.getMonth() + 1)}-${p(c.getDate())}` +
    `T${p(c.getHours())}:${p(c.getMinutes())}:${p(c.getSeconds())}${sign}${oh}:${om}`;
}

function fmtTime(hhmm) {
  let [h, m] = hhmm.split(":").map(Number);
  const suffix = h < 12 ? "صباحاً" : "مساءً";
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, "0")} ${suffix}`;
}

async function goldPrices() {
  const res = await fetch("https://market.isagha.com/prices", {
    headers: { "User-Agent": "Mozilla/5.0 (JnoudAlKhafa live-data)" },
  });
  if (!res.ok) throw new Error("iSagha HTTP " + res.status);
  let text = await res.text();
  text = text.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ");
  text = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const out = {};
  for (const karat of [18, 21, 24]) {
    const m = text.match(new RegExp(
      `عيار ${karat} iSagha\\.com بيع السعر الذي يبيع به التاجر للعميل ([\\d,]+(?:\\.\\d+)?) ج\\.م`
    ));
    if (!m) throw new Error("iSagha karat " + karat + " not found");
    const v = parseFloat(m[1].replace(/,/g, ""));
    if (!(v > 1000 && v < 30000)) throw new Error("iSagha price out of range");
    out["g" + karat] = v;
  }
  return out;
}

async function prayerTimes() {
  const c = cairoNow();
  const p = (n) => String(n).padStart(2, "0");
  const date = `${p(c.getDate())}-${p(c.getMonth() + 1)}-${c.getFullYear()}`;
  const res = await fetch(
    `https://api.aladhan.com/v1/timings/${date}?latitude=30.0444&longitude=31.2357&method=5`
  );
  if (!res.ok) throw new Error("Aladhan HTTP " + res.status);
  const t = (await res.json()).data.timings;
  return [["الفجر", "Fajr"], ["الظهر", "Dhuhr"], ["العصر", "Asr"],
          ["المغرب", "Maghrib"], ["العشاء", "Isha"]]
    .map(([ar, en]) => ({ name: ar, time: fmtTime(t[en]) }));
}

async function todaysMatches(env) {
  const res = env && env.CONTEST
    ? await env.CONTEST.fetch("https://jnoud-contest/state")
    : await fetch("https://jnoud-contest.m-uons2002.workers.dev/state");
  if (!res.ok) throw new Error("contest HTTP " + res.status);
  const cfg = (await res.json()).cfg;
  const today = cairoNow().toDateString();
  return (cfg.matches || [])
    .filter((m) => new Date(new Date(m.kickoff).toLocaleString("en-US",
      { timeZone: "Africa/Cairo" })).toDateString() === today)
    .map((m) => {
      const k = new Date(new Date(m.kickoff).toLocaleString("en-US",
        { timeZone: "Africa/Cairo" }));
      return {
        time: fmtTime(`${k.getHours()}:${String(k.getMinutes()).padStart(2, "0")}`),
        title: `${m.home} × ${m.away}`,
        note: "استطلاع رأي جنود الخفاء",
      };
    });
}

async function build(env) {
  const baseRes = await fetch("https://muons2002.dpdns.org/live-data.json", {
    headers: { "User-Agent": "JnoudAlKhafa live-data" },
  });
  const data = baseRes.ok ? await baseRes.json() : {};
  const [gold, prayer, matches] = await Promise.all([
    goldPrices(), prayerTimes(), todaysMatches(env).catch(() => []),
  ]);
  data.gold = gold;
  data.prayer = prayer;
  if (matches.length) data.matches = matches;
  const s = stamp(new Date());
  data.updated = s;
  data.goldUpdated = s;
  return data;
}

export default {
  async fetch(request, env) {
    const now = Date.now();
    if (!cache.body || now - cache.at > CACHE_MS) {
      try {
        cache = { at: now, body: JSON.stringify(await build(env)) };
      } catch (e) {
        if (!cache.body) {
          return new Response(JSON.stringify({ error: String(e) }), {
            status: 502,
            headers: { "Content-Type": "application/json; charset=utf-8",
                       "Access-Control-Allow-Origin": "*" },
          });
        }
      }
    }
    return new Response(cache.body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=300",
      },
    });
  },
};
