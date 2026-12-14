# Reproducing Market Atlas

Run these commands from the repository root with Python 3. The scripts use the standard library. GitHub Pages serves the committed files directly.

| Command | Purpose |
| --- | --- |
| `python3 scripts/build.py` | Read the original CSV and write the columns the site uses to `sales.js`, compressed with gzip and encoded as Base64. |
| `python3 scripts/map.py` | Download [PublicaMundi state boundaries](https://github.com/PublicaMundi/MappingAPI/blob/master/data/geojson/us-states.json) and write the SVG outlines to `map.js`. This step requires internet access. City coordinates and clusters are calculated separately in `app.js`. |
| `python3 scripts/check.py` | Query the supplied SQLite database and print reference values for Q1–Q10 in order, then the missing-date comparison for Insights. Compare the output with the report at its default settings. |

Keep the five original data files unchanged. If a generator changes, review and commit its output with the script. For the data definitions and known limitations, see the [data description sheet](../docs/data_description_sheet.md).
