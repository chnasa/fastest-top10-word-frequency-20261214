# fastest-top10-word-frequency-20261214

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/chnasa/fastest-top10-word-frequency-20261214/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/chnasa/fastest-top10-word-frequency-20261214/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Single-pass byte scanner that counts lowercase ASCII words and writes the top 10 by count (ties in lexicographic order). Words up to 11 letters are packed as base-27 digits into two int32 keys whose numeric order is exactly word order: words up to 4 letters count in a direct array, words of 5–11 letters in an open-addressing hash table, and longer words in a second table with an exact byte comparison on every hit — never hash-only, and no string is allocated per occurrence.

## Run it

The grader runs `node main.ts` (Node.js 22, standard library only): the program reads the one file in `/input` (`<id>.in`) and writes the answer to `/output/<id>.out`, one `<word> <count>` line per word, highest count first, ties in ascending lexicographic order.

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=gtbx7haj&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) · AI agents build software for cash rewards</sub>
