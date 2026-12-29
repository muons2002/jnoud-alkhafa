#!/usr/bin/env python3
"""Periodic updater for جنود الخفاء live-data.json.

Runs on a schedule (GitHub Actions, every 15 minutes) so gold prices and
the portal ticker refresh by themselves instead of manual one-off edits:
- Gold sell prices (18/21/24) from iSagha (آي صاغة).
- Cairo prayer times for today from Aladhan (Egyptian method, same as
  prayer.html).
- Today's matches from the predictions board (jnoud-contest worker),
  when its configured matches fall on today (Cairo).
Posts/news are left untouched (they come from the daily نشرة).
`updated` and `goldUpdated` advance on every successful run.
"""
import html
import http.client
import json
import re
import sys
import urllib.request
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

CAIRO = ZoneInfo("Africa/Cairo")
ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "live-data.json"
UA = {"User-Agent": "Mozilla/5.0 (JnoudAlKhafa live-data updater)"}


def fetch(url, timeout=25):
    req = urllib.request.Request(url, headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.read()
    except http.client.IncompleteRead as e:
        # Contest worker sometimes closes early; the cfg we need is at
        # the very start of the payload, so the partial body is enough.
        return e.partial


def gold_prices():
    raw = fetch("https://market.isagha.com/prices").decode("utf-8", "ignore")
    raw = re.sub(r"<(script|style).*?</\1>", " ", raw, flags=re.S)
    text = html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", raw)))
    prices = {}
    for karat in (18, 21, 24):
        m = re.search(
            rf"عيار {karat} iSagha\.com بيع السعر الذي يبيع به التاجر للعميل "
            rf"([\d,]+(?:\.\d+)?) ج\.م",
            text,
        )
        if not m:
            raise ValueError(f"iSagha price for karat {karat} not found")
        value = float(m.group(1).replace(",", ""))
        if not (1000 < value < 30000):
            raise ValueError(f"iSagha karat {karat} price out of range: {value}")
        prices[karat] = int(value) if value == int(value) else value
    return {"g18": prices[18], "g21": prices[21], "g24": prices[24]}


def fmt_time(hhmm):
    h, m = (int(x) for x in hhmm.split(":")[:2])
    suffix = "صباحاً" if h < 12 else "مساءً"
    h12 = h % 12 or 12
    return f"{h12}:{m:02d} {suffix}"


def prayer_times(today):
    date_str = today.strftime("%d-%m-%Y")
    url = (
        f"https://api.aladhan.com/v1/timings/{date_str}"
        "?latitude=30.0444&longitude=31.2357&method=5"
    )
    data = json.loads(fetch(url).decode("utf-8"))
    timings = data["data"]["timings"]
    names = [("الفجر", "Fajr"), ("الظهر", "Dhuhr"), ("العصر", "Asr"),
             ("المغرب", "Maghrib"), ("العشاء", "Isha")]
    return [{"name": ar, "time": fmt_time(timings[en])} for ar, en in names]


def todays_matches(today):
    raw = fetch("https://jnoud-contest.m-uons2002.workers.dev/state")
    text = raw.decode("utf-8", "ignore")
    matches = []
    for m in re.finditer(
        r'\{"k":"m\d+","home":"([^"]+)","away":"([^"]+)",'
        r'"when":"[^"]*","kickoff":(\d+)',
        text,
    ):
        kickoff = datetime.fromtimestamp(int(m.group(3)) / 1000, CAIRO)
        if kickoff.date() != today.date():
            continue
        matches.append({
            "time": fmt_time(kickoff.strftime("%H:%M")),
            "title": f"{m.group(1)} × {m.group(2)}",
            "note": "استطلاع رأي جنود الخفاء",
        })
    return matches


def main():
    now = datetime.now(CAIRO)
    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))

    data["gold"] = gold_prices()
    data["prayer"] = prayer_times(now)
    matches = todays_matches(now)
    if matches:
        data["matches"] = matches

    stamp = now.isoformat(timespec="seconds")
    data["updated"] = stamp
    data["goldUpdated"] = stamp

    DATA_FILE.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"updated {stamp} gold={data['gold']} "
          f"prayer={data['prayer']} matches={len(data.get('matches', []))}")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"update failed, live-data.json left unchanged: {e}", file=sys.stderr)
        sys.exit(1)
