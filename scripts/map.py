import json,csv,statistics,collections
from urllib.request import urlopen
states=json.load(urlopen('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json'))
def xy(lon,lat):return (round((lon+126)*14),round((51-lat)*19))
svg='<svg class="map" viewBox="0 0 850 525">'
for f in states['features']:
 if f['properties']['name'] in ['Alaska','Hawaii','Puerto Rico']:continue
 g=f['geometry']
 for p in g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]:
  svg+='<path d="M'+' '.join('%s,%s'%xy(*v) for v in p[0])+'Z"/>'
cities=collections.defaultdict(list)
for r in csv.DictReader(open('data/college_town_home_sales.csv')):cities[r['city']+', '+r['state']].append((float(r['longitude']),float(r['latitude'])))
used=[]
for i,(name,a) in enumerate(sorted(cities.items())):
 x,y=xy(*map(statistics.median,zip(*a)))
 X,Y=min(((u,v) for u in range(x-80,x+81,4) for v in range(y-80,y+81,4) if all((u-j)**2+(v-k)**2>36**2 for j,k in used)),key=lambda z:(z[0]-x)**2+(z[1]-y)**2)
 used.append((X,Y))
 svg+=f'<g id="pin{i}" tabindex="0" role="button" aria-label="{name}"><title>{name}</title><line x1="{x}" y1="{y}" x2="{X}" y2="{Y}"/><circle cx="{X}" cy="{Y}" r="17"/><text x="{X}" y="{Y+6}">{i+1}</text></g>'
open('map.js','w').write('const map='+json.dumps(svg+'</svg>'))
