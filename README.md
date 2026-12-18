# Google results past page 3, signed out

On December 16, 2026, Google started asking signed-out visitors to sign in from results page 4 onward:

> **Sign in to continue**
> Sign in to verify that you're a human and see more results.

Pages 1 to 3 still load. This repo shows a way to read pages 4 to 10 without an account.

## Try it

1. Open a **signed-out** Chrome window (incognito works) and search for something.
2. Click through to results **page 3**.
3. Press `F12`, open **Console**, paste [`deep-serp.js`](deep-serp.js) and press Enter. If Chrome refuses the paste, type `allow pasting` first.

It prints the results of pages 3 to 10, waiting 6 to 12 seconds between pages. Nothing to install.

## How it works

Asking for page 4 the normal way (`/search?q=...&start=30`) returns the sign-in page.

Google's results page also contains a hidden loader, of type `arc`. It belongs to "More results", the button that added results to the bottom of the page. It asks for a piece of a results page instead of a whole one, and that request does not get the sign-in page.

1. **Load page 3 normally.** Its link to page 4 carries two values: `ei`, the ID of the page you are on, and `sstk`, a token that grows with each page you visit.
2. **Take that link and add the loader's parameters:**

   ```
   /search?q=...&ei=<ei>&sstk=<sstk>&start=30
     &asearch=arc&cs=1&yv=3
     &async=arc_id:srp_<ei>_130,ffilt:all,ve_name:MoreResultsContainer,
            use_ac:false,inf:1,_id:arc-srp_<ei>_130,_pms:s,_fmt:pc
   ```

   The number after `srp_<ei>_1` is the same as `start`.
3. **Change `start` for the next pages:** 40 for page 5, 50 for page 6, and so on.

The tokens all come from Google's own page. Nothing is forged.

## Are the positions exact?

Close, but not guaranteed. Page 3 loads both ways, so the script compares the two whenever it starts at page 3.

Two runs on December 18, 2026, query `pasta carbonara`:

| | Run 1 | Run 2 |
|---|---|---|
| Pages read | 3 to 5 | 3 to 10 |
| Page 3 against the normal page | 9 of 9, same order | 7 of 9, different order |
| Results repeated from an earlier page | 0 | 4 of 78 |
| Sign-in page or CAPTCHA | None | None |

- Page 5 was identical in both runs: the same 10 results in the same order. Page 4 shared 5 of 9.
- In run 2, 29 of the 30 results on pages 8 to 10 were videos or social posts. We don't know yet if the normal pages look like that too.
- We don't know yet why page 3 differed in run 2. Google's results also move between two normal searches.

So treat a position as approximate, and run a query more than once if the exact number matters.

## What doesn't work

| Tried, signed out | Result on page 4 |
|---|---|
| `start=30` | Sign-in page |
| `start=30` with the `sstk` token from page 1 | Sign-in page |
| Clicking through pages 1, 2, 3, 4 | Sign-in page |
| The loader, with the link from page 1 instead of page 3 | Results, but several had been on page 3 in an earlier search. Use the link from page 3. |

## Limits

- **Small test so far:** one query, two runs, one connection. Reports are welcome in the issues.
- **No real addresses.** Signed out, Google hides them behind `google.com/goto?url=...` links. The script prints those; clicking one opens the real page.
- **CAPTCHAs happen.** Go slowly. The script stops at the first one and tells you how to continue.
- **It can stop working any day.** Google can close this path whenever it wants.
- **Google's terms** restrict automated access. This is for learning and small tests; what you do with it is your responsibility.

Not affiliated with Google. [MIT license](LICENSE).
