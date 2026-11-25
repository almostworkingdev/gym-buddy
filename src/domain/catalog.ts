import type { EquipmentId, Exercise, Gym, InjuryId, Muscle } from './types';

export const EQUIPMENT: Record<EquipmentId, { name: string; group: 'Free weights' | 'Machines' | 'Cardio'; howTo: string[] }> = {
  barbell_rack: { name: 'Squat rack / power rack', group: 'Free weights', howTo: ['A steel cage or stand that holds a barbell at shoulder height.', 'Set the safety bars just below the lowest point of your lift.'] },
  barbell: { name: 'Barbell & plates', group: 'Free weights', howTo: ['A long 20 kg bar you load with weight plates on each end.', 'Always use clips so the plates can’t slide off.'] },
  dumbbells: { name: 'Dumbbells', group: 'Free weights', howTo: ['Short handheld weights, usually on a rack in pairs.', 'Lift them off the rack with a straight back and put them back where they came from.'] },
  bench: { name: 'Flat bench', group: 'Free weights', howTo: ['A padded flat bench for pressing and rows.', 'Keep both feet on the floor for balance.'] },
  adjustable_bench: { name: 'Adjustable bench', group: 'Free weights', howTo: ['A bench whose back tilts up for incline work.', 'Lock the pin fully before you sit on it.'] },
  ez_bar: { name: 'EZ curl bar', group: 'Free weights', howTo: ['A short bar with zig-zag bends in the middle.', 'The angled grip is easier on wrists for curls and skull crushers.'] },
  kettlebells: { name: 'Kettlebells', group: 'Free weights', howTo: ['A cannonball-shaped weight with a handle on top.', 'Great for swings and goblet squats — drive with your hips, not your arms.'] },
  cable_machine: { name: 'Cable machine', group: 'Machines', howTo: ['A tall frame with a pulley you can slide up and down, attached to a weight stack.', 'Move the pin to pick the weight; clip on a handle, rope or bar.'] },
  smith_machine: { name: 'Smith machine', group: 'Machines', howTo: ['A barbell fixed on rails, so it only moves straight up and down.', 'Twist the bar to unhook it and to lock it back on the hooks.'] },
  leg_press: { name: 'Leg press', group: 'Machines', howTo: ['You sit back and push a big platform away with your feet.', 'Never lock your knees straight at the top.'] },
  lat_pulldown: { name: 'Lat pulldown', group: 'Machines', howTo: ['A seat with knee pads and a wide bar hanging from above.', 'Tuck your knees under the pads and pull the bar to your upper chest.'] },
  seated_row: { name: 'Seated cable row', group: 'Machines', howTo: ['A low seat with foot plates and a cable handle in front.', 'Sit tall and pull the handle to your belly, squeezing your shoulder blades.'] },
  leg_extension: { name: 'Leg extension', group: 'Machines', howTo: ['A seat with a padded bar in front of your shins.', 'Line your knee up with the machine’s pivot dot, then straighten your legs.'] },
  leg_curl: { name: 'Leg curl', group: 'Machines', howTo: ['A machine with a pad behind your ankles (seated or lying).', 'Curl your heels toward your bum, slow on the way back.'] },
  pec_deck: { name: 'Pec deck / chest fly machine', group: 'Machines', howTo: ['A seat with two arms or handles that swing together in front of you.', 'Keep a soft bend in your elbows and hug the handles together.'] },
  pullup_bar: { name: 'Pull-up bar', group: 'Machines', howTo: ['A fixed bar high up, often on top of a rack or dip station.', 'Many gyms have an assisted pull-up machine — kneel on the pad to make it easier.'] },
  dip_station: { name: 'Dip station', group: 'Machines', howTo: ['Two parallel handles at about hip height.', 'Support yourself on straight arms, then lower by bending your elbows.'] },
  treadmill: { name: 'Treadmill', group: 'Cardio', howTo: ['A running machine with a moving belt.', 'Clip the safety key to your clothes and start slow before speeding up.'] },
  bike: { name: 'Exercise bike', group: 'Cardio', howTo: ['A stationary bike — upright or with a backrest.', 'Set the seat so your knee is only slightly bent at the bottom.'] },
  rower: { name: 'Rowing machine', group: 'Cardio', howTo: ['You sit on a sliding seat and pull a handle attached to a fan.', 'Push with your legs first, then lean back, then pull with your arms.'] },
  elliptical: { name: 'Elliptical / cross-trainer', group: 'Cardio', howTo: ['Pedals that move in an oval with handles that swing.', 'Low impact on knees — keep your heels down.'] },
  stair_climber: { name: 'Stair climber', group: 'Cardio', howTo: ['A machine with a moving staircase.', 'Stand tall and use the rails for balance only, not to hold your weight.'] },
};

