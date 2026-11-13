"""Authoring source for src/content/lessons.json.

Run `python3 scripts/lessons/gen.py` to regenerate. Every figure keyframe is
checked with forward kinematics (a port of src/engine/pose.ts) so feet stay on
the floor and overhead contacts happen at the highest point of the swing.
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from fk import fk  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'src', 'content', 'lessons.json')
lessons = []
problems = []


def key(label, cue, duration, **kw):
    return dict(label=label, cue=cue, duration=duration, **kw)


def add(**lesson):
    lessons.append(lesson)


# ------------------------------------------------------------------ poses
READY = {}
STAND = {"torso": 0, "racketShoulder": 5, "racketElbow": 10, "wrist": 0, "otherShoulder": 5,
         "otherElbow": 10, "racketHip": 8, "racketKnee": 2, "otherHip": -8, "otherKnee": 2}

# Overheads share one preparation so they are disguised.
OH_TURN = {"torso": -4, "racketShoulder": 254, "racketElbow": -65, "wrist": 10, "otherShoulder": 154,
           "otherElbow": 10, "racketHip": -22, "racketKnee": 4, "otherHip": 20, "otherKnee": 10}
OH_DROP = {"torso": -6, "racketShoulder": 201, "racketElbow": 135, "wrist": 15, "otherShoulder": 140,
           "otherElbow": 20, "racketHip": -22, "racketKnee": 6, "otherHip": 20, "otherKnee": 12}
CLEAR_HIT = {"torso": 2, "racketShoulder": 166, "racketElbow": 2, "wrist": 0, "otherShoulder": 40,
             "otherElbow": 80, "racketHip": -12, "racketKnee": 10, "otherHip": 14, "otherKnee": 4}
SMASH_HIT = {"torso": 8, "racketShoulder": 152, "racketElbow": 4, "wrist": -22, "otherShoulder": 30,
             "otherElbow": 90, "racketHip": -10, "racketKnee": 10, "otherHip": 14, "otherKnee": 4}
DROP_HIT = {"torso": 4, "racketShoulder": 162, "racketElbow": 2, "wrist": -8, "otherShoulder": 36,
            "otherElbow": 84, "racketHip": -12, "racketKnee": 10, "otherHip": 14, "otherKnee": 4}
OH_FOLLOW = {"x": 14, "torso": 18, "racketShoulder": -20, "racketElbow": 30, "wrist": -10,
             "otherShoulder": -10, "otherElbow": 60, "racketHip": 24, "racketKnee": 14, "otherHip": -20,
             "otherKnee": 4}
SMASH_FOLLOW = {"x": 18, "torso": 22, "racketShoulder": -34, "racketElbow": 20, "wrist": -20,
                "otherShoulder": -14, "otherElbow": 60, "racketHip": 28, "racketKnee": 18,
                "otherHip": -22, "otherKnee": 4}
DROP_FOLLOW = {"x": 6, "torso": 10, "racketShoulder": 104, "racketElbow": 16, "wrist": 0,
               "otherShoulder": 10, "otherElbow": 70, "racketHip": 12, "racketKnee": 12, "otherHip": -6,
               "otherKnee": 4}

LUNGE = {"x": 46, "torso": 22, "racketHip": 78, "racketKnee": 72, "otherHip": -48, "otherKnee": 8}

FEEL_HOLD = {"torso": 4, "racketShoulder": 12, "racketElbow": 66, "wrist": 8, "otherShoulder": 100,
             "otherElbow": -10}
FEEL_LOW = {"torso": 4, "racketShoulder": 12, "racketElbow": 66, "wrist": 8, "otherShoulder": 20,
            "otherElbow": 60}
FEEL_TAP = {"torso": 4, "racketShoulder": 24, "racketElbow": 56, "wrist": 6, "otherShoulder": 20,
            "otherElbow": 60}

PICK_REACH = {"x": 6, "torso": 58, "racketShoulder": -30, "racketElbow": 20, "wrist": 2,
              "otherShoulder": -20, "otherElbow": 40, "racketHip": 70, "racketKnee": 70, "otherHip": -10,
              "otherKnee": 60}
PICK_SCOOP = dict(PICK_REACH, wrist=14)
PICK_UP = {"x": 6, "torso": 30, "racketShoulder": -10, "racketElbow": 66, "wrist": 4, "otherShoulder": 0,
           "otherElbow": 50, "racketHip": 50, "racketKnee": 50, "otherHip": -14, "otherKnee": 30}

THROW_HOLD = {"torso": 6, "racketShoulder": 20, "racketElbow": 70, "otherShoulder": 20, "otherElbow": 50}
THROW_PREP = {"torso": -4, "racketShoulder": 250, "racketElbow": -70, "otherShoulder": 150,
              "otherElbow": 10, "racketHip": -22, "racketKnee": 4, "otherHip": 20, "otherKnee": 10}
THROW_COCK = {"torso": -6, "racketShoulder": 205, "racketElbow": 120, "otherShoulder": 140,
              "otherElbow": 20, "racketHip": -22, "racketKnee": 6, "otherHip": 20, "otherKnee": 12}
THROW_REL = {"torso": 4, "racketShoulder": 160, "racketElbow": 4, "otherShoulder": 40, "otherElbow": 80,
             "racketHip": -12, "racketKnee": 10, "otherHip": 14, "otherKnee": 4}
THROW_FOLLOW = {"x": 14, "torso": 18, "racketShoulder": 0, "racketElbow": 30, "otherShoulder": -10,
                "otherElbow": 60, "racketHip": 24, "racketKnee": 14, "otherHip": -20, "otherKnee": 4}

UNDER_SET = {"torso": 10, "otherShoulder": 64, "otherElbow": 10, "racketShoulder": -40, "racketElbow": 20,
             "wrist": 20, "otherHip": 22, "otherKnee": 12, "racketHip": -18, "racketKnee": 10}
UNDER_BACK = {"torso": 8, "otherShoulder": 64, "otherElbow": 10, "racketShoulder": -80, "racketElbow": 30,
              "wrist": -30, "otherHip": 22, "otherKnee": 12, "racketHip": -18, "racketKnee": 10}
UNDER_LET_GO = {"torso": 8, "otherShoulder": 60, "otherElbow": 10, "racketShoulder": -30,
                "racketElbow": 24, "wrist": -10, "otherHip": 22, "otherKnee": 12, "racketHip": -16,
                "racketKnee": 10}
UNDER_HIT = {"torso": 8, "otherShoulder": 40, "otherElbow": 20, "racketShoulder": 30, "racketElbow": 10,
             "wrist": 30, "otherHip": 22, "otherKnee": 12, "racketHip": -12, "racketKnee": 12}
UNDER_FIN = {"torso": 4, "otherShoulder": 20, "otherElbow": 50, "racketShoulder": 130, "racketElbow": 20,
             "wrist": 10, "otherHip": 20, "otherKnee": 10, "racketHip": -4, "racketKnee": 20}


# ------------------------------------------------------------------ checks
def check_figure(lesson):
    keys = lesson['keys']
    for i, k in enumerate(keys):
        j = fk(k['pose'])
        air = k['pose'].get('air', 0)
        lo, hi = sorted([j['rankle'][1], j['oankle'][1]])
        if air == 0 and not k.get('_lift') and hi - lo > 12:
            problems.append(f"{lesson['id']} key {i} '{k['label']}': a foot floats {hi - lo:.1f} units")
    for f in lesson.get('flights', []):
        c = f['contactKey']
        point = 'rwrist' if f.get('hitWith') == 'hand' else 'rhead'
        if lesson.get('_overhead'):
            # Contact must be the highest racket-head point of the whole swing.
            heights = [fk(k['pose'])[point][1] for k in keys]
            if max(heights) > heights[c] + 0.5:
                problems.append(f"{lesson['id']}: contact is not the highest point ({heights})")
            # ... and in front of the head.
            j = fk(keys[c]['pose'])
            if j[point][0] < j['head'][0]:
                problems.append(f"{lesson['id']}: contact behind the head")
        if 'carry' in f:
            rel = f['carry']['releaseKey']
            hand = 'owrist' if f['carry']['hand'] == 'other' else 'rwrist'
            r = fk(keys[rel]['pose'])[hand]
            cp = fk(keys[c]['pose'])[point]
            if rel < c and cp[1] > r[1]:
                problems.append(f"{lesson['id']}: a dropped shuttle would fall upward ({r} -> {cp})")


def strip(lesson):
    for k in lesson.get('keys', []):
        k.pop('_lift', None)
    for name in [n for n in lesson if n.startswith('_')]:
        del lesson[name]
    return lesson


# ================================================================ FOUNDATIONS
add(id='equipment', level='Foundations', kind='equipment', title='Know your racket & shuttle',
    summary='Name the parts before you swing. It makes every later tip easier to follow.',
    points=['Hit with the middle of the strings: the sweet spot.',
            'Hold the handle; never choke up onto the shaft.',
            'The cork is the heavy end. It always ends up leading.',
            'Feathers act like a parachute, so the shuttle slows down fast.'],
    mistakes=['Hitting with the frame: the shuttle flies off sideways.',
              'Holding the racket by the shaft for "control".',
              'Playing with a shuttle that has broken feathers. It wobbles.'],
    drill='Point at each part and say its name. Then drop a shuttle feathers-first and watch it flip to cork-first before it lands.',
    keys=[key('The racket', 'Light, about 67 cm long', 0, focus='racket'),
          key('Head', 'The oval frame', 1300, focus='head'),
          key('Strings', 'Hit with the middle', 1300, focus='strings'),
          key('Shaft', 'Bends a little as you swing', 1300, focus='shaft'),
          key('Handle', 'Where your hand goes', 1300, focus='handle'),
          key('The shuttle', 'A cork with a feather skirt', 1300, focus='shuttle'),
          key('Cork', 'The rounded, heavy base', 1300, focus='cork'),
          key('Feathers', 'They slow it down', 1300, focus='feathers'),
          key('Flight', 'It always turns cork first', 1300, focus='flight')])

add(id='grip', level='Foundations', kind='grip', title='Forehand grip',
    summary='Shake hands with the racket. That simple idea gives you the correct forehand grip.',
    points=['Hold the racket by its throat with your other hand, edge toward you.',
            'Shake hands with the handle, as if greeting someone.',
            'The V between thumb and index finger sits on the edge, not the flat side.',
            'Hold near the end, with a small gap between the fingers.'],
    mistakes=['Frying-pan grip: the strings face the ceiling and the wrist locks.',
              'Fist grip with all fingers squashed together.',
              'Holding halfway up the handle. You lose reach and power.'],
    drill='Put the racket down, pick it up with a handshake 20 times, and check the V is on the edge every time.',
    keys=[key('Racket edge toward you', 'Open your hand as if to shake hands', 0, grip='forehand', hand='open'),
          key('Shake hands', 'Wrap your fingers round the handle', 900, grip='forehand', hand='closed'),
          key('Check the V', 'Thumb and index make a V on the edge', 700, grip='forehand', hand='closed'),
          key('Stay loose', 'Fingers relaxed, small gaps', 700, grip='forehand', hand='closed', pressure=0.25)])

add(id='backhand-grip', level='Foundations', kind='grip', title='Backhand grip',
    summary='From the forehand grip, turn the racket a little and put your thumb flat on the back.',
    points=['Start from the forehand handshake.',
            'Turn the handle a quarter turn with your fingers.',
            'Press the thumb pad flat against the wide back of the handle.',
            'Switch back to forehand between shots.'],
    mistakes=['Thumb pointing up the shaft like a stick. It hurts the thumb.',
              'Changing the whole arm instead of turning in the fingers.',
              'Staying in backhand grip for forehand shots.'],
    drill='With the racket held out in front, switch forehand, backhand, forehand 30 times without looking.',
    keys=[key('Forehand grip', 'Start from the handshake', 0, grip='forehand'),
          key('Quarter turn', 'Roll the handle in your fingers', 900, grip='backhand'),
          key('Thumb flat', 'Thumb pad presses on the back', 600, grip='backhand', pressure=0.5),
          key('Back to forehand', 'Relax and turn back', 900, grip='forehand')])

add(id='grip-pressure', level='Foundations', kind='grip', title='Grip pressure',
    summary='Hold the racket softly and squeeze only at the moment you hit. That is where speed comes from.',
    points=['Between shots, grip at about 3 out of 10.',
            'At contact, squeeze quickly to about 8.',
            'Relax again straight after the hit.',
            'A loose grip lets you change grips and react faster.'],
    mistakes=['Gripping hard all rally. The arm tires and swings get slow.',
              'So loose the racket twists on impact.',
              'Squeezing early, before the swing starts.'],
    drill='Bounce the shuttle on the strings. Say "soft" as you wait and "squeeze" on each tap; keep the squeeze short.',
    keys=[key('Relaxed', 'About 3 out of 10', 0, grip='forehand', pressure=0.3),
          key('Squeeze at contact', 'Fast and short', 450, grip='forehand', pressure=0.85),
          key('Relax again', 'Straight after the hit', 450, grip='forehand', pressure=0.3),
          key('Squeeze', 'Contact', 450, grip='forehand', pressure=0.85),
          key('Relax', 'Ready for the next one', 450, grip='forehand', pressure=0.25)])

feel_flights = [
    dict(contactKey=2, carry=dict(hand='other', releaseKey=1), to=[0, 0], arcOut=-110, outDuration=820),
    dict(contactKey=4, **{'from': [0, -1]}, inDuration=1, to=[0, 0], arcOut=-110, outDuration=820),
    dict(contactKey=6, **{'from': [0, -1]}, inDuration=1, to=[0, 0], arcOut=-110, outDuration=820,
         landOnRacket=True),
]
add(id='racket-feel', level='Foundations', kind='figure', title='Racket feel',
    summary='Bounce the shuttle on the strings. It teaches soft hands and where the sweet spot is.',
    points=['Hold the racket flat at waist height.',
            'Tap the shuttle up about head high.',
            'Soft hands: let the racket give a little as it lands.',
            'Watch the shuttle onto the middle of the strings.'],
    mistakes=['Hitting it too high. You lose control.',
              'A stiff arm. Use the fingers and forearm.',
              'Chasing it with your feet instead of your racket.'],
    drill='20 bounces forehand side up, then 20 backhand side up, then alternate sides every bounce.',
    flights=feel_flights,
    keys=[key('Racket flat', 'Shuttle held above the strings', 0, pose=FEEL_HOLD),
          key('Let go', 'Drop it on the strings', 500, pose=FEEL_HOLD),
          key('Tap up', 'Small lift from the forearm', 380, linear=True, pose=FEEL_TAP),
          key('Soft hands', 'Wait with the racket flat', 410, pose=FEEL_LOW),
          key('Tap up', 'Same height every time', 410, linear=True, pose=FEEL_TAP),
          key('Soft hands', 'Eyes on the shuttle', 410, pose=FEEL_LOW),
          key('Tap up', 'Last one', 410, linear=True, pose=FEEL_TAP),
          key('Catch it', 'Let it settle on the strings', 820, pose=FEEL_LOW),
          key('Hold still', 'Shuttle rests in the middle', 500, pose=FEEL_LOW)])

add(id='pickup', level='Foundations', kind='figure', title='Shuttle pickup',
    summary='Scoop the shuttle off the floor with your racket instead of bending down for it.',
    points=['Lay the racket on the floor next to the shuttle.',
            'Slide the strings under the feathers.',
            'Lift with a small flick so it lands on the strings.',
            'Bend the knees, not just the back.'],
    mistakes=['Stabbing at the cork from above.',
              'Straight legs and a rounded back.',
              'Flicking so hard it flies away.'],
    drill='Scatter 10 shuttles. Pick up each one with the racket and walk it to a box without touching it.',
    flights=[dict(contactKey=2, **{'from': [0, 0]}, inDuration=1100, to=[-6, -16], arcOut=-14,
                  outDuration=200, landOnRacket=True)],
    keys=[key('Walk up', 'Shuttle on the floor', 0, pose=READY),
          key('Racket to the floor', 'Bend the knees, frame flat', 700, pose=PICK_REACH),
          key('Slide under', 'Strings under the feathers', 400, pose=PICK_SCOOP),
          key('Flick up', 'A small lift onto the strings', 380, pose=PICK_UP),
          key('Stand up', 'Shuttle rides on the racket', 520, pose=FEEL_LOW)])

add(id='throw', level='Foundations', kind='figure', title='Shuttle throw', racket=False, _overhead=True,
    summary='Throwing a shuttle overhead teaches the same arm action as the clear and the smash.',
    points=['Turn side-on and point at the target with the other hand.',
            'Elbow up and back, hand by your ear.',
            'Let go at the top, just in front of your head.',
            'The arm swings through and down across the body.'],
    mistakes=['Pushing it like a dart from the shoulder.',
              'Letting go behind the head. It goes straight up.',
              'Staying square to the net.'],
    drill='Throw 20 shuttles as far as you can from the back line. Aim to reach the other service line.',
    flights=[dict(contactKey=4, hitWith='hand', carry=dict(hand='racket', releaseKey=4), to=[520, -180],
                  arcOut=-110, outDuration=900)],
    keys=[key('Hold the shuttle', 'Cork in your fingertips', 0, pose=THROW_HOLD),
          key('Turn side-on', 'Other hand points up', 480, pose=THROW_PREP),
          key('Hand by the ear', 'Elbow high and back', 360, pose=THROW_COCK),
          key('Reach up', 'Elbow leads the arm', 120, linear=True,
              pose={"torso": -2, "racketShoulder": 190, "racketElbow": 70, "otherShoulder": 90,
                    "otherElbow": 40, "racketHip": -18, "racketKnee": 8, "otherHip": 18, "otherKnee": 8}),
          key('Let go at the top', 'Full reach, slightly in front', 120, linear=True, pose=THROW_REL),
          key('Follow through', 'Arm swings down across', 320, pose=THROW_FOLLOW),
          key('Recover', 'Back to ready', 520, pose=READY)])

add(id='forearm-rotation', level='Foundations', kind='rotation', title='Forearm rotation',
    summary='Power in badminton comes from turning the forearm, like turning a door handle, not from the elbow.',
    points=['Start in the handshake position: racket edge forward.',
            'Turning palm-down (pronation) powers forehand shots.',
            'Turning palm-up (supination) powers backhand shots.',
            'Keep the turn quick and stop it with a relaxed grip.'],
    mistakes=['Flapping the wrist up and down instead.',
              'A slow, wide turn with a tight grip.',
              'Swinging from the shoulder only.'],
    drill='Hold the racket up in front. Turn palm down and palm up 30 times, fast but relaxed. Listen for the "swish".',
    keys=[key('Handshake', 'Racket edge toward the net', 0, turn=0),
          key('Palm up', 'Turn out: the backhand turn', 700, turn=-75),
          key('Palm down', 'Turn in: the forehand turn', 600, turn=75),
          key('Back to neutral', 'Relax the grip', 500, turn=0),
          key('Quick turn in', 'Like snapping a towel', 260, turn=80),
          key('Stop and relax', 'Back to the handshake', 420, turn=0)])

add(id='underarm-hit', level='Foundations', kind='figure', title='Underarm hit',
    summary='Drop the shuttle and hit it up from below. Your first real hit, and the base of the serve.',
    points=['Hold the shuttle by the feathers in front of you.',
            'Racket back and low.',
            'Let go, then swing through under the shuttle.',
            'Finish with the racket high.'],
    mistakes=['Swinging before you let go.',
              'Throwing the shuttle up instead of dropping it.',
              'Stopping the racket at the shuttle.'],
    drill='Hit 20 underarm shots high to a partner who catches them. Then try to land 10 in a hoop.',
    flights=[dict(contactKey=3, carry=dict(hand='other', releaseKey=2), to=[360, -300], arcOut=-80,
                  outDuration=850)],
    keys=[key('Set up', 'Shuttle held out in front', 0, pose=UNDER_SET),
          key('Racket back', 'Low and behind you', 520, pose=UNDER_BACK),
          key('Let go', 'Drop it, racket starts forward', 260, pose=UNDER_LET_GO),
          key('Hit from below', 'Contact in front of the front foot', 200, linear=True, pose=UNDER_HIT),
          key('Finish high', 'Racket ends above your head', 360, pose=UNDER_FIN),
          key('Ready', 'Back to ready', 560, pose=READY)])

add(id='ready', level='Foundations', kind='figure', title='Ready stance',
    summary='The base position you return to after every shot: low, balanced, racket up.',
    points=['Feet wider than shoulders, racket foot a little ahead.', 'Knees bent, heels light.',
            'Racket in front at chest height.', "Watch the opponent's racket, not the shuttle."],
    mistakes=['Straight legs. Your first step is late.', 'Racket hanging by the knees.',
              'Weight on the heels.'],
    drill='Hold the stance for 30 s, 5 times. A partner points left or right; take one step and return.',
    keys=[key('Stand tall', 'Start relaxed', 0, pose=STAND),
          key('Feet wider than shoulders', 'Racket foot slightly forward', 600,
              pose={"torso": 4, "racketShoulder": 8, "racketElbow": 14, "wrist": 0, "otherShoulder": 8,
                    "otherElbow": 14, "racketHip": 20, "racketKnee": 8, "otherHip": -18, "otherKnee": 8}),
          key('Bend the knees', 'Weight on the balls of the feet', 600,
              pose={"racketShoulder": 10, "racketElbow": 20, "wrist": 0, "otherShoulder": 14,
                    "otherElbow": 30}),
          key('Racket up in front', 'Head of the racket at chest height', 600, pose=READY)])

add(id='split', level='Foundations', kind='figure', title='Split step',
    summary='A small hop timed with the opponent’s hit. It makes your first step explosive.',
    points=['Land just as the opponent hits.', 'Keep the hop small.', 'Land wide with knees bent.',
            'Push off the foot opposite to where you are going.'],
    mistakes=['Hopping too early and landing flat.', 'Jumping high.', 'Skipping it when tired.'],
    drill='A partner fakes a hit every 2 s. Split step on each fake, then step to the corner they point at.',
    keys=[key('Ready', 'Watch the opponent', 0, pose=READY),
          key('Small hop', 'Hop as they start to hit', 280,
              pose={"air": 14, "racketKnee": 12, "otherKnee": 12, "racketHip": 14, "otherHip": -12,
                    "torso": 8}),
          key('Land wide', 'Land on the balls of the feet', 240,
              pose={"racketHip": 32, "racketKnee": 50, "otherHip": -28, "otherKnee": 4, "torso": 18}),
          key('Push off', 'Explode toward the shuttle', 260, _lift=True,
              pose={"x": 22, "torso": 26, "racketHip": 46, "racketKnee": 50, "otherHip": -40,
                    "otherKnee": 6}),
          key('Back to ready', 'Recover to base', 600, pose=READY)])

add(id='recover', level='Foundations', kind='figure', title='Recover to base',
    summary='Every shot ends with getting back to the middle. Push off the front foot and be ready again.',
    points=['Push back off the heel of the lunging foot.', 'Take small, quick steps back.',
            'Arrive at base with a split step.', 'Racket up again before the reply.'],
    mistakes=['Admiring your shot.', 'Turning your back on the net to run.',
              'Arriving at base flat-footed.'],
    drill='Lunge to a cone at the net and recover to base 10 times. A partner times you; beat your time each set.',
    keys=[key('Lunge', 'You have just played a net shot', 0,
              pose=dict(LUNGE, racketShoulder=80, racketElbow=15, wrist=15, otherShoulder=-60,
                        otherElbow=10)),
          key('Push off the heel', 'Front foot drives you back', 360, _lift=True,
              pose={"x": 36, "torso": 14, "racketHip": 56, "racketKnee": 40, "otherHip": -36,
                    "otherKnee": 10, "racketShoulder": 50, "racketElbow": 50, "wrist": 20}),
          key('Step back', 'Small, quick steps', 360,
              pose={"x": 16, "torso": 12, "racketHip": 16, "racketKnee": 22, "otherHip": -22,
                    "otherKnee": 14}),
          key('Split step at base', 'Land as they hit', 300,
              pose={"air": 10, "racketKnee": 14, "otherKnee": 14, "racketHip": 16, "otherHip": -12,
                    "torso": 10}),
          key('Ready', 'Racket up, knees bent', 300, pose=READY)])

# ================================================================== FOOTWORK
BASE_L, BASE_R = [-0.25, 3.45, -6], [0.25, 3.4, 6]
SPLIT_L, SPLIT_R = [-0.34, 3.45, -10], [0.34, 3.4, 10]


def fw(label, cue, duration, left, right, **kw):
    return key(label, cue, duration, left=left, right=right, **kw)


add(id='chasse', level='Footwork', kind='footwork', title='Chassé',
    summary='Step, close, step: the quickest way to move sideways while staying balanced.',
    points=['The racket foot leads; the other foot chases it.',
            'The feet come close but never cross or click together.',
            'Stay low; the head stays level.',
            'Finish with a wide step to reach the shuttle.'],
    mistakes=['Crossing the feet. You lose balance.',
              'Bouncing up and down on every step.',
              'Feet clicking together: you stop and restart.'],
    drill='Chassé from the centre line to the singles side line and back 10 times. Keep a cone on your head if you can!',
    target=[2.3, 3.3],
    keys=[fw('Ready at base', 'Racket up, feet wide', 0, BASE_L, BASE_R),
          fw('Split step', 'Land as they hit', 300, SPLIT_L, SPLIT_R),
          fw('Racket foot steps out', 'Step toward the shuttle', 380, SPLIT_L, [0.9, 3.4, 20]),
          fw('Other foot chases', 'Close the gap, don’t cross', 300, [0.4, 3.45, 0], [0.9, 3.4, 20]),
          fw('Step again', 'Racket foot leads', 340, [0.4, 3.45, 0], [1.5, 3.4, 30]),
          fw('Chase again', 'Stay low', 300, [1.0, 3.45, 5], [1.5, 3.4, 30]),
          fw('Wide step to hit', 'Reach with the racket foot', 380, [1.0, 3.45, 10], [2.1, 3.35, 70]),
          fw('Push back', 'Other foot leads home', 420, [0.45, 3.45, 0], [1.55, 3.4, 30]),
          fw('Close', 'Racket foot follows', 300, [0.45, 3.45, 0], [0.95, 3.4, 15]),
          fw('Back to base', 'Split step, ready', 420, BASE_L, BASE_R)])

add(id='cross-step', level='Footwork', kind='footwork', title='Cross-step',
    summary='Turn and cross one foot over the other to cover a long distance to the side quickly.',
    points=['Pivot on the foot nearest the shuttle to turn.',
            'The racket foot crosses in front of the other.',
            'The last step is always onto the racket foot.',
            'Cross back the same way to recover.'],
    mistakes=['Crossing behind and tripping.', 'Finishing on the wrong foot.',
              'Standing up tall as you cross.'],
    drill='Cross-step to the backhand side line and back, 3 × 8. Check the last step lands on the racket foot.',
    target=[-2.45, 3.25],
    keys=[fw('Ready at base', 'Racket up', 0, BASE_L, BASE_R),
          fw('Split step', 'Land wide', 300, SPLIT_L, SPLIT_R),
          fw('Pivot', 'Turn on the other foot', 320, [-0.4, 3.45, -60], SPLIT_R),
          fw('Cross over', 'Racket foot crosses in front', 380, [-0.4, 3.45, -60], [-1.05, 3.3, -70]),
          fw('Other foot out', 'Keep moving sideways', 340, [-1.6, 3.5, -80], [-1.05, 3.3, -70]),
          fw('Reach', 'Last step on the racket foot', 380, [-1.6, 3.5, -80], [-2.2, 3.3, -80]),
          fw('Push back', 'Drive off the racket foot', 420, [-1.6, 3.5, -60], [-1.45, 3.35, -50]),
          fw('Cross back', 'Other foot crosses home', 380, [-0.6, 3.45, -20], [-1.45, 3.35, -50]),
          fw('Back to base', 'Square up, ready', 420, BASE_L, BASE_R)])

add(id='lunge', level='Footwork', kind='footwork', title='Lunge & recover',
    summary='Reach the front corners with a long lunge on the racket foot, then push straight back.',
    points=['A small step and chase, then one long lunge.',
            'Racket foot lands heel first, toes toward the shuttle.',
            'Front knee stays over the ankle.',
            'The back foot slides and turns out a little.'],
    mistakes=['Lunging on the non-racket foot.',
              'Knee collapsing inward or past the toes.',
              'Standing up before pushing back.'],
    drill='Lunge to each front corner and back to base, 3 × 10 alternating corners.',
    target=[1.85, 1.1],
    keys=[fw('Ready at base', 'Racket up', 0, BASE_L, BASE_R),
          fw('Split step', 'Land wide', 300, SPLIT_L, SPLIT_R),
          fw('Small step', 'Racket foot toward the corner', 340, SPLIT_L, [0.6, 2.9, 25]),
          fw('Chase', 'Other foot closes up', 300, [0.2, 3.15, 15], [0.6, 2.9, 25]),
          fw('Lunge', 'Long step, heel first', 420, [0.3, 2.95, 45], [1.55, 1.5, 35]),
          fw('Hold', 'Knee over ankle, racket up', 360, [0.3, 2.95, 45], [1.55, 1.5, 35]),
          fw('Push off the heel', 'Drive back in one move', 360, [0.3, 2.95, 30], [0.9, 2.3, 20]),
          fw('Chase back', 'Small quick steps', 320, [-0.15, 3.35, 0], [0.9, 2.3, 20]),
          fw('Back to base', 'Split step, ready', 380, BASE_L, BASE_R)])

add(id='side-shuffle', level='Footwork', kind='footwork', title='Side shuffle',
    summary='Quick, low side steps facing the net. Used to cover the middle of the court and defend smashes.',
    points=['Face the net the whole time.', 'Small, fast steps; push off the trailing foot.',
            'Feet never cross.', 'Hips low, racket in front.'],
    mistakes=['Turning sideways and running.', 'Big lunging steps.', 'Heels touching down.'],
    drill='Shuffle between the singles side lines for 20 s, rest 20 s, 6 rounds.',
    keys=[fw('Ready', 'Face the net', 0, [-0.3, 3.4, 0], [0.3, 3.4, 0]),
          fw('Push right', 'Racket foot leads', 260, [-0.3, 3.4, 0], [0.75, 3.4, 0]),
          fw('Close', 'Don’t cross', 220, [0.3, 3.4, 0], [0.75, 3.4, 0]),
          fw('Push right', 'Stay low', 260, [0.3, 3.4, 0], [1.2, 3.4, 0]),
          fw('Close', 'Feet apart', 220, [0.75, 3.4, 0], [1.2, 3.4, 0]),
          fw('Push left', 'Other foot leads now', 260, [0.3, 3.4, 0], [1.2, 3.4, 0]),
          fw('Close', 'Quick feet', 220, [0.3, 3.4, 0], [0.75, 3.4, 0]),
          fw('Push left', 'Through the middle', 260, [-0.3, 3.4, 0], [0.75, 3.4, 0]),
          fw('Close', 'Back to the middle', 220, [-0.3, 3.4, 0], [0.3, 3.4, 0]),
          fw('Push left', 'Other side', 260, [-0.75, 3.4, 0], [0.3, 3.4, 0]),
          fw('Close', 'Stay facing the net', 220, [-0.75, 3.4, 0], [-0.3, 3.4, 0]),
          fw('Back to centre', 'Ready', 340, [-0.3, 3.4, 0], [0.3, 3.4, 0])])

add(id='retreat', level='Footwork', kind='footwork', title='Rear-court retreat',
    summary='Turn side-on and chassé backwards to get behind a high shuttle in the forehand rear corner.',
    points=['First move: racket foot steps back and the body turns side-on.',
            'Chassé backwards; don’t run facing the net.',
            'Get behind the shuttle so you hit it in front.',
            'After the hit, the racket foot swings through and you recover forward.'],
    mistakes=['Backpedalling while facing the net.',
              'Arriving late, so the shuttle is behind you.',
              'Staying at the back after hitting.'],
    drill='Shadow 10 retreats to the forehand rear corner with a clear action, recovering to base each time.',
    target=[1.9, 6.0],
    keys=[fw('Ready at base', 'Racket up', 0, BASE_L, BASE_R),
          fw('Split step', 'Read the lift', 300, SPLIT_L, SPLIT_R),
          fw('Turn', 'Racket foot steps back, side-on', 380, [-0.2, 3.35, 45], [0.75, 4.1, 75]),
          fw('Chassé back', 'Other foot chases', 300, [0.4, 4.35, 55], [0.75, 4.1, 75]),
          fw('Step back', 'Racket foot leads again', 340, [0.4, 4.35, 55], [1.3, 4.95, 75]),
          fw('Chase', 'Stay side-on', 300, [0.95, 5.15, 55], [1.3, 4.95, 75]),
          fw('Behind the shuttle', 'Hitting stance', 360, [0.95, 5.15, 55], [1.75, 5.7, 75]),
          fw('Hit and swing through', 'Racket foot comes forward', 340, [1.3, 5.55, 20], [1.05, 4.95, 20]),
          fw('Recover forward', 'Chassé back to the middle', 380, [0.35, 4.2, 0], [0.75, 4.05, 10]),
          fw('Back to base', 'Split step, ready', 380, BASE_L, BASE_R)])

add(id='scissor-kick', level='Footwork', kind='figure', title='Scissor kick', _overhead=True,
    summary='In the back court, jump off the racket foot and swap legs in the air as you hit. It powers the shot and lands you moving forward.',
    points=['Side-on, weight on the back (racket) foot.',
            'Jump up off the back foot as you swing.',
            'Legs swap in the air like scissors.',
            'Hit at the top of the jump; land on the racket foot in front.'],
    mistakes=['Jumping before the shuttle is above you.', 'Legs staying together in the air.',
              'Landing on both feet and stopping.'],
    drill='Shadow 3 × 10 scissor jumps with a clear swing. Check you land on the racket foot every time.',
    flights=[dict(contactKey=3, **{'from': [150, -200]}, arcIn=-30, inDuration=1000, to=[520, -120],
                  arcOut=-120, outDuration=800)],
    keys=[key('Side-on', 'Weight on the back foot', 0, pose=OH_TURN),
          key('Load', 'Bend the back knee, racket drops', 360,
              pose=dict(OH_DROP, torso=-8, racketHip=-20, racketKnee=6, otherHip=26, otherKnee=40)),
          key('Jump', 'Drive up off the back foot', 260, _lift=True,
              pose=dict(OH_DROP, air=14, racketShoulder=190, racketElbow=120, racketHip=-24,
                        racketKnee=28, otherHip=12, otherKnee=22)),
          key('Scissor and hit', 'Legs swap, contact at the top', 180, linear=True,
              pose=dict(CLEAR_HIT, air=24, racketHip=6, racketKnee=40, otherHip=-12, otherKnee=30)),
          key('Land forward', 'Racket foot lands in front', 280,
              pose=dict(OH_FOLLOW, racketHip=26, racketKnee=24)),
          key('Recover', 'Push to the middle', 520, pose=READY)])

add(id='shuttle-run', level='Footwork', kind='footwork', title='Shuttle run',
    summary='Fetch shuttles from a corner one at a time and bring them back to base. The classic footwork fitness drill.',
    markers=[[2.2, 0.85], [2.35, 0.75], [2.28, 0.62], [0.0, 3.95]],
    points=['Run with short steps; lunge to pick up.', 'Pick up with the racket hand side low.',
            'Turn and push back: no walking.', 'Place, don’t throw, the shuttle at base.'],
    mistakes=['Bending at the waist with straight legs.', 'Big slow strides.',
              'Rushing and dropping the shuttle.'],
    drill='Place 3 shuttles in each front corner. Bring them back one at a time against the clock. Rest 1 min, repeat 4×.',
    keys=[fw('Start at base', 'Shuttles wait in the corner', 0, BASE_L, BASE_R),
          fw('Go', 'Racket foot first', 320, BASE_L, [0.75, 2.75, 25]),
          fw('Run', 'Short, fast steps', 300, [1.15, 2.05, 25], [0.75, 2.75, 25]),
          fw('Lunge', 'Long last step on the racket foot', 380, [1.15, 2.05, 30], [1.95, 1.1, 35]),
          fw('Pick one up', 'Bend the knee, not the back', 360, [1.15, 2.05, 30], [1.95, 1.1, 35],
             holding=True),
          fw('Push back', 'Off the front heel', 340, [1.15, 2.05, 20], [1.4, 1.85, 20], holding=True),
          fw('Run back', 'Keep facing the net', 300, [0.55, 2.75, 10], [1.4, 1.85, 20], holding=True),
          fw('Last step', 'Slow down at base', 300, [0.55, 2.75, 10], [0.3, 3.4, 5], holding=True),
          fw('Place it', 'Put it down at base', 360, BASE_L, BASE_R)])

# =================================================================== STROKES
add(id='clear', level='Strokes', kind='figure', title='Forehand clear', _overhead=True,
    summary='A high, deep shot to their back court. It buys you time.',
    points=['Turn side-on early; the other hand points at the shuttle.',
            'Elbow up; the racket drops behind your back.',
            'Hit at the highest point you can reach, slightly in front of your head.',
            'Turn the forearm through contact and swing down across your body.'],
    mistakes=['Body facing the net.', 'Contact behind or beside the head. The shuttle goes short.',
              'Arm-only swing without the turn.'],
    drill='Shadow 3 × 15 clears with full turn and recovery. Then rally clear-to-clear with a partner.',
    flights=[dict(contactKey=3, **{'from': [150, -200]}, arcIn=-30, inDuration=1000, to=[520, -120],
                  arcOut=-120, outDuration=800)],
    keys=[key('Ready', 'Read the lift', 0, pose=READY),
          key('Turn side-on', 'Racket foot back, other hand points up', 480, pose=OH_TURN),
          key('Racket drop', 'Elbow up, racket falls behind your back', 360, pose=OH_DROP),
          key('Contact at the top', 'Full stretch, just in front of your head', 160, linear=True,
              pose=CLEAR_HIT),
          key('Follow-through', 'Racket swings down across; racket foot steps through', 320,
              pose=OH_FOLLOW),
          key('Recover', 'Back to base', 520, pose=READY)])

add(id='smash', level='Strokes', kind='figure', title='Smash', _overhead=True,
    summary='The attacking overhead. Same preparation as the clear, hit at the top and a little more in front, angled down.',
    points=['Prepare exactly like the clear so they can’t read it.',
            'Contact at full stretch, a little further in front than a clear.',
            'Racket face angled down; snap the forearm.',
            'Follow through hard and move forward: replies come short.'],
    mistakes=['Letting the shuttle drop to head height before hitting.',
              'Contact behind the head: it flies flat or out.',
              'Watching your own smash instead of recovering.'],
    drill='A partner lifts to mid court 10 times. Smash straight down the line, recover after each. 4 sets.',
    flights=[dict(contactKey=3, **{'from': [150, -200]}, arcIn=-30, inDuration=1000, to=[470, 268],
                  arcOut=0, outDuration=320)],
    keys=[key('Ready', 'Get behind the shuttle', 0, pose=READY),
          key('Turn side-on', 'Same as a clear', 480, pose=OH_TURN),
          key('Racket drop', 'Elbow up, racket behind your back', 360, pose=OH_DROP),
          key('Contact high and in front', 'Full reach, hit down', 150, linear=True, pose=SMASH_HIT),
          key('Follow-through', 'Racket finishes low across the body', 280, pose=SMASH_FOLLOW),
          key('Recover forward', 'Expect a short reply', 520, pose=READY)])

add(id='drop', level='Strokes', kind='figure', title='Drop shot', _overhead=True,
    summary='An overhead that falls just over the net. It looks like a clear until the last moment.',
    points=['Same preparation as the clear and smash.',
            'Still hit at the top, just in front of your head.',
            'Slow the racket just before contact.',
            'Land it inside the short service line and follow it in.'],
    mistakes=['A lazy, short backswing that gives it away.', 'Hitting it high so it floats.',
              'Letting it drop low before hitting.'],
    drill='Hit 10 clears, then 10 drops from the same feed. Ask a partner if they could tell which was coming.',
    flights=[dict(contactKey=3, **{'from': [150, -200]}, arcIn=-30, inDuration=1000, to=[340, 278],
                  arcOut=-70, outDuration=1000)],
    keys=[key('Ready', 'Read the lift', 0, pose=READY),
          key('Turn side-on', 'Same as a clear', 480, pose=OH_TURN),
          key('Racket drop', 'Disguise: full preparation', 360, pose=OH_DROP),
          key('Contact at the top', 'Slow the racket, guide it', 240, pose=DROP_HIT),
          key('Short follow-through', 'Racket stops early', 360, pose=DROP_FOLLOW),
          key('Recover', 'Follow it in to the net', 520, pose=READY)])

HS_SET = {"torso": 10, "otherShoulder": 74, "otherElbow": 16, "racketShoulder": -50, "racketElbow": 20,
          "wrist": 10, "otherHip": 22, "otherKnee": 12, "racketHip": -18, "racketKnee": 10}
HS_BACK = {"torso": 6, "otherShoulder": 74, "otherElbow": 16, "racketShoulder": -95, "racketElbow": 30,
           "wrist": -40, "otherHip": 22, "otherKnee": 12, "racketHip": -16, "racketKnee": 10}
HS_LET = {"torso": 6, "otherShoulder": 70, "otherElbow": 16, "racketShoulder": -55, "racketElbow": 26,
          "wrist": -20, "otherHip": 22, "otherKnee": 12, "racketHip": -14, "racketKnee": 10}
HS_HIT = {"torso": 6, "otherShoulder": 40, "otherElbow": 20, "racketShoulder": 20, "racketElbow": 10,
          "wrist": 34, "otherHip": 22, "otherKnee": 14, "racketHip": -8, "racketKnee": 16}
HS_FIN = {"torso": 0, "otherShoulder": 20, "otherElbow": 50, "racketShoulder": 170, "racketElbow": 30,
          "wrist": 10, "otherHip": 18, "otherKnee": 10, "racketHip": 2, "racketKnee": 22}
add(id='high-serve', level='Strokes', kind='figure', title='High serve',
    summary='The singles serve. A big underarm swing sends the shuttle high to the back line.',
    points=['Stand about 1 m behind the short service line.', 'Drop the shuttle in front of the front foot.',
            'The whole shuttle must be below 1.15 m at contact.', 'Shift weight back foot to front foot.'],
    mistakes=['Lifting a foot before contact (fault).', 'Swinging before you let go.',
              'Serving short and high: an easy smash.'],
    drill='Serve 20. Count how many land between the doubles long service line and the back line.',
    flights=[dict(contactKey=3, carry=dict(hand='other', releaseKey=2), to=[500, -470], arcOut=-60,
                  outDuration=850)],
    keys=[key('Set up', 'Other foot forward, shuttle held out', 0, pose=HS_SET),
          key('Backswing', 'Racket back, weight on the back foot', 520, pose=HS_BACK),
          key('Let go', 'Drop it; the racket starts forward', 260, pose=HS_LET),
          key('Contact', 'Below the waist, in front', 200, linear=True, pose=HS_HIT),
          key('High follow-through', 'Finish over the opposite shoulder', 360, pose=HS_FIN),
          key('Ready', 'Into ready stance', 600, pose=READY)])

LS_SET = {"torso": 8, "racketShoulder": 60, "racketElbow": 30, "wrist": -80, "otherShoulder": 50,
          "otherElbow": 30, "racketHip": 20, "racketKnee": 20, "otherHip": -15, "otherKnee": 16}
LS_BACK = {"torso": 6, "racketShoulder": 45, "racketElbow": 40, "wrist": -85, "otherShoulder": 50,
           "otherElbow": 30, "racketHip": 20, "racketKnee": 20, "otherHip": -15, "otherKnee": 16}
LS_PUSH = {"torso": 10, "racketShoulder": 72, "racketElbow": 14, "wrist": -62, "otherShoulder": 30,
           "otherElbow": 40, "racketHip": 20, "racketKnee": 22, "otherHip": -15, "otherKnee": 16}
add(id='low-serve', level='Strokes', kind='figure', title='Low backhand serve',
    summary='The doubles serve. A short push that skims the tape.',
    points=['Hold the shuttle by a feather, cork toward the racket.', 'Short thumb push, still wrist.',
            'Just clear the tape.', 'Racket up straight after.'],
    mistakes=['Big backswing. The serve floats.', 'Wrist flick. Length varies.',
              'Watching the serve.'],
    drill='Tie a string 20 cm above the net. Serve 30 between the tape and the string.',
    flights=[dict(contactKey=2, carry=dict(hand='other', releaseKey=1), to=[280, -6], arcOut=-40,
                  outDuration=760)],
    keys=[key('Set up', 'Racket foot forward, racket in front', 0, pose=LS_SET),
          key('Short backswing', 'Draw the racket a few cm back', 420, pose=LS_BACK),
          key('Push', 'Thumb pushes, no wrist flick', 260, pose=LS_PUSH),
          key('Racket up', 'Ready for the net reply', 420,
              pose={"torso": 12, "racketShoulder": 60, "racketElbow": 60, "wrist": 30, "otherShoulder": 20,
                    "otherElbow": 50, "racketHip": 22, "racketKnee": 30, "otherHip": -18, "otherKnee": 26})])

add(id='net-shot', level='Strokes', kind='figure', title='Forehand net shot', netX=190,
    summary='A soft touch that tumbles just over the net, reached with a long lunge.',
    points=['Lunge on the racket leg, knee over ankle.', 'Take it high and early, near the tape.',
            'Use fingers, not arm.', 'Push back off the heel.'],
    mistakes=['Lunging on the wrong leg.', 'Letting it drop below the tape.', 'Swinging at it.'],
    drill='A partner throws shuttles to the net. Lunge, net shot, recover. 3 × 12.',
    flights=[dict(contactKey=2, **{'from': [110, -90]}, arcIn=-30, inDuration=700, to=[70, -18],
                  arcOut=-30, outDuration=600)],
    keys=[key('Ready', 'Split step', 0, pose=READY),
          key('Lunge', 'Racket leg forward, heel lands first', 480,
              pose=dict(LUNGE, racketShoulder=80, racketElbow=15, wrist=15, otherShoulder=-60, otherElbow=10)),
          key('Soft contact', 'Meet it high, near the tape', 220,
              pose=dict(LUNGE, racketShoulder=84, racketElbow=12, wrist=32, otherShoulder=-60, otherElbow=10)),
          key('Hold', 'Keep the racket up', 260,
              pose=dict(LUNGE, racketShoulder=86, racketElbow=14, wrist=34, otherShoulder=-60, otherElbow=10)),
          key('Push back', 'Drive off the front foot to base', 600, pose=READY)])

add(id='lift', level='Strokes', kind='figure', title='Underarm lift', netX=190,
    summary='From the net, send the shuttle high to the back. It resets a rally under pressure.',
    points=['Get the racket under the shuttle early.', 'Short, fast forearm rotation.',
            'Lift high and deep.', 'Recover to the centre, slightly back.'],
    mistakes=['Lifting short to mid court.', 'Late preparation.', 'Leaning over the front knee.'],
    drill='Partner feeds drops. Lift each to the back and recover. 3 × 15.',
    flights=[dict(contactKey=2, **{'from': [150, -40]}, arcIn=-40, inDuration=700, to=[460, -460],
                  arcOut=-40, outDuration=700)],
    keys=[key('Ready', 'Read the drop', 0, pose=READY),
          key('Lunge, racket back', 'Prepare below the shuttle', 480,
              pose={"x": 40, "torso": 24, "racketHip": 76, "racketKnee": 70, "otherHip": -46, "otherKnee": 8,
                    "racketShoulder": 30, "racketElbow": -20, "wrist": -40, "otherShoulder": -60,
                    "otherElbow": 10}),
          key('Contact', 'Flick up from underneath', 200, linear=True,
              pose={"x": 40, "torso": 22, "racketHip": 76, "racketKnee": 70, "otherHip": -46, "otherKnee": 8,
                    "racketShoulder": 70, "racketElbow": 0, "wrist": -15, "otherShoulder": -60,
                    "otherElbow": 10}),
          key('Follow-through up', 'Racket finishes high', 280,
              pose={"x": 40, "torso": 18, "racketHip": 76, "racketKnee": 70, "otherHip": -46, "otherKnee": 8,
                    "racketShoulder": 140, "racketElbow": 10, "wrist": 10, "otherShoulder": -50,
                    "otherElbow": 10}),
          key('Recover', 'Back to base, expect a smash', 620, pose=READY)])

add(id='drive', level='Strokes', kind='figure', title='Forehand drive',
    summary='A fast, flat shot at shoulder height. Common in doubles.',
    points=['Short swing.', 'Contact in front, at net height or above.', 'Snap with forearm and fingers.',
            'Reset the racket in front.'],
    mistakes=['Big backswing.', 'Contact beside the body.', 'Hitting upward.'],
    drill='Drive rally from mid court: 30 flat hits without lifting.',
    flights=[dict(contactKey=2, **{'from': [300, -10]}, arcIn=0, inDuration=420, to=[460, -20], arcOut=0,
                  outDuration=380)],
    keys=[key('Ready', 'Racket up', 0, pose=READY),
          key('Short backswing', 'Elbow up, racket cocked back', 300,
              pose={"torso": 6, "racketShoulder": 100, "racketElbow": 80, "wrist": 60, "otherShoulder": 30,
                    "otherElbow": 40, "racketHip": 10, "racketKnee": 30}),
          key('Contact', 'Flat, in front, at shoulder height', 140, linear=True,
              pose={"torso": 12, "racketShoulder": 95, "racketElbow": 5, "wrist": 0, "otherShoulder": 20,
                    "otherElbow": 40, "racketHip": 34, "racketKnee": 44}),
          key('Compact finish', 'Racket back up quickly', 260,
              pose={"torso": 14, "racketShoulder": 60, "racketElbow": 40, "wrist": -20, "otherShoulder": 20,
                    "otherElbow": 40}),
          key('Ready', 'Prepare for the return', 420, pose=READY)])

# ------------------------------------------------------------------ output
for l in lessons:
    if l['kind'] == 'figure':
        check_figure(l)
if problems:
    print('\n'.join(problems))
    if '--force' not in sys.argv:
        sys.exit(1)
out = {"version": 1, "lessons": [strip(l) for l in lessons]}
with open(OUT, 'w') as fh:
    json.dump(out, fh, indent=1, ensure_ascii=False)
    fh.write('\n')
print(f'wrote {len(lessons)} lessons')
