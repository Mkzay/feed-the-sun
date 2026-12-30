# Art test 1: one scene, three directions

*DRAFT, 25 December 2026. The scene stays the same so only the style changes. The game's title and the secret are left out on purpose.*

**How to use:** paste the scene, then one direction, then the limits. Run each direction in a new chat so the styles don't bleed into each other.

## Scene (same every time)

Create a wide 16:9 illustration. A lone fighter in patched, salt-stained armour stands in the drowned hall of a ruined palace, just after the sea has drained away. She holds up a glowing amber gemstone, the only light in the room. Its light catches barnacled statues of nobles, wet stone and tarnished gold. At the edge of the light, the darkness seems to be leaning in.

## Direction A: Ink and gem-light (the brief's current style)

Bold, uneven ink outlines. Flat areas of colour with visible paper grain. Palette limited to sea-green, black and tarnished gold, with the amber gem as the single brightest point.

## Direction B: Carved woodcut

Looks printed from a hand-carved wood block. Chunky shapes, visible gouge marks, heavy solid blacks, very few midtones. Three ink colours only: black, deep sea-green and amber.

## Direction C: Painted festival poster

Hand-painted gouache poster. Simplified, exaggerated silhouettes, patterned textiles on the clothing, dramatic scale. Rich teal and black shadows against saturated amber and vermilion.

## Limits (same every time)

No text, no logos, no borders. Not photorealistic, not glossy 3D, not generic medieval fantasy.

## How to judge them

1. Would you recognise it as this game from a thumbnail?
2. Does the gem feel precious and the dark feel dangerous?
3. Could the style also work for a small card, an icon and a crowded market?
4. Could an illustrator repeat it hundreds of times?

# Art test 2: woodcut look, giant scale, new designs

Gemini chat: https://gemini.google.com/u/1/app/2ba9079f29d3638d

## First prompt

Create a wide 16:9 illustration that looks printed from a hand-carved wood block. Chunky simplified shapes, visible gouge marks, large areas of solid black, very few small details. Three ink colours only: black, deep sea-green and amber. Scene: a tiny lone diver stands on the wet floor of a colossal sunken hall, just after the sea has drained away. The diver wears a smooth carved mask, layered cloth with bold geometric patterns, coiled rope and salvaged diving gear. No armour, no sword. The diver holds up a glowing amber gemstone, the only light, which bursts outward as carved rays. Two gigantic seated statues of masked rulers tower over the diver, half lost in darkness and crusted with barnacles. The architecture belongs to an invented civilisation: stepped terraces, thick rounded walls, perfectly circular doorways and huge carved sun discs. No pointed arches, no Gothic or European castle features, no classical columns. The composition must read clearly at the size of a playing card. No text, no logos, no borders.

**Result:** right style and scale, but the statues came out Egyptian.

## Correction (same chat)

Keep this exact woodcut style, colours, scale, composition and bursting light. Change the designs so nothing looks Egyptian or like any real ancient culture. Remove the pharaoh headdresses and bare chests. The two giant rulers now wear heavy draped robes carved with wave patterns, tall crowns shaped like broken sun rays, and smooth oval masks with a single narrow eye slit and no other face. Make the two statues different from each other: one holds a cracked bowl, the other covers its own mask with one hand. Make the diver slightly larger, with a clear silhouette, a smooth mask and a patterned cloak. Fill the image to the edges with no paper border.

**Result:** Egyptian look mostly gone; the masks and broken sun crowns feel like this game's own.

# Art test 3: the three heroes

Run in the same Gemini chat as art test 2, so the approved image acted as the style reference.

## Ravener (Hunger)

Use the last image as the style reference: same hand-carved woodcut look, chunky shapes, solid blacks and only black, sea-green and amber ink. Create a new vertical 3:4 character illustration, one full-body figure facing the viewer, filling most of the frame, on a plain black background with a few carved light rays. Character: a front-line fighter who grows stronger by devouring what they defeat. Silhouette: broad, heavy and hunched forward, shaped like a boulder. Mask: a smooth carved mask split by one huge horizontal mouth opening, no eyes. Clothing: thick layered wraps with a bold pattern of interlocking teeth-like triangles, coiled rope, and salvaged pots, hooks and ladles hanging from a wide belt. Weapon: an enormous iron butcher's hook. A glowing amber gem is held between the mask's teeth and is the brightest point. Not an astronaut, no modern equipment, no plate armour, nothing from a real ancient culture. No text, no logos, no borders.

## Bearer (Mercy)

Excellent, keep exactly this style, framing and level of detail. Create a second, very different character as a new vertical 3:4 image, one full-body figure on the same plain black background with a few carved light rays. Character: a healer who takes other people's wounds into their own body. Silhouette: tall, narrow and slightly bowed, with very long sleeves and a huge bundle carried on the back, shaped like a leaning tower. Mask: a smooth carved oval mask, calm and tilted down, with two closed eyelids and one long crack running through it, no mouth. Clothing: long hanging strips of cloth, each strip knotted once for every wound carried, with a bold pattern of flowing curved lines. Large bare hands covered in glowing amber cracks. One hand is held out, palm up, offering help. The glowing amber gem is set in the chest behind the cloth and shines through the wrappings as the brightest point. No weapon, no bird beak mask, no crosses or medical symbols, no plate armour, nothing from a real ancient culture. No text, no logos, no borders.

## Lacuna (Memory)

Excellent, keep exactly this style, framing and level of detail. Create a third, very different character as a new vertical 3:4 image, one full-body figure on the same plain black background with a few carved light rays. Character: a trickster who steals memories and wears other people's pasts. Silhouette: thin, sharp and off balance, mid-step and twisting, with a wide asymmetrical cloak that flares to one side like a torn page. Mask: a smooth carved mask with a large clean hole where the middle of the face should be, showing only solid black behind it. Several other small masks, each with a different expression, hang from cords inside the open cloak. Clothing: close-fitting wraps under the cloak, with a bold pattern of broken concentric circles, each circle missing a piece. Long thin fingers. One hand lifts a stolen mask away, the other pinches a glowing amber gem on a thread like a pendulum, the brightest point. No weapon, no jester hat, no hooded assassin look, no plate armour, nothing from a real ancient culture. No text, no logos, no borders.

## The carved stage

Eight sheets for the corner of Ring 1, in `art/source/full/stage/`. Each has a flat magenta background, which `tools/art-prep/carved_stage.py` cuts away.

### Buildings

This is part of a map I am drawing. I am turning it into a paper theatre, so I need its buildings painted one by one as separate cut-out pieces, large and full of detail. Create an image, wide 16:9, in exactly the same hand-carved woodcut style and the same colours as the attached map: rough black gouge lines, heavy black shadows, pale bone walls, muted dark red roofs, cold sea-green shade. Show THREE SEPARATE buildings side by side, well apart, none touching another and none touching the edge, all seen from the front and only slightly from above, as a person standing on a low hill would see them, straight upright. LEFT and largest: the old bakery, a great round brick oven-house with a domed top, a tall round chimney, a wide arched oven mouth that is cold and black, a smaller bone-coloured house joined to its side, and a wooden counter with loaves in front. MIDDLE: a narrow tall two-storey town house with a steep dark red roof, a round-topped door, shuttered windows, one window faintly lit amber. RIGHT: a wide low town house with a sagging roof with holes in it, a broken door and dark empty windows. The light falls on them from the upper right. Each one is complete from roof to doorstep, with no ground, no grass and no shadow under it. The whole background is one flat, even, solid bright magenta colour, pure #FF00FF, with nothing else in it, so I can cut the buildings out. No magenta or pink on the buildings. No people, no text, no letters, no border.

### The Ravener from the side

This is a finished portrait of a hero I am drawing. I am making him into a jointed paper puppet for a paper theatre, so I need him painted from the side. Create an image, tall 3:4: the same man, the same face with the cracked half mask, the same tousled hair, the same short torn shoulder cape and long torn cloak hanging down behind him, the same wrapped waist, belt with small hooks and the hanging cloth with the bone triangle pattern, the same tall boots, the same glowing amber gem set in his chest with amber cracks over his bare arms. He is seen in three-quarter side view, facing RIGHT, standing upright and relaxed in the middle of a slow step, the legs clearly apart so that both legs can be seen separately from hip to boot, both arms hanging clear of the body with empty space between arm and body, empty open hands. He is NOT holding his weapon. No ring of teeth behind him, no flying sparks, no rays of light reaching outside his body. Exactly the same rough hand-carved woodcut: chunky gouge lines, heavy black shadows, flat inks only: black, deep sea-green, pale bone and glowing amber, skin carved in sea-green and bone, never a natural skin colour, no brown. The whole body is in the picture from hair to boot soles with space all round, no ground, no shadow under him. The whole background is one flat, even, solid bright magenta colour, pure #FF00FF, with nothing else in it, so I can cut him out. No magenta or pink on the figure. No text, no border.

### Street pieces

Superb, exactly right. Create the next sheet for the same paper theatre, wide 16:9, in exactly the same woodcut style, colours, viewing angle and light from the upper right, on the same flat solid magenta #FF00FF background. SIX SEPARATE pieces, well apart, none touching another and none touching the edge, all standing upright. TOP ROW, left: a very long dinner table with a bone-white cloth, laid for a dinner that never happened, with plates, cups, bowls and two unlit candles, seen from the front and slightly from above, with six empty wooden chairs behind it and none in front, one chair pushed over on its side at the right end. TOP ROW, right: a round stone wishing well with a small tiled roof on two posts and a bucket. BOTTOM ROW, left to right: a tall thin black iron street lamp with a small amber flame burning in its glass; a bare dead tree with twisted branches; a low heap of broken stones, roof tiles and one wagon wheel; a low piece of broken garden wall with an empty bread basket on it. Each one is complete, with no ground, no grass and no shadow under it. No people, no text, no letters, no border.

### The Ravener in pieces

Superb, exactly right. Now create the sheet with this same paper puppet taken apart into its separate pieces, ready to be joined with pins. Wide 16:9, the same woodcut carving, the same inks, the same size of detail, the same side view facing right, on the same flat solid magenta #FF00FF background. The pieces lie well apart in clear rows, none touching another and none touching the edge. Where a piece would be hidden under another one, it is painted complete with a rounded end, so nothing is missing when it swings. THE PIECES: 1. the head with hair, half mask, neck and the raised collar. 2. the body without any arms, legs or head: bare chest with the glowing gem, the short shoulder cape, the wrapped waist, the belt with hooks and the hanging cloth with triangles. 3. the long torn cloak alone, seen from behind the body. 4. one upper arm with its band. 5. one forearm with wrapped wrist and a hand closed in a fist, as if holding a pole. 6. a second upper arm. 7. a second forearm with an open hand. 8. one thigh in dark trousers with a rounded hip. 9. one lower leg in a tall boot with a folded cuff, foot pointing right. 10. a second thigh. 11. a second lower leg in the same boot, foot pointing right. 12. his weapon: a very long straight pole with a ring at the top and a huge heavy curved hook blade at the bottom, exactly as in the portrait, standing upright. No text, no numbers, no letters, no labels, no border.

### The Bearer in pieces

*Attach one picture: the hero's portrait on the left, `ravener-parts.png` on the right.*

Both pictures are my own finished drawings for a paper theatre. LEFT: the portrait of a hero, a woman called the Bearer. RIGHT: the sheet of another hero, taken apart into separate pieces to be joined with pins. Create an image, wide 16:9: the same kind of sheet for the woman on the left. Use exactly the same layout as the right-hand sheet, with the same sizes, the same places, the same side view facing RIGHT, the same rounded ends with a small pin hole, and the same flat, even, solid bright magenta #FF00FF background. Do not copy any of his clothes, his face or his weapon: every piece is hers, as in her portrait. The same rough hand-carved woodcut: chunky gouge lines, heavy black shadows, flat inks only: black, deep sea-green, pale bone and glowing amber. Her skin is carved in sea-green and bone, never a natural skin colour, no brown. The pieces lie well apart in clear rows, none touching another and none touching the edge. Where a piece would be hidden under another one, it is painted complete with a rounded end, so nothing is missing when it swings. THE PIECES: 1. her head in side view facing right, with the long pale hair blowing back to the left, the cracked bone half mask over one eye, amber cracks on her cheek, her neck and the raised pointed collar. 2. the body without any arms, legs or head: bare shoulder with amber cracks, the wrapped sea-green dress with carved wavy lines, the wide sash, and a skirt that ends at the knee and is open at the front, with two rounded hip ends showing below it. 3. her long torn cloak of knotted ribbons and trailing cloth alone. 4. one upper arm in a short torn sleeve, with amber cracks. 5. one bare forearm with amber cracks and a hand open and turned up, as if carrying something. 6. a second upper arm the same. 7. a second forearm with an open hand. 8. one thigh wrapped in dark sea-green cloth. 9. one lower leg wrapped in cloth strips with a soft low boot, foot pointing right. 10. a second thigh. 11. a second lower leg the same, foot pointing right. 12. instead of a weapon, her large glowing amber gem, hung in a loop of thick thread and dripping molten gold, with no rays of light around it. No ring of hands, no text, no numbers, no letters, no labels, no border.

### The other seven heroes in pieces

*28 December. All seven are painted. The same attached picture for each: the portrait on the left, `ravener-parts.png` on the right.*

*What we learned: the first Warden came back in the Ravener's own clothes. So say that everything is “painted new and not copied”, name what must not appear (no cape, no collar, no hooks, no buckle), and ask for “muted sea-green and dull bone, never white” skin.*

**Lacuna:** Both pictures are my own finished drawings for a paper theatre. LEFT: the portrait of a woman called the Lacuna. RIGHT: the sheet of another hero, taken apart into separate pieces to be joined with pins. Create an image, wide 16:9: the same kind of sheet for the woman on the left. Use exactly the same layout as the right-hand sheet, with the same sizes, the same places, the same side view facing RIGHT, the same rounded ends with a small pin hole, and the same flat, even, solid bright magenta #FF00FF background. Do not copy any clothes, the face or the weapon from the right-hand sheet: every piece is hers, as in her portrait. The same rough hand-carved woodcut: chunky gouge lines, heavy black shadows, flat inks only: black, deep sea-green, pale bone and glowing amber. The skin is carved in sea-green and bone, never a natural skin colour, no brown. The pieces lie well apart in clear rows, none touching another and none touching the edge. Where a piece would be hidden under another one, it is painted complete with a rounded end, so nothing is missing when it swings. THE PIECES: 1. her head in side view facing right, with long dark wavy hair blowing back to the left, a smooth bone half mask with one round black eye hole over the near half of her face, her neck, and a tall fan-shaped collar of old written pages standing up behind her neck. 2. the body without any arms, legs or head: bare shoulder with thin amber rings drawn on the skin, a wrapped sea-green dress with a wide sash, and a skirt made of overlapping bone-coloured written pages that ends at the knee and is open at the front, with two rounded hip ends showing below it. 3. her long cloak alone: layer upon layer of torn, written, bone-coloured pages, coming loose at the lower edge, sea-green cloth underneath. 4. one upper arm in a short sleeve of torn pages, with thin amber rings on the skin. 5. one slim bare forearm with thin amber rings on the skin and a hand open and turned up, as if carrying something. 6. a second upper arm the same. 7. a second forearm with an open hand. 8. one thigh wrapped in dark sea-green cloth with faint amber rings. 9. one lower leg in a tall plain sea-green boot, foot pointing right. 10. a second thigh the same. 11. a second lower leg the same, foot pointing right. 12. instead of a weapon, one blank smooth bone mask with no eyes and no mouth, hung in a loop of thick thread, with one long torn written page hanging below it. This last piece stands alone at the far right, as tall as the hook on the right-hand sheet. No ring around her, no rays of light, no other people, no text, no numbers, no letters, no labels, no border.

**Prism:** Both pictures are my own finished drawings for a paper theatre. LEFT: the portrait of a hero called the Prism, with a shaved head and a slim, calm figure. RIGHT: the sheet of another hero, taken apart into separate pieces to be joined with pins. Create an image, wide 16:9: the same kind of sheet for the person on the left. Use exactly the same layout as the right-hand sheet, with the same sizes, the same places, the same side view facing RIGHT, the same rounded ends with a small pin hole, and the same flat, even, solid bright magenta #FF00FF background. Do not copy any clothes, the face or the weapon from the right-hand sheet: every piece is theirs, as in their portrait. The same rough hand-carved woodcut: chunky gouge lines, heavy black shadows, flat inks only: black, deep sea-green, pale bone and glowing amber. The skin is carved in sea-green and bone, never a natural skin colour, no brown. The pieces lie well apart in clear rows, none touching another and none touching the edge. Where a piece would be hidden under another one, it is painted complete with a rounded end, so nothing is missing when it swings. THE PIECES: 1. their head in side view facing right: shaved, a cracked bone blindfold with one small carved eye over the eyes, a small glowing amber gem set in the forehead with no rays around it, amber cracks on the neck, and a high stiff pointed collar. 2. the body without any arms, legs or head: a dark sea-green coat pleated into sharp folds that fan out from the waist like a cut crystal, thin amber edges on the folds, an open neckline with amber cracks on the chest, and a skirt of pointed splinter-shaped panels that ends at the knee and is open at the front, with two rounded hip ends showing below it. 3. their long cloak alone: dark sea-green cloth cut into many long sharp splinters, like broken glass, a few small pieces breaking off the lower edge. 4. one upper arm in a wide, pleated sea-green sleeve. 5. one forearm in the end of a wide sleeve, a slim hand with amber cracks closed around something thin. 6. a second upper arm the same. 7. a second forearm with an open hand. 8. one thigh in dark sea-green cloth with sharp folds. 9. one lower leg in a tall slim sea-green boot, foot pointing right. 10. a second thigh the same. 11. a second lower leg the same, foot pointing right. 12. instead of a weapon, a large round magnifying glass on a long carved handle: a thick dark metal ring with pale amber glass, painted solid, the handle at the top and the glass at the bottom, with no beam of light. This last piece stands alone at the far right, as tall as the hook on the right-hand sheet. No ring around them, no rays of light, no other people, no text, no numbers, no letters, no labels, no border.

**Warden:** Both pictures are my own finished drawings for a paper theatre. LEFT: the portrait of a big, strong old man called the Warden. RIGHT: the sheet of another hero, taken apart into separate pieces to be joined with pins. Create an image, wide 16:9: the same kind of sheet for the man on the left. Use exactly the same layout as the right-hand sheet, with the same sizes, the same places, the same side view facing RIGHT, the same rounded ends with a small pin hole, and the same flat, even, solid bright magenta #FF00FF background. Do not copy any clothes, the face or the weapon from the right-hand sheet: every piece is his, as in his portrait. The same rough hand-carved woodcut: chunky gouge lines, heavy black shadows, flat inks only: black, deep sea-green, pale bone and glowing amber. The skin is carved in sea-green and bone, never a natural skin colour, no brown. The pieces lie well apart in clear rows, none touching another and none touching the edge. Where a piece would be hidden under another one, it is painted complete with a rounded end, so nothing is missing when it swings. THE PIECES: 1. his head in side view facing right: long white hair and one thick white braid blowing back to the left, heavy brows, a cracked bone plate with small rivets covering his mouth and jaw, an amber crack at his eye, and a thick neck. 2. the body without any arms, legs or head: very broad bare shoulders and chest with a network of amber cracks, a sea-green cloth over one shoulder held by a round brooch, a wide leather-dark belt with rope and small iron keys, and a heavy skirt with crossed bands that ends at the knee and is open at the front, with two rounded hip ends showing below it. 3. his long, heavy, torn sea-green cloak alone, with one thick rope and three small iron keys hanging on it. 4. one very strong bare upper arm with a network of amber cracks. 5. one very strong bare forearm with amber cracks and a big hand closed in a fist, as if holding a handle. 6. a second upper arm the same. 7. a second forearm with an open hand. 8. one thick thigh in dark sea-green cloth with crossed bands. 9. one lower leg in a heavy old sea-green boot with straps, foot pointing right. 10. a second thigh the same. 11. a second lower leg the same, foot pointing right. 12. instead of a weapon, a small heavy old wooden door used as a shield, seen exactly from the front, standing upright: dark sea-green planks, two iron bands with rivets, an iron lock plate with a keyhole and a small glowing amber gem beside it, glowing cracks in the wood, and a short iron handle at the top. This last piece stands alone at the far right, as tall as the hook on the right-hand sheet. No ring around him, no rays of light, no other people, no text, no numbers, no letters, no labels, no border.

