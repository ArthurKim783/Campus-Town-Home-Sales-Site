import json
from urllib.request import urlopen
states=json.load(urlopen('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json'))
def xy(lon,lat):return (round((lon+126)*14),round((51-lat)*19))
svg='<svg class="map" viewBox="0 0 850 525">'
for f in states['features']:
 if f['properties']['name'] in ['Alaska','Hawaii','Puerto Rico']:continue
 g=f['geometry']
 for p in g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]:
  svg+='<path d="M'+' '.join('%s,%s'%xy(*v) for v in p[0])+'Z"/>'
open('map.js','w').write('const map='+json.dumps(svg+'</svg>'))