const knee: InjuryId[] = ['knee'];
const back: InjuryId[] = ['lower_back'];
const shoulder: InjuryId[] = ['shoulder'];

function ex(
  id: string, name: string, kind: Exercise['kind'], muscles: Muscle[], equipment: EquipmentId[],
  avoidWith: InjuryId[], alternatives: string[], howTo: string[],
): Exercise {
  return { id, name, kind, muscles, equipment, avoidWith, alternatives, howTo };
}

export const EXERCISES: Exercise[] = [
  // Chest
  ex('bench_press', 'Bench Press', 'strength', ['chest', 'triceps', 'shoulders'], ['barbell', 'bench'], shoulder, ['db_bench_press', 'smith_bench_press', 'push_up'], ['Lie on the bench, eyes under the bar, feet flat.', 'Lower the bar to mid-chest, then press it back up.']),
  ex('db_bench_press', 'Dumbbell Bench Press', 'strength', ['chest', 'triceps'], ['dumbbells', 'bench'], shoulder, ['bench_press', 'push_up'], ['Lie back with a dumbbell in each hand over your chest.', 'Lower them to the sides of your chest, then press up.']),
  ex('incline_db_press', 'Incline Dumbbell Press', 'strength', ['chest', 'shoulders'], ['dumbbells', 'adjustable_bench'], shoulder, ['db_bench_press', 'push_up'], ['Set the bench to a low incline (about 30°).', 'Press the dumbbells up over your upper chest.']),
  ex('smith_bench_press', 'Smith Machine Bench Press', 'strength', ['chest', 'triceps'], ['smith_machine', 'bench'], shoulder, ['bench_press', 'push_up'], ['Slide a flat bench under the Smith bar.', 'Unhook, lower to mid-chest, press, re-hook.']),
  ex('pec_deck_fly', 'Machine Chest Fly', 'strength', ['chest'], ['pec_deck'], shoulder, ['cable_fly', 'push_up'], ['Sit tall with handles at chest height.', 'Bring the handles together in front, then open slowly.']),
  ex('cable_fly', 'Cable Fly', 'strength', ['chest'], ['cable_machine'], shoulder, ['pec_deck_fly', 'push_up'], ['Set both pulleys high, step forward between them.', 'Sweep the handles down and together in a hugging motion.']),
  ex('push_up', 'Push-up', 'bodyweight', ['chest', 'triceps', 'core'], [], ['wrist'], ['knee_push_up'], ['Hands just wider than shoulders, body in a straight line.', 'Lower your chest to the floor, then push back up.']),
  ex('knee_push_up', 'Knee Push-up', 'bodyweight', ['chest', 'triceps'], [], ['wrist'], ['push_up'], ['Like a push-up, but with your knees on the floor.', 'Keep a straight line from knees to head.']),
  ex('dips', 'Dips', 'bodyweight', ['chest', 'triceps'], ['dip_station'], shoulder, ['bench_dip', 'push_up'], ['Hold yourself up on straight arms.', 'Lower until elbows are about 90°, then push up.']),
  // Back
  ex('deadlift', 'Deadlift', 'strength', ['back', 'hamstrings', 'glutes'], ['barbell'], back, ['rdl_db', 'glute_bridge'], ['Bar over mid-foot, grip just outside your legs.', 'Brace, push the floor away and stand tall; lower with a flat back.']),
  ex('pull_up', 'Pull-up', 'bodyweight', ['back', 'biceps'], ['pullup_bar'], shoulder, ['lat_pulldown', 'inverted_row_table'], ['Hang with hands a bit wider than shoulders.', 'Pull your chest toward the bar, lower under control.']),
  ex('lat_pulldown', 'Lat Pulldown', 'strength', ['back', 'biceps'], ['lat_pulldown'], shoulder, ['pull_up', 'db_row'], ['Knees under the pads, wide grip.', 'Pull the bar to your upper chest, let it up slowly.']),
  ex('barbell_row', 'Barbell Row', 'strength', ['back', 'biceps'], ['barbell'], back, ['db_row', 'seated_cable_row'], ['Hinge forward with a flat back, bar hanging.', 'Row the bar to your belly button.']),
  ex('seated_cable_row', 'Seated Cable Row', 'strength', ['back', 'biceps'], ['seated_row'], [], ['db_row', 'barbell_row'], ['Feet on the plates, sit tall.', 'Pull the handle to your stomach, squeeze shoulder blades.']),
  ex('db_row', 'One-arm Dumbbell Row', 'strength', ['back', 'biceps'], ['dumbbells', 'bench'], [], ['seated_cable_row', 'inverted_row_table'], ['One knee and hand on the bench, back flat.', 'Row the dumbbell to your hip.']),
  ex('face_pull', 'Face Pull', 'strength', ['shoulders', 'back'], ['cable_machine'], [], ['reverse_snow_angel'], ['Rope on a high pulley.', 'Pull the rope toward your face, elbows high and wide.']),
  ex('inverted_row_table', 'Table Row', 'bodyweight', ['back', 'biceps'], [], [], ['db_row'], ['Lie under a sturdy table and grip its edge.', 'Pull your chest up to the table, body straight.']),
  ex('superman', 'Superman', 'bodyweight', ['back', 'glutes'], [], [], ['reverse_snow_angel'], ['Lie face down, arms overhead.', 'Lift arms, chest and legs a little, hold, lower.']),
  // Shoulders
  ex('overhead_press', 'Overhead Press', 'strength', ['shoulders', 'triceps'], ['barbell'], [...shoulder, ...back], ['db_shoulder_press', 'pike_push_up'], ['Bar at your collarbones, squeeze your glutes.', 'Press straight overhead, head through at the top.']),
  ex('db_shoulder_press', 'Dumbbell Shoulder Press', 'strength', ['shoulders', 'triceps'], ['dumbbells'], shoulder, ['overhead_press', 'pike_push_up'], ['Dumbbells at shoulder height, palms forward.', 'Press up until arms are straight.']),
  ex('lateral_raise', 'Lateral Raise', 'strength', ['shoulders'], ['dumbbells'], shoulder, ['cable_lateral_raise'], ['Dumbbells at your sides, slight elbow bend.', 'Raise out to shoulder height, lower slowly.']),
  ex('cable_lateral_raise', 'Cable Lateral Raise', 'strength', ['shoulders'], ['cable_machine'], shoulder, ['lateral_raise'], ['Low pulley, handle in the far hand.', 'Raise your arm out to the side to shoulder height.']),
  ex('pike_push_up', 'Pike Push-up', 'bodyweight', ['shoulders', 'triceps'], [], [...shoulder, 'wrist'], ['push_up'], ['Hips high in an upside-down V.', 'Bend your elbows to lower your head toward the floor, push back.']),
  ex('reverse_snow_angel', 'Reverse Snow Angel', 'bodyweight', ['shoulders', 'back'], [], [], ['superman'], ['Lie face down, arms by your sides, lift them slightly.', 'Sweep arms overhead and back like a snow angel.']),
  // Arms
  ex('barbell_curl', 'Barbell Curl', 'strength', ['biceps'], ['barbell'], ['elbow', 'wrist'], ['db_curl', 'ez_curl'], ['Stand tall, underhand grip.', 'Curl the bar to your shoulders, elbows still.']),
  ex('ez_curl', 'EZ Bar Curl', 'strength', ['biceps'], ['ez_bar'], ['elbow'], ['db_curl', 'barbell_curl'], ['Hold the angled grips.', 'Curl up, lower slowly.']),
  ex('db_curl', 'Dumbbell Curl', 'strength', ['biceps'], ['dumbbells'], ['elbow'], ['hammer_curl', 'cable_curl'], ['Dumbbells at your sides, palms forward.', 'Curl up without swinging.']),
  ex('hammer_curl', 'Hammer Curl', 'strength', ['biceps'], ['dumbbells'], ['elbow'], ['db_curl'], ['Palms facing each other.', 'Curl up like hammering a nail.']),
  ex('cable_curl', 'Cable Curl', 'strength', ['biceps'], ['cable_machine'], ['elbow'], ['db_curl'], ['Bar on the low pulley.', 'Curl it up to your chest, elbows pinned.']),
  ex('towel_curl', 'Towel Curl', 'bodyweight', ['biceps'], [], ['elbow'], ['db_curl'], ['Loop a towel under one foot, hold both ends.', 'Curl up while your foot pushes down to resist.']),
  ex('tricep_pushdown', 'Tricep Pushdown', 'strength', ['triceps'], ['cable_machine'], ['elbow'], ['skull_crusher', 'bench_dip'], ['Rope or bar on the high pulley.', 'Elbows by your sides, push down until arms are straight.']),
  ex('skull_crusher', 'Skull Crusher', 'strength', ['triceps'], ['ez_bar', 'bench'], ['elbow'], ['tricep_pushdown', 'oh_db_extension'], ['Lie on a bench, bar above your chest.', 'Bend only the elbows to lower toward your forehead, then extend.']),
  ex('oh_db_extension', 'Overhead Dumbbell Extension', 'strength', ['triceps'], ['dumbbells'], ['elbow', 'shoulder'], ['tricep_pushdown'], ['Hold one dumbbell overhead with both hands.', 'Lower it behind your head, then straighten your arms.']),
  ex('bench_dip', 'Chair Dip', 'bodyweight', ['triceps'], [], ['shoulder', 'wrist'], ['tricep_pushdown'], ['Hands on a sturdy chair behind you, legs out.', 'Lower by bending your elbows, push back up.']),
  // Legs
  ex('back_squat', 'Barbell Squat', 'strength', ['quads', 'glutes'], ['barbell', 'barbell_rack'], [...knee, ...back], ['goblet_squat', 'leg_press', 'bodyweight_squat'], ['Bar on your upper back, feet shoulder-width.', 'Sit down and back until thighs are about parallel, stand up.']),
  ex('goblet_squat', 'Goblet Squat', 'strength', ['quads', 'glutes'], ['dumbbells'], knee, ['back_squat', 'bodyweight_squat'], ['Hold one dumbbell at your chest.', 'Squat down between your knees, chest up.']),
  ex('leg_press', 'Leg Press', 'strength', ['quads', 'glutes'], ['leg_press'], knee, ['back_squat', 'goblet_squat'], ['Feet shoulder-width in the middle of the platform.', 'Lower until knees reach about 90°, press back up.']),
  ex('smith_squat', 'Smith Machine Squat', 'strength', ['quads', 'glutes'], ['smith_machine'], knee, ['back_squat', 'goblet_squat'], ['Bar on your upper back, feet slightly in front.', 'Unhook, squat, stand, re-hook.']),
  ex('rdl_db', 'Dumbbell Romanian Deadlift', 'strength', ['hamstrings', 'glutes'], ['dumbbells'], back, ['deadlift', 'glute_bridge'], ['Soft knees, dumbbells in front of your thighs.', 'Push your hips back and lower along your legs, then stand.']),
  ex('leg_extension', 'Leg Extension', 'strength', ['quads'], ['leg_extension'], knee, ['goblet_squat', 'wall_sit'], ['Knee lined up with the pivot.', 'Straighten your legs, lower slowly.']),
  ex('leg_curl', 'Leg Curl', 'strength', ['hamstrings'], ['leg_curl'], [], ['rdl_db', 'glute_bridge'], ['Pad just above your heels.', 'Curl your heels in, release slowly.']),
  ex('split_squat', 'Bulgarian Split Squat', 'strength', ['quads', 'glutes'], ['dumbbells', 'bench'], knee, ['lunge', 'goblet_squat'], ['Back foot on a bench, front foot forward.', 'Lower straight down, push through the front heel.']),
  ex('hip_thrust', 'Hip Thrust', 'strength', ['glutes', 'hamstrings'], ['barbell', 'bench'], [], ['glute_bridge'], ['Upper back on the bench, bar over your hips (use a pad).', 'Drive hips up until flat, squeeze, lower.']),
  ex('calf_raise_db', 'Dumbbell Calf Raise', 'strength', ['calves'], ['dumbbells'], ['ankle'], ['calf_raise'], ['Hold dumbbells, stand on a step edge.', 'Rise onto your toes, lower your heels below the step.']),
  ex('bodyweight_squat', 'Bodyweight Squat', 'bodyweight', ['quads', 'glutes'], [], knee, ['goblet_squat'], ['Feet shoulder-width, arms forward.', 'Sit down and back, then stand up tall.']),
  ex('lunge', 'Lunge', 'bodyweight', ['quads', 'glutes'], [], knee, ['bodyweight_squat'], ['Step forward and lower your back knee toward the floor.', 'Push back to standing; alternate legs.']),
  ex('glute_bridge', 'Glute Bridge', 'bodyweight', ['glutes', 'hamstrings'], [], [], ['hip_thrust'], ['Lie on your back, knees bent, feet flat.', 'Push hips up, squeeze, lower slowly.']),
  ex('wall_sit', 'Wall Sit', 'bodyweight', ['quads'], [], knee, ['bodyweight_squat'], ['Back against a wall, slide down to a chair position.', 'Hold — log the time in seconds as reps.']),
  ex('calf_raise', 'Calf Raise', 'bodyweight', ['calves'], [], ['ankle'], ['calf_raise_db'], ['Stand on a step edge.', 'Rise onto your toes, lower slowly.']),
  // Core
  ex('plank', 'Plank', 'bodyweight', ['core'], [], ['wrist'], ['dead_bug'], ['Forearms down, body straight from head to heels.', 'Hold — log the time in seconds as reps.']),
  ex('dead_bug', 'Dead Bug', 'bodyweight', ['core'], [], [], ['plank'], ['Lie on your back, arms up, knees bent at 90°.', 'Lower opposite arm and leg, keep your lower back flat.']),
  ex('hanging_leg_raise', 'Hanging Leg Raise', 'bodyweight', ['core'], ['pullup_bar'], shoulder, ['dead_bug'], ['Hang from the bar.', 'Raise your knees or legs up, lower without swinging.']),
  ex('cable_crunch', 'Cable Crunch', 'strength', ['core'], ['cable_machine'], back, ['dead_bug'], ['Kneel facing a high pulley with a rope at your head.', 'Crunch down, bringing elbows to knees.']),
  ex('burpee', 'Burpee', 'bodyweight', ['core', 'cardio', 'quads'], [], [...knee, 'wrist'], ['bodyweight_squat'], ['Squat, jump your feet back to a push-up position.', 'Jump feet in and jump up.']),
  ex('kb_swing', 'Kettlebell Swing', 'strength', ['glutes', 'hamstrings', 'cardio'], ['kettlebells'], back, ['glute_bridge'], ['Hinge and hike the bell back between your legs.', 'Snap your hips forward to swing it to chest height.']),
  // Cardio
  ex('treadmill_run', 'Treadmill', 'cardio', ['cardio'], ['treadmill'], ['knee', 'ankle'], ['run_outside', 'bike_ride'], ['Start with a 3-minute walk to warm up.', 'Log time, distance and speed/incline level.']),
  ex('bike_ride', 'Exercise Bike', 'cardio', ['cardio'], ['bike'], [], ['elliptical_session'], ['Pick a resistance you can keep going at.', 'Log time, distance and level.']),
  ex('row_session', 'Rowing Machine', 'cardio', ['cardio', 'back'], ['rower'], back, ['bike_ride'], ['Legs, then body, then arms; reverse on the way back.', 'Log time, distance and damper level.']),
  ex('elliptical_session', 'Elliptical', 'cardio', ['cardio'], ['elliptical'], [], ['bike_ride'], ['Stand tall, push and pull the handles.', 'Log time, distance and level.']),
  ex('stair_session', 'Stair Climber', 'cardio', ['cardio', 'glutes'], ['stair_climber'], knee, ['bike_ride'], ['Light grip on the rails.', 'Log time and level.']),
  ex('run_outside', 'Run Outside', 'cardio', ['cardio'], [], ['knee', 'ankle'], ['jump_rope'], ['Easy pace you could chat at.', 'Log time and distance.']),
  ex('jump_rope', 'Jump Rope', 'cardio', ['cardio', 'calves'], [], ['ankle'], ['run_outside'], ['Small jumps on the balls of your feet.', 'Log time.']),
];

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
export function getExercise(id: string, custom: Exercise[]): Exercise | undefined {
  return byId.get(id) ?? custom.find((e) => e.id === id);
}

export const INJURIES: Record<InjuryId, string> = {
  knee: 'Knees', lower_back: 'Lower back', shoulder: 'Shoulders', wrist: 'Wrists',
  elbow: 'Elbows', neck: 'Neck', hip: 'Hips', ankle: 'Ankles',
};

export const FULL_GYM_EQUIPMENT = Object.keys(EQUIPMENT) as EquipmentId[];
export const HOME_GYM: Gym = { id: 'home', name: 'Home / no equipment', equipment: [], isHome: true };

export function availableExercises(gym: Gym, injuries: InjuryId[], custom: Exercise[]): Exercise[] {
  const has = new Set(gym.equipment);
  const hurt = new Set(injuries);
  const builtIn = EXERCISES.filter(
    (e) => e.equipment.every((q) => has.has(q)) && !e.avoidWith.some((i) => hurt.has(i)),
  );
  return [...builtIn, ...custom];
}