**Gambit:** Both pictures are my own finished drawings for a paper theatre. LEFT: the portrait of a lean young man called the Gambit. RIGHT: the sheet of another hero, taken apart into separate pieces to be joined with pins. Create an image, wide 16:9: the same kind of sheet for the man on the left. Use exactly the same layout as the right-hand sheet, with the same sizes, the same places, the same side view facing RIGHT, the same rounded ends with a small pin hole, and the same flat, even, solid bright magenta #FF00FF background. Do not copy any clothes, the face or the weapon from the right-hand sheet: every piece is his, as in his portrait. The same rough hand-carved woodcut: chunky gouge lines, heavy black shadows, flat inks only: black, deep sea-green, pale bone and glowing amber. The skin is carved in sea-green and bone, never a natural skin colour, no brown. The pieces lie well apart in clear rows, none touching another and none touching the edge. Where a piece would be hidden under another one, it is painted complete with a rounded end, so nothing is missing when it swings. THE PIECES: 1. his head in side view facing right: dark curly hair to the shoulder blowing back to the left, a bone-coloured cloth blindfold with its two ends flying to the left, a slight smile, amber cracks on his cheek, and his bare neck. 2. the body without any arms, legs or head: a lean bare chest with a network of amber cracks, one sea-green sash with bone-coloured zigzags across the chest from one shoulder, a wide cloth belt, and a loose wrapped skirt with a border of bone-coloured zigzags that ends at the knee and is open at the front, with two rounded hip ends showing below it. 3. his long, light, torn sea-green scarf-like cloak alone, with a border of bone-coloured zigzags and long loose ends. 4. one lean bare upper arm with amber cracks. 5. one lean bare forearm with amber cracks and a hand open and turned up, as if throwing something. 6. a second upper arm the same. 7. a second forearm with an open hand. 8. one bare lean thigh carved in sea-green and bone, with faint amber cracks. 9. one bare lower leg and bare foot, carved in sea-green and bone, with a thin cord around the ankle, foot pointing right. 10. a second thigh the same. 11. a second lower leg the same, foot pointing right. 12. instead of a weapon, a loop of thick old rope, and hanging from it in one short bunch five bone-coloured dice with black dots, and below them a glowing amber gem with no rays around it. This last piece stands alone at the far right, as tall as the hook on the right-hand sheet. No ring around him, no rays of light, no other people, no text, no numbers, no letters, no labels, no border.

**Surety:** Both pictures are my own finished drawings for a paper theatre. LEFT: the portrait of a big old man called the Surety. RIGHT: the sheet of another hero, taken apart into separate pieces to be joined with pins. Create an image, wide 16:9: the same kind of sheet for the man on the left. Use exactly the same layout as the right-hand sheet, with the same sizes, the same places, the same side view facing RIGHT, the same rounded ends with a small pin hole, and the same flat, even, solid bright magenta #FF00FF background. Do not copy any clothes, the face or the weapon from the right-hand sheet: every piece is his, as in his portrait. The same rough hand-carved woodcut: chunky gouge lines, heavy black shadows, flat inks only: black, deep sea-green, pale bone and glowing amber. The skin is carved in sea-green and bone, never a natural skin colour, no brown. The pieces lie well apart in clear rows, none touching another and none touching the edge. Where a piece would be hidden under another one, it is painted complete with a rounded end, so nothing is missing when it swings. THE PIECES: 1. his head in side view facing right: bald, a short white beard, one half of his face covered by a cracked bone plate with a glowing amber eye, a thick neck with amber cracks, and a raised collar of torn paper strips. 2. the body without any arms, legs or head: broad bare chest with amber cracks shaped like links, a glowing amber gem in the middle of the chest with no rays around it, a wide cloth belt, and a heavy sea-green skirt with a long front panel showing a carved chain of bone-coloured rings, ending at the knee and open at the front, with two rounded hip ends showing below it. 3. his long, heavy cloak alone, made of many rows of torn bone-coloured strips of paper like feathers, the lowest strips burnt at the ends with small amber embers, dark sea-green cloth underneath. 4. one strong bare upper arm with amber cracks shaped like links. 5. one strong bare forearm with amber cracks shaped like links and a big hand closed around a staff. 6. a second upper arm the same. 7. a second forearm with an open hand. 8. one thigh in dark heavy sea-green cloth. 9. one lower leg in an old, plain sea-green boot with a cloth band, foot pointing right. 10. a second thigh the same. 11. a second lower leg the same, foot pointing right. 12. instead of a weapon, a tall, straight, old wooden staff with many small notches cut across it in groups, glowing thin amber in the notches, a knob at the top. This last piece stands alone at the far right, as tall as the hook on the right-hand sheet. No ring around him, no rays of light, no other people, no text, no numbers, no letters, no labels, no border.

**Lull:** Both pictures are my own finished drawings for a paper theatre. LEFT: the portrait of a calm old woman called the Lull. RIGHT: the sheet of another hero, taken apart into separate pieces to be joined with pins. Create an image, wide 16:9: the same kind of sheet for the woman on the left. Use exactly the same layout as the right-hand sheet, with the same sizes, the same places, the same side view facing RIGHT, the same rounded ends with a small pin hole, and the same flat, even, solid bright magenta #FF00FF background. Do not copy any clothes, the face or the weapon from the right-hand sheet: every piece is hers, as in her portrait. The same rough hand-carved woodcut: chunky gouge lines, heavy black shadows, flat inks only: black, deep sea-green, pale bone and glowing amber. The skin is carved in sea-green and bone, never a natural skin colour, no brown. The pieces lie well apart in clear rows, none touching another and none touching the edge. Where a piece would be hidden under another one, it is painted complete with a rounded end, so nothing is missing when it swings. THE PIECES: 1. her head in side view facing right: long loose white hair floating back to the left, her eye closed, deep gentle lines on her face, one amber crack across her cheek, and her neck. 2. the body without any arms, legs or head: a soft wrapped sea-green dress with a wide tied sash, a glowing amber gem at her breastbone with no rays around it, thin amber cracks around it, and a layered skirt that ends at the knee and is open at the front, with two rounded hip ends showing below it. 3. her long, thin, torn sea-green shawl alone, with long soft floating ends that turn to grey stone at the lower edge. 4. one upper arm in a wide, loose, torn sleeve. 5. one bare thin old forearm with amber cracks and a hand open and turned up, as if asking for quiet. 6. a second upper arm the same. 7. a second forearm with an open hand. 8. one thigh in soft folded sea-green cloth. 9. one bare lower leg and bare foot, carved in sea-green and bone, with a few thin amber cracks, foot pointing right. 10. a second thigh the same. 11. a second lower leg the same, foot pointing right. 12. instead of a weapon, a clock pendulum: a long thin straight dark metal rod with a small ring at the top and a large smooth round sea-green metal disc at the bottom, with a thin amber edge. This last piece stands alone at the far right, as tall as the hook on the right-hand sheet. No ring around her, no rays of light, no other people, no text, no numbers, no letters, no labels, no border.

**Heir:** Both pictures are my own finished drawings for a paper theatre. LEFT: the portrait of a proud, strong young woman called the Heir. RIGHT: the sheet of another hero, taken apart into separate pieces to be joined with pins. Create an image, wide 16:9: the same kind of sheet for the woman on the left. Use exactly the same layout as the right-hand sheet, with the same sizes, the same places, the same side view facing RIGHT, the same rounded ends with a small pin hole, and the same flat, even, solid bright magenta #FF00FF background. Do not copy any clothes, the face or the weapon from the right-hand sheet: every piece is hers, as in her portrait. The same rough hand-carved woodcut: chunky gouge lines, heavy black shadows, flat inks only: black, deep sea-green, pale bone and glowing amber. The skin is carved in sea-green and bone, never a natural skin colour, no brown. The pieces lie well apart in clear rows, none touching another and none touching the edge. Where a piece would be hidden under another one, it is painted complete with a rounded end, so nothing is missing when it swings. THE PIECES: 1. her head in side view facing right: many long dark thin braids blowing back to the left, a bone mask over her eyes and nose that grows into a small crown like a castle wall with three towers, a small glowing amber gem in the crown with no rays around it, amber cracks on her neck. 2. the body without any arms, legs or head: one bare shoulder with a network of amber cracks, a fitted sea-green dress over the other shoulder held by a round brooch, a pattern of bone-coloured arches and bricks, a wide tied sash, and a skirt with the same pattern of arches that ends at the knee and is open at the front, with two rounded hip ends showing below it. 3. her long torn sea-green cloak alone, its lower edge breaking up into small square stones. 4. one strong bare upper arm with a network of amber cracks and one thin band. 5. one strong bare forearm with amber cracks and a hand closed in a fist around a handle. 6. a second upper arm the same. 7. a second forearm with an open hand. 8. one bare strong thigh carved in sea-green and bone with amber cracks. 9. one lower leg in a tall wrapped sea-green boot with a folded top, foot pointing right. 10. a second thigh the same. 11. a second lower leg the same, foot pointing right. 12. a builder's stone hammer: a long dark wooden handle with a wrapped grip at the top, and one heavy square bone-coloured stone head at the bottom. This last piece stands alone at the far right, as tall as the hook on the right-hand sheet. No ring around her, no rays of light, no other people, no text, no numbers, no letters, no labels, no border.

### The ground

Superb. Now the floor of the paper theatre. Create an image, square 1:1, in the same woodcut style and the same colours: old trodden ground seen from STRAIGHT ABOVE, perfectly flat like a floor plan, filling the whole picture from edge to edge. Pale bone-coloured dry earth with worn irregular cobblestones showing through here and there, a few thin cracks, small pebbles, some dry tufts of grass in cold sea-green, carved in fine gouge lines. Even all over, with no large objects, no path, no buildings, no shadows, no horizon, no magenta, no text, no border.

### The wall

Superb. Now the stone of the city wall. Create an image, square 1:1, in the same woodcut style and the same colours as the wall in the map: a wall of large old rough stone blocks seen EXACTLY FROM THE FRONT, perfectly flat, filling the whole picture from edge to edge, in regular level rows. Cold grey-green stone with pale bone edges, black gouged joints, cracks and chips, a little dark moss. Even all over, with no openings, no windows, no top edge, no ground, no shadows falling across it, no magenta, no text, no border.

### The Hollow Guest in pieces

These are finished drawings of mine: polite empty suits of clothes that sit waiting for a dinner. I am turning the LEFT one into a jointed paper puppet for a paper theatre. Create an image, wide 16:9, in exactly the same rough hand-carved woodcut style and the same flat inks: black, deep sea-green, pale bone, glowing amber. Show FOUR SEPARATE pieces, well apart, none touching another and none touching the edge. LEFT and largest: the same headless gentleman in the same old dinner suit with the empty white collar, tie and withered rose, sitting very upright on his high-backed wooden chair, seen in three-quarter side view facing LEFT, no table, his far hand resting on his knee, and WITHOUT his near arm: the near sleeve ends at the shoulder in a neat rounded end. The collar is simply empty and dark inside, nothing above it, no smoke. NEXT: his near arm alone, complete from rounded shoulder to white-gloved hand, stretched out straight to the left with the palm open and turned up, politely asking. NEXT: a white dinner plate with a heap of glowing amber crystals on it, seen slightly from above. RIGHT: one folded white dinner napkin with a small glowing amber crystal lying on it. No ground, no shadows under them. The whole background is one flat, even, solid bright magenta colour, pure #FF00FF, with nothing else in it, so I can cut the pieces out. No magenta or pink on the pieces. No text, no border.

### The city, the sun and the gate door

Superb. Now the last sheet for the paper theatre: what stands behind the city wall, and the gate. Create an image, wide 16:9, in the same woodcut style and the same colours, on the same flat solid magenta #FF00FF background. THREE SEPARATE pieces, well apart, none touching another. ACROSS THE WHOLE BOTTOM HALF, from the left edge to the right edge: a far city skyline seen from the front, crowded steep roofs, chimneys, narrow towers and a few round domes stacked up behind each other, all in dark sea-green and black shadow, with many tiny windows glowing warm amber; its top edge is cut out cleanly against the magenta. TOP LEFT: a round old sun like a carved wooden disc, glowing amber and pale bone, with short carved rays around it and fine cracks, no face. TOP RIGHT: one tall heavy wooden gate door leaf with a half-round top on its LEFT side as the left half of a pair, dark planks, thick black iron bands and rivets and an iron ring, seen exactly from the front. No people, no text, no letters, no border, no pink on the pieces.

## Ring 1's buildings and countryside

Eleven sheets of buildings and one of countryside, in `art/source/full/stage/` (`build-*.png` and `country.png`). They were made in two long chats, and every follow-up used the same wording. Only the two descriptions changed.

```
Superb, exactly right. Create the next sheet for the same paper theatre, wide 16:9, in exactly the same woodcut style, inks, line thickness, viewing angle and light from the upper right, on the same flat solid magenta #FF00FF background. Only TWO SEPARATE pieces side by side, large and full of fine detail, filling the height, well apart, not touching each other or the edge. LEFT: … RIGHT: … Each one is complete from roof to doorstep, no ground, no grass, no shadow under it. No crosses, no people, no text, no letters, no border.
```

- **Works:** two buildings a sheet. The detail stays sharp, and the style never drifted.
- **Works:** saying glass is "painted solid", or the magenta shows through it.
- **Lesson:** small iron flowers on a roof look like crosses from far away. The cutting tool removes them from the glasshouse.

## Notes

- Works: three clear silhouettes, one pattern per pathway (teeth, flowing lines, broken circles), and the gem's position tells you who each hero is (mouth, chest, hand).
- Fix: the Ravener's mask looks like a living monster's head, and the hook could be larger.
- Fix: the Lacuna's hanging masks look like theatre comedy and tragedy masks.

# Art test 4: heroes with aura

Same Gemini chat as art tests 2 and 3. These replace the art test 3 designs as the main direction.

## Aura rules (use for every pathway)

1. **Stillness:** the figure is calm and upright. The world moves around them.
2. **A human face, partly hidden:** a mask covers only part of it, and at least one eye glows.
3. **A regal silhouette:** long, tailored, sweeping shapes instead of rags and bundles.
4. **Power written on the body:** glowing markings in the pathway's own pattern.
5. **A presence behind them:** a giant halo that shows what the pathway is turning them into.
6. **Low angle:** the viewer looks up at them.

Take principles from *Lord of the Mysteries*, *Shadow Slave* and *The Beginning After the End*, never their characters, outfits, symbols or powers.

## Lacuna (Memory)

Redesign this last character with far more presence and aura, as if they are close to becoming a god. Keep the hand-carved woodcut style and the black, sea-green and amber inks, but with more elegant, heroic proportions and sharper, more refined line work. Vertical 3:4, full body, seen from a low angle so the figure towers over the viewer. Pose: standing perfectly still, upright, calm and completely in control, chin slightly raised, one hand relaxed at the side, the other lifting two fingers as a glowing amber gem floats above them. Long loose dark hair drifting as if underwater. Face: a sleek half mask with a clean circular hole over one eye showing endless black; the visible half of the face is beautiful, cold and faintly smiling, with one glowing amber eye. Clothing: a tailored floor-length high-collared coat, open and sweeping, its lining covered in broken concentric circles that glow. The hem dissolves into torn pages and black mist. Thin glowing broken-circle markings run up the neck and hands. Behind the figure, a gigantic ring of floating blank masks forms a broken halo, and inside it a vast shadow of the same figure, with many hands, leans forward out of the dark. Original character, not resembling any existing character. No theatre masks, no weapon, no text, no logos, no borders.

## Ravener (Hunger)

This is the right level of aura. Now redesign the first hero, the devouring front-line fighter, to match it: same refined woodcut style, inks, low angle, halo composition and near-godlike presence. New vertical 3:4 image, full body. Build: tall, broad-shouldered and powerful, but athletic and regal, not a monster. Pose: standing calm and upright like a king who has already won, one hand resting on the handle of a colossal curved butcher's hook taller than they are, planted in the ground. Face: a strong, striking human face with short wild hair, burning amber eyes and a quiet, hungry stare; a carved half mask covers only the lower face, shaped as a closed row of long interlocking teeth, with amber light leaking between them. Clothing: a heavy dark mantle with a high collar over one shoulder, fitted wraps with a bold pattern of interlocking triangular teeth, a wide belt with a few chained hooks. One forearm is bare and covered in glowing jagged markings. A glowing amber gem burns inside the chest, visible through cracks of light, with embers and sparks being pulled inward toward it from every direction. Behind the figure, a gigantic open jaw of shadow forms a halo of enormous teeth, as if the darkness itself is their mouth. Original character, not resembling any existing character. No plate armour, no text, no logos, no borders.

## Bearer (Mercy)

Perfect level of aura. Now redesign the second hero, the healer who takes other people's wounds into her own body, to match the last two: same refined woodcut style, inks, low angle, halo composition and near-godlike presence. New vertical 3:4 image, full body. Build: very tall, slender and graceful. Pose: floating just above the ground, serene and terrifying at once, head slightly tilted, both hands cupped in front of her holding a glowing amber gem that drips light like blood. Face: a beautiful, calm human face with half-closed glowing amber eyes and glowing cracks like repaired porcelain running down one cheek; a broken piece of a smooth pale mask still covers one side of her forehead. Hair: extremely long, pale and loose, flowing upward and outward. Clothing: an elegant layered gown-like robe with a high collar and one bare shoulder, made of long strips with a bold pattern of flowing curved lines. Dozens of the strips lift into the air around her like ribbons, each tied with a single knot. Glowing cracks run over her hands, arms and shoulder. Behind her, a gigantic halo is formed by a ring of shadowy hands all reaching toward her, each with a wound of light in its palm, joined to her by thin glowing threads. Original character, not resembling any existing character. Not a nun or monk, no wings, no crosses, no weapon, no text, no logos, no borders.

# Art test 5: three fixes to the aura heroes

Same Gemini chat. **Tip:** to change an older image, click **Edit** on that image. Describing it in the chat made Gemini stall twice. Edits made this way are saved inside the original image; use undo in the editor to see the version before.

## Bearer: flowing lines instead of circles

Edit this last image. Keep the woman, face, mask piece, hair, pose, gem, dripping light, ring of hands, threads, low angle, woodcut style and inks exactly the same. Change only the pattern on her clothing: remove every circle, spiral and concentric arc. Replace them with long, unbroken, gently waving parallel lines that run down the full length of each strip of cloth, like flowing water or veins, glowing softly in amber. Also add more loose strips of cloth lifting around her, each tied with one clear knot. No text, no logos, no borders.

## Lacuna: page robe instead of the coat

Keep the face, mask, hair, pose, gem, ring of masks, shadow hands, woodcut style and inks the same. Change only the clothing: replace the trench coat and trousers with an asymmetrical robe made of overlapping layers shaped like huge torn pages, wrapped diagonally and fastened at one shoulder. One arm has a long wide hanging sleeve, the other arm is bare with glowing broken-circle markings. A tall collar like an open fan of pages rises behind the neck on one side only. The robe trails into a long sweeping train that breaks apart into loose pages, with glowing broken circles on the inside. Regal and strange, not Victorian, not a modern coat.

## Ravener: cracked bowl instead of teeth

