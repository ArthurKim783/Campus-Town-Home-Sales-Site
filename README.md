# Market Atlas | College-town home sales

[Open Market Atlas](https://arthurkim783.github.io/Campus-Town-Home-Sales-Site/)

Compare 35,442 recorded sales across 18 cities and 11 campus areas. The first six questions examine prices, rankings, changes over time, contract speed and taxes. The next four let buyers change bedrooms, prices, city, year and campus. Explore filters the city map and sortable results separately.

Built with ChatGPT Codex using HTML, CSS and browser JavaScript. No server-side application or package installation is required. GitHub Pages serves the root via the included Actions workflow.

The browser decompresses a row-level projection of the original CSV and computes the answers on load. Run `python scripts/build.py` to regenerate sales.js and `python scripts/check.py` to check the default results independently against SQLite. The map script uses PublicaMundi state boundaries and median city coordinates. DM Sans is supplied under the SIL Open Font License.

[Dataset documentation](docs/data_description_sheet.md) · University of Illinois-Deloitte Foundation Center for Business Emerging Technologies, March 2026.
