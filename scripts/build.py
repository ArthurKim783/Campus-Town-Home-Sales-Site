import csv,json,base64,gzip
with open('data/college_town_home_sales.csv') as f:
 rows=[[r[k] for k in 'city state university sale_price beds sale_date list_date contract_date tax_annual_amount miles_to_campus has_basement latitude longitude'.split()] for r in csv.DictReader(f)]
open('sales.js','w').write('const packed="'+base64.b64encode(gzip.compress(json.dumps(rows).encode(),mtime=0)).decode()+'";')
