# Google results past page 3, without signing in

Since December 16, 2026, Google asks signed-out desktop visitors to sign in from results page 4 onward:

> **Sign in to continue**
> Sign in to verify that you're a human and see more results.

This script still gets pages 1 to 10, signed out, in about 10 seconds. It is [one short file](deep_serp.py).

![The script printing Google results from page 1 to page 10, signed out](demo.gif)

*A real run that took 10 seconds. The wait is shortened and the output slowed down so you can read it.*

## Try it

You need Python 3.10 or newer, and Google Chrome.

```
pip install patchright curl_cffi
python deep_serp.py "pasta carbonara"
```

```
PAGE 1
1. Pâtes à la carbonara | https://fr.wikipedia.org
2. Recette de spaghetti à la carbonara | https://www.galbani.fr
...
```

On a Linux server without a screen, put `xvfb-run -a` in front of the command.

Add a number to stop earlier (`"pasta carbonara" 5`), or `--links` to get the full address of each result. `--links` is slow: from 40 seconds for one page to several minutes for ten.

## How it works

The sign-in page only guards the normal page link, `/search?q=...&start=30`.

Google's results page also has a background loader, left from the "More results" button. It asks for a piece of a results page instead of a whole one, and that request does not get the sign-in page:

```
/search?q=pasta+carbonara&ei=<ei>&start=30
  &asearch=arc&cs=1&yv=3
  &async=arc_id:srp_<ei>_130,ffilt:all,ve_name:MoreResultsContainer,
         use_ac:false,inf:1,_id:arc-srp_<ei>_130,_pms:s,_fmt:pc
```

`start` is 30 for page 4, 40 for page 5, and so on. The number after `srp_<ei>_1` is the same as `start`.

The script does it in two steps:

1. **One real search in Chrome.** Google checks the first search with JavaScript, so plain HTTP gets nothing. [Patchright](https://github.com/Kaliiiiiiiiii-Vinyzu/patchright) opens Chrome off the screen with an empty profile, searches once, and closes it. The script keeps the cookies and `ei`, the ID of that results page.
2. **Every page with plain HTTP.** [curl_cffi](https://github.com/lexiforest/curl_cffi) sends the loader's request with those cookies, 5 pages at a time.

If Google asks for a CAPTCHA, the Chrome window comes onto the screen. Solve it and the script continues.

## What didn't work

- `start=30`, even with the page token (`sstk`) from Google's own links: sign-in page.
- Clicking from page 1 to page 4 by hand: sign-in page.
- Headless Chrome, or Chrome driven by plain Playwright: CAPTCHA.
- `curl_cffi` without the Chrome search: empty answer.

## Limits

- **Positions are close, not exact.** For one query, 29 to 31 of the 39 sites a normal Chrome window showed on pages 3 to 7 were on the same page here. Two runs in a row gave the same pages 1 and 2, and small differences after that.
- **Tested on** Windows and Linux, with about 15 queries, from Tunisia and Saudi Arabia. Not tested on a Mac, or from the EU, where Google shows a cookie dialog first. The script is written to reject it.
- **Many searches bring CAPTCHAs.**
- **It can stop working any day.** If it does, please open an issue.
- Google's terms restrict automated access. This is for learning; how you use it is your responsibility.

Not affiliated with Google. [MIT license](LICENSE).
