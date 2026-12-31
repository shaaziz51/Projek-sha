"""Blender (bpy) shots and sprites. usage: python scene3d.py SHOT OUTDIR SCALE% SAMPLES [frames a-b]"""
import bpy, sys, math, os, random
import numpy as np
from mathutils import Vector, noise, Euler
HERE=os.path.dirname(os.path.abspath(__file__)); AS=os.path.join(HERE,'../assets/')
shot,out,scale,spp=sys.argv[1],os.path.abspath(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4])
rng=sys.argv[5] if len(sys.argv)>5 else None
os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection
sc.render.engine='CYCLES'; c=sc.cycles
c.device='CPU'; c.samples=spp; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
c.use_adaptive_sampling=True; c.adaptive_threshold=.05
c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=3; c.transparent_max_bounces=8
c.caustics_reflective=c.caustics_refractive=False
sc.render.use_persistent_data=True; sc.render.film_transparent=True
sc.view_settings.view_transform='Standard'
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_percentage=scale
def res(w,h): sc.render.resolution_x,sc.render.resolution_y=w,h
res(1080,1920)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
def world(rgb,s):
    b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    o=w.node_tree.nodes.get('World Output') or w.node_tree.nodes.new('ShaderNodeOutputWorld')
    w.node_tree.links.new(b.outputs[0],o.inputs[0]); b.inputs[0].default_value=(*rgb,1); b.inputs[1].default_value=s
def hexc(h):
    f=lambda v:(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4)
    return tuple(f(int(h[i:i+2],16)/255) for i in(0,2,4))
def mat(name,rgb,rough=.4,metal=0,coat=0,sss=0,bump=None,vary=0,mottle=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; p=nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=(*rgb,1); p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal; p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.08
    if sss: p.inputs['Subsurface Weight'].default_value=sss; p.inputs['Subsurface Radius'].default_value=(.3,.12,.05); p.inputs['Subsurface Scale'].default_value=.15
    tc=nt.nodes.new('ShaderNodeTexCoord')
    if mottle:
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=mottle[1]; n.inputs['Detail'].default_value=6
        r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].position=.68
        r.color_ramp.elements[0].color=(*rgb,1); r.color_ramp.elements[1].color=(*mottle[0],1)
        nt.links.new(tc.outputs['Object'],n.inputs['Vector']); nt.links.new(n.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],p.inputs['Base Color'])
    if bump:
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=bump[0]; n.inputs['Detail'].default_value=5
        b=nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump[1]; b.inputs['Distance'].default_value=.02
        nt.links.new(tc.outputs['Object'],n.inputs['Vector']); nt.links.new(n.outputs[0],b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal'])
    return m
def mesh(name,v,f,m=None,smooth=True,sub=0):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(map(float,x)) for x in v],[],f); me.update()
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if m: me.materials.append(m)
    o=bpy.data.objects.new(name,me); col.objects.link(o)
    if sub:
        s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    return o
def inst(o,loc,rot=(0,0,0),s=1):
    n=bpy.data.objects.new(o.name,o.data); col.objects.link(n); n.location=loc; n.rotation_euler=rot; n.scale=(s,)*3 if not hasattr(s,'__len__') else s
    return n
def area(loc,target,size,power,rgb=(1,1,1),sy=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.color=rgb; l.size=size
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('a',l); col.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); col.objects.link(cam); sc.camera=cam
def look(loc,tgt,lens=50,fstop=None,focus=None):
    cam.location=loc; cam.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); cam.data.lens=lens
    if fstop: cam.data.dof.use_dof=True; cam.data.dof.aperture_fstop=fstop; cam.data.dof.focus_distance=(Vector(focus or tgt)-Vector(loc)).length
def sphere(fn,nu=48,nv=24):
    v=[];f=[]
    for j in range(nv+1):
        th=math.pi*j/nv
        for i in range(nu):
            a=2*math.pi*i/nu; v.append(fn(math.sin(th)*math.cos(a),math.sin(th)*math.sin(a),math.cos(th)))
    for j in range(nv):
        for i in range(nu): f.append((j*nu+i,(j+1)*nu+i,(j+1)*nu+(i+1)%nu,j*nu+(i+1)%nu))
    return v,f
def lathe(name,prof,m,n=96):
    v=[];f=[]
    for r,z in prof:
        for i in range(n): a=2*math.pi*i/n; v.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(n): f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    return mesh(name,v,f,m)