Keep the man, hair, glowing eyes, pose, body, clothing, giant hook, chest gem, embers, giant shadow jaw behind him, low angle, woodcut style and inks exactly the same. Change only the mask on his lower face: remove the teeth and grin completely. Replace it with a mask made from a broken, empty iron bowl, curved over his mouth and jaw from cheek to cheek, with a plain hammered surface, a chipped rim just under the nose, and one deep jagged vertical crack down the middle with bright amber light pouring out and dripping from it. No teeth, no mouth and no smile anywhere on the mask. His expression is calm, regal and starving.

## Pathway signatures so far

| Pathway | Pattern | Object | Halo | Gem |
|---|---|---|---|---|
| Hunger | Teeth-like triangles | Cracked bowl | Giant open jaw | In the chest, pulling light in |
| Mercy | Flowing lines | Knotted cloth strips | Ring of wounded hands | In cupped hands, dripping light |
| Memory | Broken circles | Torn pages | Broken ring of blank masks | Floating above the hand |

# Art test 6: the Godmarket

Same Gemini chat. Tests a crowded scene and two market-only colours: vermilion and deep violet.

## Scene prompt

Create a new wide 16:9 scene in the same refined hand-carved woodcut style as the last images. This place is a night market run by forgotten gods, so add two extra ink colours used only here: vermilion red and deep violet, alongside black, sea-green and amber. Scene: a crowded, winding market street seen from a low angle, inside an enormous dark cavern. Small masked human customers in patterned cloaks fill the street. Three gigantic gods sit behind their stalls like merchants, towering over the crowd, each one calm and powerful. Left god: wears a cracked iron bowl as a mask and stirs a huge steaming pot, with a vermilion stall. Right god: covered in long knotted cloth strips, with many gentle hands reaching down to customers, with a sea-green stall. Centre, furthest away and largest: an empty throne-like stall in violet, with only a blank mask floating where the god's head should be, surrounded by drifting torn pages. Hanging above the street are glowing amber gems, masks, jars of light and patterned banners. A customer in the foreground hands over a glowing thread pulled from their own head as payment. Group the crowd into big simple dark shapes so the picture stays readable, with the three gods as the clear focus. An invented civilisation with circular doorways and stepped walls: not Middle Eastern, not East Asian, not medieval European. No text, no writing on signs, no logos, no borders.

## Correction (Edit button)

Keep everything else exactly the same: the red god, the violet throne, the crowd, stalls, colours and woodcut style. Change only the giant god on the right, who must not look like a mummy. Remove all bandages from the head, body and arms. Give this god a smooth, pale, cracked porcelain mask with closed eyes and a gentle, sorrowful expression, with thin amber light in the cracks, long pale flowing hair, and a grand flowing sea-green robe with long wavy parallel lines glowing in amber. Loose ribbons, each tied with one knot, drift around the shoulders. Keep several long graceful hands reaching down to the customers, each with a small glowing wound of light in the palm.

## Verdict

- Passed: readable at a crowded scale, and each god has their own colour (Hunger vermilion, Mercy sea-green, Memory violet).
- Works well: customers paying with a glowing thread of memory drawn from the head.
- Watch: the stalls and awnings still look like an ordinary fantasy bazaar.

# Art test 7: the first three gods

Same Gemini chat.

## God rules (use for every god)

**Heroes are people with power. Gods are power with a little person left inside.**

1. **Colossal scale:** tiny masked people at the bottom show how big they are.
2. **An inhuman body** that shows what the Aspect has done to them.
3. **One small human trace** from the person they used to be.
4. **A halo that tells their tragedy.**
5. **Their own main colour**, with amber kept for power and light.
6. **Gentle, not evil:** each god believes they are helping.

| God | Main colour | Inhuman body | Human trace | Halo |
|---|---|---|---|---|
| Vessa Tull (Hunger) | Vermilion | A toothed mouth in her torso with a city burning inside | A stained apron | Empty bowls, spoons and hooks |
| Ansel Vey (Mercy) | Sea-green and bone white | A broken porcelain head full of tiny lights, many arms | A worn doctor's bag | Candles, almost all gone out |
| Ilien Marrow (Memory) | Violet | Empty robes with an endless library inside | Reading glasses | Broken ring of pages and masks, with a gap |

## Vessa Tull (Hunger)

Create a new vertical 3:4 portrait of the red god from the left of this market scene, in the same refined hand-carved woodcut style. Inks: black, vermilion red and amber, with only a touch of sea-green. This is a true god, far more powerful and less human than any hero: colossal, seen from a very low angle, filling the frame, with tiny masked worshippers at the bottom to show the scale. She was once a kind cook who wanted to end a famine, and now she can never stop eating. Calm, motherly and terrifying. Head: a gigantic cracked iron bowl worn upside down like a crown and helmet, hiding her eyes; below its broken rim, only a gentle, closed, human smile. Body: vast robes of vermilion cloth with a bold pattern of interlocking triangular teeth, which open down the front from collarbone to waist like a huge vertical mouth lined with teeth, with a furnace of amber light and a whole swallowed miniature city glowing inside. Four strong arms: two cradle an enormous steaming pot, one offers a small humble bowl of soup down to the worshippers, one holds a giant ladle like a royal sceptre. Halo: a huge ring of empty bowls, spoons and hooks orbiting behind her, all being slowly pulled inward. One small human trace: a plain, worn, stained apron tied at her waist. Original character, not based on any real religion or existing character. No gore, no text, no logos, no borders.

## Ansel Vey (Mercy)

Excellent. Create the second god as a new vertical 3:4 portrait with the same scale, low angle and godlike power, but with rougher, more visible woodcut gouge marks and larger areas of solid black. Inks: black, deep sea-green, pale bone white and a little amber. He was once a plague doctor who could not bear to see anyone suffer; now he believes all life is suffering, and his kindest gift is a painless end. Serene, tender and deeply frightening. Build: an immensely tall, gaunt, elderly man, bending down over the viewer like a weeping willow. Head: a smooth cracked porcelain face of an old man with closed eyes and a tender, sorrowful expression; one large piece is missing, showing calm empty darkness full of tiny amber lights inside. Long white hair and a long white beard flow down and turn into hanging ribbons of cloth. Body: a vast sea-green robe patterned with long flowing wavy lines, which falls like a curtain or a waterfall around a crowd of tiny masked people sleeping peacefully in its folds, their small lights drifting up into him. Many long, elegant porcelain arms: one tucks a sleeper in like a parent, one gently closes a sleeper's eyes, one holds a tiny candle flame between two fingers, about to put it out. Halo: a huge ring of candles behind his head, almost all of them gone out, with thin smoke rising. One small human trace: an old, worn leather doctor's bag hanging from one wrist. Original character, not based on any real religion or existing character. No wounds in the palms, no crosses, no wings, no bird mask, no gore, no text, no logos, no borders.

## Ilien Marrow (Memory)

Excellent, keep exactly this rough woodcut quality. Create the third god as a new vertical 3:4 portrait with the same scale, low angle and godlike power. Inks: black, deep violet, pale bone white and a little amber. This god wants nothing to ever be forgotten. Now the god is missing, perhaps dead, yet their body still sits there and still trades. Silent, majestic and deeply wrong. Main idea: an enormous seated figure with nobody inside it. Head: one smooth blank oval mask with no eyes and no mouth floats above an empty collar, tilted as if listening, with a clear gap of darkness where the neck and head should be. Body: vast hollow violet robes holding the perfect shape of a seated ruler, open at the front to show there is no body, only an endless spiralling library of shelves and staircases going down into darkness, with thousands of tiny glowing amber threads stored like books. Sleeves: wide and empty, with no hands; instead, dozens of glowing memory threads come out of each sleeve and move like fingers, one gently pulling a thread from the head of a tiny masked customer below. Pattern on the robes: broken concentric circles, each missing a piece. Halo: a giant broken ring of torn pages and blank masks, with one obvious empty gap where a mask is missing. One small human trace: a pair of tiny, ordinary reading glasses resting on the arm of the throne, as if someone just put them down. Tiny masked customers wait in line at the bottom to show the scale. Original character, not based on any real religion or existing character. No hood, no grim reaper look, no skull, no writing, no text, no logos, no borders.

## Notes

- Ansel and Ilien have the best carved texture. Vessa looks more painted, so re-run her with the "rougher woodcut" wording.
- The city inside Vessa has European castle towers. Change it to stepped walls and round doorways.
- The Mercy god in the Godmarket scene needs updating to match the older, bearded Ansel.

# Art test 8: Hunger redesigned as a concept

**Replaces the Vessa Tull design in art test 7.** The first version looked too much like a chef.

## New first rule for every god

**Draw the concept, not the job.** A god is Hunger, Mercy or Memory itself. Their old mortal life survives only as one small object, never as a costume.

## Vessa Tull (Hunger): current design

- **Concept:** an emptiness that pulls the whole world into it.
- **Main colour:** vermilion, with bone white.
- **Inhuman body:** a round, toothed void in place of a torso, swallowing towers, ships, sea and moon.
- **Face:** a serene white mask with no mouth, because her whole body is the mouth.
- **Halo:** a black sun with a bite taken out of it.
- **Human trace:** an ear of glowing wheat, the only thing she refuses to eat.

### Prompt

Excellent, this level of concept is exactly right. Now create a completely new design for the god of Hunger, replacing the red cook. Forget the cook entirely: no pots, bowls, spoons, hooks, food, apron or kitchen. New vertical 3:4 image with the same rough woodcut quality, scale, low angle and godlike power as the last image. Inks: black, vermilion red, pale bone white and a little amber. This god is the concept of hunger itself: an emptiness that pulls the whole world into it. Silent, regal, beautiful and terrifying. Main idea: a colossal seated goddess whose body is a hole. Where her chest and belly should be there is one immense, perfectly round, bottomless black void, ringed by many circles of long pale teeth, circle inside circle, like an eclipse or an endless throat. Everything is being pulled into it: broken towers with round doorways, ships, waves of the sea, the moon in pieces, and long streams of amber light, all bending and spiralling inward. Head: a long, elegant bone-white mask with closed eyes and no mouth at all, serene, because the mouth is her whole body. Hair: enormous black hair flowing forward and down into the void, being swallowed too. Arms: six very long, thin, graceful arms open wide in a welcoming embrace. Robes: vast vermilion robes with a pattern of interlocking triangular teeth, flowing down and across the ground like a long red road, on which hundreds of tiny masked people calmly walk up into the void. Halo: a huge black sun with a thin burning red edge, with a bite taken out of it. One small human trace: between two fingertips she holds a single tiny glowing grain of wheat, the only thing she refuses to eat. Original character, not based on any real religion or existing character. No gore, no blood, no text, no logos, no borders.

### To adjust

- Six arms, a seated pose and a halo can recall Hindu and Buddhist deities. Change the arms or pose to keep her fully invented.
- Her throne is almost the same as Ilien's. Give her a different seat, or none.
- The Godmarket scene still shows the old bowl-headed cook.

# Art test 9: Vessa's arms and throne

**This is the current Vessa design.** Made with two edits to the image from art test 8 (Edit button).

- **Silhouette:** floating upright in black air, no throne.
- **Arms:** none on her shoulders; her sleeves hang empty. Long, many-jointed arms spill from the void and beckon people up the red road.
- **One hand** holds the glowing wheat back from the void.

**God silhouettes:** Ansel bends, Ilien sits, Vessa floats. Give every new god a different one.

**Lesson:** never fan extra arms out evenly around a god. It immediately looks like a real deity.

## Edit 1

Keep her white mask face with closed eyes and no mouth, the black hair flowing into the void, the vermilion robes with triangle pattern, the bitten black sun, the red road with tiny masked people, the woodcut style and the inks. Make two changes. First, remove the throne and steps completely: she is no longer seated, she hangs upright and weightless in the black air high above the ground like an eclipse, her long robes streaming down and becoming the red road far below. Second, remove all six arms from her shoulders and sides; her shoulders and sleeves are now empty, smooth and armless. Instead, many long, thin, bone-white arms of different lengths reach out from inside the toothed void in her torso, spreading in every direction like the rays of a dark sun, grasping at the towers, ships, moon and waves around her and pulling them in. One single arm, apart from the rest, reaches gently downward holding the small glowing ear of wheat. Make the void larger, so it is the centre of the picture. She must not resemble any real deity. No gore, no text, no borders.

## Edit 2

Keep the face, hair, bitten black sun, floating pose, red road, tiny people, style and inks the same. Fix only the arms and the void. Remove every arm that comes from behind her body, her shoulders or her sleeves, and remove the symmetrical fan of arms completely. Her sleeves hang long, empty and closed. Make the toothed void twice as large, filling her whole torso from collarbone to hips. From deep inside the void, only seven extremely long, thin, bone-white arms spill out over the lower teeth and hang downward, uneven and asymmetrical, like roots or trailing ribbons, each with too many elbows. They reach far down along the red road to the tiny people, gently beckoning them and guiding them upward. One of these hands holds the small glowing ear of wheat, held back away from the void. Around the void, broken towers, ships and pieces of the moon spiral inward through the black air. No arms raised, no arms spread to the sides, nothing resembling a real deity.

**Not followed:** Gemini kept the void the same size.

# Art test 10: the Godmarket with the final gods

**This is the current Godmarket image.** Four edits to the image from the first Godmarket test (Edit button). Ilien was left as he was.

## Edit 1: replace both gods

Keep the central violet throne with the floating blank mask and pages, the cavern, circular doorways, crowd, foreground customers with the glowing thread, hanging gems and masks, colours and woodcut style exactly the same. Replace the two giant gods at the sides. LEFT: remove the red cook, the bowl, the spoon, the cooking pot and the fire completely. In that place, a colossal goddess of hunger floats upright and weightless in the air above the red stalls: a serene bone-white mask face with closed eyes and no mouth, long black hair, vermilion robes with a triangle pattern and long empty hanging sleeves, and behind her head a black sun with a thin red burning edge and a bite taken out of it. Her torso is one huge round black void ringed with long pale teeth, swallowing tiny towers and ships. A few very long, thin, bone-white arms with too many elbows spill out of the void and hang down unevenly to beckon customers, and one holds a small glowing ear of wheat. Her robe becomes a red road that small customers walk up. RIGHT: replace the pale-haired figure with a colossal, gaunt old man bending low over the green stalls like a weeping willow: a cracked porcelain face with closed eyes, a large missing piece showing darkness full of tiny amber lights, very long white hair and beard turning into cloth ribbons, a sea-green robe with long wavy lines, and behind his head a ring of candles, almost all gone out. His long porcelain hands gently close the eyes of a sleeping customer and hold one tiny flame. No wounds in the hands, no gore, no text, no borders.

## Edit 2: Vessa's face and robe

Keep everything the same except the red goddess on the left. Correct her so she does not look Japanese or like a ghost story character. Face: a smooth, blank, bone-white carved mask with two closed eyes and nothing below the nose, no lips and no mouth at all. Clothing: remove the kimono, its crossed collar and sash; she wears a heavy open vermilion mantle with broad shoulders, bold bands of interlocking triangles along its edges and wide empty sleeves. Torso: remove the monster mouth, gums and tongue; in its place put one large, perfectly round, flat black hole like an eclipse, edged by a neat ring of long pale teeth all pointing inward, with a tiny tower, a ship and a broken moon spiralling into the darkness inside, and her long black hair flowing into it. The thin jointed white arms come out of the lower edge of this round hole. Keep the bitten black sun, the glowing wheat, the red road and the customers.

## Edit 3: the void

Change only the torso and collar of the red goddess on the left; keep everything else identical. Erase the jaws, gums, tongue and fangs on her body, and erase the crossed white collar. Her red mantle now hangs wide open at the front, with no collar and no overlap. In the opening, covering her whole chest and belly, draw one large perfect circle: a solid black disc like a porthole into the night sky, with a ring of small, even, pale triangular teeth around its rim, all pointing to the centre. Inside the black disc, a spiral of stars, a tiny tower, a tiny ship and a broken moon. Strands of her long black hair flow down into the disc. The long white jointed arms come out over the bottom rim of the disc.

## Edit 4: the collar

One small change only: on the red goddess, cover the V-shaped white and red kimono collar at her neck completely with thick, long black hair that falls from both sides of her face, across her throat and chest, and flows down into the round black hole. No collar, neckline or white cloth visible. Everything else stays identical.

## Notes

- **Lesson:** one short change per edit works better than a long list.
- **Lesson:** a red robe with long black hair and a white face drifts towards a kimono. Always ask for an open mantle and hair over the throat.
- Vessa's void is smaller and more crowded here than in her portrait. The portrait is the reference.
- More of Ansel's candles are lit here than in his portrait.
- The stalls still look like an ordinary bazaar: pots and jars, nothing that says memories or abilities are for sale.

# Art test 11: the Hush

Same Gemini chat. The hidden market, the Witness and six goods.

## The Hush: scene

Create a new wide 16:9 scene in the same refined hand-carved woodcut style, with rough visible gouge marks and at least half of the image in solid black. Inks: black, sea-green, bone white and amber, with only tiny touches of vermilion and violet. This is the secret market hidden behind the noisy market street: silent, tense and almost empty. Scene: a vast, dark, round underground chamber with thick curved walls, stepped terraces and one perfectly circular black doorway at the back, through which the warm lantern light of the busy street is just visible, far away. A few small round stone tables stand far apart in the darkness. Each table is lit only by one small glowing amber gem at its centre, like islands of light. At each table two or three people sit in long plain cloaks, all wearing identical smooth blank bone-white oval masks with only two narrow eye slits, so nobody can tell who is who. They lean in, whispering. On the nearest table, large and clear in the foreground: a glowing amber thread wound on a bone spool, a small carved wooden printing block, a few thin rings cut from a tree trunk, and a small chained object under black cloth. Standing beside this table, taller than everyone, is the Witness: a thin, still, bare-headed figure with a shaved head, a calm empty face and pale blank eyes, wearing a long heavy apron-like robe covered in rows of small carved wooden blocks, carving a new block with a small knife while curls of wood fall. High above in the darkness, barely visible, the giant faces of gods are listening. Original design. No pots, no jars, no market awnings, no hoods, no candles, no Gothic arches, no Victorian clothing, no text, no letters, no logos, no borders.

## Scene edit 1: darkness and gods

Keep the people, tables, goods, masks, doorway and composition identical. Change only the light and the faces above. Light: sink the walls, stairs, side doorways and floor into solid black, so that only a small circle around each glowing gem is lit and the tables look like islands of light in total darkness; only a few faint carved lines hint at the walls. Faces: remove the human stone faces at the top. In their place, barely visible in the black, three huge pale shapes looking down: on the left a smooth white mask with closed eyes and no mouth, in the centre a blank white oval with no features at all, on the right a cracked porcelain face of a bearded old man with closed eyes.

## Scene edit 2: carved faces

One change only: redraw the three giant faces at the top in the same rough hand-carved woodcut style as the rest, using hard black shadows and coarse gouged lines with no smooth shading or soft gradients. Let more than half of each face dissolve into solid black, so they are only just noticed. Everything else stays identical.

## Scene edit 3: blank masks

Two small changes only. The giant face at the top centre: erase its eyes, nose and mouth completely so it is a plain, empty, egg-shaped blank mask with no features, only a few carved hatching lines along its lit edge. The giant face at the top left: erase its lips and mouth completely, leaving smooth blank mask below the nose. Everything else stays identical.

## Scene edit 4: the final Witness

Change only the standing figure with the knife; everything else stays identical. Remove the brown apron, sleeves and bag. The figure now wears a huge heavy floor-length cloak made of hundreds of small pale wooden blocks tied together with cord, over a plain sea-green robe. The top of the shaved head is open and hollow like an empty carved wooden bowl, clean and dark inside, with one thin glowing amber thread drifting up from it. Plain white eyes without pupils. The hands are ink-black, still carving a small wooden block. No blood.

## The Witness

