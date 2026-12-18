# Google results past page 3, signed out

On December 16, 2026, Google started asking signed-out visitors to sign in from results page 4 onward:

> **Sign in to continue**
> Sign in to verify that you're a human and see more results.

This script reads pages 1 to 10 without an account, in about 30 seconds.

## Try it

You need Python 3.10 or newer, and Google Chrome.

```
pip install patchright curl_cffi
python deep_serp.py "pasta carbonara"
```

A Chrome window opens for about 3 seconds, then closes. The script prints the title and site of every result.

| Command | What it does |
|---|---|
| `python deep_serp.py "pasta carbonara"` | Pages 1 to 10 |
| `python deep_serp.py "pasta carbonara" 5` | Pages 1 to 5 |
| `python deep_serp.py "pasta carbonara" --links` | Adds the real address of each result. Takes a few minutes. |

If Google asks for a CAPTCHA on the first search, solve it in that window and the script continues.

## How it works

Asking for page 4 the normal way (`/search?q=...&start=30`) returns the sign-in page.

Google's results page also contains a hidden loader, of type `arc`. It belongs to "More results", the button that added results to the bottom of the page. It asks for a piece of a results page instead of a whole one, and that request does not get the sign-in page.

1. **Page 1, in Chrome.** Google checks the first search with JavaScript, so plain HTTP gets no results. [Patchright](https://github.com/Kaliiiiiiiiii-Vinyzu/patchright) opens your Chrome with a fresh, signed-out profile, does that one search and closes it.
2. **Take two things from it:** the cookies, and `ei`, the ID of that results page. It is in every page link.
3. **Every other page, with plain HTTP.** [`curl_cffi`](https://github.com/lexiforest/curl_cffi) sends the loader's request with those cookies:

   ```
   /search?q=pasta+carbonara&ei=<ei>&start=30
     &asearch=arc&cs=1&yv=3
     &async=arc_id:srp_<ei>_130,ffilt:all,ve_name:MoreResultsContainer,
            use_ac:false,inf:1,_id:arc-srp_<ei>_130,_pms:s,_fmt:pc
   ```

   `start` is 30 for page 4, 40 for page 5, and so on. The number after `srp_<ei>_1` is the same as `start`.

**Real addresses.** Signed out, Google hides them behind `google.com/goto?url=...` links. With `--links`, the script asks for each link and reads where it redirects. About 12 quick requests are fine, then Google holds you off for a while, which is why this part is slow.

## Are the positions exact?

Close, but not guaranteed. Tests on December 18, 2026:

- **In a normal Chrome window**, the loader's page 3 was compared with the real page 3 for `pasta carbonara`. First run: 9 of 9 results, same order. Second run: 7 of 9, different order.
- **This script against that Chrome window**, same query, later that day: 30 of the 39 sites Chrome showed on pages 3 to 7 were on the same page.
- **Pages 8 to 10 were almost only videos**, in Chrome and in the script.

Google's results also move between two normal searches. If the exact number matters, run a query more than once.

One surprise: in an automated session, Google's *normal* pages 2 and 3 did not match Chrome, while the loader did. That is why the script uses the loader from page 2.

## What doesn't work

| Tried, signed out | Result on page 4 |
|---|---|
| `start=30` | Sign-in page |
| `start=30` with Google's own `sstk` page token | Sign-in page |
| Clicking through pages 1, 2, 3, 4 | Sign-in page |

Other ways to do the first search, same day, same connection:

| Tool | Result |
|---|---|
| Patchright with Chrome, visible window | Works, page 1 in 2 to 3.3 seconds (5 runs) |
| [Camoufox](https://github.com/daijro/camoufox), hidden | Works, 3.6 to 4.5 seconds (4 runs), and needs its own browser download |
| Patchright with Chrome, hidden | CAPTCHA (1 run) |
| Playwright with Chrome, visible window | CAPTCHA (1 run) |
| [Lightpanda](https://github.com/lightpanda-io/browser) | Never passes the JavaScript check (1 run) |
| `curl_cffi` alone | The loader sends back an empty answer |

## Limits

- **Small test so far:** a handful of queries, one day, one home connection. Reports are welcome in the issues.
- **CAPTCHAs happen.** The more you search, the more you get.
- **It can stop working any day.** Google can close this path whenever it wants.
- **Google's terms** restrict automated access. This is for learning and small tests; what you do with it is your responsibility.

Not affiliated with Google. [MIT license](LICENSE).