# ---------- props
HIDE=(0,0,-900)
def bean():
    m=mat('bean',hexc('3a1c0e'),.34,coat=.25,bump=(9,.35),mottle=(hexc('6b3a1d'),2.2))
    def fn(x,y,z):   # flat side is +z, crease runs along x
        px,py,pz=x,y*.70,z*.46
        if z>0:
            pz*=.62
            yc=.05*math.sin(px*3.2); d=math.exp(-((py-yc)/.055)**2)*(1-abs(px)**6)
            pz-=.17*d; pz+=.05*math.exp(-((abs(py-yc)-.15)/.09)**2)*(1-px*px)
        return(px,py,pz)
    v,f=sphere(fn,128,64); o=mesh('bean',v,f,m); o.location=HIDE; return o
def leaf(name='leaf',rgb='2f7d2a',L=1,W=.42):
    m=mat(name,hexc(rgb),.35,coat=.2,mottle=(tuple(x*1.7 for x in hexc(rgb)),3))
    nx,ny=40,17; v=[];f=[]
    for i in range(nx):
        t=i/(nx-1); wd=W*math.sin(math.pi*t**.8)**.85*(1-.25*t)
        for j in range(ny):
            s=j/(ny-1)*2-1
            vein=.012*math.cos((t*9-abs(s)*1.6)*2*math.pi)*min(1,abs(s)*3)*(1-abs(s))
            v.append((t*L,s*wd*(1+.03*math.sin(t*50)),.10*abs(s)**1.5*W+.16*math.sin(t*2.6)*L-.02*math.exp(-(s/.06)**2)+vein))
    for i in range(nx-1):
        for j in range(ny-1): a=i*ny+j; f.append((a,a+ny,a+ny+1,a+1))
    o=mesh(name,v,f,m); o.location=HIDE; return o
def cherry():
    m=mat('cherry',hexc('a00d1e'),.2,coat=.6,sss=.15,mottle=(hexc('d0202a'),1.3))
    def fn(x,y,z):
        r=1-.10*math.exp(-((1-z)/.03)); return(x*.9*r,y*.9*r,z*r-(.14*math.exp(-((1-z)/.012))))
    v,f=sphere(fn,64,48); o=mesh('cherry',v,f,m); o.location=HIDE; return o