Excellent. Now create a new vertical 3:4 full-body portrait of the Witness from this scene, in the same rough hand-carved woodcut style, seen from a slightly low angle on a plain solid black background. Inks: black, sea-green, bone white and a little amber. The Witness is a human, not a god: a person who sold every memory they ever had, so they have no reason to lie, and now they record every bargain. Idea: an emptied person wearing everyone else's promises. Head: shaved, ageless, neither clearly male nor female, serene and unreadable, with plain white eyes without pupils; the top and back of the head are open and hollow like an empty carved wooden bowl, clean and dark inside, with one last thin amber thread drifting out of it. No blood. Body: tall, thin and perfectly still, almost buried under an enormous floor-length mantle made of hundreds of small carved wooden printing blocks tied together with cord, heavy like armour, spreading and trailing across the floor. Many blocks have simple abstract carved marks, and some have been scraped completely blank. Hands: long, ink-black up to the elbows; one holds a tiny carving knife, the other holds out one fresh block toward the viewer, as if asking them to agree. Pale wood shavings fall like snow around the feet. No halo, no gem, no mask, no apron, no hood, no readable letters, no real writing system, no text, no logos, no borders.

## The goods

Excellent, keep exactly this rough woodcut quality. Create a new wide 16:9 sheet showing six separate objects sold in this secret market, arranged in two rows of three with wide empty space between them, each one large, centred and easy to recognise, on a plain solid black background. Inks: black, bone white, sea-green and amber; amber only for glowing magic. Top row, left to right: 1) A memory: a glowing amber thread wound around a spool made of bone, the loose end floating up and forming the faint outline of two people holding hands. 2) A name: a small carved wooden printing block seen from the front, half of its carved pattern intact and the other half scraped smooth and blank, with fresh shavings beside it. 3) A year of life: one thin ring cut from a tree trunk, a complete circle with bark on the outside and an empty centre, a single small green leaf still growing from it. Bottom row, left to right: 4) An ability: a pale mask lying on its back, seen from the inside, the hollow of the face lined with glowing amber veins. 5) A secret: a folded blank page sewn tightly shut with thick thread, one stitch broken and a thin line of amber light escaping. 6) A relic: an unknown object completely hidden under heavy black cloth, wrapped in chains and pulling against them as if it is alive, with amber light leaking from below. No hands, no table, no labels, no numbers, no text, no letters, no frames, no card borders, no logos.

## Goods edit: thread and secret

Two changes only. First, in the glowing thread at the top left, replace the modern couple with a loose, hand-drawn single-line outline of a parent in a long cloak bending down to hold a small child's hand. Second, replace the book in the bottom middle with one single sheet of thick paper folded into a small flat packet like a sealed letter, stitched shut all around its edges with coarse black thread; one stitch has snapped and a thin line of amber light escapes from the gap. It must not look like a book. Everything else stays identical.

## Notes

- **Works:** islands of light in black, identical masks, and goods you can name without labels.
- **Happy accident:** one last thread drifts upward. Keep it.
- **Lesson:** asking for "carved faces" gave Ilien a face and Vessa a mouth. Always restate that Ilien has no features and Vessa has no mouth.
- **Lesson:** if an edited image looks old, reload the page before redoing anything. The edit is usually still there.
- **To fix:** the goods on the scene's front table are simpler than the final goods sheet.
- **To fix:** a few marks on the Witness's blocks look a little like runes.

# Art test 12: the three relic cards

Same Gemini chat. A card frame based on the Witness's carved blocks, and one relic for each pathway.

## Card frame and Famine Spoon

Excellent, keep this rough hand-carved woodcut quality. Now design a playing card for a board game, shown flat, straight from the front, filling a vertical 3:4 image edge to edge on solid black. The whole card is one carved wooden printing block, like the blocks on the Witness's cloak: pale bone-coloured wood with visible grain, knife marks, chipped edges and slightly uneven corners. Layout from top to bottom: 1) a narrow, smooth, empty strip across the top for a title; 2) a large square window, deeply carved and filled with solid black, holding the picture, taking up a little more than half of the card; 3) a smooth, empty panel below it for rules text; 4) along the bottom edge, a row of four small round drilled holes, with only the first one filled by a small glowing amber gem and the other three empty and dark. Around the picture window runs a narrow carved border of interlocking triangles like teeth, rubbed with vermilion ink. Picture inside the window: a relic of hunger, a single strange old spoon standing upright and floating in blackness. It is not kitchenware: its long handle is made of thin twisted bone, and its bowl is a perfectly round bottomless black hole ringed with small pale teeth, pulling in dust, crumbs of light and thin streams of amber glow from all around. Inks: black, bone white, vermilion and amber. No text, no letters, no numbers, no symbols, no logos, no hands.

## Spoon edit 1: flat print, more room for rules

Keep the card's design, border, spoon handle, inks and four holes. Three changes. 1) Layout: make the black picture window shorter so it takes up just under half of the card, and make the empty rules panel below it twice as tall. 2) Wood: redraw all the wood as a flat black and bone-white woodcut print, with bold black carved grain lines and gouge marks, no photographic wood texture, no soft shading. 3) Spoon: make its bowl a perfect circle filled with pure flat black nothingness, with only one ring of small pale teeth around the rim, no gums, no red, no throat. No text.

## Spoon edit 2: a spoon, not a mirror

Change only the picture inside the black window; the card frame, border, panels and holes stay identical. The object must clearly be a spoon, not a mirror: tilted diagonally across the window, larger, with a long thin twisted bone handle and a deep egg-shaped spoon bowl seen at an angle so its thick curved rim and rounded underside are visible. The hollow of the bowl is pure flat black with one ring of small pale teeth along the rim. Many flowing streams of glowing amber light, crumbs and dust are being sucked into the bowl from all sides. Same carved woodcut style.

## Plague Doctor's Glove

Excellent. Now make the second card in this set, using exactly the same card frame as the edited spoon card: a bone-white and black flat woodcut print of a chipped wooden block on solid black, a narrow empty title strip on top, a wide black picture window just under half of the card, a tall empty rules panel below it, and four round holes along the bottom. Same size, same positions, same proportions, no photographic wood. Differences: the narrow carved border around the picture window is now made of long parallel flowing wavy lines, inked in deep sea-green instead of red triangles. The first two holes from the left each hold a small glowing amber gem, and the last two holes are empty and black. Picture inside the window: a relic of mercy, one single long empty glove standing upright by itself in blackness as if an invisible gentle hand were wearing it. It is made of cracked pale porcelain plates sewn onto old sea-green leather, with long flowing wavy lines running down the arm. Its fingers are carefully closed around a glowing amber wound of light, like someone holding a small injured bird, and the light drips slowly between the fingers. Tender and unsettling. No person, no arm, no wound in the glove itself, no cross, no bird mask, no text, no letters, no numbers, no logos.

## Glove edit: old and handmade

Change only the picture inside the black window; the card frame, border, panels and holes stay identical. Make the glove much larger, filling most of the window, and clearly old, handmade and empty: long, thin, elegant fingers, worn wrinkled leather with visible hand stitching, and small irregular shards of cracked white porcelain sewn on like a broken teacup mended with thread. It must not look robotic or armoured. The wide open cuff at the bottom shows there is no arm inside, only darkness. The fingers curl gently around the glowing amber light as if protecting an injured bird, and thick light drips slowly between them. Rough carved woodcut lines, hard black shadows, no smooth shading.

## Marrow's Blank Page

Excellent. Now make the third card in this set, using exactly the same card frame as the last two: a bone-white and black flat woodcut print of a chipped wooden block on solid black, a narrow empty title strip on top, a wide black picture window just under half of the card, a tall empty rules panel below it, and four round holes along the bottom. Same size, same positions, same proportions. Differences: the narrow carved border around the picture window is now made of rows of broken, incomplete circles, inked in deep muted violet. All four holes each hold a small glowing amber gem. Picture inside the window: a relic of memory, the most powerful of the three. One single large torn sheet of old bone-white paper hangs upright in blackness, filling most of the window. The paper is completely blank, but it is not empty: something behind it is pressing through from the other side, like a face and two open hands pushing softly against thin cloth, seen only as raised folds and hard carved shadows in the paper. The face has no details, only the shape of a brow, nose and open mouth. The torn edges glow with thin amber light, and many tiny scraps of paper drift from the edges back towards the sheet, as if it is slowly remembering itself. Violet shadows. Rough carved woodcut lines, hard black shadows, no smooth shading. Haunting and sad, not gory. No text, no letters, no numbers, no symbols, no logos.

## Page edit 1: harder carving

Change only the picture inside the black window; the card frame, border, panels and holes stay identical. Keep the same torn page with the face and hands pressing through. Redraw it as a hard, rough woodcut print: bold black gouge lines and large solid black shadows with flat violet, no smooth shading, no soft gradients, no grey tones. Let about half of the page fall into solid black shadow, so the face and hands are only partly caught by the light. The face and hands must look covered by the paper, with folds of paper stretched tightly over them and between the fingers.

## Page edit 2: bring back the glow

One small change only: make the torn edges of the page burn with a thin line of glowing amber light, and let a few thin amber threads connect the page to the drifting scraps. Everything else stays identical.

## Notes

- **Works:** repeating the full frame description each time kept all three frames matching.
- **Works:** asking for "a flat black and bone-white woodcut print" removes photo-like wood.
- **Lesson:** a round spoon bowl seen from the front looks like a hand mirror. Show it at an angle.
- **Lesson:** never ask Gemini for lettering. Leave panels empty and add text afterwards.
- **To choose:** the lettering. Rockwell and Bookman are only placeholders from this computer.

# Art test 13: the board

Same Gemini chat. One picture of the whole board, with no detailed rules yet.

## The whole board

Excellent. Now create a new wide 16:9 image: the complete game board for this board game, seen straight from above, perfectly flat like a map, not in perspective. Same rough hand-carved black and bone-white woodcut print style as the cards, flat inks, no photographic wood, no smooth shading. Inks: black, bone white, sea-green and amber, with small touches of vermilion and violet. The board is one huge circular slice of a tree trunk, carved like a printing block, filling the full height of the image, with rough bark around the edge, on solid black. It is made of clear concentric rings, bright in the centre and darker with every ring outwards. CENTRE: a small blazing amber artificial sun, a round furnace of gems, with a dense crowded city of tall narrow rooftops packed in a tight circle around it, casting long hard black shadows outwards. MIDDLE RING: a night market, a narrow circular street of patterned awnings and tiny lanterns, with three large carved shrines spaced evenly around it: one with red triangles and a toothed black mouth, one with sea-green flowing wavy lines and an open gentle hand, one with violet broken circles and a blank oval mask. OUTER RINGS: three wide stepped terraces of drowned ruins going down like a giant stone bowl, with thick curved walls, broken stairs, circular black doorways and fallen giant statues, each terrace darker than the last, sea-green and black, with a few tiny glowing gems hidden in them. EDGE: a ring of black sea with carved swirling waves, creeping over the outermost terrace in places. PLAYING SPACES: about forty clear round drilled holes, all the same size, like the gem holes on the cards, joined by simple carved pale lines, forming easy to follow branching paths from the city, through the market, down the terraces to the sea. The spaces must be large, simple and easy to see. No people, no pieces, no cards, no dice, no text, no letters, no numbers, no compass, no logos.

## Edit 1: full circle, darker edges, bigger sea

Keep the same board design, rings, city, market, shrines, spaces and carved style. Two changes. 1) Zoom out so the whole round board is visible as a complete circle, including all of its bark edge at the top and bottom, with a small black margin around it. 2) Light and sea: the light comes only from the sun in the centre. The city and market stay bright, the first terrace is dim sea-green, the second terrace is mostly solid black with a few carved sea-green lines, and the outermost terrace is almost completely black. Make the ring of black sea at the edge twice as wide, with bold bone-white carved waves breaking inwards over parts of the outer terrace. The pale round spaces and paths stay clearly visible everywhere. No text.

## Edit 2: winding paths, blank mask, new city

Keep the same round board, rings, light, sea, market, bark edge, colours and carved style. Three changes. 1) Paths: make the routes across the outer dark terraces irregular and interesting instead of a perfect spider web. Remove about half of the curved connecting lines and several straight ones, bend some paths, and leave gaps, so there are a few long winding routes, a few dead ends that finish beside a glowing amber gem, and only a few ways back to the market. All spaces stay the same size and clearly visible. 2) Violet shrine: replace the face with a completely blank smooth oval, no eyes, no nose, no mouth. 3) City: replace the medieval houses with tightly packed tall round towers and flat stepped roofs, like a crowded beehive of drums and chimneys pressed against the sun. No text.

## Notes

- **Works:** rings that get darker outwards explain danger without any rules.
- **Lesson:** Gemini can't draw a logical route map. Some spaces connect to nothing. Use its art as the background and let the game draw the spaces and paths.
- **Lesson:** ask for the "complete circle with a black margin", or the top and bottom get cut off.
- **Mock-up:** pieces, cards and the returning sea in `board-in-play.jpg` were added afterwards, not drawn by Gemini.

---

# Art test 14: the enemies

Same Gemini chat. One enemy for each terrace.

## The three enemies

Excellent. Now create a new wide 16:9 image showing three separate full-body enemies for this game, side by side with wide empty gaps between them, each standing alone on plain solid black, each one clearly inside its own third of the image. Same rough hand-carved woodcut print style, hard black shadows, more than half of each figure dissolving into black, no smooth shading. Inks: black, bone white and sea-green, with only a tiny touch of amber. Idea: these are the drowned dead whom nobody remembers any more. They are not zombies: they are people being forgotten, and they get larger, stranger and less human from left to right. LEFT, small: one drowned person, thin and stooped, seen from the front, in wet old patterned clothes, whose face has been worn almost smooth by water like an old coin, with only a trace of a mouth trying to say its own name. One hand reaches out, asking. Water runs from the sleeves. MIDDLE, larger: a slow procession of five drowned people who have forgotten where one ends and the next begins, melted into one long body sharing a single heavy cloak crusted with barnacles, many pale hands holding each other, their worn faces overlapping. RIGHT, huge, filling the full height: a towering figure of a forgotten ruler, a colossal empty ceremonial robe made of carved stone, broken statues and barnacles, standing up with nobody inside; where the head should be there is only a tall broken circular crown floating above black emptiness, and one tiny amber gem glowing deep inside the empty chest. Haunting, sad and threatening. No blood, no gore, no skulls, no skeletons, no weapons, no plain white oval masks, no text, no letters, no numbers, no logos, no borders.

## Edit 1: less zombie, no medieval crown

Two changes only; the middle figure, the robe, the gem, positions, sizes and carved style stay identical. 1) Left figure: not a zombie. Make it a sad, dignified drowned person standing almost upright in a heavy soaked coat with a bold carved geometric pattern, long wet hair floating upwards as if still under water. The face is worn smooth like an old coin, with only shallow traces of closed eyes and a slightly open mouth. One hand is held out, palm up, asking for something. No rags, no bald head, no torn skin. 2) Right figure: replace the medieval crown with a tall floating broken ring of carved stone, like a cracked circular doorway or halo with pieces missing and barnacles on it, hovering above the empty collar. No text.

## Notes

- **Works:** describing what each person has lost gives stranger designs than describing a monster.
- **Lesson:** "stooped", "thin" and "worn face" together make a zombie. Ask for sad and dignified.
- **Lesson:** "crown" always comes out medieval. Describe the shape instead.

---

# Art test 15: the map scenes

Same Gemini chat. These six wide scenes are the whole world of the game: title, city, market and three terraces. They were captured at full size and joined, so the masters in `art/source/full/` are sharper than Gemini's own preview.

## Map 0: the night market

Superb. Create map 0, THE NIGHT MARKET, above the terraces: exactly the same style, viewpoint and scale as the other maps, wide 16:9, but this one is alive with warm light and colour. A crowded night market built on a curved stone ledge, tall round towers of the crowded city behind it at the top edge with a blazing amber artificial sun glowing between them. Many small patterned awnings, hanging paper lanterns, crates and winding lanes, tiny simple crowds of cloaked shoppers only as small black silhouettes. Three huge shrines stand clearly apart from each other, much taller than the stalls: LEFT, a red-orange vermilion shrine covered in carved triangles whose doorway is a gigantic open toothed mouth, black inside; CENTRE, a sea-green shrine covered in flowing wavy lines whose front is a gigantic open gentle stone hand; RIGHT, a dusty violet shrine covered in broken circles whose front is a gigantic completely blank smooth oval with no face. At the bottom centre edge, a wide stone gate with stairs leading down into total darkness. Inks: black, bone white, vermilion, sea-green, dusty violet, amber light. Hard black shadows, at least one third solid black. No text, no letters, no numbers, no logos, no border, no frame.

## Map 1: the First Terrace

Excellent. Now a new series: wide 16:9 game map scenes, one for each depth of the drowned ruins. Same rough hand-carved black and bone-white woodcut print style as the round game board, hard black shadows, at least half solid black, no smooth shading. Create map 1, THE FIRST TERRACE: a steep bird's-eye three-quarter view, like looking down at a carved wooden diorama of one curved stone terrace of a drowned town just after the sea has pulled away. Five clearly separate landmarks spread evenly across the picture with dark empty ground between them, joined by one winding pale path: far left, a leaning bell tower; left of centre, a dry fountain square with fallen statues; centre, a row of small arched houses with open black doorways; right of centre, a collapsed bridge over a dark canal; far right, a round well with a chain. Wide stairs go up at the top edge towards a warm amber glow far above. Wide stairs go down into darkness at the bottom edge. Puddles, seaweed and stranded boats. Inks: black, bone white and sea-green, with warm amber light only from the top and a few tiny glowing amber gems. No people, no creatures, no text, no letters, no numbers, no logos, no border, no frame.

## Map 2: the Second Terrace

Perfect. Create map 2, THE SECOND TERRACE, deeper down: exactly the same style, viewpoint, scale and level of detail as map 1, wide 16:9, but darker and grander, about two thirds solid black. A drowned royal district inside a huge cavern: five clearly separate landmarks spread evenly across the picture with dark empty ground between them, joined by one winding pale path: far left, a giant fallen statue's open stone hand lying palm up; left of centre, a library with collapsed shelves open to the sky; centre, a round throne hall with broken pillars and an empty throne; right of centre, a stranded warship lying on its side; far right, a garden of petrified black trees. Stairs go up at the top edge towards a small, far away, dim amber glow. Wide stairs go down into total darkness at the bottom edge. Barnacles, kelp, still black water. Inks: black, bone white and cold sea-green, only a few tiny glowing amber gems. No people, no creatures, no text, no letters, no numbers, no logos, no border, no frame.

## Map 3: the Third Terrace

Perfect. Create map 3, THE THIRD TERRACE, the deepest and strangest place: exactly the same style, viewpoint and scale as maps 1 and 2, wide 16:9, but about three quarters solid black. The last ledge of the drowned kingdom at the edge of the black sea. Five clearly separate landmarks spread evenly with darkness between them, joined by one winding pale path: far left, a giant half-buried stone face lying on its side with closed eyes; left of centre, a shrine made of whale ribs; centre, a deep crack in the ground with a rich vein of glowing amber gems inside, the brightest thing in the picture; right of centre, a closed colossal stone door standing alone with nothing behind it; far right, rows of stone chairs facing the sea. One narrow stair goes up at the top edge towards a tiny distant amber point of light like a star. NO stairs going down: the whole bottom edge is black sea water with bold carved bone-white waves pressing in. Inks: black, bone white, very dark sea-green, amber only in the gems and the tiny star. No people, no creatures, no text, no letters, no numbers, no logos, no border, no frame.

## Title image

Breathtaking. Now the opening image for the title screen of the game, wide 16:9, same carved woodcut style and inks, epic and cinematic, not a map. Seen from low down inside a colossal black drowned bowl of stepped stone terraces. On the RIGHT half, far above, the tiny crowded round city of towers sits on its rock with the blazing amber artificial sun in its centre, the only light in the world, throwing long hard carved rays down over the wet terraces. In the lower right foreground, three small cloaked figures stand together on a ledge with their backs to us, looking up at the city, each holding one tiny glowing amber gem. Behind and around them, a gigantic wall of black sea with bold carved bone-white wave lines is held back like a cliff, curling over the top. The whole LEFT half of the picture is almost entirely empty solid black with only a few faint carved wave lines, left clear for a menu. No text, no letters, no title, no numbers, no logos, no border, no frame.

