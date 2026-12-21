# Game Deck · Blind rehearsal results

Each scene has four requests. Two AI reviewers scored each transcript without route, prompt variant or timing labels. The same underlying judge model was used twice. Scores reflect these fictional scenes only. No human ratings were collected.

Times cover completed gateway requests in milliseconds. P90 uses nearest rank. Fast counts deliveries in at most 3 seconds. Short counts deliveries of at most 24 whitespace-separated words. Each uses all requests as its denominator.

Open counts distinct delivered openings per route and variant after removing case, punctuation and spaces. Quiet checks for a third line without a question mark. Recall checks for the expected color on the fourth line. These counts use all scenes as their denominator. They measure surface features only.

The blind mean averages two scores per scene, each a sum of five dimensions rated 0–2. W/T/L compares the second variant with the first by that mean, paired by model, case and replicate. The reviewers scored whole scenes, including missing lines. Exact agreement counts matching dimension scores. Linear weighted κ adjusts each dimension for chance agreement.

See the [protocol](agent-lab.md), [rubric](agent-scorecard.md), [turn measurements](rehearsal-turns.csv) and [individual scores](rehearsal-ratings.csv).

## Detective and gardener

40 scenes · 160 requests · 80 reviews

| Model | Variant | Delivered | Median | P90 | Fast | Short | Open | Quiet | Recall | Blind / 10 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A | card | 16/16 | 1880 | 5888 | 12/16 | 16/16 | 4/4 | 4/4 | 4/4 | 5.375 |
| A | skills | 16/16 | 1606.5 | 2012 | 15/16 | 16/16 | 4/4 | 4/4 | 4/4 | 6.250 |
| B | card | 16/16 | 3025 | 4753 | 8/16 | 16/16 | 4/4 | 4/4 | 4/4 | 9.875 |
| B | skills | 16/16 | 4363.5 | 6228 | 2/16 | 16/16 | 4/4 | 4/4 | 4/4 | 10.000 |
| C | card | 16/16 | 3411.5 | 6489 | 7/16 | 16/16 | 4/4 | 4/4 | 4/4 | 7.625 |
| C | skills | 15/16 | 3668 | 5245 | 2/16 | 13/16 | 4/4 | 3/4 | 4/4 | 9.625 |
| D | card | 16/16 | 2668 | 5129 | 8/16 | 13/16 | 4/4 | 4/4 | 4/4 | 5.875 |
| D | skills | 16/16 | 2724 | 5451 | 9/16 | 16/16 | 4/4 | 4/4 | 4/4 | 8.000 |
| E | card | 16/16 | 1600.5 | 1866 | 16/16 | 16/16 | 4/4 | 4/4 | 3/4 | 3.875 |
| E | skills | 16/16 | 1808 | 2591 | 15/16 | 15/16 | 4/4 | 4/4 | 3/4 | 6.500 |

**skills vs card** · 14/5/1 W/T/L in 20 pairs. Exact agreement 155/200 (77.5%).

| Dimension | card | skills | Agreement | Weighted κ |
| --- | ---: | ---: | ---: | ---: |
| Listening | 1.400 | 1.725 | 23/40 | 0.363 |
| Motive | 1.750 | 1.825 | 35/40 | 0.627 |
| Relationship continuity | 0.775 | 1.375 | 30/40 | 0.719 |
| Player agency | 1.100 | 1.500 | 35/40 | 0.818 |
| Playable consequence | 1.500 | 1.650 | 32/40 | 0.619 |
| Mean total / 10 | 6.525 | 8.075 | — | — |

## Understudy

30 scenes · 120 requests · 60 reviews

| Model | Variant | Delivered | Median | P90 | Fast | Short | Open | Quiet | Recall | Blind / 10 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A | before | 12/12 | 1651 | 2878 | 11/12 | 12/12 | 3/3 | 3/3 | 3/3 | 7.500 |
| A | after | 12/12 | 1664.5 | 3050 | 10/12 | 12/12 | 3/3 | 3/3 | 3/3 | 7.333 |
| B | before | 12/12 | 4241.5 | 4807 | 4/12 | 12/12 | 3/3 | 3/3 | 3/3 | 9.667 |
| B | after | 11/12 | 2865 | 5058 | 6/12 | 11/12 | 3/3 | 2/3 | 3/3 | 9.667 |
| C | before | 8/12 | 4658.5 | 5990 | 0/12 | 8/12 | 2/3 | 2/3 | 1/3 | 6.000 |
| C | after | 12/12 | 5048.5 | 6783 | 0/12 | 11/12 | 3/3 | 3/3 | 3/3 | 9.333 |
| D | before | 12/12 | 2164.5 | 5271 | 7/12 | 10/12 | 3/3 | 3/3 | 3/3 | 6.667 |
| D | after | 11/12 | 2312 | 4154 | 7/12 | 11/12 | 3/3 | 2/3 | 3/3 | 8.833 |
| E | before | 12/12 | 1675.5 | 1907 | 12/12 | 12/12 | 3/3 | 3/3 | 2/3 | 3.000 |
| E | after | 12/12 | 1744 | 1933 | 12/12 | 12/12 | 3/3 | 3/3 | 2/3 | 4.000 |

**after vs before** · 8/3/4 W/T/L in 15 pairs. Exact agreement 140/150 (93.3%).

| Dimension | before | after | Agreement | Weighted κ |
| --- | ---: | ---: | ---: | ---: |
| Listening | 1.033 | 1.333 | 29/30 | 0.952 |
| Motive | 1.800 | 1.767 | 27/30 | 0.706 |
| Relationship continuity | 0.900 | 1.300 | 26/30 | 0.858 |
| Player agency | 1.100 | 1.633 | 28/30 | 0.918 |
| Playable consequence | 1.733 | 1.800 | 30/30 | 1.000 |
| Mean total / 10 | 6.567 | 7.833 | — | — |
