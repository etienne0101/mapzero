"""python3 scripts/regions.py ne_10m_admin_1_states_provinces.zip
Natural Earth 1:10m, public domain. Requires pyshp and shapely.
"""
import shapefile,sys,json
from shapely.geometry import shape
from shapely.ops import unary_union
# Millidegrees already used by the survey. Delta encode each axis,
# zigzag signed steps and write 5 bits per printable character.
def encode(coords):
    previous=[0,0]
    out=[]
    for j,v in enumerate(coords):
        x=round(v*1000)
        step=x-previous[j%2]
        previous[j%2]=x
        value=(step<<1)^(step>>31)
        while value>=32:
            out.append(chr(63+32+(value&31)))
            value>>=5
        out.append(chr(63+value))
    return ''.join(out)

groups={}
for rec in shapefile.Reader(sys.argv[1]).iterShapeRecords():
    r=rec.record
    iso=r.iso_a2
    if iso not in 'AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA TR GE AM US CA MX BR AR UY CL PE BO EC CO VE PY GY SR BZ CR CU DO SV GT HT HN NI PA BS JM TT BB GD LC VC DM AG KN PR GL FO EG IN TH JP CN NP LK KH MM VN ID MY MA TN DZ SA IR IQ JO PK BD AE KR LA BT'.split():continue
    key=r.iso_3166_2 if iso in ['US','CA','FR','ES','IT','DE','GB'] else iso
    g=shape(rec.shape.__geo_interface__)
    groups.setdefault(key,[]).append(g.simplify(.012))
out=[]
for k,L in groups.items():
    g=unary_union(L).simplify(.026)
    for p in getattr(g,'geoms',[g]):
        if p.area<.001 and len(getattr(g,'geoms',[]))>1:continue
        out.append([k,*[round(v,3) for v in p.bounds],encode([round(v,3) for pt in p.exterior.coords for v in pt])])
with open('public/regions.json','w') as f:json.dump(out,f,separators=(',',':'))