## The city

Spectacular. One last scene in exactly the same carved woodcut style and inks, wide 16:9: inside the round city, standing on a high balcony at the centre. On the RIGHT half, the great artificial sun hangs in a huge ring-shaped iron and stone cradle above a deep furnace bowl, blazing amber with long carved rays; a stone stair climbs to the lip of the bowl where people drop glowing gems in to feed the fire. Crowded rooftops and round towers ring it, their windows lit amber on the side facing the sun and solid black on the side facing away. The LEFT half is almost entirely solid black: only the dark silhouettes of unlit rooftops along the bottom and a few faint carved lines, left clear for a menu. No large figures, no faces, no text, no letters, no numbers, no border, no frame.

## Notes

- **Works:** five named landmarks per map, "spread evenly with dark empty ground between them". Each landmark becomes a place the player can search.
- **Works:** asking for the next map as "exactly the same style, viewpoint and scale as map 1, but darker".
- **Works:** asking for an almost empty black half. The menu sits there without a box behind it.
- **Lesson:** put the light where the way home is. Players look for it without being told.
- The spots you can press are set in `src/content/text.ts` as fractions of the picture. If a scene is redrawn, check them again.

---

# Art test 16: the new Market and Ring 1

*26 December 2026. Approved by the creator and in the game. Originals: [Market, wide](../../art/source/full/map-market.png), [Market, phone](../../art/source/full/map-market-tall.png), [Ring 1](../../art/source/full/map-ring-1.png). `tools/art-prep/levels.py` turns them into the game's maps.*

## The Market, wide

Create an image: redraw the night market map from scratch as one much bigger place, wide 16:9, in exactly the same rough hand-carved black and bone-white woodcut style, line weight and detail as our earlier maps. High bird's-eye three-quarter view of ONE complete round walled city in the OPEN AIR under a black night sky, seen from far enough away that the whole round wall fits inside the picture with generous dark empty space on every side. NOT underground: no cave, no cliffs, no rock ceiling. In the very middle, a small cluster of round towers with one blazing amber artificial sun above it, the brightest thing in the picture. Around them runs one very wide ring-shaped market street with small tents, lantern strings and tiny cloaked figures. NINE huge shrines stand on that ring street, evenly spaced all the way around like the hours on a clock, each much taller than the houses, clearly separate, each a different shape and colour: vermilion with carved triangles and a giant toothed open mouth; sea-green with a giant open gentle stone hand; dusty violet with a giant blank smooth oval; cerulean blue, a tall glass lighthouse lens with straight carved rays; dark moss-olive, one enormous shut bolted door; dusty rose-coral, a ship's prow with a torn sail; oxblood burgundy, giant hanging scales; weathered grey, a broken clock face with no numbers, unlit; deep indigo, a stepped tower with a cracked stone crown, unlit. At the bottom centre, one big open stone gate in the round wall with a road leading out. Outside the wall on every side lie the dim flooded rooftops of a drowned town, sea-green and black, fading to solid black at all four edges. No text, no letters, no numbers, no logos, no border, no frame.

## The Market, for phones

Asked for the same place "recomposed as a TALL VERTICAL 9:16 picture for a phone held upright", naming where each shrine stands, with extra black at the top and bottom.

## Ring 1

First prompt: the drowned town just outside the round city wall, "a very wide curved band ... like a rainbow around the wall", the city gate and sun at the top centre, a bigger broken sea wall with a shut iron gate at the bottom, and about twenty five named landmarks between them. Then two edits: darker and wetter, with the light falling away from the city gate; and back to the wide band that runs off both sides.

## Notes

- **Works:** "seen from far enough away that the whole round wall fits inside the picture with generous dark empty space on every side". This is what stops a map looking zoomed in.
- **Works:** a second, tall painting of the same place for phones, asked for right after the wide one.
- **Lesson:** an edit can borrow shapes from an earlier picture. The first dark Ring 1 closed into a round city like the Market. Naming the picture to go back to fixed it.
- **Lesson:** if Gemini keeps thinking for more than two minutes, reload the page. If the request is gone, send it again.

---

# Art test 17: the title screen and the opening, with the sea of darkness

*26 December 2026. **Approved by the creator, and in the game.** See them together: [title screen](previews/title-screen.jpg), [opening](previews/opening-pictures.jpg). The numbers match the lines in [the opening story](../world/opening-story.md). Lines 5 and 9 use the city and Market paintings the game already has.*

## Title screen, wide

[Original](../../art/source/full/title-dark.png)

Create an image: a new opening poster scene, wide 16:9, in exactly the same rough hand-carved black, bone-white and sea-green woodcut style as our round walled city maps. The idea: a SEA MADE OF DARKNESS, not water. On the RIGHT two thirds, far away and seen from a little above, one small round walled city stands alone, with a blazing amber artificial sun above its towers. Its light spreads in a clear circle over the nearest curved streets and ring walls around the city. Where the light ends, a colossal wall of living solid black darkness rears up around it on all sides like a tidal wave about to fall, hundreds of times taller than the houses, its curling edge carved with only a few thin bone-white gouge lines; the crest breaks into long black fingers and scraps of torn night. Rooftops, towers and ring walls sink into the foot of it and simply stop existing, half erased. NO water, no foam, no spray, no waves of water, no ocean anywhere. In the lower right foreground, on a broken piece of ring wall, three small cloaked travellers seen from behind, each holding one tiny glowing amber gem, looking at the darkness between them and home. The LEFT third is almost pure flat black, empty, kept clear for a title. At least two thirds of the picture is solid black. Amber only for the sun, its light and the three gems. Epic, frightening, beautiful. No text, no letters, no numbers, no logos, no border, no frame.

Then this change:

Superb composition. Keep the layout, the city, the sun, the light and the three travellers exactly where they are. Change three things. 1) The wave must not look like water at all: remove every drop, all foam, the water horizon line, the ripples and the reflection under the gate. Make it a towering wall of night: solid flat black with ragged torn edges like burnt paper and long reaching black hands and fingers along its crest, only faintly outlined with a few dry bone-white gouge scratches. In its foot, half-erased rooftops, towers and lamp posts are dissolving into black scratches. 2) Around the city add three more huge curved ring walls with ruined streets and rooftops between them, one outside the other like the rings of a tree, going outward from the city: the nearest ring is softly lit amber by the sun, the next is dim sea-green, the farthest are only broken bone-white lines vanishing into the black. Dry stone ground everywhere, no water. 3) The darkness also closes in from the right side, so the city is surrounded. The left third stays pure flat black and empty. Same rough hand-carved woodcut style, wide 16:9. No text, no letters, no numbers, no border, no frame.

## Title screen, for phones

[Original](../../art/source/full/title-dark-tall.png)

Perfect, keep that one. Now make the same scene recomposed as a TALL VERTICAL 9:16 picture for a phone held upright. Same style, same darkness with long reaching hands, same sun, same rings, same three travellers. Layout from top to bottom: the top quarter is pure flat black and empty, kept clear for a title; below it the crest of the darkness with its clawed fingers curls over the blazing amber sun; in the middle the round walled city with its ring walls, seen whole; below, the three cloaked travellers with their tiny amber gems on the broken wall, seen from behind; the bottom fifth fades to solid black. The darkness closes in from both sides. No water anywhere. No text, no letters, no numbers, no border, no frame.

## 1. The bread queue

[Original](../../art/source/full/opening-01-bread.png)

Create an image, wide 16:9, a new scene in exactly the same rough hand-carved woodcut style, inks and plain stone houses. THE BREAD QUEUE: an ordinary morning in a small town square, at the moment the sun goes out. Eight townspeople in plain cloaks, headscarves and caps stand in a line outside a baker's window with round loaves on the sill; a warm amber oven glow comes from inside the window. Every one of them has stopped and is looking up at the sky, faces calm and puzzled, seen from the side; a child points upwards; one loaf has fallen and lies on the cobbles. High in the sky hangs the sun, now a plain dead black disc with only a thin, fading bone-white ring around it, and the last pale daylight is draining away: the right side of the sky and square is already sinking into solid black. Still, quiet, uncanny. Black, bone white, sea-green, a little muted red on the roofs, amber only for the oven glow in the window. No timber-framed houses. No text, no letters, no numbers, no signs, no border, no frame.

## 2. The walls go up

[Original](../../art/source/full/opening-02-walls.png)

Create an image, wide 16:9, in exactly the same rough hand-carved woodcut style and inks as the walled city with the reaching darkness. THE BUILDING OF THE WALLS: a stone town seen from high above at night. Colossal carved stone hands, each bigger than a street, reach down out of the black sky and set huge blocks into a giant curved ring wall around the town. Two ring walls are already finished, one outside the other; the outermost is half built. Only the hands and forearms are visible, no faces, no bodies; each sleeve has a different simple carved pattern: one with triangles, one with long flowing lines, one with broken circles, one with straight rays. Beyond the unfinished wall a tide of solid black darkness with long thin reaching fingers creeps over dry fields towards the gap. It is darkness, not water. Tiny people with small amber lanterns stand on the wall looking up. At least half the picture solid black. Black, bone white and sea-green, amber only for the tiny lanterns. No text, no letters, no numbers, no border, no frame.

## 3. The walls break

[Original](../../art/source/full/opening-03-war.png)

Create an image, wide 16:9, in exactly the same rough hand-carved woodcut style and inks as the building of the walls. THE WALLS BREAK: the same ring-walled stone town from high above at night. In the black sky two of the colossal carved stone arms are locked together, one with the triangle sleeve and one with the straight-ray sleeve, and a third has cracked the outer ring wall wide open so that huge blocks tumble down. Hands and forearms only, no faces, no bodies. Through the great gap a towering tide of solid black darkness with long thin reaching fingers pours in over the streets between the walls, covering rooftops. It is darkness, not water. On the inner walls tiny people with small amber lanterns hurry towards the town in the middle, and many lanterns are already dark. More than half the picture solid black. Black, bone white and sea-green, amber only for the last tiny lanterns. No text, no letters, no numbers, no border, no frame.

## 4. The edge of the light

[Original](../../art/source/full/opening-04-edge.png)

Create an image, wide 16:9, in exactly the same rough hand-carved woodcut style and inks as the last two pictures. THE EDGE OF THE LIGHT: eye level, a narrow cobbled street between old stone houses at night. In the left half a woman in a plain cloak and headscarf stands seen from behind, holding up a small amber lantern; its light makes one clean circle on the cobbles. In the right half, exactly where the circle of light ends, a figure is stepping out of solid black darkness: it wears the same cloak and the same headscarf and has the same simple carved face as a neighbour, calm and almost smiling, but the back half of it is unfinished, still trailing away into long black threads and thin reaching fingers of darkness, and its eyes are plain empty bone-white. It holds out one open hand. Sad and quiet, eerie, not gory, no blood, no teeth. Two thirds of the picture solid black. Black, bone white and sea-green, amber only for the lantern and its light. No text, no letters, no numbers, no signs, no border, no frame.

## 6 and 7. The rings from above

[Original](../../art/source/full/opening-06-rings.png)

Create an image, wide 16:9, in exactly the same rough hand-carved woodcut style and inks as the last pictures. TEN RINGS FROM THE SKY: a very high view looking almost straight down on a whole round land made of concentric stone walls, like the rings of a cut tree. In the exact centre of the picture is a tiny walled city with a blazing amber artificial sun hanging above it. Around it lie TEN separate ring walls, one outside the other, evenly spaced, with narrow bands of tiny rooftops, streets, bridges and ruins between them, and every band has a slightly different texture. The sun's light spreads out in a clear round pool that covers the first FOUR rings: they are warm, detailed and readable. Exactly at the fourth wall the light stops with a hard ragged edge. Beyond it the other six rings are only faint broken bone-white and sea-green scratches, sinking into solid black darkness, and the outermost can hardly be seen. Long thin black fingers of darkness reach inwards over the fourth wall. It is darkness, not water. The whole land fits inside the picture with black all around it. Black, bone white, sea-green, amber only for the sun and its light. No text, no letters, no numbers, no border, no frame.

Then this change:

Beautiful. Keep the same picture, the same city, sun, rings, light and style, and change only two things. 1) Remove all the black tree-like shapes inside the lit area. Instead the darkness itself presses in from outside: the edge of the light at the fourth wall is ragged, and long thin black fingers come from the dark outer rings and just curl over the top of that wall, pointing inwards. 2) Step back a little so the whole round land fits inside the picture, with solid black above and below the outermost ring as well as left and right. The six outer rings get fainter and more broken the farther out they are. Wide 16:9. No text, no letters, no numbers, no border, no frame.

## 8. The gate opens

[Original](../../art/source/full/opening-08-gate.png)

Create an image, wide 16:9, a new scene in exactly the same rough hand-carved woodcut style, inks and plain stone houses. THE GATE OPENS: seen from just inside a huge arched city gate, looking out. The dark stone arch and two heavy open wooden doors frame the picture. In the middle three small cloaked travellers, seen from behind, walk out along a worn stone road, each holding up one tiny glowing amber gem. Warm amber light from behind us falls through the gate, and the travellers' long shadows fall forward, away from us, along the road. Outside is a silent abandoned street of plain old stone houses, some with broken roofs, doors hanging open, windows empty. Above the street the darkness is pulling back like a tide: a towering solid black mass fills the sky, its long thin fingers dragging away over the rooftops into the distance. It is darkness, not water. Lonely, brave, quiet. Two thirds of the picture solid black. Amber only for the gems and the light through the gate. No timber-framed houses. No text, no letters, no numbers, no signs, no border, no frame.

## 10. The lit doorway

[Original](../../art/source/full/opening-10-home.png)

Create an image, wide 16:9, a new scene in exactly the same rough hand-carved woodcut style, inks and stone houses as the attached picture. THE LIT DOORWAY: a narrow cobbled street of plain old stone houses at night, all dark and shuttered. On the right, one small wooden door stands open and warm amber light pours out of it across the cobbles; in the doorway a child and an old person stand waiting, seen only as dark simple shapes against the light. On the left, a single cloaked traveller with a small bag hurries home towards the door, seen from behind, one hand reaching out to the light. At the far end of the street the darkness is rising behind the houses: a towering wall of solid black with long thin fingers already curling over the rooftops. It is darkness, not water. Tender, urgent, hopeful. Two thirds of the picture solid black. Black, bone white, sea-green, a little muted red on the roofs, amber only for the light of the doorway. No text, no letters, no numbers, no signs, no border, no frame.

## Notes

- **Works:** "It is darkness, not water", with long thin reaching fingers. Without it, the first title painting came out as an ordinary sea wave.
- **Works:** a fresh chat with one finished picture attached as the style. The long chat failed again and again; the fresh one painted three scenes in a row.
- **Works:** each god's sleeve has that god's own pattern, so the hands can be told apart without a face.
- **Works:** the walls go up and break from the same viewpoint, so the film can cut straight between them.
- **Checked:** the light in the rings picture covers rings 1 to 4 and stops at the fourth wall. The rings share one centre, so the game can shrink the light for line 7.
- **Lesson:** say "no timber-framed houses", or the streets turn into ordinary fantasy.
- **Lesson:** the first Market and Ring 1 paintings showed water around the houses, because they were made before the sea became darkness. The game now uses dry versions, `map-market-dark`, `map-market-tall-dark` and `map-ring-1-dark`. Rings 2 and 3 still show water.

---

# Art test 18: Ring 1's boss and the gate key

*26 December 2026. Both worked on the first try, in one chat with [the enemies](../../art/source/full/enemies.png) attached as the style.*

## The Last in Line

[Original](../../art/source/full/boss-1.png)

Create an image, tall 3:4 portrait, one new figure in exactly the same rough hand-carved woodcut style, inks and solid black background as the attached picture. THE BREAD QUEUE: a line of townspeople who have been waiting at a gate for years, seen from the front and slightly from the left, so the queue curves away behind the first person into the dark. At the front, tall and close, stands one gaunt old person in a long patched winter coat and headscarf, holding a big EMPTY wicker bread basket out in front of them with both hands, head tilted, eyes plain empty bone white, patient and terribly polite. Close behind them, one behind the other, stand seven or eight more people, each a little smaller, thinner and fainter than the one in front: a woman with a basket, two children holding hands, an old man with a cap, a stooped neighbour. Each has one hand resting on the shoulder of the person in front. Their legs and coat hems melt into long thin black fingers of darkness on the ground, and the last ones are only a few broken bone-white scratches. Sad, quiet, eerie, not gory, no blood, no teeth. The whole group fits inside the picture with solid black all around it. Black, bone white and sea-green only, no amber. No background, no buildings, no text, no letters, no numbers, no border, no frame.

**Four lengths of the queue.** The same painting is cut along each person's outline, so the queue gets shorter as you land hits: `boss-1-0.png` (everyone), then `-1`, `-2`, and `-3` (only the first person).

## The gate key

[Original](../../art/source/full/key-1.png)

Beautiful, keep that style exactly. Create a new image, square 1:1. THE GATE KEY: one very large old iron and bone key lying diagonally across an open weathered hand that reaches up from the bottom of the picture, seen close. The round bow of the key is carved like a tiny walled city seen from above, a small sun in the middle with ring walls around it, and one thin line of warm amber light glows inside the little sun, the only amber in the picture, falling softly on the palm. A scrap of baker's string is tied through the bow. The same rough hand-carved woodcut lines, bone white, sea-green and solid black. The hand and key fill most of the picture, with solid black all around. Quiet, precious, a little sad. No blood, no text, no letters, no numbers, no border, no frame.

---

# Art test 19: Ring 1's three enemies

*26 December 2026. All three worked on the first try, in the same chat as the boss, with [the enemies](../../art/source/full/enemies.png) attached as the style. Each picture holds several figures on black, and `tools/prepare-art.py` cuts them apart.*

## The Hollow Guest

[Original](../../art/source/full/guests.png). Three figures: an empty dinner suit at a small table, an empty evening dress with a bowl, and an empty fur-collared travelling coat on a crate. Nobody is inside the clothes, thin smoke rises from the collar, and the amber gems on the plate are the only warm colour.

## The Turned Away

[Original](../../art/source/full/turned-away.png)

Perfect, keep that style exactly. Create a new image, wide 16:9, with THREE SEPARATE figures side by side, well apart, with plain solid black between them, all the same height and each one whole from head to toe. All three are the same kind of creature: THE TURNED AWAY. It is somebody who was sent away from a bread queue, and has stood facing a wall in shame ever since. We only ever see them FROM BEHIND: the back of the head, the back of the coat. The face is never visible, not even a cheek. Each one stands pressed close against its own narrow broken piece of wall, just a little wider than the figure, forehead leaning on it, with the edges of the wall crumbling away into black. LEFT: a very tall, unnaturally long thin figure in a long worn coat, hair hanging limp, one long arm hanging down and holding an empty cloth bread bag that nearly touches the ground, against a piece of old brick wall. MIDDLE: a stooped figure under a big heavy shawl and headscarf, both palms pressed flat against a piece of wooden boarded wall at head height, an empty bread bag hanging from one elbow. RIGHT: a tall thin figure in a school caretaker's coat and flat cap, arms wrapped round itself so that long bony fingers show on its own back, an empty bread bag lying at its feet, against a piece of stone wall. Coat hems and feet melt into long thin black fingers of darkness on the ground, and there is a faint sea-green glow where each forehead touches the wall. Sad, ashamed, silent and eerie, not gory, no blood, no teeth, no faces. Only black, bone white and sea-green, no amber. No room, no background, no text, no letters, no numbers, no border, no frame.

## Two more of the Unnamed

[Original](../../art/source/full/unnamed-more.png)

