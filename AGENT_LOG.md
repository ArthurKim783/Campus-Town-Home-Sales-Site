# Agent log

## 2026-11-17: College-town median sale prices

- **Asked:**
  > Read AGENTS.md and docs/data_description_sheet.md first. Then show every median sale price on index.html rounded to whole dollars, in both the charts and table.
  >
  > Main has changed since your copy was made: it now has a bar chart over the table. Pull the latest main first, drop the chart you added, and only round the prices in the existing chart and table to whole dollars.
  >
  > Ok looks good, commit this change on a new branch, push it, and open a pull request into main.
  >
  > Can you do the remaining actions for me before I submit?

- **Agent produced:** Built the median price chart and table from the CSV, displaying whole-dollar USD values and excluding sales below $10,000. Opened PR #1, which was merged into `main`. In the submission-prep follow-up, replaced the README template text and completed this log entry.

- **Checked or changed:** The CSV has 35,402 sales at or above $10,000 across 18 cities. GitHub shows the repository is public, its About homepage points to the live site, and the Pages workflow after the merge succeeded. The user confirmed that the live site worked. Codex initially used a $1,000 cutoff and misread the guide's demo state as the user's repository state. The user caught the mismatch with screenshots: the guide's chart was from a separate example, while this repository had only the initial placeholder commit. The cutoff was changed to $10,000 to match the guide's stated rule and 35,402-row result.

## Final project · Market Atlas

- **Scope.** Reviewed the assignment and existing implementation with ChatGPT Codex. The final price rule adds a $5 million upper limit to the earlier minimum. This leaves 35,371 qualifying sales. Q2, the first Q3 ranking and Q9 use all prices.
- **Report.** Reviewed Q1–Q10 in separate rounds. The author chose the written answers, charts and controls, requested hollow median markers in Q2 and simplified Q3 to highlight the cities that changed rank. The full ranking remains available.
- **Insights.** Verified the impact of missing dates and retained genuine same-day contracts. The author reviewed the reflection and approved the example about the chart legend.
- **Explorer.** Added grouped filters, removable selections, shareable URLs, synchronized city pins and directory, and a dual-handle distance control. The author selected sage and ivory for the light theme and a charcoal-green dark theme.
- **Final review.** Separated buyer-entered budgets from the price eligibility rule in Q8 and Q10, added Source Serif 4 alongside DM Sans and adjusted chart labels. Used independent CSV calculations, SQLite queries and Chromium checks to review calculations and interactions.
