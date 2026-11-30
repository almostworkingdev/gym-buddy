import type { Food } from './types';

// Approximate values per 100 g (cooked unless "raw"/"dry"), rounded from public food-composition
// tables (USDA FoodData Central, SA FOODfinder) and typical SA labels. Estimates, not lab values.
// name | protein g | kcal | carbs g | fat g | serving g | serving name
const TABLE = `
Chicken breast, grilled|31|165|0|3.6|120|1 breast
Chicken breast, raw|23|120|0|2.6|170|1 breast
Chicken thigh, cooked|26|209|0|11|90|1 thigh
Chicken thigh, raw, skinless|19.7|121|0|4.1|100|1 thigh
Chicken drumstick, cooked|24|172|0|8|75|1 drumstick
Chicken wings, cooked|27|254|0|17|30|1 wing
Rotisserie chicken|25|200|0|12
Chicken mince, raw|17|145|0|8.5
Chicken mince, cooked|23|190|0|11.5
Chicken livers, cooked|24|167|1|6.5
Chicken feet (walkie-talkies), cooked|19|215|0.2|15
Chicken nuggets|15|280|16|17|18|1 nugget
Turkey breast, cooked|29|135|0|2
Turkey mince, raw|19|150|0|8
Beef mince, lean, raw|20|170|0|10
Beef mince, lean, cooked|26|218|0|14
Beef mince, regular, raw|17|250|0|20
Beef mince, regular, cooked|24|270|0|19
Beef steak, raw|21|160|0|8
Beef steak, rump, cooked|29|190|0|9|200|1 steak
Beef steak, sirloin, cooked|27|210|0|12|200|1 steak
Beef fillet, cooked|28|200|0|10
Beef stew meat, cooked|28|250|0|15
Beef liver, cooked|29|190|5|5.3
Burger patty, beef, cooked|20|260|1|19|90|1 patty
Meatballs, beef|17|230|8|16|30|1 meatball
Corned beef, canned|27|250|0|15
Lamb, raw|17|280|0|23
Lamb chops, cooked|25|290|0|21|90|1 chop
Lamb stew, cooked|26|250|0|16
Pork loin, raw|21|135|0|5
Pork chops, cooked|27|230|0|14|120|1 chop
Pork belly, cooked|20|450|0|43
Pork sausages, cooked|14|300|4|25|50|1 sausage
Bacon, raw|12|420|1|40|20|1 rasher
Bacon, cooked|37|540|1.4|42|10|1 rasher
Back bacon, cooked|30|290|1|20|15|1 rasher
Ham, sliced|18|120|2|4|25|1 slice
Polony|12|250|6|22|20|1 slice
Viennas|12|260|3|23|45|1 vienna
Russian sausage|12|290|3|26|90|1 russian
Cheese griller sausage|13|290|3|25|70|1 griller
Salami|22|400|1.5|33|10|1 slice
Pepperoni|20|500|1|45
Biltong, beef|55|320|2|10|30|small handful
Biltong, fatty|45|400|2|26|30|small handful
Droewors|35|480|2|38|30|small handful
Boerewors, cooked|16|300|3|25|100|1 piece
Boerewors roll|13|270|20|17|200|1 roll
Sosatie|20|200|6|11|100|1 skewer
Venison, cooked|30|160|0|3
Ostrich steak, cooked|28|150|0|3.5
Mogodu (tripe), cooked|12|100|0|4.5
Mince curry|14|170|6|11
Mutton curry|15|180|5|11
Tuna, canned in water|25|116|0|1|120|1 can, drained
Tuna, canned in oil|26|190|0|8|120|1 can, drained
Pilchards in tomato sauce|18|150|2|8
Sardines in oil|25|210|0|11.5
Mackerel, canned|19|190|0|13
Salmon, raw|20|208|0|13
Salmon, cooked|25|206|0|12|120|1 fillet
Smoked salmon|20|120|0|4.5
Hake, raw|17|80|0|1
Hake, cooked|19|95|0|1.5|120|1 fillet
Hake, fried in batter|14|220|14|12|150|1 piece
Fish fingers|12|220|20|10|28|1 finger
Snoek, smoked|25|190|0|10
Kingklip, cooked|20|100|0|1.5
Tilapia, cooked|26|128|0|2.7
Prawns, raw|20|85|0|0.5
Prawns, cooked|24|100|0.2|0.3
Calamari, fried|15|175|8|7.5
Egg, raw|12.6|143|0.7|9.5|50|1 large egg
Egg, boiled|12.6|155|1.1|10.6|50|1 large egg
Egg, fried|13.6|196|0.8|15|46|1 egg
Scrambled eggs|10|150|2|11
Egg white|11|52|0.7|0.2|33|1 white
Omelette, cheese|12|190|1.5|15|150|2-egg omelette
Milk, full cream|3.3|62|4.7|3.3|250|1 cup
Milk, low fat|3.4|47|4.8|1.5|250|1 cup
Milk, skim|3.4|35|5|0.1|250|1 cup
Maas (amasi)|3.3|60|4.5|3.3|250|1 cup
Kefir|3.4|55|4.5|2|250|1 cup
Flavoured milk|3.4|80|11|2.5|350|1 bottle
Greek yoghurt, plain|9|97|4|5|150|1 tub
Greek yoghurt, fat free|10|59|3.6|0.4|150|1 tub
Skyr|11|63|4|0.2|150|1 tub
Yoghurt, plain low fat|5|63|7|1.5|175|1 tub
Yoghurt, flavoured|3.5|95|15|2|100|1 tub
Double cream yoghurt|4|140|6|10
Cottage cheese|11|98|3.4|4.3
Cottage cheese, fat free|12|72|4|0.4
Ricotta|11|174|3|13
Cheddar cheese|25|403|1.3|33|20|1 slice
Gouda cheese|25|356|2|27|20|1 slice
Mozzarella|22|300|2.2|22
Mozzarella, low fat|25|250|2|16
Feta|14|265|4|21
Halloumi|22|320|2|25
Parmesan|35|420|3|28
Cream cheese|6|340|4|34
Cream cheese, light|8|200|6|16
Processed cheese slice|18|300|7|23|20|1 slice
Butter|0.9|717|0.1|81|5|1 tsp
Cream, fresh|2|340|3|35
Sour cream|2.4|190|4.6|18
Ice cream, vanilla|3.5|207|24|11|65|1 scoop
Custard|3|110|17|3
Whey protein powder|80|400|7|6|30|1 scoop
Casein protein powder|78|370|8|2|30|1 scoop
Plant protein powder|75|390|8|7|30|1 scoop
Protein bar|33|370|35|12|60|1 bar
Protein shake, ready to drink|6|60|4|1.5|500|1 bottle
Mass gainer powder|20|380|70|3|100|1 serve
Pap (maize porridge), stiff|2|110|23|0.5|250|1 plate portion
Pap, soft porridge|1|55|12|0.3|250|1 bowl
Maize meal, dry|8|360|76|3
Sorghum meal, dry|9|350|74|3
Mabele porridge (sorghum), cooked|2.2|80|17|0.5|250|1 bowl
Samp, cooked|2.5|110|23|0.5
Samp and beans (umngqusho)|5|120|22|0.8
White rice, cooked|2.7|130|28|0.3|180|1 cup
Brown rice, cooked|2.6|112|23|0.9|180|1 cup
Basmati rice, cooked|3.5|121|25|0.4|180|1 cup
Jasmine rice, cooked|2.9|129|28|0.2|180|1 cup
Rice, uncooked|7|360|79|0.6
Fried rice|5|170|25|6
Pasta, cooked|5.8|158|31|0.9|200|1 cup
Pasta, uncooked|13|371|75|1.5
Whole-wheat pasta, cooked|5.3|149|30|0.9|200|1 cup
Egg noodles, cooked|4.5|138|25|2
Rice noodles, cooked|1.8|109|25|0.2
Instant noodles, cooked|3|140|19|6
Gnocchi|3|150|33|0.5
Couscous, cooked|3.8|112|23|0.2
Quinoa, cooked|4.4|120|21|1.9
Oats, dry|13|380|60|7|40|half cup
Oats porridge, cooked with water|2.5|71|12|1.5|250|1 bowl
Wheat biscuit cereal|12|360|68|1.5|20|1 biscuit
Cornflakes|7|380|84|0.9|30|1 bowl
Bran flakes|10|330|66|2.5|30|1 bowl
Muesli|10|370|62|7|50|half cup
Granola|10|470|60|20|50|half cup
White bread|8.5|250|47|3|35|1 slice
Brown bread|9|240|43|3|35|1 slice
Whole-wheat bread|10|245|41|3.5|35|1 slice
Seed loaf|11|270|35|9|40|1 slice
Rye bread|8.5|260|48|3.3|35|1 slice
Mealie bread|5|230|38|6|60|1 slice
Steamed bread (ujeqe)|8|240|48|1.5|100|1 slice
Bread roll|9|270|50|4|60|1 roll
Wrap (tortilla)|8|310|52|7.5|60|1 wrap
Pita bread|9|275|55|1.2|60|1 pita
Bagel|10|257|50|1.6|90|1 bagel
English muffin|9|230|44|2|60|1 muffin
Vetkoek (amagwinya, fat cakes)|7|330|45|13|80|1 vetkoek
Roti|8|300|46|9|70|1 roti
Naan|9|290|50|5.5|90|1 naan
Rusk, buttermilk|8|420|65|14|35|1 rusk
Rusk, muesli|9|430|60|17|35|1 rusk
Crackers, salted|9|430|68|13|10|2 crackers
Crispbread|10|380|70|5|8|1 crispbread
Rice cakes|8|387|81|3|9|1 cake
Flour, cake (white)|10|364|76|1|125|1 cup
Flour, whole-wheat|13|340|72|2.5|125|1 cup
Corn flour|0.3|381|91|0.1|8|1 tbsp
Breadcrumbs|13|395|72|5.3
Pastry, puff|5.5|550|38|40
Potato, raw|2|77|17|0.1|170|1 medium
Potato, boiled|2|87|20|0.1|150|1 medium
Potato, baked with skin|2.5|93|21|0.1|170|1 medium
Mashed potato|1.9|110|16|4.5
Hot chips (fries)|3.4|312|41|15|150|1 medium portion
Potato chips (crisps)|6.5|540|52|34|36|1 small packet
Maize puffs, cheese|6|520|60|28|25|1 small packet
Sweet potato, baked|2|90|21|0.2|150|1 medium
Butternut, cooked|1|40|10|0.1
Pumpkin, cooked|0.8|30|7|0.1
Gem squash|1|33|7|0.1|150|1 gem squash
Baby marrow (zucchini)|1.2|17|3.1|0.3
Corn on the cob|3.4|96|21|1.5|150|1 cob
Sweetcorn, canned|2.9|80|17|1.2
Cassava, cooked|1.4|160|38|0.3
Madumbe (taro), cooked|0.5|142|35|0.1
Baked beans in tomato sauce|5|90|15|0.5|205|half can
Chickpeas, cooked|8.9|164|27|2.6
Lentils, cooked|9|116|20|0.4
Red kidney beans, cooked|8.7|127|23|0.5
Black beans, cooked|8.9|132|24|0.5
Sugar beans, cooked|8|120|21|0.5
Butter beans, cooked|7.8|115|21|0.4
Split peas, cooked|8.3|118|21|0.4
Mixed bean salad|5|100|16|2
Hummus|8|166|14|10|30|2 tbsp
Tofu, firm|15|144|3|8.7
Tempeh|19|193|9|11
Soya mince, dry|50|330|30|1
Edamame|11|121|9|5
Peanuts|26|567|16|49|30|handful
Peanut butter|25|590|20|50|16|1 tbsp
Almonds|21|579|22|50|30|handful
Almond butter|21|614|19|56|16|1 tbsp
Cashews|18|553|30|44|30|handful
Walnuts|15|654|14|65|30|handful
Macadamia nuts|8|718|14|76|30|handful
Pistachios|20|560|28|45|30|handful
Mixed nuts|20|600|21|53|30|handful
Trail mix|13|460|45|29|40|handful
Sunflower seeds|21|584|20|51
Pumpkin seeds|30|560|11|49
Chia seeds|17|486|42|31|12|1 tbsp
Flax seeds|18|534|29|42|10|1 tbsp
Desiccated coconut|7|660|24|65
Broccoli|2.4|35|7|0.4
Cauliflower|1.9|25|5|0.3
Spinach|2.9|23|3.6|0.4
Morogo (African spinach)|3.5|30|4|0.5
Kale|4.3|49|9|0.9
Cabbage|1.3|25|6|0.1
Carrots|0.9|41|10|0.2|70|1 carrot
Tomato|0.9|18|3.9|0.2|120|1 tomato
Tomatoes, canned|1|24|4|0.3|410|1 can
Tomato paste|4.3|82|16|0.5|15|1 tbsp
Onion|1.1|40|9|0.1|110|1 onion
Spring onion|1.8|32|7|0.2
Garlic|6.4|149|33|0.5|3|1 clove
Green beans|1.8|31|7|0.2
Peas, green|5.4|81|14|0.4
Mixed vegetables, frozen|3|65|13|0.5
Lettuce|1.4|15|2.9|0.2
Cucumber|0.7|15|3.6|0.1
Bell pepper|1|31|6|0.3|150|1 pepper
Chillies|1.9|40|9|0.4
Mushrooms|3.1|22|3.3|0.3
Brinjal (eggplant)|1|25|6|0.2
Beetroot, cooked|1.7|44|10|0.2
Asparagus|2.2|20|3.9|0.1
Celery|0.7|16|3|0.2
Avocado|2|160|8.5|15|100|half avocado
Chakalaka|2|70|9|3
Coleslaw|1|150|12|11
Potato salad|2|140|13|8.5
Beetroot salad|1.5|70|14|1
Green salad|1.2|15|3|0.2
Atchar, mango|1|190|12|15|20|1 tbsp
Banana|1.1|89|23|0.3|120|1 medium
Apple|0.3|52|14|0.2|180|1 medium
Orange|0.9|47|12|0.1|130|1 medium
Naartjie|0.8|53|13|0.3|90|1 naartjie
Pear|0.4|57|15|0.1|180|1 pear
Grapes|0.7|69|18|0.2
Strawberries|0.7|32|7.7|0.3
Blueberries|0.7|57|14|0.3
Mango|0.8|60|15|0.4
Pineapple|0.5|50|13|0.1
Watermelon|0.6|30|7.6|0.2
Papaya (pawpaw)|0.5|43|11|0.3
Peach|0.9|39|10|0.3|150|1 peach
Plum|0.7|46|11|0.3|65|1 plum
Kiwi fruit|1.1|61|15|0.5|75|1 kiwi
Guava|2.6|68|14|1
Litchi|0.8|66|17|0.4
Apricot|1.4|48|11|0.4|35|1 apricot
Granadilla|2.2|97|23|0.7
Lemon juice|0.4|22|7|0.2|15|1 tbsp
Raisins|3|299|79|0.5
Dates|2.5|282|75|0.4|8|1 date
Dried apricots|3.4|241|63|0.5
Dried mango|2.5|320|78|1
Fruit salad, canned|0.4|60|15|0.1
Olive oil|0|884|0|100|14|1 tbsp
Sunflower oil|0|884|0|100|14|1 tbsp
Coconut oil|0|892|0|100|14|1 tbsp
Margarine|0.2|530|0.7|59|5|1 tsp
Mayonnaise|1|680|1|75|15|1 tbsp
Mayonnaise, light|1|290|8|28|15|1 tbsp
Tomato sauce (ketchup)|1.2|110|26|0.2|15|1 tbsp
Chutney, fruit|0.5|230|57|0.2|15|1 tbsp
Peri-peri sauce|1|60|6|3.5|15|1 tbsp
BBQ sauce|1|170|40|0.6|15|1 tbsp
Sweet chilli sauce|0.4|200|49|0.3|15|1 tbsp
Soy sauce|8|53|5|0.6|15|1 tbsp
Mustard|4|66|5|4|5|1 tsp
Honey|0.3|304|82|0|21|1 tbsp
Jam|0.4|250|62|0.1|15|1 tbsp
Golden syrup|0|320|80|0|20|1 tbsp
Sugar, white|0|387|100|0|4|1 tsp
Sugar, brown|0.1|380|98|0|4|1 tsp
Chocolate hazelnut spread|6|540|57|31|15|1 tbsp
Yeast extract spread|39|260|24|0.5|5|1 tsp
Pesto|5|450|6|45|15|1 tbsp
Gravy|1.5|40|6|1.3
Cheese sauce|8|180|9|13
Tomato pasta sauce|1.6|50|8|1.5
Salad dressing|0.5|300|10|29|15|1 tbsp
Tzatziki|4|100|4|7.5
Coconut milk|2.3|230|6|24
Coconut cream|2|330|6.5|35
Chicken stock (broth)|0.6|5|0.4|0.2|250|1 cup
Cocoa powder|23|375|11|21|5|1 tsp
Chicken curry|14|150|5|8
Beef stew|12|130|6|6.5
Tomato bredie|10|130|6|7
Bobotie|13|190|9|11.5
Potjiekos|9|110|8|5
Bunny chow, mince|9|220|25|9
Kota|9|280|28|14|350|1 kota
Pizza, cheese|11|266|33|10|110|1 slice
Pizza, meat|12|280|30|12|120|1 slice
Burger, beef (takeaway)|13|250|24|12|220|1 burger
Chicken burger|13|240|25|10|200|1 burger
Fried chicken|22|270|8|16|120|1 piece
Grilled chicken, peri-peri|25|210|1|13|250|1 quarter
Chicken wrap|12|220|22|9.5|200|1 wrap
Chicken mayo sandwich|11|240|24|11|150|1 sandwich
Shawarma, chicken|13|220|20|10|300|1 shawarma
Hot dog|10|260|22|15|100|1 hot dog
Cheese toastie|12|300|30|15|130|1 toastie
Spaghetti bolognese|8|140|16|4.5
Lasagne|9|160|14|8
Mac and cheese|7|170|18|8
Shepherd's pie|7|120|11|6
Chicken stir-fry|11|120|7|6
Sushi, salmon roll|6|150|27|2.5|30|1 piece
Pie, steak|8|270|23|17|170|1 pie
Pie, chicken|8|260|23|16|170|1 pie
Sausage roll|8|340|26|22|100|1 roll
Samoosa|6|260|25|15|40|1 samoosa
French toast|8|230|25|11
Pancakes|6|227|28|10|40|1 pancake
Flapjacks|6|230|32|9|35|1 flapjack
Waffles|8|290|33|14
Muffin, blueberry|5|380|52|17|100|1 muffin
Koeksister|3|400|60|17|50|1 koeksister
Melktert|5|240|30|11|80|1 slice
Malva pudding|4|330|48|14
Cake, chocolate|5|400|50|20|90|1 slice
Doughnut|5|420|50|22|60|1 doughnut
Biscuits, plain|7|440|74|13|8|1 biscuit
Biscuits, cream-filled|5|490|70|21|12|1 biscuit
Chocolate, milk|7.6|535|59|30
Chocolate, dark 70%|7.8|600|46|43
Fudge|2|410|76|11
Jelly sweets|6|340|78|0.2
Popcorn, plain|13|387|78|4.5
Popcorn, butter|9|500|58|28
Muesli bar|6|420|65|15|30|1 bar
Orange juice|0.7|45|10.4|0.2|250|1 glass
Apple juice|0.1|46|11.3|0.1|250|1 glass
Smoothie, fruit|1|60|14|0.3|300|1 glass
Cola|0|42|10.6|0|330|1 can
Cola, sugar free|0|0.3|0|0|330|1 can
Energy drink|0|45|11|0|250|1 can
Sports drink|0|26|6.4|0|500|1 bottle
Iced tea|0|30|7.5|0|330|1 can
Mageu (amahewu)|1|60|13|0.3|500|1 bottle
Coconut water|0.7|19|3.7|0.2|330|1 carton
Coffee, black|0.1|2|0|0|250|1 cup
Coffee with milk|0.7|15|1.2|0.6|250|1 cup
Cappuccino|3.2|50|4.8|2|250|1 cup
Latte|3.4|56|5|2.3|300|1 cup
Tea with milk and sugar|0.5|25|5|0.4|250|1 cup
Rooibos tea|0|1|0.2|0|250|1 cup
Hot chocolate|3.5|80|11|2.5|250|1 cup
Almond milk, unsweetened|0.5|15|0.3|1.1|250|1 cup
Soy milk|3.3|54|6|1.8|250|1 cup
Oat milk|1|50|7|2|250|1 cup
`;

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const FOODS: Food[] = TABLE.trim().split('\n').map((line) => {
  const [name, p, kcal, c, f, servingG, servingName] = line.split('|');
  return {
    id: `t-${slug(name)}`,
    name,
    per100: { protein: +p, kcal: +kcal, carbs: +c, fat: +f },
    ...(servingG ? { servingG: +servingG, servingName } : {}),
    source: 'table' as const,
  };
});

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9%]+/).filter(Boolean);

/** Word-prefix search: every query word must start some word of the name. Own foods first. */
export function searchFoods(q: string, own: Food[], limit = 50): Food[] {
  const qs = words(q);
  if (!qs.length) return [];
  const hits = [...own, ...FOODS].filter((f) => {
    const ws = words(f.name);
    return qs.every((x) => ws.some((w) => w.startsWith(x)));
  });
  const rank = (f: Food) => (f.source === 'table' ? 2 : 0) + (words(f.name)[0].startsWith(qs[0]) ? 0 : 1);
  return hits.map((f, i) => ({ f, i })).sort((a, b) => rank(a.f) - rank(b.f) || a.i - b.i).slice(0, limit).map((x) => x.f);
}