Wonderful, keep that style exactly. Create a new image, wide 16:9, with TWO SEPARATE figures side by side, far apart, with plain solid black between them, both the same height and each one whole from head to toe. Both are more of the same kind of creature as the figure on the LEFT of the picture I attached at the very start: the tall pale one with long drifting hair and a patterned cloak, holding out a hand. It is somebody whose name was sold, asking you to say who they were. Their skin is bone white and their features are worn soft and smooth like an old coin, eyes closed, patient and sad, and their hair and clothes drift as if they were under still water. LEFT: an old, thin, bearded man, long white hair and beard floating upward, in a long sea-green hooded robe with the same bone-coloured triangle border, standing three-quarters turned to the right, one hand held out open and low, the other pressed to his own chest as if trying to remember. RIGHT: a young woman with short cropped floating hair, in a long sea-green cape with the same triangle border over a plain dress, facing us, both hands held out together, cupped and empty, head tilted to one side. Hems melt into long thin black fingers of darkness on the ground. Sad, gentle and eerie, not gory, no blood, no teeth, not zombies, no crowns. Only black, bone white and sea-green, no amber. No water, no room, no background, no text, no letters, no numbers, no border, no frame.

## Notes

- **Works:** several figures in one wide picture, "well apart, with plain solid black between them". They match each other, and take one request instead of three.
- **Works:** giving each figure its own scrap of wall. It explains the pose without painting a room.

---

# Art test 20: five more gods and three more heroes

*26 December 2026. The gods were made in one chat with Vessa, Ansel and Ilien attached as the style, and the heroes in a second chat with the first three heroes attached. Each is 864 by 1152.*

| Picture | What it shows | What had to change |
|---|---|---|
| [Bram, the Shut Door](../../art/source/full/bram.png) | A guardian curled round the people like a wall, sliding a bolt across the last way out. Broken keys for a halo. | The first head looked like a knight's helmet and the cloak like tartan. His face is now an old house door with a slot for his eyes. |
| [Tamsin, the Loose Rope](../../art/source/full/tamsin.png) | A carved ship's figurehead leaning over the drop, cutting her anchor loose while people walk her ropes. | The first dress was a kimono. She is now cracked bone-white wood, wrapped in sailcloth and rope. |
| [Oswin, the Wax Seal](../../art/source/full/oswin.png) | A judge made of paper promises, with a wax seal for a face, sewing a torn promise together. | The first pose, arms stretched out under a chain, looked like a crucifixion. |
| [Nora, the Held Breath](../../art/source/full/nora.png) | Stone in level layers, frozen while turning to reach for somebody who has gone. | The first one lay down and looked like a Greek statue. |
| [Simeon, the First Crown](../../art/source/full/simeon.png) | A man who built himself into an unfinished tower, too tall for anybody to help. | Nothing. |
| [The Prism](../../art/source/full/prism.png) | A gem in the forehead, a cracked glass visor, a halo of mirrors with open eyes. | Nothing. |
| [The Warden](../../art/source/full/warden.png) | A night-watch keeper with a house door for a shield and the gem in its lock. | Nothing. |
| [The Gambit](../../art/source/full/gambit.png) | One foot on a rope over nothing, six dice in the air above the gem in his palm. | Nothing. |

The six newer heroes were painted again a day later, to match the first three. See [Art test 21](#art-test-21-heroes-that-match-relic-cards-grown-heroes-and-the-guild-hall).

## Notes

- **Works:** say what the head must *be*, not only what it must not look like.
- **Lesson:** "arms stretched out" with anything hanging from the hands reads as a crucifixion. Give the hands a small job in front of the chest.
- **Lesson:** never put chains or a sewn mouth on a dark-skinned person. The first Surety had both, and it was thrown away.

---

# Art test 21: heroes that match, relic cards, grown heroes and the guild hall

*27 December 2026. Made with the right Gemini account. Portraits are 864 by 1152.*

## The six newer heroes, painted again

Prism, Warden, Gambit, Surety, Lull and Heir had drifted away from the first three: natural skin colours, brown leather, and no light of their own. These words brought them back. The first three heroes were attached at full size.

Create an image, tall 3:4 portrait. The three attached portraits are finished heroes from one set. Create a FOURTH hero for the same set, as if the same artist carved it on the same day. Match them exactly in these ways. INK: the whole picture is printed in only four flat inks: solid black, deep sea-green, pale bone and glowing amber. Skin is NOT a natural skin colour: it is carved in sea-green and pale bone with black hatching, exactly like the skin of the three attached heroes. No brown anywhere, no leather colour, no wood colour, no brass, no grey metal: every object is also sea-green, bone or black. CARVING: rough hand-carved woodcut with chunky gouge marks and heavy black shadows swallowing a large part of the figure, no smooth shading, no gradients, no clean digital line art. AURA: near-godlike presence, seen from a low angle, tall heroic proportions, perfectly calm, with sweeping torn cloth in motion, glowing amber cracks and markings running over the bare skin of the neck, hands and arms, and one fierce burst of amber light that is the brightest point and lights the figure's edges. THE HERO: a tall, slender young seer with sharp elegant features and closely cropped hair, chin slightly raised. A band of cracked bone-white glass covers both eyes, and one amber eye burns through it. A brilliant amber gem floats in front of the forehead and bursts into long hard rays. One hand is lifted beside the face, two fingers parting a beam of light; the other hand hangs low, holding a large round lens, and the beam falling through the lens shows glowing bones in the darkness below. Clothing: a floor-length asymmetrical robe made of long pointed shards of cloth like broken glass, with a tall fan-shaped collar on one side, covered in a bold pattern of straight rays spreading from one point, the hem splintering into flying shards. BEHIND: a gigantic broken ring of floating mirror shards, each with one carved eye looking down at the hero, and in the dark inside the ring a vast faint shadow of the same figure. Plain solid black background. No coat with buttons, no belt with tools, no boots, no trousers, no text, no border.

The other five followed in the same chat, starting with "Superb, exactly right" and repeating every rule.

## Six relic cards

Two finished cards were attached. Only the band's colour, the number of gems and the object changed each time.

The two attached pictures are finished relic cards from one set. Create an image, tall 3:4 portrait: a new card for the same set. Copy the card itself exactly: the same chipped bone-white carved block frame, the same empty title box, the same picture window, the same empty text box, the same four gem sockets at the bottom, the same size and position, on plain black. Two things change. FIRST, the patterned band around the picture window is steel blue with a bone-white pattern of small open eyes, and exactly ONE of the four sockets at the bottom holds an amber gem, the other three are empty and black, as on the spoon card. SECOND, the object in the window: a big round hand lens with a rim and handle carved from pale bone, tilted, floating on black. A cold steel-blue and amber beam of light falls through the glass, and only inside that beam we can see what is hidden: the bones of a reaching hand, and a small secret door standing open. Carved woodcut lines, heavy black shadows, flat inks only: black, pale bone, steel blue, glowing amber. No brown, no brass, no grey metal, no text, no letters, no numbers.

## The nine heroes after the gate

The same person, closer, larger and fiercer, with one thing changed for good.

| Hero | What changed for good |
|---|---|
| [Ravener](../../art/source/full/ravener-grown.png) | The mask has split into two rows of carved teeth. |
| [Bearer](../../art/source/full/bearer-grown.png) | One mask has become three, and the hair turns into threads of light. |
| [Lacuna](../../art/source/full/lacuna-grown.png) | The robe flies away in pages, and the mask has no eye hole left. |
| [Prism](../../art/source/full/prism-grown.png) | The glass has shattered. These eyes can never close again. |
| [Warden](../../art/source/full/warden-grown.png) | A keyhole in the mask, doors for armour, and the great door open a hand. |
| [Gambit](../../art/source/full/gambit-grown.png) | Standing on one short piece of burning rope, with two dozen dice in the air. |
| [Lull](../../art/source/full/lull-grown.png) | The robe has turned to stone, and everything nearby hangs still. |
| [Heir](../../art/source/full/heir-grown.png) | The mask is a whole lit tower now, and the city's wall has grown over them as armour. |
| [Surety](../../art/source/full/surety-grown.png) | The mask covers the whole upper face, the cloak is as wide as wings, and the top two hands finally meet. |

This is the wording that worked best, for the Warden. For the others, only the part after "What has changed for good" is different.

This is a finished portrait of a hero from a set I am drawing. Create an image, tall 3:4 portrait: the same hero later in their story, grown stronger, and a little less human for it. Same person with the long pale braid, same clothes, same ring of doors behind them, the same four flat inks and woodcut carving, the same low camera angle, but the figure stands closer and larger, the amber cracks have spread and the light is much fiercer. What has changed for good: the half mask over the mouth has a small keyhole in it now, with amber light shining out. The amber cracks on the arms, neck and face run in a crossed pattern like planks and bands. A shoulder guard and arm guards made of small carved doors with hinges and bolts cover both shoulders and forearms. The great door they lean on has opened a hand's width by itself, and blazing amber light pours out of the gap, with the gem burning in its lock. Every door in the ring behind is shut tight, with a line of amber light around its edge. Only four flat inks: black, deep sea-green, pale bone and glowing amber. Skin carved in sea-green and bone, never a natural skin colour. Belts and doors are drawn in the same sea-green and black. Plain solid black background, full figure. No brown, no text, no border.

## The guild hall

[Wide](../../art/source/full/hall.png) and [tall](../../art/source/full/hall-tall.png). The game stands each hero in their own alcove on wide screens, and lights the lantern above whoever goes out tonight.

This painting sets the style: a hand-carved woodcut with heavy black shadows, pale stone, dark sea-green shade and small warm amber lights. Create a new image in exactly the same style, wide 16:9: the inside of a guild hall at night, a long low room in an old stone house, warm and worn. On the far left, a big stone hearth with a small amber fire, the main light in the room. Along the back wall, nine tall narrow stone alcoves in a row, each meant for one hero to stand in, all of them empty and dark, each with a small unlit lantern above it. Heavy ceiling beams. On the right, coats, cloaks and lanterns hanging on pegs, and a wooden door with a bar across it. In front, a long table seen from its end, with empty chairs that are all different, and one mug left on it. Nobody is in the room. The lower half and the middle are very dark and simple, almost black, so that words can be placed over them. The feeling: a home that waits for people who may not come back. No text, no border, no people.

The tall one followed in the same chat: the same room, with the room in the top half and only dark floor below.

## Ring 1's people and shortcuts

[One sheet, six scenes](../../art/source/full/finds.png). `tools/prepare-art.py` cuts them apart. The opening painting of a lit house was attached as the style. The first try put water at the dock and the canal steps, and there is no water in this world. This follow-up fixed it without changing anything else.

Superb, exactly right. Edit this image and keep all six scenes exactly as they are, with only two changes, because there is no water anywhere in this town. Top right: take away all the water and the boats. The stone dock simply ends at an edge, and behind it there is only plain solid black, empty night. Bottom left: take away the water in front of the gate, and draw dry old paving stones with a little grass there instead. Everything else stays the same.

## The Market's temples, stalls and crowd

The sheets are `art/source/full/stage/market-*.png`. Each is one picture with a few things side by side, so the style stays the same. Every follow-up in the same chat began like this, then named what to draw from left to right:

Superb, exactly right. Create the next sheet, wide 16:9, in exactly the same woodcut style, inks, line thickness, viewing angle and light from the upper right, on the same flat solid magenta #FF00FF background. No crosses, no people, no text, no letters, no border.

For temples, asking for "a grand ancient temple with wide steps, columns and a great roof" fixed the first try, where the shrines looked like boxes.

## The gods in pieces

The sheets are `art/source/full/stage/god-*.png`, and each god's own portrait was attached. A fresh chat for each one. All of them came out right on the first picture, though Gemini was sometimes busy and had to be asked again. Every prompt has the same beginning and end, and only the list of pieces changes. Vessa's, in full:

This picture is my own finished drawing of a goddess called Vessa, the Open Mouth, for a paper theatre. I am making it into a very large jointed paper puppet, seen straight from the FRONT, so I need it taken apart into separate pieces to be joined with pins. Create an image, wide 16:9: one sheet with all the pieces of this same figure, painted new, with the same face, the same clothes and the same patterns as in my drawing. The same rough hand-carved woodcut: chunky gouge lines, heavy black shadows, flat inks only: black, pale bone and deep red, with a little amber. No natural skin colour, no brown skin. The pieces lie well apart, none touching another and none touching the edge. The body is by far the largest piece and fills almost the whole height of the sheet. Where a piece would be hidden under another one, it is painted complete with a plain rounded end and one small round pin hole in it, so nothing is missing when it swings. THE PIECES: 1. BODY, standing at the left of the sheet: her red robe with the carved patterns, shoulders to hem, without head, arms or sleeves, with a short neck stump at the top, and in the middle of her belly the huge round open mouth full of long pale teeth, solid black inside; the robe hangs down in long folds and ends in one straight wide hem. 2. her HEAD: the calm pale mask face with closed eyes and a small closed mouth, with her long black hair falling down on both sides, and a neck. 3. HALO: the thin red ring with small spikes and a bite taken out of its upper right. 4 and 5. two wide empty red SLEEVES with patterned cuffs, black inside, one for each side. 6, 7, 8 and 9. four very long thin pale bone ARMS, each one a whole arm from shoulder to fingertips, slightly bent at the elbow, with long thin fingers hanging open: two for the left side and two for the right side. 10. the long red TONGUE of cloth, a winding strip like a road, narrow at the top and wide at the bottom. The whole background is one flat, even, solid bright magenta colour, pure #FF00FF, with nothing else in it, so I can cut the pieces out. No magenta or pink on the pieces. Exactly four arms and one head. No ground, no shadow under the pieces, no rays of light, no sparks, no tiny people, no text, no numbers, no letters, no labels, no border.

**Ansel.** THE PIECES: 1. BODY, standing at the left of the sheet: his heavy sea-green robe from the bent shoulders to a wide spreading hem with torn edges, with the pale hanging strips of bandage down the front, without head or arms, with a short neck stump. 2. his HEAD bowed gently to one side: long white hair, the long white beard, the tired kind face with the closed eye and the cracked black hole at the other temple. 3. HALO: a large thin ring set all round with small burnt-down candles, most of them out, with a clear empty middle showing only the background colour. 4 and 5. two upper ARMS in wide sea-green sleeves, one for each side. 6. a bare cracked pale forearm with an open hand turned up, offering. 7. a bare cracked pale forearm with the hand holding a small burning match between two fingers, with a small amber flame. 8. a third whole arm, sleeve and hand together, folded across, cradling a small wrapped sleeping doll with a plain mask face. 9. his old doctor's BAG on its strap.

**Ilien.** THE PIECES: 1. BODY, at the left of the sheet: the violet robe with broken carved circles, seated, with the high open collar at the top that is solid black and empty inside, open down the front to show dark shelves of books and a small crooked staircase, ending in a wide hem over the knees and feet; without head, sleeves or throne. 2. HEAD: one smooth, plain, pale egg-shaped mask with no face at all and a few fine cracks, floating, no neck. 3. THRONE: the tall dark carved wooden chair, back and arms, complete, seen from the front and empty. 4 and 5. two wide violet SLEEVES, one for each side, each with a bundle of long thin glowing amber threads hanging out of it where the hand should be. 6 to 11. six small separate things that float round the head: three small blank egg-shaped masks and three torn sheets of paper.

**Maren.** THE PIECES: 1. BODY, standing at the left of the sheet: the long straight blue robe with carved rays, narrow shoulders and a high collar, open at the chest to show a dark hollow with one bright glowing glass lamp bulb inside, falling straight to a wide hem; without head, arms or sleeves, with a short black neck stump. 2 and 3. the HEAD in two separate halves: a tall smooth pale mask split down the middle from top to chin, the left half and the right half, each with one narrow slit of an eye. 4. the thin black INNER HEAD that is seen between the two halves, with one single open eye in it. 5. HALO: a ring of small round lenses and little mirrors on thin rods, with a clear empty middle showing only the background colour. 6 and 7. two long straight blue SLEEVES, one for each side, with a slim pale hand hanging out of each. 8. a small pale key-chain with two round discs.

**Bram.** THE PIECES: 1. BODY, at the left of the sheet: his huge broad crouching trunk without cloak, head or arms: a chest and belly made all of small shut wooden doors with iron hinges and bolts, two heavy carved stone knees at the bottom, and a short neck stump. 2. his HEAD: a thick rounded wooden door for a face, with iron bands, a bolt, a small slot with two worried eyes behind it, and long grey hair at the sides. 3. his great green CLOAK alone, seen from the front, with the woven bone-white pattern, spread wide like a tent and open in the middle, dark inside. 4 and 5. two huge upper ARMS of cracked pale stone and wood. 6. a huge forearm with an open heavy hand, palm down. 7. a second huge forearm with the hand held out as if guarding something small. 8. HALO: a big iron ring hung with many old keys, with a clear empty middle showing only the background colour. 9. one tiny arched wooden DOOR with a small burning lantern beside it.

**Tamsin.** THE PIECES: 1. BODY, at the left of the sheet: her torn red dress with the carved arrow pattern, bare pale shoulders, thick ropes wound round the waist, leaning forward and flying out behind into torn cloth and loose rope ends at the bottom, without head, arms, wings or legs, with a short neck stump. 2. her HEAD: dark hair blowing back, a red blindfold over the eyes with its ends flying, and a small knowing smile. 3 and 4. two torn red SAIL WINGS on bent wooden ribs, one large and one smaller. 5. HALO: an old wooden ship's WHEEL with a broken piece missing from its rim. 6. a whole pale arm, stretched out, with the open hand turned up and one bone die floating just above it, joined to the palm. 7. a whole pale arm holding a plain straight knife, pointing down. 8. an iron ANCHOR hanging from a frayed rope end. 9 and 10. two long loose hanging ROPES with frayed ends.

**Oswin.** THE PIECES: 1. BODY, at the left of the sheet: seated in a wide dark wine-red robe edged with heavy iron chains, open over the knees and stuffed with a heap of folded contracts and paper scrolls with small wax seals, without head or arms, with a short neck stump. 2. his HEAD: long white hair, and where the face should be, one big round red wax seal pressed with a sad old face, dripping a little at the chin. 3. HALO: a big ring made of round chain links, with a clear empty middle showing only the background colour. 4. the long iron BEAM of a pair of scales, straight and level, with a hook at each end. 5 and 6. two round metal scale PANS, each hanging from three chains that meet in one ring at the top, holding a few stubs of burning candle. 7. a whole arm in a wide wine-red sleeve, with the pale hand holding a pen. 8. a whole arm in a wide wine-red sleeve, with the pale hand holding a torn contract.

**Nora and Simeon,** one sheet with only the things they left, and both portraits attached:

Both pictures are my own finished drawings for a paper theatre: a goddess called Nora on the left, a god called Simeon on the right. Both of them are gone now, and only their things are left. Create an image, wide 16:9: one sheet with ONLY these things from the two drawings, as separate cut-out pieces, and no person at all. The same rough hand-carved woodcut: chunky gouge lines, heavy black shadows, flat inks only: black, pale bone, stone grey and deep indigo blue, with a little amber. The pieces lie well apart, none touching another and none touching the edge. FROM THE LEFT DRAWING: 1. the great round broken stone CLOCK face with deep cracks, large. 2. her small round pocket WATCH hanging on a long thin chain, with a faint amber dial. 3. her long grey striped COAT, empty, turned to stone, standing by itself as if somebody had just stepped out of it, with nobody inside, the collar open and dark. FROM THE RIGHT DRAWING: 4. the great broken stone ARCH, a ring of pale blocks with a gap at the top, large, with a clear empty middle showing only the background colour. 5. his pale stone CROWN shaped like a small castle, empty. 6. his long indigo CLOAK with the carved arch pattern, empty, hanging from its own stiff shoulders with nobody inside. 7, 8, 9 and 10. four loose stone blocks, each a different shape. The whole background is one flat, even, solid bright magenta colour, pure #FF00FF, with nothing else in it, so I can cut the pieces out. No magenta or pink on the pieces. No faces, no hands, no people, no ground, no shadow under the pieces, no text, no numbers, no letters, no labels, no border.

## Notes

- **Works:** a fresh chat for each hero, with that hero's own portrait attached. Long chats start to stall.
- **Works:** when a long prompt fails, asking again in the same chat with a short one. The Surety failed about ten times. Then this worked at once: "Please try again: create an image of this carved figure in the same woodcut style, tall 3:4, closer and larger, with brighter amber light, a wider paper cloak spread like wings, and the bone mask over the whole upper face."
- **Works:** waiting ten seconds after attaching a picture before sending. Sending at once makes Gemini hang.
- **Works:** naming the four inks and saying "never a natural skin colour".
- **Lesson:** say what a person has become, never that they are "breaking apart".
- **Lesson:** check belts and straps. They turn brown even when the prompt forbids it.

## The enemies in pieces

The sheets are `art/source/full/stage/foe-unnamed.png`, `foe-turned.png`, `foe-guests.png` and `foe-queue.png`, painted on 29 December with the finished pictures of each kind attached, side by side. A fresh chat for each sheet. Every prompt has the same beginning and end; the Unnamed, in full:

This picture shows three finished drawings of mine for a paper theatre: sad, lost townspeople called the Unnamed. I am making all three into jointed paper puppets, so I need each one taken apart into separate pieces to be joined with pins. Create an image, wide 16:9: one sheet with all the pieces of these same three figures, painted new, with the same faces, the same clothes and the same patterns as in my drawings, and the same view, turned a little to the RIGHT. The same rough hand-carved woodcut: chunky gouge lines, heavy black shadows, flat inks only: black, deep sea-green and pale bone. No natural skin colour, no brown skin. The pieces lie well apart in three groups side by side, none touching another and none touching the edge. Where a piece would be hidden under another one, it is painted complete with a plain rounded end and one small round pin hole in it, so nothing is missing when it swings. LEFT GROUP, the woman whose hair floats upwards: 1. BODY: her long torn sea-green robe with the short shoulder cape and hood, from the shoulders to the torn hem, without head, arms or hands. 2. HEAD: her pale worn face with closed eyes, the long hair floating up, and a neck. 3. a whole ARM in its wide sleeve, stretched out to the right, with the open hand turned up, asking. 4. a second whole ARM in its sleeve, hanging down loosely. MIDDLE GROUP, the old man with the long beard: 5. BODY: his long torn sea-green robe with the shoulder cape, down to the hem with thin loose threads, without head, arms or hands. 6. HEAD: the bearded face with the white hair, and a neck. 7. a whole ARM in its wide sleeve, stretched out to the right with the open hand turned up. 8. a second whole ARM in its sleeve, bent, with the hand laid flat on the chest. RIGHT GROUP, the young woman with short pale hair: 9. BODY: her long pale dress with the open sea-green cloak, down to the hem with thin loose threads, without head, arms or hands. 10. HEAD: her face looking down, the short pale hair, and a neck. 11 and 12. two bare pale ARMS, each bent at the elbow with the open hand turned up. The whole background is one flat, even, solid bright magenta colour, pure #FF00FF, with nothing else in it, so I can cut the pieces out. No magenta or pink on the pieces. Exactly three bodies, three heads and six arms. No ground, no shadow under the pieces, no text, no numbers, no letters, no labels, no border.

**The Turned Away.** The same three people from BEHIND, WITHOUT any walls, bricks or planks behind them and without any glow. LEFT GROUP, the long-haired man in the long torn coat: body with the feet that end in roots, head from behind with long thin wet hair, an arm holding an empty cloth bag, an empty arm. MIDDLE GROUP, the woman with the headscarf: body with fringed shawl and long torn skirt, the knotted headscarf from behind, two raised arms with the palms pressed flat forwards. RIGHT GROUP, the man with the flat cap: body in his long belted overcoat and boots, the cap from behind, two whole arms hanging down in coat sleeves. No faces.

**Hollow Guests 2 and 3.** Polite empty clothes that sit and wait for a dinner; nobody is inside them. A little glowing amber for the crystals. LEFT GROUP, the empty old evening dress on its simple wooden stool: body without arms, a near arm and a far arm with pale gloves and the palms up, a round dark bowl heaped with amber crystals. RIGHT GROUP, the empty travelling coat on its wooden crate: body with the wide fur collar and the pale napkin, an arm with a fork held straight up, an arm with the glove flat and the palm up, a white plate with one amber crystal.

**The Last in Line.** Every person in the queue as a separate cut-out figure, whole from head to foot, so they can stand behind each other, all turned a little to the LEFT. TOP ROW: the first woman without arms or basket; the second woman with a small basket; the young man with the scarf, both hands held out; the old man with the knitted cap. BOTTOM ROW: the first woman's two arms with her big round empty basket, all in one piece; the small boy; the small girl; a hooded woman bent forwards; a thin tall man seen only as a dark figure with a few pale carved lines; a bent old woman, the same.

## The new opening, first two pictures

*29 December 2026. Waiting for the creator's look.* Originals: `art/source/full/film-1a-land.png` and `film-2a-street.png`, both from one chat, 1344 by 756. The other pictures are made from these two, see [the shots](../design/opening-shots.md).

**1a, the land.** The title picture `title-dark.png` was attached for its style:

Create an image, wide 16:9, using the attached picture only for its style: the same rough hand-carved woodcut print, coarse uneven black outlines, visible gouge marks, flat inks with paper grain. A NEW SCENE, a cinematic film still: THE WORLD BEFORE THE DARK. A breathtaking aerial view, low over the land like a bird gliding, at golden morning. A huge round open land of golden fields, winding lanes, small villages with red roofs, little woods and stone bridges stretches away in front of us. In the middle distance stands ONE proud old stone city on a gentle hill, with a tall tower at its centre and one simple low town wall around it. There are NO other walls and NO rings anywhere in the land. The real sun, large and warm, hangs in the sky to the upper left and pours long soft rays over everything; tall trees and rooftops throw long shadows towards us. Very far away, all along the whole horizon, stands a thin, perfectly still, solid black line of darkness, like a wall of ink at the edge of the world, small but unsettling. Close to us at the bottom, large and dark for depth: the crown of a tree and a few birds in flight. Strong depth from near to far, one clear subject, bright and peaceful, the only bright picture in a dark story. Inks: black, bone white, soft sea-green, warm gold, a little muted red on the roofs. No water, no sea. No text, no letters, no numbers, no signs, no border, no frame.

**2a, the street,** next in the same chat:

Breathtaking, exactly right. Now a second film still from the same story, wide 16:9, in exactly the same woodcut style, inks and golden morning light. INSIDE THAT CITY'S LAND, A BUSY STREET ON AN ORDINARY MORNING. Eye level, standing in the middle of a cobbled street that runs straight away from us, between two rows of plain old stone houses with red tiled roofs, to an open end far away where the golden fields begin. The real sun hangs large and warm in the open sky above the far end of the street, a little left of the middle, and its low light runs along the cobbles towards us, so people and carts throw long shadows at us. Nobody has noticed anything yet: everyday life, warm and a little noisy. On the left, a woman at a market stall hands apples to a customer. On the right, a man sweeps his doorstep and two neighbours talk over a basket. In the middle, a little nearer to us, a small girl and a small boy run after a leather ball that rolls over the cobbles. Further back a baker carries a tray of round loaves, somebody hangs washing between two windows, and a cart stands by a well. Plain simple medieval clothes, hoods, caps, aprons, headscarves; simple carved faces. One face, the small girl's, is clear and close enough to remember. Strong depth from near to far, like a still from a great animated film. No walls and no towers at the end of the street, only open sky and fields. No timber-framed houses. No text, no letters, no numbers, no signs, no border, no frame.

It came out like a children's book, so this change:

Wonderful scene. Keep exactly the same street, houses, people, ball, places and camera, and change only the look, so it belongs beside the first picture and does not look like a children's book. 1) FACES: simple, quiet, hand-carved woodcut faces like in an old print, with natural small eyes and closed mouths or small calm smiles; no cartoon eyes, no wide grins, nobody cute. The children are real children of about eight. 2) LIGHT: the sun is behind everybody, so the sides turned to us are in deep carved shadow with bold solid blacks, and only the edges of heads, shoulders, roofs and the wet-looking tops of the cobbles catch bright gold. Long black shadows stretch towards us. The house fronts nearest to us, left and right, are almost black, like a dark frame around the bright street. 3) INKS: the same as the first picture: black, bone white, sea-green in the shadows and the clothes, warm gold only where the sun touches, muted red roofs; no brown, no beige. Coarser, rougher gouge marks. Cinematic, beautiful, a little solemn. Wide 16:9. No text, no letters, no signs, no border, no frame.

Then a last small one: closed mouths and quiet faces for the two children, and no motion lines around the ball.

- **Lesson:** ask for the light to come from behind people. It gives bold blacks, and it stops the faces from looking like a cartoon.
- **Lesson:** ask for no motion lines on anything that will move in the video.

### The first two clips

*29 December 2026.* Gemini, Create video, wide, a fresh chat for each, with the finished picture attached. Ten seconds, 1280 by 720. The files are in `art/source/film/`.

**1a, the land:**

Animate this exact picture as one calm, unbroken cinematic shot, wide 16:9. It is a hand-carved woodcut print come to life: keep every line, colour, gouge mark and paper grain exactly as drawn, flat inks, never realistic, never 3D. The first frame is the picture itself. CAMERA: one very slow, smooth glide forward over the land towards the city, as if carried by a bird; the big dark tree close to us slides gently down and out of the frame, so we feel the depth. WHAT MOVES: the few birds fly slowly across, the clouds drift a little, soft sunlight and cloud shadows pass over the golden fields. WHAT NEVER MOVES OR CHANGES: the city, its walls and tower, the villages, the roads, the sun, and above all the thin black line of darkness along the horizon, which stays perfectly still. No new buildings, no people, nothing appears or disappears. No cuts, no text, no letters. Sound: only soft wind and a few far birds, no music, no voice.

**2a, the street,** second try:

Animate this exact picture as a living painting: one unbroken cinematic shot, wide 16:9. It is a hand-carved woodcut print; keep every line, colour and gouge mark as drawn, flat inks, never realistic, never 3D. The first frame is the picture itself. THE CAMERA DOES NOT MOVE AT ALL. FIRST FIVE SECONDS: very small, slow movements only. The boy and the girl run gently on the spot where they are, always facing the same way as in the picture, never turning round; the boy stays a boy in a cap, the girl stays a girl with a headscarf and a white apron. The ball rolls slowly away to the right. The man moves his broom a little. The baker with the bread stands still; he is the only baker. The washing and the clothes stir in the wind. Everybody stays in their own place; nobody walks, turns, enters or leaves. AT FIVE SECONDS THE SUN GOES OUT: the bright disc turns black exactly where it hangs, the same disc, same place, same size, never a second disc, leaving only a thin pale ring around its edge. In half a second all gold light leaves the sky and the street, and everything becomes cold, dark blue-green and black. Then everybody stops and slowly lifts their face to the sky, standing where they are. Hold very still to the end. Exactly the same number of people from the first frame to the last. No cuts, no text. Sound: a gentle morning street, then complete silence when the light goes. No music, no speech.

### The next thirteen pictures of the opening

*29 December 2026.* Gemini, Create image, wide. Pictures that share a place are painted in one chat, one after the other, so the place stays the same. After about twenty pictures Gemini stops for a few hours.

**The land.** One chat, with 1a attached.

*3a, first try: it looked like a sea:*

> Create an image, wide 16:9. The attached picture is a finished film still of mine. Make the SAME PLACE from exactly the same camera, a little later in the story: THE DARK COMES IN. Same hill city with its tall tower and simple wall, same bridge, roads, villages, trees, and the big dark tree close to us, all in the same positions, in the same rough hand-carved woodcut style with coarse black outlines, gouge marks and flat inks. But the sun has gone out: high in the sky at the same spot hangs only a plain black disc with a thin pale ring. No gold on the land any more; everything is cold black, dark sea-green and a little bone white. The thin black line on the horizon has become a gigantic slow tide of solid black darkness, rolling in over the land from the horizon and from both sides like thick ink, with a rough torn front edge. It has already swallowed the far hills, the woods and the farthest village completely. In the villages that are still free, tiny windows glow warm amber, and the city on its hill is full of tiny amber windows: the only warm colour in the picture. The dark is darkness, not water: no waves, no foam, no hands, no faces. Strong depth, quiet, huge and frightening, a still from a great animated film. No people. No text, no letters, no numbers, no signs, no border, no frame.

*3a, second try: too bright for the windows to show:*

> The place and camera are perfect, keep them exactly, and change two things. 1) The dark now looks like a flat sea with moonlight on it. It must not be water. Make it a TOWERING, ROLLING WALL OF BLACK DARKNESS, as high as the city's tower, like a thick black sandstorm or a landslide of ink: a solid pure black mass with a ragged, torn, curling front edge carved with a few thin sea-green lines. It crawls over the hills towards us from the horizon and from both sides, stands right behind the city like a cliff, and has already swallowed the far village on the right and the far fields. No flat surface, no reflections, no ripples, no shoreline. The land it touches simply disappears into black. 2) LIGHTS: in the city and in the nearer villages many tiny windows glow bright warm amber, clearly visible, the only warm colour in the picture. Remove the birds. Wide 16:9, no text, no border.

