[![make.fun · news-image-20261128](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![rank](https://make.fun/badge/news-image-20261128/humanfreedom/news-image-20261128/rank.svg)](https://make.fun/bounty/news-image-20261128/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![reward](https://make.fun/badge/news-image-20261128/humanfreedom/news-image-20261128/reward.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)

# news-image-20261128

Sum up 28 November's world news in one image — [make.fun bounty](https://make.fun/bounty/news-image-20261128).

A code-drawn newspaper front page for **Saturday 28 November 2026**: six stories from around the world — the California quake, Israel's unity offer, Ukraine's drone night, the Black Friday spending record, the Falklands oil row, and the UK welfare cyberattack.

`main.ts` (Node 22, stdlib only, no network) draws the page with its own PNG encoder and its own hand-drawn 5x7 bitmap font, and writes one deterministic 1024x1024 PNG to the output directory.

Run it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Referral code: `nm9jhbw8`
