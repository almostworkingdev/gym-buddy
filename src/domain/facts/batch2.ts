import type { Fact, FactTag } from './index';

const F = (id: string, tags: FactTag[], text: string): Fact => ({ id, tags, text });

// Batch 2. Only well-established facts; hedged where the research is still moving.
export const BATCH2: Fact[] = [
  // --- Training science ---
  F('s101', ['science'], 'Muscles have slow-twitch fibres (built for endurance) and fast-twitch fibres (built for power). Everyone has a mix.'),
  F('s102', ['science'], 'A common guideline for growth is about 10–20 hard sets per muscle each week, built up gradually.'),
  F('s103', ['science'], 'You don’t need to train to total failure every set. Stopping 1–3 reps short builds muscle well with less fatigue.'),
  F('s104', ['science'], '“Reps in reserve” means how many more reps you could have done. It’s a simple way to judge effort.'),
  F('s105', ['science'], 'Free weights and machines both build muscle. Use whichever you can train hard and safely with.'),
  F('s106', ['science'], 'After a few weeks off, most strength comes back quickly — a short break won’t undo months of work.'),
  F('s107', ['science'], 'Muscle mass slowly declines from around your 30s if you don’t train. Lifting is one of the best ways to slow it.'),
  F('s108', ['science'], 'Older adults can still build muscle and strength — it’s never too late to start lifting.'),
  F('s109', ['science'], 'Regular strength training is linked to fewer symptoms of anxiety and depression in many studies.'),
  F('s110', ['science'], '220 minus your age is a rough estimate of max heart rate — handy, but individuals vary a lot.'),
  F('s111', ['science'], 'Holding your breath while bracing on a heavy lift briefly raises blood pressure. Breathe normally on lighter sets.'),
  F('s112', ['science'], 'Muscle tissue is roughly three-quarters water.'),
  F('s113', ['science'], 'Even one bad night’s sleep can lower strength and make the same weight feel heavier.'),
  F('s114', ['science'], 'Women typically gain strength at a similar rate to men relative to where they start.'),
  F('s115', ['science'], 'Supersets — pairing two exercises back to back — can save time without hurting results for most people.'),
  F('s116', ['science'], 'Some studies suggest an ice bath straight after lifting may slightly blunt muscle growth. Save it for other days if size is the goal.'),
  F('s117', ['science'], 'Long static stretches right before lifting can slightly reduce strength for that session. Dynamic warm-ups are better beforehand.'),
  F('s118', ['science'], 'Moving slower on the way down increases time under tension and helps you control the weight.'),
  F('s119', ['science'], 'Feeling the target muscle work (the mind-muscle connection) seems to help most on isolation exercises.'),
  F('s120', ['science'], 'Everyday movement outside the gym — walking, stairs, fidgeting — can burn hundreds of calories a day.'),
  F('s121', ['science'], 'Strength is a skill: practising a lift often makes you better at it, beyond just building muscle.'),
  F('s122', ['science'], 'Recovery differs between people. If you’re still very sore and weak days later, the next session should be easier.'),
  F('s123', ['science'], 'Unilateral exercises (one arm or leg at a time) help even out strength differences between sides.'),
  F('s124', ['science'], 'Beginners can often gain strength every week for months — enjoy those fast early gains.'),
  F('s125', ['science'], 'Heavy compound lifts train many muscles at once, which makes them a time-efficient base for any routine.'),

  // --- Nutrition ---
  F('n101', ['nutrition'], 'Protein and carbs have about 4 calories per gram, fat about 9, and alcohol about 7.'),
  F('n102', ['nutrition'], 'A kilogram of body fat stores roughly 7,700 calories of energy.'),
  F('n103', ['nutrition'], 'Leucine, an amino acid found in protein foods, is a key trigger for muscle building.'),
  F('n104', ['nutrition'], 'Whey protein digests fast; casein digests slowly. Both count toward your daily protein.'),
  F('n105', ['nutrition'], 'Plant proteins can build muscle too — eat enough total protein from a variety of sources.'),
  F('n106', ['nutrition'], 'Protein is the most filling of the main nutrients, which helps when eating in a deficit.'),
  F('n107', ['nutrition'], 'For healthy people, high-protein diets haven’t been shown to harm the kidneys.'),
  F('n108', ['nutrition'], 'Cooked chicken breast has roughly 30 g of protein per 100 g.'),
  F('n109', ['nutrition'], 'Almost half the protein in an egg is in the yolk — eat the whole egg.'),
  F('n110', ['nutrition'], 'Biltong is a high-protein snack — check the label for salt if you eat a lot.'),
  F('n111', ['nutrition'], 'Rooibos tea is naturally caffeine-free — a good evening drink that won’t hurt your sleep.'),
  F('n112', ['nutrition'], 'Peanut butter is mostly fat, not protein. Great food — just count it as a fat source.'),
  F('n113', ['nutrition'], 'Chocolate milk has protein, carbs and fluid — studies show it works well as a recovery drink.'),
  F('n114', ['nutrition'], 'Pale-yellow urine is a simple sign you’re drinking enough water.'),
  F('n115', ['nutrition'], 'Heavy sweating loses salt as well as water — on long, hot sessions, electrolytes can help.'),
  F('n116', ['nutrition'], 'A meal with carbs and protein 1–3 hours before training gives you fuel without feeling stuffed.'),
  F('n117', ['nutrition'], 'Beta-alanine, common in pre-workouts, causes a harmless tingling feeling.'),
  F('n118', ['nutrition'], 'Calorie numbers on labels are estimates and can be noticeably off. Track trends, not perfection.'),
  F('n119', ['nutrition'], 'When bulking, slow gains of about 0.25–0.5% of body weight a week keep extra fat gain lower.'),
  F('n120', ['nutrition'], 'Liquid calories (juice, fizzy drinks, alcohol) add up fast and barely fill you up.'),

  // --- General ---
  F('g101', ['general'], 'Gym chalk is magnesium carbonate — it soaks up sweat so the bar doesn’t slip.'),
  F('g102', ['general'], 'Kettlebells are strongly linked with Russia, where they’re called girya and have been used for strength training for centuries.'),
  F('g103', ['general'], 'The word “dumbbell” is thought to come from a bell-ringing practice device that made no sound.'),
  F('g104', ['general'], 'In the 1800s, treadmills (treadwheels) were used in British prisons as punishment.'),
  F('g105', ['general'], 'Weightlifting was in the first modern Olympic Games in 1896.'),
  F('g106', ['general'], 'Para powerlifting — the bench press — is a Paralympic sport.'),
  F('g107', ['general'], 'A “bro split” trains one muscle group per day: chest day, back day, leg day and so on.'),
  F('g108', ['general'], 'Pull-ups use an overhand grip; chin-ups use an underhand grip and bring in more biceps.'),
  F('g109', ['general'], 'Always put collars on the bar — plates sliding off one side can tip the whole bar.'),
  F('g110', ['general'], 'Waiting for a machine? Asking “how many sets left?” is normal gym etiquette — or ask to work in.'),
  F('g111', ['general'], 'Set the safety bars in a squat rack just below your lowest point so you can bail out safely.'),
  F('g112', ['general'], 'Mirrors in the gym are for checking form, not just selfies.'),
  F('g113', ['general'], 'Gyms are busiest early evening and in January. Quieter times: mid-morning and late at night.'),
  F('g114', ['general'], 'Beginners don’t need to test a one-rep max. Steady progress on 5–10 rep sets shows you’re stronger.'),
  F('g115', ['general'], 'A spotter on the bench should be behind your head, ready to help — not lifting the bar for you.'),
  F('g116', ['general'], 'Write down (or log) what you lift. Memory is unreliable and progress hides in the numbers.'),
  F('g117', ['general'], 'Good form first, then add weight. Ego-lifting is the fastest route to an injury.'),
  F('g118', ['general'], 'A training buddy makes you more likely to show up — even if that buddy is an app.'),
  F('g119', ['general'], 'Gloves are optional. Calluses on your hands are normal for regular lifters.'),
  F('g120', ['general'], 'Bring a water bottle — gym fountains are easy to forget about mid-session.'),

  // --- Legends ---
  F('l101', ['legend'], 'Reg Park won Mr. Universe three times (1951, 1958, 1965), lived in South Africa, and was Arnold’s childhood idol.'),
  F('l102', ['legend'], 'Arnold won his first Mr. Universe title at just 20 years old, in 1967.'),
  F('l103', ['legend'], 'Dorian Yates trained at his Temple Gym in Birmingham, England — a famously no-frills dungeon gym.'),
  F('l104', ['legend'], 'Lee Haney’s famous advice: “Stimulate, don’t annihilate.”'),
  F('l105', ['legend'], 'Franco Columbu also competed in the first World’s Strongest Man in 1977.'),
  F('l106', ['legend'], 'Lou Ferrigno won IFBB Mr. Universe twice and played the Hulk on TV in the late 1970s.'),
  F('l107', ['legend'], 'Bill Pearl won Mr. Universe titles across nearly two decades, from 1953 to 1971.'),
  F('l108', ['legend'], 'Tom Platz is remembered for some of the most famous legs in bodybuilding history.'),
  F('l109', ['legend'], 'Kai Greene, known for his posing artistry, finished second at Mr. Olympia three years running (2012–2014).'),
  F('l110', ['legend'], 'Recent Mr. Olympia winners include Shawn Rhoden (2018), Brandon Curry (2019), Big Ramy (2020, 2021), Hadi Choopan (2022) and Derek Lunsford (2023).'),
  F('l111', ['legend'], 'Samson Dauda won Mr. Olympia in 2024.'),
  F('l112', ['legend'], 'Andrea Shaw won four Ms. Olympia titles in a row, from 2020 to 2023.'),
  F('l113', ['legend'], 'Ronnie Coleman’s life after competing is told in the 2018 documentary “Ronnie Coleman: The King”.'),

  // --- Chest ---
  F('m101', ['chest'], 'Under your pec major sits a smaller muscle, the pec minor, which helps move your shoulder blade.'),
  F('m102', ['chest'], 'In a push-up you lift roughly two-thirds of your body weight.'),
  F('m103', ['chest'], 'Dumbbells let your hands move freely, often giving a deeper chest stretch than a barbell.'),
  F('m104', ['chest'], 'The chest has an upper (clavicular) part and a larger lower (sternal) part.'),
  F('m105', ['chest'], 'A slightly wider bench grip puts more work on the chest; a closer grip shifts it to the triceps.'),
  F('m106', ['chest'], 'Cables keep tension on the chest through the whole fly, even at the top.'),

  // --- Back ---
  F('m107', ['back'], 'The erector spinae muscles run along your spine and keep you upright.'),
  F('m108', ['back'], 'Your traps have three parts: upper (shrugging), middle and lower (pulling shoulder blades back and down).'),
  F('m109', ['back'], 'The rhomboids pull your shoulder blades together — think of squeezing a pencil between them at the end of a row.'),
  F('m110', ['back'], 'The teres major is called the “little lat” — it helps the lats pull your arms down and back.'),
  F('m111', ['back'], 'Leading a row with your elbows, not your hands, helps the back do the work instead of the biceps.'),
  F('m112', ['back'], 'A strong upper back helps your posture and makes your bench press more stable.'),

  // --- Shoulders ---
  F('m113', ['shoulders'], 'The rotator cuff is four small muscles that keep the ball of your shoulder in its socket.'),
  F('m114', ['shoulders'], 'Your front delts already get plenty of work from presses — side and rear delts often need extra.'),
  F('m115', ['shoulders'], 'Lateral raises work best with light weights and strict form — heavy swinging just uses your traps.'),
  F('m116', ['shoulders'], 'Wider side delts make your waist look narrower — a big part of the V-taper look.'),
  F('m117', ['shoulders'], 'Band pull-aparts are an easy warm-up for the rear delts and upper back.'),
  F('m118', ['shoulders'], 'Your shoulder blade (scapula) moves with your arm — healthy shoulders need both to work together.'),

  // --- Biceps ---
  F('m119', ['biceps'], 'The biceps has two heads — “bi” means two — a long head and a short head.'),
  F('m120', ['biceps'], 'Under the biceps sits the brachialis. Building it can push the biceps up and make arms look bigger.'),
  F('m121', ['biceps'], 'Incline dumbbell curls stretch the long head of the biceps.'),
  F('m122', ['biceps'], 'Chin-ups work the biceps hard as well as the back.'),
  F('m123', ['biceps'], 'Turning your palm up (supination) is one of the biceps’ main jobs, not just bending the elbow.'),
  F('m124', ['biceps'], 'Biceps are a small muscle — a few hard sets a few times a week is plenty.'),
  F('m125', ['biceps'], 'Your forearms work hard holding every curl, so they grow alongside your biceps.'),

  // --- Triceps ---
  F('m126', ['triceps'], 'The triceps has three heads — “tri” means three: the long, lateral and medial heads.'),
  F('m127', ['triceps'], 'Close-grip bench press is one of the best ways to load the triceps heavily.'),
  F('m128', ['triceps'], 'Strong triceps help you finish (lock out) presses — bench and overhead.'),
  F('m129', ['triceps'], 'Overhead triceps extensions stretch the long head more than pushdowns do.'),
  F('m130', ['triceps'], 'Keeping elbows still on triceps exercises keeps the work on the triceps, not the shoulders.'),
  F('m131', ['triceps'], 'Elbows can get grumpy with heavy triceps work — warm up and keep a little control at the bottom.'),

  // --- Quads ---
  F('m132', ['quads'], 'The rectus femoris is the only quad muscle that crosses the hip, so it also helps lift your leg.'),
  F('m133', ['quads'], 'The teardrop-shaped muscle above the inside of your knee is the vastus medialis.'),
  F('m134', ['quads'], 'Front squats keep you more upright and put more of the load on the quads.'),
  F('m135', ['quads'], 'Cycling is great for building quad endurance.'),
  F('m136', ['quads'], 'In a squat, knees moving a little past your toes is fine for most people if it feels comfortable.'),
  F('m137', ['quads'], 'Leg extensions isolate the quads with almost no load on the back.'),

  // --- Hamstrings ---
  F('m138', ['hamstrings'], 'The hamstrings are three muscles: the biceps femoris, semitendinosus and semimembranosus.'),
  F('m139', ['hamstrings'], 'Hamstring strains are common in sprinting sports — strong hamstrings help protect against them.'),
  F('m140', ['hamstrings'], 'Nordic hamstring curls have been shown to reduce hamstring injuries in athletes.'),
  F('m141', ['hamstrings'], 'Strong hamstrings help protect the knee, including the ACL.'),
  F('m142', ['hamstrings'], 'One study found seated leg curls built more hamstring muscle than lying ones, likely due to the extra stretch.'),
  F('m143', ['hamstrings'], 'In an RDL, the stretch you feel behind your thighs is the hamstrings lengthening under load.'),

  // --- Glutes ---
  F('m144', ['glutes'], 'You have three glute muscles: maximus, medius and minimus.'),
  F('m145', ['glutes'], 'The gluteus medius keeps your hips level when you stand on one leg — key for walking and running.'),
  F('m146', ['glutes'], 'The hip abduction machine targets the glute medius on the side of your hips.'),
  F('m147', ['glutes'], 'Strong glutes help you run faster and jump higher.'),
  F('m148', ['glutes'], 'Long split squats and lunges work the glutes more than short ones.'),

  // --- Calves ---
  F('m149', ['calves'], 'The Achilles tendon, connecting your calves to your heel, is the strongest tendon in the body.'),
  F('m150', ['calves'], 'Seated calf raises work the soleus, the deeper calf muscle.'),
  F('m151', ['calves'], 'The muscle on the front of your shin is the tibialis anterior — it lifts your toes.'),
  F('m152', ['calves'], 'Pausing at the bottom of a calf raise removes bounce and makes the muscle work harder.'),
  F('m153', ['calves'], 'Calf size is partly genetic, but they still respond to consistent hard training.'),
  F('m154', ['calves'], 'Skipping rope trains your calves’ springiness — good for running and jumping.'),

  // --- Core ---
  F('m155', ['core'], 'The transverse abdominis is a deep muscle that wraps around your middle like a corset.'),
  F('m156', ['core'], 'The six-pack is the rectus abdominis — a left and right pair of long muscles, split into sections by bands of tendon.'),
  F('m157', ['core'], 'Your obliques twist and bend your torso — and stop it twisting when you don’t want it to.'),
  F('m158', ['core'], 'Anti-rotation exercises like the Pallof press train your core to resist twisting.'),
  F('m159', ['core'], 'A strong core helps you transfer force in nearly every lift.'),

  // --- Cardio ---
  F('m160', ['cardio'], 'VO2 max — how much oxygen you can use — is one of the strongest predictors of long-term health.'),
  F('m161', ['cardio'], 'At rest, your heart pumps roughly 5 litres of blood a minute.'),
  F('m162', ['cardio'], 'Moderate cardio doesn’t “kill your gains” — the interference with muscle growth is small for most people.'),
  F('m163', ['cardio'], 'How fast your heart rate drops after hard effort is another sign of fitness.'),
];
