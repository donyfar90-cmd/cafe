from PIL import Image, ImageDraw
from pathlib import Path
sizes=[48,72,96,144,192,512]
for size in sizes:
    im=Image.new('RGBA',(size,size),(8,120,78,255)); d=ImageDraw.Draw(im)
    # inset rounded tile with warm shopping basket symbol, vector-like
    m=size*.09; d.rounded_rectangle((m,m,size-m,size-m),radius=size*.22,fill=(12,151,96,255))
    # basket
    x=size*.22; y=size*.40; w=size*.56; h=size*.32
    d.rounded_rectangle((x,y,x+w,y+h),radius=size*.07,fill=(255,255,255,255))
    d.line((x+size*.08,y-size*.13,x+w-size*.08,y-size*.13),fill=(255,255,255,255),width=max(2,int(size*.07)))
    d.line((x+size*.13,y-size*.12,x+size*.22,y+size*.18),fill=(255,255,255,255),width=max(2,int(size*.05)))
    d.line((x+w-size*.13,y-size*.12,x+w-size*.22,y+size*.18),fill=(255,255,255,255),width=max(2,int(size*.05)))
    # green dividers on basket
    for i in range(1,4):
        xx=x+w*i/4; d.line((xx,y+size*.03,xx-size*.02,y+h-size*.04),fill=(8,120,78,255),width=max(1,int(size*.025)))
    # wheels
    r=size*.045
    for xx in [x+size*.14,x+w-size*.14]:d.ellipse((xx-r,y+h+size*.02,xx+r,y+h+size*.02+2*r),fill=(255,255,255,255))
    im.save(f'assets/icons/toko-{size}.png')