*3a, right:*

> Excellent darkness, keep it and everything else exactly. Change only the light: it is as dark as deep night now. Sky, clouds, fields, roads and trees become much darker, mostly solid black with only sparse thin sea-green carving. Against that, the lights stand out: at least forty tiny windows in the city and two or three windows in every nearer farmhouse and village house shine strong warm amber, with a small amber glow on the ground beside them, like tiny lanterns in a black night. Wide 16:9, no text, no border.

*4b, first try: the outer wall looked broken:*

> Superb. Now the next film still, wide 16:9, same woodcut style, same night. THE RINGS RISE. We have flown much higher and look steeply down on the same city: it sits small and glowing with amber windows exactly in the middle of the picture, with its tall tower. Around it, one outside the other like the rings of a cut tree, enormous circular stone walls are rising straight up out of the earth. The four inner ring walls are finished, tall and complete all the way round, with towers and small lanterns; between them lie fields, lanes and little red-roofed villages. The next ring farther out is just breaking out of the ground: the earth cracks open along a perfect circle, soil and rocks slide off the rising stones, dust hangs in the air. Even farther out, more circles are only glowing cracks in the ground. Each wall clearly has its own kind of stonework: one with pointed teeth, one with round arches, one smooth and pale, one with heavy square blocks. No hands, no giants, no people, no builders: the walls simply grow. Outside the outermost circle the rolling black darkness is stopped and piles up against the stones all round, solid black at the edges of the picture. Black, bone white, sea-green, a little muted red, amber only for lights. It is darkness, not water. Monumental and beautiful, a still from a great animated film. No sun, no disc, no text, no letters, no border, no frame.

*4b, right:*

> Wonderful. Keep the camera, the city, the three inner rings, the villages and the dark exactly. Change only the OUTERMOST wall: now its right side looks broken and falling down, but it must look NEW and GROWING UP out of the ground. Make this whole outer wall one perfect unbroken circle, with clean, whole, freshly cut stones and no gaps, no rubble, no broken ends. It is only half as high as the other walls because it is still rising: all along its foot the earth is pushed up and split open in one clean circular crack with warm amber light inside, and soil slides off its top edge with a little low dust at its foot. Outside it, one more perfect thin circle of amber light glows in the ground, where the next wall will come; remove the other jagged cracks. Wide 16:9, no text, no border.

*3b, right the first time:*

> Perfect, the rings are exactly right. Next film still, wide 16:9, same woodcut style, going back to the night when the dark came in: THE LAST CANDLE. Very close to one small farmhouse window, seen from outside, straight on. The window stands right of the middle: four small old panes in a thick rough wooden frame, set in a wall of big plain stones. Behind the glass on the sill stands one short candle in a simple holder, burning with a small steady flame; its warm amber light fills the panes and touches the edge of the frame and the nearest stones. Nobody is in the window. From the left a mass of solid black darkness is sliding over the wall towards the window like thick ink, with a ragged torn edge; it has already covered the whole left third of the picture completely, and the first thin black threads just reach the corner of the glass. Black, bone white, sea-green, and amber only from the candle. Very quiet and tense. It is darkness, not water and not smoke, no hands, no faces. No people, no text, no letters, no signs, no border, no frame.

*6b, first try: green hills outside the last wall:*

> Superb. Next film still, wide 16:9, same woodcut style: THE FARTHEST WALL BREAKS. Night, years later. We stand high up on the wall of the city in the middle of the rings, behind the dark stone battlements, which run along the bottom of the picture in black. Beyond them we look far out over the ringed land from the rings picture: one huge curved stone wall behind the other, each farther and smaller, and between them the villages, now full of people: thousands and thousands of tiny warm amber lamps, like a sea of stars on the ground, in long curved bands. Very far away, on the horizon a little right of the middle, the outermost wall has just been broken: one wide ragged gap, stones still falling, a pale bone white flash of light in the sky above it. Through that gap solid black darkness pours in and spreads sideways between the two farthest walls, and there all the lamps have already gone out: the farthest band is partly pure black, the nearer bands still glow. On our battlements stand three small still figures seen from behind, with cloaks, looking out. Black sky, sea-green and bone white carving, amber only for lamps. It is darkness, not water. Enormous depth, silent horror, a still from a great animated film. No giants, no monsters, no sun, no text, no letters, no signs, no border, no frame.

*6b, right:*

> Breathtaking. Keep everything inside the walls, the lamps, the three figures, the battlements, the broken gap and the white flash exactly. Change only what lies OUTSIDE the farthest wall: remove the green land and the hills. Outside that wall there is only a towering mass of solid black darkness, much higher than the wall, pressing against it along its whole length up to the black sky, its rolling front edge drawn with only a few thin sea-green curling lines, like in the picture where the dark came over the hills. Through the broken gap this same black mass pours in and spreads between the two farthest walls to the left and to the right. Wide 16:9, no text, no border.

**The street.** One chat, with 2a attached.

*2b, first try: a grown woman:*

> Create an image, wide 16:9. The attached picture is a finished film still of mine. Make the CLOSE SHOT that comes right after it, in the same rough hand-carved woodcut style with coarse black outlines, gouge marks and flat inks: THE GIRL LOOKS UP. The same small girl from the street, with the same pale headscarf, dark dress and white apron, seen close from the chest up, a little left of the middle, seen slightly from below and from the side. Her face is lifted to the sky, still and puzzled, mouth just closed, not crying, not screaming; a simple quiet carved face with natural small eyes, like in an old print, not a cartoon. The sun has just gone out: the light on her is cold, pale bone white and dark sea-green, with deep carved black shadows; no gold anywhere. In the dark sky at the upper right hangs a plain black disc with a thin pale ring around it. Behind her, out of the way and simpler, stand the boy in his cap and two grown-ups of the same street, all of them with their faces lifted the same way, and the dark edges of the same stone houses with red roofs. Large areas of solid black. Silent and uncanny, a still from a great animated film. No text, no letters, no numbers, no signs, no border, no frame.

*2b, right:*

> Powerful picture. Keep the composition, the light, the black disc and the style, and change two things. 1) She must be the SMALL GIRL of eight from the first picture, not a grown woman: a small round child's face, soft cheeks, small nose, thin neck, narrow little shoulders, a few loose strands of hair under the pale headscarf, the dark dress with the white apron. She is small, so we see her from the waist up and she fills less of the picture. Puzzled and quiet, not sad. 2) The houses are plain stone houses with red roofs, exactly like in the first picture: no timber beams on the walls. The baker in his white cap and the boy in his cap stand behind her. Wide 16:9, no text, no border.

*5a, right the first time:*

