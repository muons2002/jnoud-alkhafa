// jnoud-links-worker.js v2 — روابط جنود الخفاء المختصرة بعدّاد نقرات (زي هاي لينك، بس عندنا)
// روابط ثابتة في الجدول تحت + روابط ديناميكية بتتضاف من صفحة الاختصار (shortener.html) وتتحفظ في KV.
// النشر: Cloudflare Dashboard → Workers & Pages → Worker jnoud-links → Edit code → الصق الكود → Deploy
// السر: Settings → Variables → Add variable: اسمها ADMIN_KEY وقيمتها كلمة السر (Secret → Encrypt)
// KV: مربوطة أصلاً باسم LINKS_KV.
// بعد النشر: اللينك المختصر بيبقى https://muons2002.dpdns.org/r/<slug> (عبر صفحة 404.html في الموقع)
// والرابط الاحتياطي: https://jnoud-links.m-uons2002.workers.dev/r/<slug>

// جدول الروابط الثابتة — لإضافة لينك ثابت: أضف سطراً هنا وأعد النشر
const LINKS = {
  "activity-log": {
    url: "https://muons2002.dpdns.org/activity-log.html",
    title: "سجل النشاط — أكتر الأعضاء تفاعلاً",
  },
};

// روبوتات فيسبوك وتويتر وغيرها بتزور اللينك عشان تعمل المعاينة — دي مش نقرات حقيقية فلا تُحسب
const BOT_RE = /facebookexternalhit|Facebot|Twitterbot|LinkedInBot|Slackbot|TelegramBot|WhatsApp|Googlebot|bingbot|Pinterest|Discordbot|DuckDuckBot|YandexBot/i;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "*",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS },
  });
}

function randomSlug() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const arr = new Uint8Array(6);
  crypto.getRandomValues(arr);
  let s = "";
  for (const n of arr) s += chars[n % chars.length];
  return s;
}

async function getDynamicLinks(env) {
  const raw = await env.LINKS_KV.get("slugs");
  const slugs = raw ? JSON.parse(raw) : [];
  const out = {};
  for (const slug of slugs) {
    const v = await env.LINKS_KV.get("link:" + slug);
    if (v) out[slug] = JSON.parse(v);
  }
  return out;
}

async function getCount(env, slug) {
  return Number((await env.LINKS_KV.get("count:" + slug)) || 0);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS });
    }

    // إضافة لينك جديد (من صفحة الاختصار) — محمية بكلمة سر
    if (path === "/api/add" && request.method === "POST") {
      if (!env.ADMIN_KEY) {
        return json({ error: "العدّاد لسه متفعلش — كلمة السر مش متظبطة في الـ Worker" }, 503);
      }
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "بيانات مش سليمة" }, 400);
      }
      if (body.key !== env.ADMIN_KEY) {
        return json({ error: "كلمة السر غلط" }, 403);
      }
      const target = (body.url || "").trim();
      if (!/^https?:\/\/.+/.test(target)) {
        return json({ error: "حط لينك كامل يبدأ بـ https://" }, 400);
      }
      let slug = (body.slug || "").trim().toLowerCase();
      if (slug && !/^[a-z0-9-]{3,32}$/.test(slug)) {
        return json({ error: "الاسم المختصر لازم حروف وأرقام وشرطة بس (3 لـ 32 حرف)" }, 400);
      }
      if (!slug) slug = randomSlug();
      const dynamic = await getDynamicLinks(env);
      if (LINKS[slug] || dynamic[slug]) {
        return json({ error: "الاسم المختصر ده مستخدم قبل كده — اختار اسم تاني" }, 409);
      }
      const title = (body.title || "").trim() || target;
      await env.LINKS_KV.put("link:" + slug, JSON.stringify({ url: target, title }));
      const slugs = Object.keys(dynamic);
      slugs.push(slug);
      await env.LINKS_KV.put("slugs", JSON.stringify(slugs));
      return json({
        slug,
        title,
        short: "https://muons2002.dpdns.org/r/" + slug,
        worker_short: url.origin + "/r/" + slug,
      });
    }

    // إحصائيات النقرات (ثابت + ديناميكي)
    if (path === "/api/stats") {
      const dynamic = await getDynamicLinks(env);
      const all = { ...LINKS, ...dynamic };
      const out = {};
      for (const [slug, l] of Object.entries(all)) {
        out[slug] = { title: l.title, url: l.url, clicks: await getCount(env, slug) };
      }
      return json(out);
    }

    // الصفحة الرئيسية: سرد بسيط للروابط
    if (path === "/") {
      const dynamic = await getDynamicLinks(env);
      const all = { ...LINKS, ...dynamic };
      const items = Object.entries(all)
        .map(([slug, l]) => `<li><a href="/r/${slug}">${l.title}</a> — /r/${slug}</li>`)
        .join("\n");
      return new Response(
        `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>روابط جنود الخفاء</title></head>` +
          `<body style="font-family:Segoe UI,Tahoma,Arial,sans-serif;background:#171208;color:#f5e9c8;padding:30px">` +
          `<h1 style="color:#F5C451">روابط جنود الخفاء</h1><ul>${items}</ul></body></html>`,
        { headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    // إعادة التوجيه مع العدّ: /r/<slug>
    const m = path.match(/^\/r\/([a-z0-9-]+)$/);
    if (m) {
      const slug = m[1];
      let link = LINKS[slug];
      if (!link) {
        const v = await env.LINKS_KV.get("link:" + slug);
        if (v) link = JSON.parse(v);
      }
      if (!link) return new Response("الرابط مش موجود", { status: 404 });
      const ua = request.headers.get("User-Agent") || "";
      if (!BOT_RE.test(ua)) {
        const key = "count:" + slug;
        const cur = Number((await env.LINKS_KV.get(key)) || 0);
        await env.LINKS_KV.put(key, String(cur + 1));
      }
      return Response.redirect(link.url, 302);
    }

    return new Response("مش موجود", { status: 404 });
  },
};
