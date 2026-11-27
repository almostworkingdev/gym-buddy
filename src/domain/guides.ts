import type { Exercise } from './types';

export interface Guide { setup: string; cues: string[]; mistakes: string[]; stopIf: string }

const SHOULDER_STOP = 'Sharp or pinching pain in the front of your shoulder — stop and pick another exercise.';
const ELBOW_STOP = 'Sharp pain in the elbow (not muscle burn) — stop and go lighter or swap.';
const KNEE_STOP = 'Sharp pain in or around the knee — stop and swap to a knee-friendly exercise.';
const CARDIO_STOP = 'Chest pain, dizziness, or you can’t catch your breath — stop straight away. Get medical help if chest pain doesn’t ease quickly.';
const BACK_STOP = 'Sharp pain in your lower back, or pain running down a leg — stop straight away.';

export const GUIDES: Record<string, Guide> = {
  bench_press: {
    setup: 'Lie with your eyes under the bar, feet flat, shoulder blades squeezed together and down.',
    cues: ['Grip just wider than shoulders, wrists straight', 'Lower to mid-chest, elbows about 45° from your body', 'Press up and slightly back over your shoulders'],
    mistakes: ['Bouncing the bar off your chest', 'Flaring elbows straight out to the sides'],
    stopIf: SHOULDER_STOP,
  },
  db_bench_press: {
    setup: 'Sit with the dumbbells on your thighs, then lie back and bring them to your chest.',
    cues: ['Press up until arms are straight, dumbbells over your chest', 'Lower slowly until they’re level with your chest', 'Keep shoulder blades pinned to the bench'],
    mistakes: ['Dropping the dumbbells too low and stretching the shoulders', 'Clanging the dumbbells together at the top'],
    stopIf: SHOULDER_STOP,
  },
  smith_bench_press: {
    setup: 'Set a flat bench under the Smith bar so it lines up with your mid-chest.',
    cues: ['Twist the bar to unhook, hands just wider than shoulders', 'Lower under control to mid-chest', 'Press up, then twist to re-hook at the top'],
    mistakes: ['Bench in the wrong spot so the bar hits your neck or belly'],
    stopIf: SHOULDER_STOP,
  },
  incline_db_press: {
    setup: 'Set the bench to about 30°. Sit back with the dumbbells at your upper chest.',
    cues: ['Press up and slightly in, over your upper chest', 'Lower slowly to the sides of your upper chest', 'Keep your back and head on the bench'],
    mistakes: ['Bench set too steep — it turns into a shoulder press'],
    stopIf: SHOULDER_STOP,
  },
  pec_deck_fly: {
    setup: 'Set the seat so the handles are at chest height. Sit tall, back against the pad.',
    cues: ['Keep a soft bend in your elbows the whole time', 'Bring the handles together in front of your chest', 'Open slowly until you feel a stretch, not pain'],
    mistakes: ['Letting the weight yank your arms too far back'],
    stopIf: SHOULDER_STOP,
  },
  cable_fly: {
    setup: 'Set both pulleys high. Take a handle in each hand and step forward, one foot ahead.',
    cues: ['Lean slightly forward, soft bend in the elbows', 'Sweep the handles down and together like a hug', 'Control them back until your arms are level with your body'],
    mistakes: ['Bending the elbows into a press'],
    stopIf: SHOULDER_STOP,
  },
  push_up: {
    setup: 'Hands just wider than shoulders, legs straight back, body in one line from head to heels.',
    cues: ['Squeeze your glutes and brace your stomach', 'Lower until your chest nearly touches the floor', 'Elbows angled back, not straight out'],
    mistakes: ['Hips sagging or sticking up', 'Only going halfway down'],
    stopIf: 'Wrist or shoulder pain that sharpens — switch to knee push-ups or hands on a bench.',
  },
  knee_push_up: {
    setup: 'Like a push-up but with your knees on the floor. Body straight from knees to head.',
    cues: ['Hands just wider than shoulders', 'Lower your chest towards the floor', 'Push back up without letting your hips bend'],
    mistakes: ['Bending at the hips instead of moving as one piece'],
    stopIf: 'Wrist or shoulder pain that sharpens — stop and rest.',
  },
  dips: {
    setup: 'Hold the bars and lift yourself up with straight arms. Cross or bend your legs.',
    cues: ['Lean slightly forward for chest, stay upright for triceps', 'Lower until your elbows are about 90°', 'Push back up without locking hard'],
    mistakes: ['Going too deep and over-stretching the shoulders'],
    stopIf: SHOULDER_STOP,
  },
  deadlift: {
    setup: 'Bar over the middle of your feet. Hinge down and grip just outside your legs.',
    cues: ['Flat back, chest up, shoulders over the bar', 'Push the floor away and stand tall, bar close to your legs', 'Lower by pushing hips back, then bending knees'],
    mistakes: ['Rounding the lower back', 'Letting the bar drift away from your legs'],
    stopIf: BACK_STOP,
  },
  pull_up: {
    setup: 'Hang from the bar, hands a bit wider than shoulders, arms straight.',
    cues: ['Pull your shoulder blades down first', 'Pull your chest towards the bar', 'Lower all the way under control'],
    mistakes: ['Kicking or swinging to get up', 'Half reps that never straighten the arms'],
    stopIf: SHOULDER_STOP,
  },
  lat_pulldown: {
    setup: 'Knees under the pads, wide grip on the bar, sit tall.',
    cues: ['Lean back slightly', 'Pull the bar to your upper chest, elbows down and back', 'Let it rise slowly until your arms are straight'],
    mistakes: ['Pulling the bar behind your neck', 'Leaning way back and swinging'],
    stopIf: SHOULDER_STOP,
  },
  barbell_row: {
    setup: 'Hold the bar, soft knees, hinge forward until your back is nearly level. Back flat.',
    cues: ['Row the bar to your belly button', 'Squeeze your shoulder blades together at the top', 'Lower until your arms are straight'],
    mistakes: ['Standing up as you row', 'Rounding your back'],
    stopIf: BACK_STOP,
  },
  seated_cable_row: {
    setup: 'Feet on the plates, knees soft. Grab the handle and sit tall.',
    cues: ['Pull the handle to your stomach', 'Squeeze shoulder blades together', 'Reach forward slowly without rounding your back'],
    mistakes: ['Rocking your whole body back and forth'],
    stopIf: BACK_STOP,
  },
  db_row: {
    setup: 'One knee and hand on a bench, back flat, dumbbell hanging in the other hand.',
    cues: ['Pull the dumbbell to your hip', 'Keep your elbow close to your side', 'Lower until your arm is straight'],
    mistakes: ['Twisting your body to lift the weight'],
    stopIf: BACK_STOP,
  },
  face_pull: {
    setup: 'Rope on a high pulley. Hold the ends with thumbs pointing back and step back.',
    cues: ['Pull the rope towards your face', 'Elbows high and wide, hands finish beside your ears', 'Return slowly'],
    mistakes: ['Going too heavy and leaning back'],
    stopIf: SHOULDER_STOP,
  },
  inverted_row_table: {
    setup: 'Lie under a heavy, sturdy table and make sure it can’t tip (push it against a wall or have someone sit on it). Grip the edge, body straight, heels on the floor.',
    cues: ['Pull your chest up to the table', 'Keep your body straight like a plank', 'Lower slowly until your arms are straight'],
    mistakes: ['Hips dropping on the way up'],
    stopIf: 'The table wobbles or slides — stop and use something solid.',
  },
  overhead_press: {
    setup: 'Bar resting at your collarbones, hands just wider than shoulders, feet hip-width.',
    cues: ['Squeeze your glutes and brace', 'Press straight up, moving your head back out of the way', 'Finish with the bar over the middle of your head'],
    mistakes: ['Leaning back to push it up'],
    stopIf: `${SHOULDER_STOP} Also stop for lower-back pain.`,
  },
  db_shoulder_press: {
    setup: 'Dumbbells at shoulder height, palms facing forward. Sit or stand tall.',
    cues: ['Press up until your arms are straight', 'Keep your ribs down, don’t arch', 'Lower back to shoulder height'],
    mistakes: ['Arching your lower back'],
    stopIf: SHOULDER_STOP,
  },
  lateral_raise: {
    setup: 'Dumbbells at your sides, slight bend in the elbows.. Arms go out to the sides.',
    cues: ['Raise your arms out to the sides to shoulder height', 'Lead with your elbows', 'Lower slowly'],
    mistakes: ['Swinging the weights up', 'Shrugging your shoulders to your ears'],
    stopIf: SHOULDER_STOP,
  },
  cable_lateral_raise: {
    setup: 'Low pulley, handle in the hand furthest from the machine. (Arm goes out to the side.)',
    cues: ['Raise your arm out to the side to shoulder height', 'Keep a slight elbow bend', 'Lower slowly against the cable'],
    mistakes: ['Leaning away to cheat the weight up'],
    stopIf: SHOULDER_STOP,
  },
  pike_push_up: {
    setup: 'Start in a push-up, then walk your feet in and lift your hips into an upside-down V.',
    cues: ['Bend your elbows to lower your head towards the floor', 'Keep hips high', 'Push back up to straight arms'],
    mistakes: ['Letting your hips drop so it becomes a normal push-up'],
    stopIf: 'Neck or shoulder pain, or you feel dizzy — stop and stand up slowly.',
  },
  reverse_snow_angel: {
    setup: 'Lie face down, arms by your sides, palms down. Lift your arms just off the floor.',
    cues: ['Sweep your arms round to above your head', 'Keep them off the floor the whole time', 'Sweep back slowly'],
    mistakes: ['Lifting your chest too high and straining your lower back'],
    stopIf: SHOULDER_STOP,
  },
  barbell_curl: {
    setup: 'Stand tall holding the bar with palms facing forward, hands shoulder-width.',
    cues: ['Keep your elbows by your sides', 'Curl the bar up to your shoulders', 'Lower all the way slowly'],
    mistakes: ['Swinging your body to lift the bar'],
    stopIf: ELBOW_STOP,
  },
  ez_curl: {
    setup: 'Hold the EZ bar on its angled grips, palms facing up and slightly in.',
    cues: ['Elbows stay pinned at your sides', 'Curl up to your chest', 'Lower slowly to straight arms'],
    mistakes: ['Elbows drifting forward as you lift'],
    stopIf: ELBOW_STOP,
  },
  db_curl: {
    setup: 'Dumbbells at your sides, palms facing forward.',
    cues: ['Curl up while keeping elbows still', 'Squeeze at the top', 'Lower slowly'],
    mistakes: ['Swinging', 'Only lowering halfway'],
    stopIf: ELBOW_STOP,
  },
  hammer_curl: {
    setup: 'Dumbbells at your sides, palms facing your legs.',
    cues: ['Keep palms facing in the whole time', 'Curl up to your shoulders', 'Lower slowly'],
    mistakes: ['Letting elbows swing forward'],
    stopIf: ELBOW_STOP,
  },
  cable_curl: {
    setup: 'Straight bar on the low pulley. Stand close, palms up.',
    cues: ['Elbows by your sides', 'Curl the bar to your chest', 'Lower slowly against the cable'],
    mistakes: ['Leaning back to finish the rep'],
    stopIf: ELBOW_STOP,
  },
  towel_curl: {
    setup: 'Loop a towel under one foot and hold both ends, elbows at your sides.',
    cues: ['Curl up while your foot pushes down to make it hard', 'Squeeze at the top', 'Lower slowly, still resisting'],
    mistakes: ['Not pushing hard enough with the foot — it gets too easy'],
    stopIf: ELBOW_STOP,
  },
  tricep_pushdown: {
    setup: 'Rope or bar on a high pulley. Stand close, elbows tucked at your sides.',
    cues: ['Push down until your arms are straight', 'Only your forearms move', 'Let it come up to chest height slowly'],
    mistakes: ['Elbows flaring out or moving forward', 'Leaning over to push with body weight'],
    stopIf: ELBOW_STOP,
  },
  skull_crusher: {
    setup: 'Lie on a bench holding the bar above your chest, arms straight.',
    cues: ['Bend only at the elbows', 'Lower the bar towards your forehead', 'Straighten your arms back up'],
    mistakes: ['Elbows flaring out', 'Going too heavy — this one punishes elbows'],
    stopIf: ELBOW_STOP,
  },
  oh_db_extension: {
    setup: 'Hold one dumbbell overhead with both hands, arms straight.',
    cues: ['Keep elbows pointing up', 'Lower the dumbbell behind your head', 'Straighten your arms to lift it back'],
    mistakes: ['Elbows flaring wide', 'Arching your back'],
    stopIf: `${ELBOW_STOP} Also stop for shoulder pain.`,
  },
  bench_dip: {
    setup: 'Hands on a sturdy chair or bench behind you, legs out in front.',
    cues: ['Lower by bending your elbows straight back', 'Go down until elbows are about 90°', 'Push back up'],
    mistakes: ['Going too low and straining the front of the shoulders'],
    stopIf: SHOULDER_STOP,
  },
  back_squat: {
    setup: 'Bar on your upper back (not your neck) in a rack set at chest height. Feet shoulder-width, toes slightly out.',
    cues: ['Brace your stomach and keep your chest up', 'Sit down and back until thighs are about level with the floor', 'Drive up through your whole foot, knees following your toes'],
    mistakes: ['Knees caving inwards', 'Heels lifting off the floor'],
    stopIf: `${KNEE_STOP} Also stop for lower-back pain.`,
  },
  smith_squat: {
    setup: 'Bar on your upper back, feet slightly in front of the bar, shoulder-width.',
    cues: ['Twist to unhook, brace your stomach', 'Lower until thighs are about level', 'Push up through your heels, then twist to re-hook'],
    mistakes: ['Feet directly under the bar, which tips you forward'],
    stopIf: KNEE_STOP,
  },
  goblet_squat: {
    setup: 'Hold one dumbbell or kettlebell against your chest with both hands. Feet just wider than shoulders.',
    cues: ['Keep the weight close and your chest tall', 'Sit down between your knees', 'Stand up by pushing the floor away'],
    mistakes: ['Leaning forward so the weight pulls you down'],
    stopIf: KNEE_STOP,
  },
  bodyweight_squat: {
    setup: 'Feet shoulder-width, toes slightly out, arms out in front for balance.',
    cues: ['Sit down and back like onto a chair', 'Go as low as you can with a flat back', 'Stand tall and squeeze your glutes'],
    mistakes: ['Heels lifting', 'Knees caving in'],
    stopIf: KNEE_STOP,
  },
  leg_press: {
    setup: 'Sit with your back flat against the pad, feet shoulder-width in the middle of the platform.',
    cues: ['Release the safety handles', 'Lower until knees are about 90°', 'Press back up without locking your knees straight'],
    mistakes: ['Lowering so far your lower back curls off the pad', 'Snapping the knees straight at the top'],
    stopIf: KNEE_STOP,
  },
  leg_extension: {
    setup: 'Sit back, line your knee up with the machine’s pivot, pad just above your ankles.',
    cues: ['Straighten your legs fully', 'Squeeze your thighs for a second', 'Lower slowly'],
    mistakes: ['Swinging the weight up with momentum'],
    stopIf: KNEE_STOP,
  },
  leg_curl: {
    setup: 'Set the pad just above your heels. Seated: thigh pad holds you down; lying: hips stay flat.',
    cues: ['Curl your heels towards your bum', 'Squeeze the back of your legs', 'Lower slowly'],
    mistakes: ['Hips lifting off the pad on the lying version'],
    stopIf: 'Cramping or sharp pain behind the knee — stop and stretch gently.',
  },
  rdl_db: {
    setup: 'Stand tall with dumbbells in front of your thighs, knees soft.',
    cues: ['Push your hips back, sliding the weights down your legs', 'Keep your back flat — stop when you feel a stretch in your hamstrings', 'Squeeze your glutes to stand back up'],
    mistakes: ['Rounding your back to reach lower', 'Turning it into a squat by bending the knees a lot'],
    stopIf: BACK_STOP,
  },
  split_squat: {
    setup: 'Back foot on a bench behind you, front foot far enough forward that your knee stays over your foot.',
    cues: ['Lower straight down', 'Back knee goes towards the floor', 'Push up through your front heel'],
    mistakes: ['Front foot too close to the bench', 'Leaning way forward'],
    stopIf: KNEE_STOP,
  },
  lunge: {
    setup: 'Stand tall, feet hip-width.',
    cues: ['Take a big step forward', 'Lower your back knee towards the floor', 'Push back to standing and switch legs'],
    mistakes: ['Front knee shooting far past the toes', 'Short steps that crush the knee'],
    stopIf: KNEE_STOP,
  },
  hip_thrust: {
    setup: 'Upper back against a bench, bar over your hips (use a pad), feet flat and hip-width.',
    cues: ['Drive your hips up until your body is flat like a table', 'Squeeze your glutes hard at the top', 'Lower under control'],
    mistakes: ['Arching your lower back instead of using your glutes'],
    stopIf: BACK_STOP,
  },
  glute_bridge: {
    setup: 'Lie on your back, knees bent, feet flat and close to your bum.',
    cues: ['Push your hips up through your heels', 'Squeeze your glutes at the top', 'Lower slowly'],
    mistakes: ['Pushing through your toes instead of your heels'],
    stopIf: BACK_STOP,
  },
  wall_sit: {
    setup: 'Back flat against a wall, slide down until your knees are about 90°.',
    cues: ['Knees over your ankles', 'Keep your back flat on the wall', 'Breathe and hold — log the seconds as reps'],
    mistakes: ['Sliding down too low and loading the knees'],
    stopIf: KNEE_STOP,
  },
  calf_raise: {
    setup: 'Stand on the edge of a step, heels hanging off. Hold something for balance.',
    cues: ['Rise up onto your toes as high as you can', 'Pause at the top', 'Lower your heels below the step slowly'],
    mistakes: ['Bouncing quickly through short reps'],
    stopIf: 'Sharp pain in the Achilles (back of the ankle) — stop.',
  },
  calf_raise_db: {
    setup: 'Hold dumbbells at your sides and stand on a step edge.',
    cues: ['Rise onto your toes', 'Pause and squeeze', 'Lower your heels below the step'],
    mistakes: ['Bending the knees to cheat'],
    stopIf: 'Sharp pain in the Achilles (back of the ankle) — stop.',
  },
  kb_swing: {
    setup: 'Feet wider than shoulders, kettlebell on the floor a little in front of you.',
    cues: ['Hike the bell back between your legs, hinging at the hips', 'Snap your hips forward so the bell floats to chest height', 'Let it fall back and hinge again — arms just guide it'],
    mistakes: ['Squatting it instead of hinging', 'Lifting it with your arms'],
    stopIf: BACK_STOP,
  },
  superman: {
    setup: 'Lie face down, arms stretched out in front.',
    cues: ['Lift your arms, chest and legs a little off the floor', 'Hold for a breath', 'Lower slowly'],
    mistakes: ['Cranking your neck up to look forward'],
    stopIf: BACK_STOP,
  },
  plank: {
    setup: 'Forearms on the floor under your shoulders, legs straight back.',
    cues: ['Body in one straight line from head to heels', 'Squeeze your glutes and brace your stomach', 'Breathe — log the seconds as reps'],
    mistakes: ['Hips sagging or piking up'],
    stopIf: 'Lower-back pain — drop your knees or stop.',
  },
  dead_bug: {
    setup: 'Lie on your back, arms up to the ceiling, knees bent at 90° above your hips.',
    cues: ['Press your lower back into the floor', 'Lower opposite arm and leg slowly', 'Return and switch sides'],
    mistakes: ['Lower back lifting off the floor'],
    stopIf: 'Lower-back pain — make the movement smaller.',
  },
  hanging_leg_raise: {
    setup: 'Hang from a bar with straight arms.',
    cues: ['Raise your knees (or straight legs) towards your chest', 'Curl your hips up at the top', 'Lower slowly without swinging'],
    mistakes: ['Swinging to get the legs up'],
    stopIf: SHOULDER_STOP,
  },
  cable_crunch: {
    setup: 'Kneel facing a high pulley, rope held beside your head.',
    cues: ['Crunch down, bringing your elbows towards your knees', 'Round your spine — hips stay still', 'Come back up slowly'],
    mistakes: ['Pulling with your arms', 'Sitting back onto your heels'],
    stopIf: BACK_STOP,
  },
  burpee: {
    setup: 'Stand with feet shoulder-width and some space around you.',
    cues: ['Squat down and put your hands on the floor', 'Jump your feet back to a push-up position, then back in', 'Stand and jump up'],
    mistakes: ['Letting your hips sag in the plank part'],
    stopIf: CARDIO_STOP,
  },
  treadmill_run: {
    setup: 'Clip the safety key to your clothes. Start walking slowly before speeding up.',
    cues: ['Stand tall, look ahead not down', 'Land under your hips with short, light steps', 'Pick a pace you could still talk at'],
    mistakes: ['Holding onto the rails the whole time'],
    stopIf: CARDIO_STOP,
  },
  bike_ride: {
    setup: 'Set the seat so your knee is only slightly bent with the pedal at the bottom.',
    cues: ['Keep a steady rhythm', 'Choose a resistance you can keep going at', 'Sit tall, relaxed shoulders'],
    mistakes: ['Seat too low, which strains the knees'],
    stopIf: CARDIO_STOP,
  },
  row_session: {
    setup: 'Strap your feet in, sit tall, hold the handle with straight arms.',
    cues: ['Push with your legs first', 'Then lean back slightly and pull the handle to your ribs', 'Reverse: arms, body, then legs'],
    mistakes: ['Pulling with your arms before your legs push'],
    stopIf: `${CARDIO_STOP} Also stop for lower-back pain.`,
  },
  elliptical_session: {
    setup: 'Step on, hold the handles, start slowly.',
    cues: ['Push and pull the handles to use your arms', 'Keep your heels down', 'Stand tall'],
    mistakes: ['Leaning on the console'],
    stopIf: CARDIO_STOP,
  },
  stair_session: {
    setup: 'Hold the rails lightly and start at a slow speed.',
    cues: ['Step through your whole foot', 'Stand upright', 'Use the rails for balance only'],
    mistakes: ['Hanging your body weight on the rails'],
    stopIf: CARDIO_STOP,
  },
  run_outside: {
    setup: 'Comfortable shoes, warm up with a few minutes of walking.',
    cues: ['Easy pace you could chat at', 'Short, light steps', 'Relax your shoulders and hands'],
    mistakes: ['Starting too fast and burning out'],
    stopIf: CARDIO_STOP,
  },
  jump_rope: {
    setup: 'Hold the handles at hip height; the rope should reach your armpits when you stand on it.',
    cues: ['Small jumps on the balls of your feet', 'Turn the rope with your wrists, not your arms', 'Keep a steady rhythm'],
    mistakes: ['Jumping too high', 'Landing flat-footed'],
    stopIf: `${CARDIO_STOP} Also stop for ankle or shin pain.`,
  },
};

/** The guide for an exercise; custom or not-yet-written ones fall back to their how-to lines. */
export function guideFor(ex: Exercise): Guide {
  return GUIDES[ex.id] ?? {
    setup: ex.howTo[0] ?? 'Set up somewhere safe with room to move.',
    cues: ex.howTo.length ? ex.howTo : ['Move slowly and under control'],
    mistakes: [], stopIf: 'Sharp pain anywhere — stop.',
  };
}
