# Market Atlas | College-town home sales

[Open the interactive report](https://arthurkim783.github.io/Campus-Town-Home-Sales-Site/)

Market Atlas compares 35,442 recorded home sales across 18 cities and 11 campus areas. The records span March 27, 2023 through March 25, 2026. The two endpoint years have partial coverage.

- **[Market trends](https://arthurkim783.github.io/Campus-Town-Home-Sales-Site/#q1)** cover city prices and rankings, annual changes, time to contract and property taxes (Q1–Q6).
- **[Buyer scenarios](https://arthurkim783.github.io/Campus-Town-Home-Sales-Site/#q7)** let you change bedroom counts, price limits, city, year and campus to explore affordability, selling speed, seasonal activity and proximity (Q7–Q10).
- **[Explore the market](https://arthurkim783.github.io/Campus-Town-Home-Sales-Site/#explore)** filters sales by city, year, exact bedroom count, basement status, price and distance. Choose a map pin or directory row, sort the results, or copy the filter link. The separate city comparison uses all qualifying prices.
- **[Insights](https://arthurkim783.github.io/Campus-Town-Home-Sales-Site/#insights)** examine how missing dates affect time on market and reflect on working with a coding agent.

## How the numbers work

Each listing counts separately. The usual price range is $10,000 through $5,000,000, inclusive. Q2, the first Q3 ranking and Q9 use all prices. Q8 and Q10 accept custom amounts beyond the price range and count only eligible sales. Days on market run from listing to contract. Missing dates exclude a sale from timing calculations only. Distances are straight-line miles to a campus landmark.

See [Data and methods](https://arthurkim783.github.io/Campus-Town-Home-Sales-Site/#methods) and the [dataset description](docs/data_description_sheet.md) for details. The College-town home sales dataset, version 1.0, comes from the University of Illinois-Deloitte Foundation Center for Business Emerging Technologies.

## Development

I built Market Atlas with ChatGPT Codex using HTML, CSS and JavaScript. I reviewed the questions individually, chose chart designs and checked the results against the source data. The browser decompresses the bundled sales records and computes the answers as you interact with the page. The site includes light and dark themes and uses local fonts and map geometry.

GitHub Pages publishes the repository root through [GitHub Actions](.github/workflows/pages.yml). No build step is required. To preview locally, run `python3 -m http.server 8000` in the repository root and open [localhost](http://localhost:8000/).

Run `python3 scripts/build.py` to regenerate the sales bundle, `python3 scripts/map.py` to rebuild the state outlines, and `python3 scripts/check.py` to independently calculate reference results. See the [script guide](scripts/README.md) and [development log](AGENT_LOG.md).

## Credits

- State boundaries come from [PublicaMundi](https://github.com/PublicaMundi/MappingAPI/blob/master/data/geojson/us-states.json). Each city pin uses the median latitude and longitude of its sales.
- DM Sans and Source Serif 4 are distributed under the SIL Open Font License. See the [DM Sans license](OFL.txt) and [Source Serif 4 license](SourceSerif4-OFL.txt).