def cup(rgb,rough=.18,liquid='3b1a0c',level=1.28,foam=None):
    """origin at base; rim radius 1.05, height 1.5"""
    m=mat('cup',hexc(rgb),rough,coat=.5)
    prof=[(0,.06),(.5,.06),(.52,0),(.62,0),(.66,.05),(.82,.28),(.95,.62),(1.02,1.0),(1.05,1.46),(1.045,1.495),(1.02,1.51),(.995,1.495),(.985,1.45),(.955,1.0),(.88,.62),(.75,.32),(.55,.16),(0,.14)]
    # densify
    P=np.array(prof); t=np.arange(len(P)); tt=np.linspace(0,len(P)-1,140)
    from scipy.interpolate import PchipInterpolator as Pc
    prof=list(zip(np.maximum(Pc(t,P[:,0])(tt),0),Pc(t,P[:,1])(tt)))
    e=bpy.data.objects.new('cupgrp',None); col.objects.link(e)
    a=lathe('cup',prof,m); a.parent=e
    cu=bpy.data.curves.new('h','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.085; cu.bevel_resolution=8; cu.resolution_u=24
    sp=cu.splines.new('NURBS'); pts=[(.95,1.25),(1.2,1.36),(1.62,1.28),(1.66,.85),(1.45,.5),(1.1,.42),(.8,.40)]
    sp.points.add(len(pts)-1)
    for q,(x,z) in zip(sp.points,pts): q.co=(x,0,z,1)
    sp.use_endpoint_u=True; sp.order_u=4; cu.materials.append(m)
    h=bpy.data.objects.new('h',cu); col.objects.link(h); h.parent=e
    lm=mat('liq',hexc(liquid),.06 if not foam else .22,coat=.6,mottle=(hexc(foam),2.4) if foam else None,bump=(5,.05))
    R=.975; v=[(0,0,level)];f=[];n=96
    for k,r in enumerate(np.linspace(.03,R,30)):
        for i in range(n): an=2*math.pi*i/n; v.append((r*math.cos(an),r*math.sin(an),level+(.02*max(0,(r-R+.06)/.06)**2)))
    for i in range(n): f.append((0,1+i,1+(i+1)%n))
    for k in range(29):
        for i in range(n): f.append((1+k*n+i,1+(k+1)*n+i,1+(k+1)*n+(i+1)%n,1+k*n+(i+1)%n))
    l=mesh('liq',v,f,lm); l.parent=e
    return e,l
def saucer(rgb): return lathe('saucer',[(0,.0),(.7,0),(.75,.03),(1.2,.12),(1.62,.22),(1.66,.25),(1.62,.27),(1.2,.17),(.75,.09),(0,.08)],mat('sau',hexc(rgb),.18,coat=.5))
def pouch(img,H=5.0,bulge=.42,gloss=.38,em=.28):
    im=bpy.data.images.load(AS+img+'.png'); W=H*im.size[0]/im.size[1]
    m=bpy.data.materials.new(img); m.use_nodes=True; nt=m.node_tree; p=nt.nodes['Principled BSDF']
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; t.extension='CLIP'; t.interpolation='Cubic'
    nt.links.new(t.outputs[0],p.inputs['Base Color']); nt.links.new(t.outputs[0],p.inputs['Emission Color'])
    mr=nt.nodes.new('ShaderNodeMath'); mr.operation='GREATER_THAN'; mr.inputs[1].default_value=.6
    nt.links.new(t.outputs[1],mr.inputs[0]); nt.links.new(mr.outputs[0],p.inputs['Alpha'])
    p.inputs['Emission Strength'].default_value=em; p.inputs['Roughness'].default_value=gloss; p.inputs['Specular IOR Level'].default_value=.35
    n=60; e=bpy.data.objects.new('pouch',None); col.objects.link(e)
    for side in(1,-1):
        v=[];f=[];uv=[]
        for j in range(n+1):
            for i in range(n+1):
                u,q=i/n,j/n; x=u*2-1
                env=max(0,1-abs(x)**2.6)**.7*min(1,(1-q)/.45)**.8*(.75+.25*min(1,q/.1))
                wr=noise.noise(Vector((u*3,q*4,side*3)))*.05*env
                v.append(((u-.5)*W,-side*(bulge*env+wr+.004),q*H)); uv.append((u,q))
        for j in range(n):
            for i in range(n):
                a=j*(n+1)+i; f.append((a,a+1,a+n+2,a+n+1) if side==1 else (a,a+n+1,a+n+2,a+1))
        o=mesh('pf',v,f,m); l=o.data.uv_layers.new()
        for lp in o.data.loops: l.data[lp.index].uv=uv[lp.vertex_index]
        o.parent=e
    return e
def podium(rgb,r,h,z,rough=.35,coat=.2,y=0,x=0):
    b=.05; o=lathe('pod',[(0,z),(r-b,z),(r-b*.3,z-b*.3),(r,z-b),(r,z-h)],mat('pod',hexc(rgb),rough,coat=coat),160)
    # hard cap so smooth shading stays flat on top
    o.location=(x,y,0); return o
def scatter(ob,n,box,s,seed,avoid=(),z=0,lie=True):
    r=random.Random(seed); P=[]
    for _ in range(n*60):
        if len(P)>=n: break
        x=r.uniform(box[0],box[1]); y=r.uniform(box[2],box[3])
        if any((x-a)**2+(y-b)**2<q*q for a,b,q in avoid) or any((x-a)**2+(y-b)**2<(1.35*s)**2 for a,b in P): continue
        P.append((x,y)); flip=r.random()<.5
        inst(ob,(x,y,z+(.46 if flip else .32)*s),(math.pi*(not flip)*1+r.uniform(-.25,.25),r.uniform(-.25,.25),r.uniform(0,6.28)) if lie else (r.uniform(0,6),r.uniform(0,6),r.uniform(0,6)),s)
def ease(t): t=max(0,min(1,t)); return 1-(1-t)**3
def frames(n,fn):
    a,b=(map(int,rng.split('-')) if rng else (0,n-1))
    import time
    for i in ([k for k in range(a,b+1) if n not in(113,150) or k<48 or k%4==0 or k==n-1]):
        p=f'{out}/{i:04d}.png'
        if os.path.exists(p): continue
        fn(i); sc.render.filepath=p; t=time.time(); bpy.ops.render.render(write_still=True); print('FRAME',shot,i,round(time.time()-t,1),flush=True)

if shot=='beans':
    res(300,300); world((1,.9,.8),.35); b=bean(); b.location=(0,0,0)
    area((-3,-3,4),(0,0,0),2.5,330,(1,.9,.78)); area((3,2,1),(0,0,0),2,260,(1,.6,.35)); look((0,-6,0),(0,0,0),85)
    def fn(i): a=i/48*2*math.pi; b.rotation_euler=(a,.5+.5*math.sin(a),a)
    frames(48,fn)
elif shot=='cherry':
    res(500,500); world((1,.95,.9),.5); o=cherry(); o.location=(0,0,0); o.rotation_euler=(.9,.3,0)
    area((-3,-3,4),(0,0,0),2.5,300); area((3,1,-1),(0,0,0),2,80,(1,.6,.4)); look((0,-6,0),(0,0,0),80); frames(1,lambda i:0)
elif shot=='leaf':
    res(700,500); world((1,1,.95),.6); o=leaf(); o.location=(-.5,0,-.1); o.rotation_euler=(1.15,0,.15)
    area((-3,-3,4),(0,0,0),2.5,160); look((0,-6,0),(0,0,0),170); frames(1,lambda i:0)
elif shot=='herbs':
    res(800,800); world((1,.97,.92),.55); area((-3,-4,4),(0,0,0),2.5,380,(1,.96,.9)); area((3,2,2),(0,0,0),2,200,(1,.85,.65)); look((0,-8,0),(0,0,0),95)
    groups=[]
    def grp(objs):
        e=bpy.data.objects.new('g',None); col.objects.link(e)
        for o in objs: o.parent=e
        groups.append((e,objs)); return e
    def root(pts,r0,r1,m,seed):   # tapered wiggly root
        cu=bpy.data.curves.new('r','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=8; cu.resolution_u=20; cu.use_fill_caps=True
        sp=cu.splines.new('NURBS'); sp.points.add(len(pts)-1); sp.order_u=3; sp.use_endpoint_u=True; rr=random.Random(seed)
        for k,(q,p) in enumerate(zip(sp.points,pts)):
            t=k/(len(pts)-1); q.co=(*p,1); q.radius=(r0+(r1-r0)*t**.7)*rr.uniform(.88,1.12)*(1 if seed not in(1,2,3,4,5) or 0<t<1 else .15)
        cu.materials.append(m); o=bpy.data.objects.new('r',cu); col.objects.link(o); return o
    def rings(rgb,rgb2):
        m=mat('root',hexc(rgb),.62,sss=.08,mottle=(hexc(rgb2),2.5)); nt=m.node_tree; p=nt.nodes['Principled BSDF']
        wv=nt.nodes.new('ShaderNodeTexWave'); wv.bands_direction='Z'; wv.inputs['Scale'].default_value=3.2; wv.inputs['Distortion'].default_value=5; wv.inputs['Detail'].default_value=4
        tc=nt.nodes.new('ShaderNodeTexCoord'); b=nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.3; b.inputs['Distance'].default_value=.03
        nt.links.new(tc.outputs['Object'],wv.inputs['Vector']); nt.links.new(wv.outputs[1],b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal']); return m
    # 0 ginseng
    m=rings('c99a5b','e6c48c'); rr=random.Random(4)
    def R0(p,a,b_,k): return root(p,a,b_,m,k)
    G=[R0([(.02,0,1.62),(0,0,1.55),(-.05,0,1.4),(.04,0,1.25)],.13,.15,1),
       R0([(.03,0,1.32),(0,0,1.2),(.02,0,.95),(-.04,0,.5),(.05,0,.05),(0,0,-.35),(0,0,-.5)],.26,.36,1),
       R0([(-.06,0,.1),(-.12,0,-.1),(-.3,-.05,-.5),(-.34,0,-.9),(-.62,.05,-1.3),(-.6,0,-1.75),(-.8,0,-1.95)],.27,.035,2),
       R0([(.08,0,.1),(.12,0,-.15),(.22,-.05,-.55),(.5,0,-.95),(.48,.05,-1.35),(.8,0,-1.65),(.85,0,-2.0)],.26,.035,3),
       R0([(-.1,0,.55),(-.25,0,.42),(-.5,-.1,.1),(-.62,0,-.35),(-.95,0,-.6),(-1.0,0,-.95)],.15,.022,4),
       R0([(.1,0,.3),(.25,0,.15),(.55,-.1,-.05),(.72,0,-.4),(1.05,0,-.5),(1.2,0,-.85)],.13,.022,5)]
    tips=[(-.6,-1.3),(-.45,-.95),(-.62,-1.7),(.5,-1.0),(.5,-1.35),(.8,-1.7),(-.6,-.3),(-.95,-.65),(.7,-.4),(1.05,-.55),(-.3,-.6),(.3,-.6)]
    for k,(x0,z0) in enumerate(tips):
        sx=1 if x0>0 else -1; q=rr.uniform(.1,.35); G.append(R0([(x0,0,z0),(x0+sx*.12,-.05,z0-.12),(x0+sx*q,0,z0-.3),(x0+sx*(q+.15),0,z0-.45-rr.uniform(0,.2))],.045,.012,k+9))
    dg=bpy.context.evaluated_depsgraph_get(); V=[];F=[]
    for o in G:
        me=o.evaluated_get(dg).to_mesh(); n0=len(V); V+=[tuple(o.matrix_world@v.co) for v in me.vertices]; F+=[tuple(n0+i for i in p.vertices) for p in me.polygons]; bpy.data.objects.remove(o)
    o=mesh('gins',V,F,m); q=o.modifiers.new('r','REMESH'); q.mode='VOXEL'; q.voxel_size=.018; q.use_smooth_shade=True
    q=o.modifiers.new('s','SMOOTH'); q.iterations=7; q.factor=.5
    G=[o]
    grp(G)
    # 1 bacopa: stem with paired succulent leaves + small white flowers
    lf=leaf('bac','4c9a35',.62,.17); st=mat('stem',hexc('7da24a'),.5); wh=mat('petal',(.9,.88,.95),.5,sss=.2); ye=mat('ye',hexc('e3c53a'),.5); O=[]
    for (bx,tx,tz) in((0,.0,1.55),(-.25,-.95,.95),(.25,.95,.85)):
        P=[(bx*.2,0,-1.75),(bx,0,-.9),(bx+(tx-bx)*.5,0,(tz-.9)*.5),(tx,0,tz)]; O.append(root(P,.05,.03,st,3))
        for k in range(8):
            t=.12+k/8*.9; q=t*3; i=min(2,int(q)); g=q-i; x=P[i][0]+(P[i+1][0]-P[i][0])*g; z=P[i][2]+(P[i+1][2]-P[i][2])*g
            for sd in(0,math.pi): O.append(inst(lf,(x,0,z),(-1.2,-.5 if k%2 else -.35,0) if sd==0 else (-1.2,math.pi+.5,0),1-.35*t))
        fv=sphere(lambda x,y,z:(x*.13+.13,y*.09,z*.03),20,10); fm=[mesh('pt',*fv,wh) for _ in range(5)]
        for k,o in enumerate(fm): o.location=(tx,-.12,tz+.05); o.rotation_euler=(math.pi/2,k*2*math.pi/5*1,0); o.rotation_mode='XYZ'; o.rotation_euler=Euler((0,0,k*2*math.pi/5)).to_matrix().to_euler(); o.matrix_world=__import__('mathutils').Matrix.Translation((tx,-.14,tz+.05))@Euler((math.pi/2,0,0)).to_matrix().to_4x4()@Euler((0,0,k*2*math.pi/5)).to_matrix().to_4x4()
        c0=mesh('c',*sphere(lambda x,y,z:(tx+x*.05,-.18+y*.05,tz+.05+z*.05),12,8),ye); O+=fm+[c0]
    bac=bpy.data.objects.new('g',None); col.objects.link(bac); groups.append((bac,O)); 
    for o in O: o.parent=bac
    # 2 ginkgo: fan leaves
    def ginkgo(rgb):
        m=mat('gk',hexc(rgb),.4,coat=.15,mottle=(tuple(min(1,x*1.6) for x in hexc(rgb)),2)); v=[];f=[];na,nr=121,30
        for i in range(na):
            s=i/(na-1)*2-1; a=s*1.12; R=1.25*(1-.10*s*s+.035*math.sin(s*17)+.02*math.sin(s*41))*(1-.42*math.exp(-(s/.045)**2))
            for j in range(nr):
                r=R*j/(nr-1); v.append((r*math.sin(a),-.10*math.cos(a*2.5)*r-.012*math.sin(a*75)*min(1,r*2)-.12*r*r,r*math.cos(a)))
        for i in range(na-1):
            for j in range(nr-1): a=i*nr+j; f.append((a,a+nr,a+nr+1,a+1))
        o=mesh('gk',v,f,m); s=root([(0,0,.05),(.02,0,-.5),(.12,.0,-1.15)],.03,.022,m,2); return o,s
    O=[]
    for rgb,loc,ry,s in(('7f9f2c',(-.35,0,-.1),-.45,1.05),('b8a62e',(.5,-.3,-.25),.55,.95),('5d8a2b',(.1,.3,.45),.05,.8)):
        for o in ginkgo(rgb): o.location=loc; o.rotation_euler=(0,ry,0); o.scale=(s,)*3; O.append(o)
    grp(O)
    # 3 maca: squat turnip roots
    O=[]; M=[rings('d9b36c','f0d9a0'),rings('8a4a55','b98078'),rings('e2c892','f3e4bd')]
    for k,(loc,s,ry) in enumerate((((-.6,.1,.15),.95,.12),((.65,.3,.3),.85,-.2),((.1,-.5,-.45),.8,.1))):
        v,f=sphere(lambda x,y,z:(x*.85*(1-.35*max(0,-z)**1.5),y*.85*(1-.35*max(0,-z)**1.5),z*.8-1.0*max(0,-z)**7+.14*(-math.exp(-(x*x+y*y)/.05)*(z>0))),64,48)
        o=mesh('maca',v,f,M[k]); o.location=loc; o.scale=(s,)*3; o.rotation_euler=(.2,ry,0); O.append(o)
        for q in range(5): a=q*1.25; h=root([(loc[0]+.1*math.cos(a)*s,loc[1]+.1*math.sin(a)*s,loc[2]+.6*s),(loc[0]+.16*math.cos(a)*s,loc[1]+.15*math.sin(a)*s,loc[2]+(.85+.1*(q%2))*s)],.05*s,.035*s,st,q); O.append(h)
    grp(O)
    # 4 noni (mengkudu): knobbly pale-green fruit + leaf
    m=mat('noni',hexc('b9c46a'),.38,coat=.15,sss=.2,mottle=(hexc('e0dc9a'),1.6)); eye=mat('eye',hexc('6d6a2a'),.6); O=[]
    pts=[]; N=95
    for k in range(N): z=1-2*(k+.5)/N; r=math.sqrt(1-z*z); a=k*2.399963; pts.append((r*math.cos(a),r*math.sin(a),z))
    PA=np.array(pts)
    for loc,s,ry in(((-.42,0,.1),1.0,.25),((.72,-.4,-.55),.72,-.5)):
        def fn(x,y,z):
            d=np.sort(np.linalg.norm(PA-np.array((x,y,z)),axis=1)); h=.10*min(1,(d[1]-d[0])/.16)**.6-.05*math.exp(-(d[0]/.035)**2)
            r=1+h; return(x*.78*r,y*.78*r,z*1.12*r)
        v,f=sphere(fn,180,110); o=mesh('noni',v,f,m); o.location=loc; o.scale=(s,)*3; o.rotation_euler=(.2,ry,0); O.append(o)
        E=Euler((.2,ry,0)).to_matrix()
        for p in pts:
            q=E@Vector((p[0]*.78*1.0,p[1]*.78*1.0,p[2]*1.12)); 
            e0=mesh('ey',*sphere(lambda x,y,z:(x*.032,y*.032,z*.032),10,6),eye); e0.location=Vector(loc)+q*s; O.append(e0)
    l2=leaf('nl','2f7a2c',1.9,.55)
    O+= [inst(l2,(-.2,.5,.8),(-1.3,-.45,0)),inst(l2,(-.3,.6,.7),(-1.3,math.pi+.6,0),.85)]
    grp(O)
    def fn(i):
        for k,(e,objs) in enumerate(groups):
            for o in objs: o.hide_render=(k!=i)
        groups[i][0].scale=(.8 if i==0 else .86 if i==2 else .78 if i!=1 else .82,)*3; groups[i][0].location=((0,0,.1),(0,0,-.05),(0,0,.1),(0,0,.25),(0,0,0))[i]
    frames(5,fn)
elif shot in('topcups',):
    res(900,900); world((1,.95,.9),.5); area((-4,3,6),(0,0,0),2.5,900,(1,.95,.88)); area((4,-3,3),(0,0,0),2,200,(1,.8,.6)); look((0,-2.2,12),(0,-.05,0),95)
    A=cup('8a1230',liquid='4a2210',foam='8a4d22'); sa=saucer('8a1230'); B=cup('151515',liquid='a87345',foam='d9b48a'); sb=saucer('151515')
    for e,_ in(A,B): e.location=(0,0,.08); e.rotation_euler=(0,0,-.5)
    def fn(i):
        for k,((e,l),s) in enumerate(((A,sa),(B,sb))):
            for o in[*e.children,s]: o.hide_render=k!=i
    frames(2,fn)
elif shot=='pour':
    world((1,.75,.55),.10)
    b=bean(); e,l=cup('f3e9dc',liquid='2c1106'); R=.975
    top=podium('3a180c',3.45,5,0,rough=.28,coat=.5,y=-.45)
    scatter(b,34,(-2.25,2.25,-2.75,1.9),.32,5,avoid=((0,0,1.0),(1.4,-.6,.62)))
    e.rotation_euler=(0,0,-.45)
    area((-3.5,2.5,4.5),(0,0,1),2.2,420,(1,.72,.42)); area((3.6,2.2,3.2),(0,0,1),1.2,300,(1,.36,.14),3); area((-2,-4,4.5),(0,0,1),2.5,150,(1,.92,.82))
    base=[tuple(v.co) for v in l.data.vertices]; cm=mat('stream',hexc('3a1708'),.05,coat=.8); imp=(-.12,-.05)
    nz,na=150,28; fa=[(j*na+i,j*na+(i+1)%na,(j+1)*na+(i+1)%na,(j+1)*na+i) for j in range(nz-1) for i in range(na)]
    st=mesh('stream',[(0,0,k) for k in range(nz*na)],fa,cm)
    dr=[mesh('d',*sphere(lambda x,y,z:(x,y,z),20,12),cm) for _ in range(26)]; r=random.Random(3)
    dd=[(r.uniform(0,.5),r.uniform(0,6.28),r.uniform(.5,1.15),r.uniform(1.6,3.1),r.uniform(.012,.034),r.uniform(.42,.6)) for _ in dr]
    ca,sa=math.cos(.45),math.sin(.45)
    def fn(i):
        t=i/30; lv=.62+.66*min(1,t/4.6); Rr=np.interp(lv,[.14,.32,.62,1.0,1.45],[.55,.75,.88,.955,.985])-.004
        co=np.array(base); k=Rr/R; x=co[:,0]*k; y=co[:,1]*k
        wx=imp[0]*ca-imp[1]*sa; wy=imp[0]*sa+imp[1]*ca
        d=np.hypot(x-wx,y-wy); z=lv+.030*np.sin(d*22-t*26)*np.exp(-d*2.2)+.075*np.exp(-((d-.17)/.06)**2)*(1+.35*np.sin(np.arctan2(y-wy,x-wx)*5+t*17))-.05*np.exp(-(d/.1)**2)
        z+=np.array([noise.noise(Vector((a*2.2,c*2.2,t*2.4))) for a,c in zip(x,y)])*.035
        l.data.vertices.foreach_set('co',np.stack([x,y,z],1).ravel().astype('f')); l.data.update()
        V=[]
        for j in range(nz):
            q=j/(nz-1); zz=lv-.05+q*7; wob=.03*q; cx=imp[0]+wob*math.sin(zz*1.7+t*9); cy=imp[1]+wob*math.cos(zz*1.3+t*7)
            rad=.088+.05*q+.05*math.exp(-q*7/.10)
            for a in range(na):
                an=2*math.pi*a/na; n_=noise.noise(Vector((math.cos(an)*1.4,math.sin(an)*1.4,zz*1.6+t*11)))
                rr=rad*(1+.38*n_)*(1+.22*math.cos(2*an+zz*2.2+t*3)); V+= [cx+rr*math.cos(an),cy+rr*math.sin(an),zz]
        st.data.vertices.foreach_set('co',np.array(V,'f')); st.data.update()
        for o,(ph,an,vr,vz,rad,per) in zip(dr,dd):
            u=((t+ph)%per); z=lv+vz*u-6.5*u*u; o.location=(imp[0]+math.cos(an)*vr*u*.6,imp[1]+math.sin(an)*vr*u*.6,z); o.scale=(rad,)*3; o.hide_render=z<lv
        q=ease(t/4.8); look((.5-.7*q,-7.4+1.0*q,4.6+.5*q),(0,0,1.75-.1*q),52,2.2,(0,-.6,1.2))
    frames(140,fn)
elif shot in('ratu','demarco','duo'):
    b=bean()
    def rays(x,y,z): pass
    if shot=='ratu':
        world((1,.93,.85),.34); P=pouch('ratu',5.0,em=.16); P.location=(-.35,.2,0); P.rotation_euler=(-.05,0,.06)
        podium('e9730f',2.75,.55,0); podium('f7ead6',3.7,6,-.55)
        e,_=cup('6a0a20',liquid='5a2a14',foam='8d4f24'); e.location=(1.45,-1.35,.03); e.scale=(.62,)*3; e.rotation_euler=(0,0,-.35)
        ch=cherry(); lf=leaf(); 
        for x,y,s,rz in((-1.75,-1.1,.23,0),(-1.35,-1.42,.2,1),(-1.98,-.62,.2,2),(-1.55,-.85,.17,3)): inst(ch,(x,y,s*.98),(.8,.4*rz,rz),s)
        for x,y,rz,s in((-1.7,-1.0,2.7,.75),(-1.6,-1.15,-2.0,.7),(-1.45,-1.0,-.6,.6)): inst(lf,(x,y,.06),(0,-.1,rz),s)
        scatter(b,8,(-.9,.8,-2.1,-1.25),.2,8,avoid=((1.45,-1.35,.9),(-1.6,-1.1,.6)))
        scatter(b,16,(-3.2,3.2,-3.35,-1.4),.2,18,avoid=((0,0,2.95),),z=-.55)
        area((-4,-5,6),(0,0,2.4),3,330,(1,.96,.9)); area((4.5,-1,4),(0,0,2),1.2,120,(1,.8,.6),4); area((0,4,5),(0,0,3),3,260,(1,.75,.45))
        a0,a1=-.42,.10
    elif shot=='demarco':
        world((1,.85,.8),.14); P=pouch('demarco',5.0,gloss=.30); P.location=(.3,.2,0); P.rotation_euler=(-.05,0,-.06)
        podium('0c0c0d',2.75,.55,0,rough=.12,coat=.8); podium('b3120c',3.7,6,-.55,rough=.25)
        e,_=cup('161617',liquid='a87345',foam='dcb990'); e.location=(-1.8,-1.45,.03); e.scale=(.62,)*3; e.rotation_euler=(0,0,3.5)
        scatter(b,26,(-.7,2.4,-2.2,-.75),.21,9,avoid=((-1.8,-1.45,.95),)); scatter(b,16,(-3.2,3.2,-3.35,-1.4),.2,28,avoid=((0,0,2.95),),z=-.55)
        area((-3.5,-5,6),(0,0,2.4),2.4,430,(1,.97,.94)); area((4.2,1.5,3),(0,0,2),1.2,620,(1,.16,.08),5); area((-4.2,1.5,3),(0,0,2),1.2,520,(1,.16,.08),5); area((3.6,-3.6,3),(0,0,2),.8,110,(1,1,1),4)
        a0,a1=.42,-.10
    else:
        world((1,.9,.82),.28)
        P=pouch('ratu',4.3,em=.14); P.location=(-1.55,.3,0); P.rotation_euler=(-.05,0,.16)
        Q=pouch('demarco',4.3,gloss=.3); Q.location=(1.6,.3,0); Q.rotation_euler=(-.05,0,-.16)
        # split floor: two halves
        for sx,c1 in((-1,'f0dfc6'),(1,'120f0f')):
            v=[(0,-9,0),(sx*9,-9,0),(sx*9,2.2,0),(0,2.2,0)]; mesh('fl',v,[(0,1,2,3)] if sx>0 else [(3,2,1,0)],mat('fl',hexc(c1),.22,coat=.4),False)
        for sx,c1,lq,fm,rz in((-1,'6a0a20','5a2a14','8d4f24',3.5),(1,'c0150d','a87345','dcb990',-.35)):
            e,_=cup(c1,liquid=lq,foam=fm); e.location=(sx*.98,-1.75,0); e.scale=(.62,)*3; e.rotation_euler=(0,0,rz)
        scatter(b,30,(-2.6,2.6,-3.6,-.9),.2,12,avoid=((-1.1,-1.75,1.0),(1.1,-1.75,1.0)))
        area((-4,-5,6.5),(0,0,2.4),3,400,(1,.96,.9)); area((4.6,.5,3.5),(0,0,2),1.2,380,(1,.3,.16),4); area((-4.6,.5,3.5),(0,0,2),1.2,260,(1,.66,.35),4)
        a0,a1=-.12,.05
    def fn(i):
        t=i/30; D=3.75 if shot!='duo' else 5
        q=ease(t/1.5)*.8+.2*min(1,t/D); a=a0+(a1-a0)*q; r=(13.6-1.1*q) if shot!='duo' else 16.2-1.0*q
        look((r*math.sin(a),-r*math.cos(a),4.4-.5*q),(0,0,2.55 if shot!='duo' else 2.3),50 if shot!='duo' else 41,5.6 if shot!='duo' else 9,(0,-.4,2.4))
    frames({'duo':150}.get(shot,113),fn)
