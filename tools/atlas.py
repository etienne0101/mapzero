"""Prepare local geodata from unzipped Natural Earth and Terrarium tiles."""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
import struct,sys
root=Path(sys.argv[1])
out=Path(__file__).resolve().parents[1]/'game'/'atlas'
w,h=8192,4096
def paths(key):
    with next(root.glob('ne_10m_'+key+'.shp')).open('rb') as f:
        f.seek(100)
        while rec:=f.read(8):
            data=f.read(struct.unpack('>ii',rec)[1]*2)
            if data[:4]==bytes(4):continue
            n,count=struct.unpack_from('<ii',data,36)
            indices=np.frombuffer(data,'<i4',n,44).tolist()+[count]
            xy=np.frombuffer(data,'<f8',count*2,44+n*4).reshape(-1,2)
            xy=(xy+[180,-90])*[w/360,-h/180]
            for i,j in zip(indices,indices[1:]):
                yield xy[i:j]
mask=Image.new('L',(w*4,h*4))
draw=ImageDraw.Draw(mask)
for key,fill in [('land',255),('lakes',0)]:
    for ring in paths(key):
        if key=="land" and np.max(np.abs(ring-[4096,2048]))<1:continue
        area=np.sum(np.diff(ring[:,0])*(ring[:-1,1]+ring[1:,1]))
        draw.polygon((ring*4).flatten().tolist(),fill if area<0 else 255-fill)
mask=mask.resize((w,h),Image.Resampling.LANCZOS)
rivers=Image.new('L',(w*3,h*3))
draw=ImageDraw.Draw(rivers)
for line in paths('rivers_lake_centerlines'):
    draw.line((line*3).flatten().tolist(),255,3)
rivers=rivers.resize((w,h),Image.Resampling.LANCZOS)
base=Image.open(next(root.glob('NE*/*.tif'))).convert('RGB').resize((w,h),Image.Resampling.LANCZOS)
# Keep the cartographic tint separate from height, which drives light and depth.
base.save(out/'earth.jpg',quality=92,subsampling=0)
mask.save(out/'land.png')
rivers.save(out/'rivers.png')
dem=np.empty((4096,4096),np.float32)
for y in range(16):
    for x in range(16):
        tile=np.array(Image.open(root/f'4-{x}-{y}.png'),np.float32)
        dem[y*256:(y+1)*256,x*256:(x+1)*256]=tile[:,:,0]*256+tile[:,:,1]+tile[:,:,2]/256-32768
lat=(.5-(np.arange(2048)+.5)/2048)*np.pi
iy=np.clip((1-np.arcsinh(np.tan(lat))/np.pi)*2048-.5,0,4094)
i=iy.astype(int)
heights=(dem[i]+(dem[i+1]-dem[i])*(iy-i)[:,None]).astype('<i2')
heights[abs(lat)>np.deg2rad(85)]=0
heights.tofile(out/'elevation-metres.bin')
Image.fromarray(np.clip(128+heights.astype(float)/50,0,255).astype('uint8')).save(out/'heightmap.png')
for lon,lat in [(9.4,46.15),(-73.6,45.5),(0,0),(86.92,27.98),(-43,-10),(31,30),(10,45),(-110,40)]:
    x,y=int((lon+180)*w/360),int((90-lat)*h/180)
    print(lon,lat,mask.getpixel((x,y)),heights[y//2,x//2],base.getpixel((x,y)))
