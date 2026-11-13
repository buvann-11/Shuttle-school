"""Python port of src/engine/pose.ts forward kinematics, for tuning keyframes."""
import math, json, sys
DEG = math.pi / 180
S = dict(torso=70, neck=10, head=12, ua=33, fa=30, th=45, sh=45, foot=15, rk=64, rkoff=22, butt=6, clear=4)
READY = dict(x=0, air=0, torso=14, racketShoulder=30, racketElbow=70, wrist=30, otherShoulder=20, otherElbow=50,
             racketHip=24, racketKnee=42, otherHip=-14, otherKnee=22)

def dd(a): return (math.sin(a*DEG), math.cos(a*DEG))
def add(p, v, s): return (p[0]+v[0]*s, p[1]+v[1]*s)

def fk(over):
    p = dict(READY); p.update(over)
    hip = (0, 0)
    tv = (math.sin(p['torso']*DEG), -math.cos(p['torso']*DEG))
    sh = add(hip, tv, S['torso']); head = add(sh, tv, S['neck']+S['head'])
    def arm(s, e):
        el = add(sh, dd(s+p['torso']), S['ua']); fa = s+p['torso']+e
        return el, add(el, dd(fa), S['fa']), fa
    rel, rwr, rfa = arm(p['racketShoulder'], p['racketElbow'])
    oel, owr, _ = arm(p['otherShoulder'], p['otherElbow'])
    ra = rfa + p['wrist']; rhead = add(rwr, dd(ra), S['rk'])
    def leg(h, k):
        kn = add(hip, dd(h), S['th']); an = add(kn, dd(h-k), S['sh']); return kn, an
    rkn, ran = leg(p['racketHip'], p['racketKnee']); okn, oan = leg(p['otherHip'], p['otherKnee'])
    low = max(ran[1], oan[1]) + S['clear']
    dx, dy = p['x'], -low - p['air']
    T = lambda v: (round(v[0]+dx, 1), round(-(v[1]+dy), 1))  # y up = height above ground
    return dict(head=T(head), shoulder=T(sh), hip=T(hip), rwrist=T(rwr), rhead=T(rhead), owrist=T(owr),
                rankle=T(ran), oankle=T(oan), rknee=T(rkn), racketAngle=round(ra, 1))

if __name__ == '__main__':
    poses = json.loads(sys.argv[1])
    for name, over in poses.items():
        j = fk(over)
        print(f"{name:28s} head{j['head']} hip{j['hip']} rwrist{j['rwrist']} rhead{j['rhead']} owrist{j['owrist']} rankle{j['rankle']} oankle{j['oankle']}")