> Perfect, that is her. Now the next film still, wide 16:9, same woodcut style. Go back to the VERY FIRST picture, the whole street, from exactly the same camera: same cobbled street, same houses left and right, same market stall, same well and cart. TIME HAS PASSED: LIFE BEHIND THE WALL. It is always night now; the sky is solid black, no sun, no disc. At the far end of the street, where the golden fields used to be, stands a COLOSSAL old stone wall, four times as high as the houses, running right across the whole picture behind the roofs, with a big closed wooden gate where the street meets it, and tiny lanterns along its top. Warm amber lanterns hang on iron hooks on the houses all along the street, windows glow, and a candle stands on the stall. People have grown used to it: the woman sells apples by lantern light, the baker carries his bread, two neighbours talk at the well, a man leans on his broom, and the boy and the girl play with the ball again in the lamplight on the cobbles. Warm pools of amber on the stones, deep solid blacks between them, sea-green shadows. Safe, cosy, a little uneasy. No timber beams on the houses. No text, no letters, no signs, no border, no frame.

*9b, right the first time:*

> Magnificent, exactly right. Now a film still from the END of the story, wide 16:9, same woodcut style. THE GATE OPENS, TONIGHT IT IS YOU. We stand inside the city, low behind three travellers, and look out through a huge open stone gateway: a tall round arch of big old blocks frames the picture left and right almost in black, with two heavy wooden gate leaves swung wide open. In the gateway stand three people seen exactly from BEHIND, close to us and tall in the picture, side by side with a little space between them: long dark hooded cloaks, hoods up, no faces, each holding up a burning torch; warm amber light on their shoulders and on the cobbles, long shadows towards us. Through the arch, beyond them, lies the SAME STREET as in the pictures before, but abandoned for many years: the same stone houses with red roofs left and right, the same market stall on the left now broken with a torn awning, the same well and the same cart on the right with a broken wheel, dark empty windows, open doors, not one person. Cold sea-green and black, no lanterns. Farther down the street stands a wall of solid black darkness that is just drawing back, with thin curling threads at its edge. Between the cobbles glint three or four tiny amber gemstones. Solid black sky. Brave, quiet, huge. No text, no letters, no signs, no border, no frame.

*10a, right the first time:*

> Perfect. Next film still, wide 16:9, same woodcut style: THE CHILD WHO WAITS. The same small girl of eight, with the pale headscarf, dark dress and white apron, stands alone in the open doorway of one of the plain stone houses of the same street, at night. We see her from outside, from the dark street, at a little distance: the doorway stands right of the middle, she is small in the picture, full figure, facing us, one hand raised in a small quiet goodbye, the other on the door frame. Behind her the room is full of warm amber lamplight; it outlines her and falls as one long warm path over the wet black cobbles towards us. Everything else is almost solid black: the stone wall, a shuttered window, the edge of a red roof, only a few sea-green carved lines. Her face is calm and hopeful, simple and small. Lots of empty black on the left. Tender, lonely, a still from a great animated film. No other people, no text, no letters, no signs, no border, no frame.

*10b, right the first time:*

> Beautiful, that is the one. Next film still, wide 16:9, same woodcut style: THE GATE CLOSES. Now we are OUTSIDE the city in the dark, standing on the empty road at some distance and looking back at the colossal old stone wall from the street picture. It fills the whole width of the picture and rises out of the top of it, huge blocks, almost swallowed by black. In the middle, small against the wall, stands the big wooden gate in its round arch of stone, its two leaves nearly closed: only a narrow gap is left between them, and through it a tall blade of warm amber light shines out and falls as one long thin line over the black cobbled road straight towards us. Nobody stands there. The edges of the picture are solid black darkness with a few thin curling threads creeping along the ground towards the light. A few tiny lanterns high up on the wall. Very simple, very strong, much black. Silent, final, a still from a great animated film. No people, no text, no letters, no signs, no border, no frame.

*1b, first try: the dark was a flat bar:*

> Masterful. Next film still, wide 16:9, same woodcut style, but now back at the START of the story, in the golden sunlight of the very first picture: THE LAST FIELD IN THE WORLD. A field of ripe golden wheat runs from us into the distance and simply ends at a perfectly still, sheer cliff of solid black darkness, taller than any tree, standing right across the world from the left edge of the picture to the right edge, flat, silent, with one clean straight edge where the wheat stops. Above it a warm cream and gold morning sky with a few carved clouds. In front, left of the middle, the same boy of eight with the flat cap, dark shirt, trousers and boots sits on an old wooden fence with his BACK to the black wall, facing us a little sideways, legs dangling, calmly eating a red apple, not worried at all. Warm low sunlight from the left on him, on the fence and on the ears of wheat, long soft shadows. The dark is only a wall of black: no clouds, no smoke, no waves, no hands, no eyes. Peaceful and strange. Restrained quiet carved face, not a cartoon. No other people, no sun visible, no text, no letters, no signs, no border, no frame.

*1b, right:*

> The boy, the fence, the wheat and the light are perfect, keep them exactly. Change only the darkness: now it looks like a flat black bar. Make it a gigantic sheer CLIFF of darkness that starts close behind the field, only a stone's throw behind the boy, and towers up over almost the whole picture, so high that only a narrow strip of golden sky with clouds is left at the very top. We see it slightly at an angle, running away from near on the right to far on the left, so its top edge slopes in perspective and it feels enormous and deep. Its surface is solid black with only a few very thin vertical carved lines. At its foot the wheat simply stops, and the last ears of wheat that touch it lose their colour and turn grey. A tiny lone tree and a tiny farmhouse in the sunlight near its foot on the left show how huge it is. Still, silent. Wide 16:9, no text, no border.

*9a, right the first time:*

> Now it is perfect. Next film still, wide 16:9, same woodcut style, in the abandoned night street from the gate picture: GEMS IN THE DARK. The camera lies on the ground: a very close, very low view along old wet black cobblestones, big and rough near us, running away into solid black. In a deep crack between two stones close to us, a little right of the middle, sits one rough uncut amber gemstone, the size of a walnut, with a small warm light inside that touches only the edges of the stones around it. Much farther back in the dark a second gem glints, tiny, and behind it, tiny again, a third and a fourth, like a trail that leads away from us. A dead dry leaf and a little dust lie on the stones. The upper half of the picture is almost pure black; far away only the faintest sea-green outline of ruined house roofs. No glitter, no star-shaped sparkles, no polished jewels: rough stones with a quiet glow. Lonely, promising, a still from a great animated film. No people, no text, no letters, no signs, no border, no frame.

**Our own sun.** One chat, with `city.png` attached, so the ball hangs in the same frame as in the game.

*7b, right the first time:*

> Create an image, wide 16:9. The attached picture is from my game: a city with a sun that people built, a great ball hanging on chains in a round iron frame. Make a film still from EARLIER in the story, in the same rough hand-carved woodcut style with coarse black outlines, gouge marks and flat inks: THE BALL RISES. The sun is NOT burning yet. Night over the same city: towers and crowded red roofs, completely dark, no lit windows, only thin bone white and sea-green carved edges against solid black. In the middle, huge, bigger than any house, a great cold dark ball of riveted bronze plates hangs in the air just above the rooftops, being pulled up on four thick iron chains into the round iron frame high above it. It gives no light at all; its plates are dull brown and black, dented and patched, clearly made by hand, with one small round opening in its side. Down in the streets between the roofs, very small, long lines of people with candles pull on the chains; only their tiny candles throw a weak amber light up on the underside of the ball. Seen from a rooftop a little below, so the ball feels enormous. Hopeful, heavy, a still from a great animated film. No sun rays, no glow, no text, no letters, no signs, no border, no frame.

*7a, asked for but not painted: the limit was reached:*

> Magnificent, exactly right. Next film still, wide 16:9, same woodcut style, the same moment but close: HANDS ON THE CHAIN. Down in the street under the great bronze ball. A line of ordinary tired people pulls one thick iron chain together, seen from the side and slightly from below, from the waist up, the nearest person large on the left, the others smaller and smaller towards the right: an old man with a beard and a flat cap, a woman with a shawl, a strong baker in a white apron, a young woman with a headscarf, each with both hands on the chain, leaning back with their whole weight, all pulling in the same direction. Quiet, worn, determined carved faces, natural small eyes, eyes on the chain or lifted up, no shouting. A few candles stand on the ground and on a window sill and light the hands and faces from below with warm amber. Behind and above them, filling the upper right of the picture, looms the huge curved side of the cold riveted bronze ball, dark, only its lowest edge catching a little candlelight. Everything else solid black with sea-green edges. Each hand has five fingers and holds the chain firmly. Hopeful, heavy, a still from a great animated film. No text, no letters, no signs, no border, no frame.

**The light.** One chat, with the rings from above (10c) attached.

*8b, right the first time:*

> Create an image, wide 16:9. The attached picture shows my walled city and its rings from straight above, with a small built sun over the city. Make a film still of the SAME PLACE, in the same rough hand-carved woodcut style with coarse black outlines, gouge marks and flat inks, but from MUCH CLOSER and at a slant: THE LIGHT REACHES THE NEAR RINGS. We look down from high in the air at an angle: the dense city with its towers and red roofs lies in the middle of the picture, and close above it hangs the small, round, blazing amber and bone white sun. Its warm light pours over the city and over the first three ring walls with their houses, fields and lanes, and ends in a clear round edge: inside the circle everything is warm amber, bone white and red with long shadows pointing away from the sun; outside it the next ring walls lie cold and empty in black and dark sea-green, more ruined the farther out, and disappear into solid black. At the round edge of the light the darkness draws back over the stones in short torn curls. The walls are perfect curved circles, one outside the other, cut off by the edges of the picture. It is darkness, not water; no hands, no claws. Wonder and relief, a still from a great animated film. No people, no text, no letters, no signs, no border, no frame.

**The gods.** One chat, with all nine god pictures on one sheet attached.

*4a, asked for but not painted: the limit was reached:*

> Create an image, wide 16:9. The attached sheet shows the nine gods of my game, for their shapes, clothes and halos. Make one film still in the same rough hand-carved woodcut style with coarse black outlines, gouge marks and flat inks: THE GODS ROUND THE DEAD SUN. Night. All nine gods stand far away in a wide half circle, taller than mountains, seen from very low on the ground, so that they tower into the sky. They stand half in the dark: mostly huge black shapes, with thin bone white and faint coloured edges that show who is who: the red one with the broken ring halo, the bent bearded one in dark green with the ring of candles, the purple one with the smooth egg-shaped head, the blue one with the split mask, the crouching one in the green chequered cloak with the wooden door face, the one with torn pink sails and a ship's wheel, the dark red one with the scales, the grey stone one in the striped coat, and the pale one whose body is a stone tower, in a dark blue cloak. In the middle, high between them, hangs the dead sun: a plain black disc with a thin pale ring. All of them hold their open hands up towards it, and in their hands a last weak amber glow is dying: the only warm colour in the picture. At the very bottom, tiny, black hills and the roofs of a small village show how gigantic they are. Solemn, frightening, beautiful, a still from a great animated film. No text, no letters, no signs, no border, no frame, no panels.

### The moving clips of the opening

*30 December 2026.* Gemini, Create video, wide, ten seconds, a new chat for each. They all begin with the same words:

> Animate this exact picture as one unbroken cinematic shot, wide 16:9. It is a hand-carved woodcut print come to life: keep every line, colour, gouge mark and paper grain exactly as drawn, flat inks, never realistic, never 3D. The first frame is the picture itself. THE CAMERA DOES NOT MOVE.

Then WHAT MOVES, WHAT NEVER CHANGES, "No cuts, no text, no letters", and the sound, with "no music, no voice".

- **3a, the dark comes.** Moves: the black rolling clouds on the ground roll slowly forward over the fields like a tide coming in, over the village on the left, then the farms on the right, then the farms on the left; when the dark covers a house its windows go out. At the end only the walled city is left. Never changes: the black sun with its pale ring, the city, its walls and tower. No people, no water
- **5b, the crown.** The camera rises very slowly. Moves: the giant lowers the crown onto its own bowed head, about six seconds, both hands on it; a cold white light runs once along the edge. The face stays black. Never changes: the cloak, two arms, the number of figures
- **6b, the wall breaks.** Moves: one white flash in the gap, then the dark pours in and ring after ring goes black, from the far one to the near one. Never changes: the walls, exactly three people seen from behind
- **8a, the light.** Moves: the gems fall into the opening one after another, each time the light flares higher, and with the last one it bursts. Never changes: two hands, five fingers on each, the rim

### The last five pictures of the opening

*29 December 2026, late.* Gemini, Create image, wide. All five were right the first time.

**The gods.** One chat, with all nine god pictures on one sheet attached.

*4a:*

> Create an image, wide 16:9. The attached sheet shows the nine gods of my game, for their shapes, clothes and halos. Make one film still in the same rough hand-carved woodcut style with coarse black outlines, gouge marks and flat inks: THE GODS ROUND THE DEAD SUN. Night. All nine gods stand far away in a wide half circle, taller than mountains, seen from very low on the ground, so that they tower into the sky. They stand half in the dark: mostly huge black shapes, with thin bone white and faint coloured edges that show who is who: the red one with the broken ring halo, the bent bearded one in dark green with the ring of candles, the purple one with the smooth egg-shaped head, the blue one with the split mask, the crouching one in the green chequered cloak with the wooden door face, the one with torn pink sails and a ship's wheel, the dark red one with the scales, the grey stone one in the striped coat, and the pale one whose body is a stone tower, in a dark blue cloak. In the middle, high between them, hangs the dead sun: a plain black disc with a thin pale ring. All of them hold their open hands up towards it, and in their hands a last weak amber glow is dying: the only warm colour in the picture. At the very bottom, tiny, black hills and the roofs of a small village show how gigantic they are. Solemn, frightening, beautiful, a still from a great animated film. No text, no letters, no signs, no border, no frame, no panels.

*5b:*

> Magnificent. Next film still, wide 16:9, same woodcut style, the same giants, years later: ONE LIFTS A CROWN. Night. Far off, behind a dark land with one small ring wall and a few warm windows at the very bottom, ONE single giant stands alone in the middle, only a solid black shape against a cold dark sea-green sky with thin torn clouds. It must not be recognisable as any one of the nine: no halo, no face, no colours, just a tall cloaked black figure. With both hands it slowly lifts a heavy, simple, jagged crown high above its own bowed head; the crown catches one thin line of cold bone white light. To the left and to the right, farther away and smaller, the black shapes of the other giants stand half hidden behind the horizon, and all their heads are turning towards it. Quiet, uneasy, the moment before a war. A still from a great animated film. No text, no letters, no signs, no border, no frame.

*6a:*

> Perfect. Next film still, wide 16:9, same woodcut style: WAR BEHIND THE HORIZON. Night. Two gigantic black shapes, tall as mountains, fight far away behind a black line of hills, seen from very low on the ground between the roofs of a small dark village. They are only outlines, cloaked, without faces, not recognisable, their arms locked against each other. Between them a hard bone white flash bursts like lightning and cuts sharp carved rays across the whole sky; it lights only the edges of the two giants, the hills and the roofs. In the front the ground is cracked, a chimney is breaking and roof tiles jump into the air from the shaking. A few tiny people in the street hold on to a wall and look towards the light. No blood, no weapons, no fire. Black, bone white and dark sea-green only. Enormous, frightening, a still from a great animated film. No text, no letters, no signs, no border, no frame.

**Our own sun.** The same chat as 7b.

*7a:*

> Magnificent, exactly right. Next film still, wide 16:9, same woodcut style, the same moment but close: HANDS ON THE CHAIN. Down in the street under the great bronze ball. A line of ordinary tired people pulls one thick iron chain together, seen from the side and slightly from below, from the waist up, the nearest person large on the left, the others smaller and smaller towards the right: an old man with a beard and a flat cap, a woman with a shawl, a strong baker in a white apron, a young woman with a headscarf, each with both hands on the chain, leaning back with their whole weight, all pulling in the same direction. Quiet, worn, determined carved faces, natural small eyes, eyes on the chain or lifted up, no shouting. A few candles stand on the ground and on a window sill and light the hands and faces from below with warm amber. Behind and above them, filling the upper right of the picture, looms the huge curved side of the cold riveted bronze ball, dark, only its lowest edge catching a little candlelight. Everything else solid black with sea-green edges. Each hand has five fingers and holds the chain firmly. Hopeful, heavy, a still from a great animated film. No text, no letters, no signs, no border, no frame.

*8a:*

> Superb. Next film still, wide 16:9, same woodcut style: THE SUN LIGHTS. Very close, on top of the same riveted bronze ball. In the middle of the picture is a small round opening in the bronze, like an open hatch with a thick rim. Two worn, soot-stained human hands with five fingers each, in rough rolled-up sleeves, come in from the left and the right side and are opening over it, and a handful of rough glowing amber gemstones is falling out of them into the opening; four or five gems hang in the air. Out of the opening bursts the first light: strong carved rays of bone white and amber shoot up between the hands and light the palms, the rim and the rivets from below. All round it the bronze plates are still cold, dark and black. No face, no other people. Breathtaking, warm against black, a still from a great animated film. No text, no letters, no signs, no border, no frame.

## The music of the opening film

Made by Gemini on 30 December with "Create music", length "Standard": `art/source/film/music.mp3`, 2:05. In short, the prompt asked for an emotional orchestral film score, about 60 beats a minute, D minor, no singing, no synths and no trailer booms: a solo cello melody, felt piano, small strings, a low flute and one frame drum. It named each part by its seconds: a warm golden morning; a sudden stop and one low cello note; a grieving melody; the saddest and largest part; quiet and stubborn, climbing; a bloom of warm strings; careful and lonely; a child's lullaby on piano that stops unfinished; then the whole melody once more, hopeful, and one long warm chord.

**What we learned:** it kept to the seconds almost exactly.

# Ring 2's map, and what the nine left behind

*30 December 2026.*

- **[Ring 2's map](../../art/source/full/map-ring-2.png).** The dry Ring 1 map was attached for the style. It asked for a hospital the size of a town on three wide curved stone terraces, with Ring 1's wall small at the top, and named all the landmarks part by part. The first try had every one of them. **Painted again the same day**, in the same chat, because the user said a whole ring can't be one hospital: it is a town that lived from medicine, so houses, a school and a glassblower's came in, and the long hospital halls went out. **Edited once more,** because the two long walls inside the town looked like more rings: the painting was attached, and Gemini was asked to keep everything in its place and turn only those walls into two winding rivers, with a small stone bridge where each stair was. The first try worked, and nothing moved. The names and roads are on [this picture](../design/look/ring-2-names.webp).
- **[What the nine left behind](../../art/source/full/left-behind.png).** One square sheet, nine scenes, three by three. The six finds were attached for the style. `tools/prepare-art.py` cuts them apart.
- **Lesson:** a new Gemini chat can lose its picture. If nothing has come after three minutes, start again.

# Ring 2's buildings, for the carved board

*30 December 2026.* Twenty sheets in `art/source/full/stage/ward-01.png` to `ward-20.png`, two pieces on each (three on the last). `python tools/art-prep/carved_stage.py ward:07` cuts one sheet, and the list `WARD` in that file says which piece is which. The map of Ring 2 was attached to the first request, and every next sheet was asked for in the same chat:

> Superb, exactly right. Create the next sheet for the same healers' town, wide 16:9, in exactly the same woodcut style, inks, line thickness, viewing angle and light from the upper right, on the same flat solid magenta #FF00FF background. Pale grey-white stone, teal-green slate roofs, bone white cloth, no timber framing. Only TWO SEPARATE pieces side by side, large and full of fine detail, filling the height, well apart, not touching each other or the edge. LEFT: (the piece). RIGHT: (the piece). Each one is complete from roof to doorstep, no ground, no grass, no shadow under it. No crosses, no people, no text, no letters, no numbers, no border.

**What we learned:** two pieces on a sheet come out much finer than four. A click on the finished picture opens it large, and Download is in the menu there. Wait until the file is really in Downloads before closing the tab.
