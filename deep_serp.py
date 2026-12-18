"""Google results past page 3, signed out.

    python deep_serp.py "pasta carbonara"            pages 1 to 10
    python deep_serp.py "pasta carbonara" 5          pages 1 to 5
    python deep_serp.py "pasta carbonara" --links    with the real address of each result (slower)
"""

import random
import re
import sys
import time
from html import unescape
from urllib.parse import urlencode, urljoin

from curl_cffi import requests
from patchright.sync_api import sync_playwright

GOOGLE = "https://www.google.com"
BROWSER = "chrome"  # plain requests look like the browser that opened the session
LOADER_HEADERS = {"Accept": "*/*", "Sec-Fetch-Dest": "empty", "Sec-Fetch-Mode": "cors", "Sec-Fetch-Site": "same-origin"}


def text(html):
    return unescape(re.sub(r"<[^>]+>", "", html)).strip()


def parse(html):
    """(title, site, link) of each result, in order. A result is a heading inside a link."""
    parts = re.split(r"<h3[^>]*>", re.sub(r"<(script|style)\b.*?</\1>", "", html, flags=re.S))
    found = []
    for before, after in zip(parts, parts[1:]):
        anchor = before[before.rfind("<a ") :]
        href = re.search(r'href="([^"]+)"', anchor)
        title = text(after.split("</h3>")[0])
        if not href or not title or "</a>" in anchor:
            continue
        cite = re.search(r"<cite[^>]*>(.*?)</cite>", after, re.S)
        site = text(cite[1]) if cite else ""
        site = re.split(r"[ ›]", site)[0] if site.startswith("http") else "video or social post"
        found.append((title, site, urljoin(GOOGLE, unescape(href[1]))))
    return found


def loader_url(query, ei, page):
    """What Google's own "More results" loader asks for. `ei` is the ID of the page it runs on."""
    start = (page - 1) * 10
    arc = f"srp_{ei}_1{start}"
    params = {
        "q": query,
        "ei": ei,
        "start": start,
        "asearch": "arc",
        "cs": 1,
        "yv": 3,
        "async": f"arc_id:{arc},ffilt:all,ve_name:MoreResultsContainer,use_ac:false,inf:1,_id:arc-{arc},_pms:s,_fmt:pc",
    }
    return f"{GOOGLE}/search?{urlencode(params)}"


def first_page(query):
    """Google checks the first search with JavaScript, so Chrome does it. Returns page 1 and a session."""
    with sync_playwright() as p:
        # A fresh, signed-out profile. The window has to be visible: hidden Chrome gets a CAPTCHA.
        chrome = p.chromium.launch_persistent_context("", channel="chrome", headless=False, no_viewport=True)
        tab = chrome.pages[0]
        tab.goto(GOOGLE)
        if tab.query_selector("#W0wltc"):  # "Reject all" in the EU cookie dialog
            tab.click("#W0wltc")
        tab.fill("textarea[name=q]", query)
        tab.press("textarea[name=q]", "Enter")
        tab.wait_for_selector("#rso, form#captcha-form", state="attached", timeout=60_000)
        if tab.query_selector("form#captcha-form"):
            print("CAPTCHA: solve it in the Chrome window, the script continues by itself.", flush=True)
            tab.wait_for_selector("#rso", state="attached", timeout=0)
        tab.wait_for_load_state("domcontentloaded")  # the links to the next pages come last
        agent, languages = tab.evaluate("[navigator.userAgent, navigator.languages.join(',')]")
        headers = {"User-Agent": agent, "Accept-Language": languages, "Referer": f"{GOOGLE}/"}
        session = requests.Session(impersonate=BROWSER, headers=headers)
        for cookie in chrome.cookies(GOOGLE):
            session.cookies.set(cookie["name"], cookie["value"], domain=cookie["domain"])
        html = tab.content()
        chrome.close()
    return html, session


def real_address(links, link):
    """Signed out, Google hides addresses behind /goto links. Its redirect gives the address away."""
    if "/goto?" not in link:
        return link
    for _ in range(4):
        time.sleep(0.3)
        address = links.get(link, allow_redirects=False, timeout=20).headers.get("location")
        if address:
            return link if "/sorry/" in address else address
        time.sleep(15)  # about 12 quick links are fine, then Google holds us off for a while
    return link


def show(page, html, links):
    results = parse(html)
    print(f"\nPAGE {page}")
    for i, (title, site, link) in enumerate(results, 1):
        print(f"{i}. {title} | {site}", flush=True)
        if links:
            print(f"   {real_address(links, link)}", flush=True)
    return results


def main(query, last, with_links):
    links = requests.Session(impersonate=BROWSER) if with_links else None
    html, session = first_page(query)
    show(1, html, links)
    ei = re.search(r"[?&;]ei=([\w-]+)", html)[1]
    for page in range(2, last + 1):
        time.sleep(random.uniform(1.5, 3))
        reply = session.get(loader_url(query, ei, page), headers=LOADER_HEADERS, timeout=20)
        if "/sorry/" in reply.url:
            sys.exit("Google asks for a CAPTCHA. Wait a while, then run again.")
        if not show(page, reply.text, links):
            sys.exit("No more results.")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--links"]
    if not args:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding="utf-8")
    main(args[0], int(args[1]) if len(args) > 1 else 10, "--links" in sys.argv)
