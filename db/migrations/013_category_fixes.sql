-- Category fixes (thread "Fix empty and mis-sorted categories"): products sorted into the wrong type, and types that stayed empty.
-- No view rebuild: run the Match workflow after this to refresh site_listing / site_item.

create or replace function dk_type(title text, path text[]) returns text
language sql immutable as $$
  select case
    when t ~ '(^bogo \d+$|contact lens|toilet tissue|air ?fresh|freshner|night light|laptop stand|handheld fan|\yfan\y|noodle|ramen|buldak)' or p ~ '(food|snack|beverage|car air|automotive|night light|ambient|supplement|tissue)' then 'nonbeauty'
    when p ~ '(jewel|undergarment|watch|kurta|clothing|bra\y|panty|saree|bag\y|wallet)' and t !~ '(lip|face|skin|hair|cream|serum)' then 'nonbeauty'
    when t ~ '(sun ?screen|sun ?block|sun (cream|stick|gel|milk|serum|lotion|fluid|essence)|uv (aqua|protect|essence|gel|milk)|spf ?\d)' then 'sunscreen'
    when t ~ '(shampoo)' then 'shampoo'
    when t ~ '(conditioner)' and t !~ 'lip' then 'conditioner'
    when t ~ '(razor|shav|beard|trimmer|aftershave)' then 'men'
    when t ~ '(hair removal|hair remover|depilat|\yveet\y|wax strip|waxing|leg & body wax)' then 'body'
    when (t ~ '(straighten|curler|hair dryer|\ydryer\y|mirror|sponge|\ybrush|puff|\yglove|headband|hairband|tweezer|\ycomb\y|blackhead (remover|removal|extractor)|extractor|organi[sz]er|\ytools?\y|massage|roller|\ydevice|make ?up case|cosmetic case)' and t !~ '(mascara|ampoule|serum|tampon|tampax|tooth|cleans|shampoo|foundation|\yoil\y)') or p ~ '(beauty tools|tools & device|makeup tools|bodycare tools|facial device)' then 'tools'
    when t ~ 'baby bright' then 'face_makeup'
    when t ~ '(hair|scalp|keratin|dandruff|kerastase|olaplex|bonding)' or (t ~ '(coconut|argan|olive|almond|castor|jojoba|aloe vera|rosemary) oil' and t !~ '(body|lotion|skin|face)') or (t ~ '\yoil\y' and p ~ 'hair') then 'haircare'
    when t ~ '(transpirant|perspirant|aerosol|heat powder|body powder)' then 'body'
    when t ~ '(perfume|splash|\ybody spray|eau de|\yedp\y|\yedt\y|body mist|fragrance|attar|cologne|body spray|parfum|extrait)' then 'fragrance'
    when t ~ '(nail|cuticle|manicure)' or p ~ 'nail' then 'nails'
    when t ~ '(lip ?gel|rouge|lip ?stick|lip ?gloss|lip ?balm|lip ?liner|lip ?tint|lip ?oil|lip ?stain|lip ?mask|lip ?cream|lip ?butter|lip ?scrub|\ylips?\y|lip ?care|water gloss|\ytints?\y|glaze|lip ?colou?r|lifter|plump)' then 'lips'
    when t ~ '(mascara|eye ?liner|artliner|kajal|kohl|eye ?shadow|\ybrows?\y|eyebrow|\ylashe?s?\y|eye ?pencil|palette|\yeyes\y)' then 'eyes'
    when t ~ '(foundation|concealer|primer|blush|bronzer|highlighter|bb cream|cc cream|setting (spray|powder)|compact|loose powder|face powder|pressed powder|matte powder|transparent|lowlighter|translucent|contour|cushion|fond de teint|\ycheek\y|makeup fixer|\yfixer\y)' then 'face_makeup'
    when t ~ '(body (lotion|wash|oil|butter|scrub|cream|gel|polish|serum|mist)|shower|soap|deodorant|deo\y|roll ?on|antiperspirant|hand (cream|wash|rub)|foot|petroleum jelly|talc|\ybath\y|handwash|top to toe|beauty bar|antiseptic|\ybar\y)' then 'body'
    when t ~ '(cleanser|face ?wash|facewash|cleansing|micellar|makeup remover|foaming|face ?foam|bubble foam|powder wash|\ywash\y)' then 'cleanser'
    when t ~ '(toner|essence|face mist|facial mist|astringent|clear liquid|\ybha\y|\yaha\y|rose water)' then 'toner'
    when t ~ '(serum|ampou?le|\yniacinamide|retinol|vitamin c|hyaluronic|peptide)' then 'serum'
    when t ~ '(mask|sheet|peel|clay)' then 'mask'
    when t ~ '(eye cream|under ?eye|eye gel|eye serum)' then 'eyecare'
    when t ~ '(baby|kids)' then 'baby'
    when t ~ '(\ypads?\y|napkin|tampon|tampax|tooth|sanitizer|wipes|menstrual|condom|mouthwash|floss|dental)' then 'personal'
    when t ~ '(moisturi[sz]|cream|cr[eè]me|lotion|\ygel\y|emulsion|sleeping)' then 'moisturizer'
    when t ~ '(facial|face oil|treatment|elixir|scrub|exfoliat|peeling|\ypatch|\ypack\y|\ybalm\y|\ysun\y|\yskin\y|combo|\ykit\y|trial|bundle|ointment|baume|arbutin|\yacne|ceramide|\ycica|reedle|barrier|blemish|\ypore|collagen|\yoil\y|\yduo\y|\yglow|\yacid|exfoliant|booster|retinal)' then 'skincare'
    when p ~ 'makeup' then 'face_makeup'
    when p ~ '(skin|face)' then 'skincare'
    when p ~ 'hair' then 'haircare'
    when p ~ '(personal|mom|baby)' then 'personal'
    when p ~ 'men' then 'men'
    else 'other'
  end
  from (select lower(coalesce(title,'')) t, lower(coalesce(array_to_string(path,' '),'')) p) x
$$;

create or replace function dk_ctype(title text, path text[]) returns text
language sql immutable as $$
  select case
    when p ~ '(gifts? & home|home decor|\ybooks?\y|toys|playful learning|house ?hold|water bottle|^card$|fridge magnet|miniature|wall hanging|table runner|rugs)'
      or t ~ '(bed ?sheet|table runner|cushion|door ?mat|floor ?mat|gift card|water bottle|key ?ring|fridge magnet|\ytoys?\y|flash card|uno card|towel|umbrella|bottle|yoga mat|thermos|candle|photo ?frame)' then 'nonbeauty'
    when t ~ '(saree|sari\y|sharee)' then 'saree'
    when (t || ' ' || p) ~ '(casio|\ywatch|fastrack|timex|citizen|seiko)' and t !~ '(strap only)' then 'watches'
    when (t || ' ' || p) ~ '(shoe|sneaker|sandal|loafer|slipper|\yboots?\y|heel|ballerina|wedge|flip.?flop|pump|moccasin|oxford|brogue|footwear|\yslides?\y)'
      or p ~ '(closed|\ymules?\y|sabot|slip.?on|\ythongs?\y|^flats?$|^sports$)' then 'shoes'
    when (t || ' ' || p) ~ '(\ybags?\y|wallet|backpa|purse|clutch|handbag|\ybelts?\y|luggage|trolley|pouch|tote)' then 'bags'
    when t ~ '(\ykids?\y|\yboys?\y|\ygirls?\y|girl.s|boy.s|baby(?! ?(pink|blue))|junior|infant|toddler|children|newborn)' or p ~ '(\ykids?\y|\yboys?\y|\ygirls?\y|girl.s|boy.s|baby|children)' then 'kids_wear'
    when t ~ '(salwar|kameez|three.?piece|3.?piece|two.?piece|unstitched|lehenga|gown|anarkali|abaya|burka|borka|hijab|co.?ord|kabli|\ysuits?\y)' then 'three_piece'
    when t ~ '(kurta|kurti|tunic|panjabi|punjabi|fatua|kaftan|sherwani|poncho)' then 'kurta'
    when t ~ '(jacket|hoodie|sweater|sweatshirt|cardigan|coat|blazer|shawl|jumper|pullover|\yvest|shacket|waistcoat|\ykoti\y|shrug)' then 'outerwear'
    when (t ~ 'denim' and t !~ 'shirt') or t ~ '(pant|trouser|jeans|chino|palazzo|skirt|\yshorts\y|legging|pajama|pyjama|jogger|lungi|salvar|culotte|cargo|sarong|bermuda|boxer)' then 'bottoms'
    when (t || ' ' || p) ~ '(shirt|t.?shirt|\ytee\y|polo|\ytops?\y|blouse|tank|crop|kurti|singlet|camisole|dress)' and p !~ 'closed' then 'tops'
    when t ~ '(scarf|dupatta|stole|odhna|brooch|jewel|earring|necklace|bangle|bracelet|\yring\y|\ycap\y|\yhat\y|sock|\ytie\y|mask|sunglass|glove|hair ?band|scrunchie|accessor|beanie|muffler|brief|anklet|tupi)' or p ~ 'accessor' then 'accessories'
    else 'clothing_other'
  end
  from (select lower(coalesce(title,'')) t, lower(coalesce(array_to_string(path,' '),'')) p) x
$$;

create or replace function dk_xtype(cat text, title text, path text[]) returns text
language sql immutable as $$
  select case cat
  when 'electronics' then case
    when t ~ '(trimmer|clipper|shaver|straighten|hair dryer|epilator)' then 'appliance'
    when t ~ '(laptop bag|backpack)' then 'e_accessories'
    when t ~ '(nothing phone|motorola|nokia|google pixel|smartphone)' or p ~ '(mobile phone|^mobile|mobile>)' then 'phone'
    when t ~ '(jersey|retro kit|away kit|home kit|third kit|paperback|hardcover|\ynovel\y|\ybook\y|perfume|shampoo|lipstick|\ysaree|panjabi|t-?shirt|football kit|sandal|\yshoe|guitar|ukulele|pastels|\ydrums?\y|piano|\ytops\y|rayon|kurti|\yboots?\y)' or p ~ '(jersey|\ybooks?\y|fashion|beauty|\ytoys?\y|apparel|clothing|\ysports?\y|health|grocery|perfume|cosmetic|stationery|music inst|gifts (and|&) crafts|tops and shirts|western wear|western & fusion|deshi dress)' or t ~ '(umbrella|dish ?wash|musical instrument|harmonica|cajon)' then 'nonbeauty'
    when t ~ '(mid tower|full tower|mini tower|\yatx\y|gaming case|\ypc case|computer case)' then 'pc'
    when t ~ '(charger|cable|adapter|adaptor|power ?bank|\ycase\y|\ycover\y|screen protector|glass protector|\yprotector\y|\ystand\y|\yholder\y|\yhub\y|\ymouse\y|keyboard|keycap|\yusb\y|\yhdmi\y|\ybag\y|sleeve|stylus|smart pen|cleaner|\yups\y|stabilizer|regulator|power station|voltage|battery|extension|socket|\yplug\y|gimbal|legrand|\ygang\y|breaker|\ymcb\y|blanking plate|mouse ?pad|trackpad|\ystrap\y|\yband\y|dock|converter|cooling pad|webcam|\ycard reader|screen guard|tempered|\yglass\y|privacy screen|\ylamp\y|drawing tablet|graphics? tablet|pen tablet|pen display)' then 'e_accessories'
    when t ~ '(monitor|interactive flat panel|interactive display)' or p ~ 'monitor' then 'monitor'
    when t ~ '(printer|toner|cartridge|scanner|\yink\y|projector|projection screen|photocopier)' or p ~ '(printer|projector)' then 'printer'
    when t ~ '(processor|motherboard|graphics card|\ygpu\y|\yram\y|casing|cabinet|power supply|\ypsu\y|cooler|\ycpu\y|ryzen|core i[3579]|geforce|radeon|all.in.one|desktop pc|mini pc|\ydesktop\y|\yserver\y)' or p ~ '(component|processor|motherboard|desktop|graphics)' then 'pc'
    when t ~ '(headphone|earphone|earbud|airpod|headset|speaker|soundbar|neckband|microphone|\ymic\y|buds|home theater|amplifier)' or p ~ '(headphone|earphone|speaker|audio)' then 'audio'
    when t ~ '(\ytablet|\yipad|galaxy tab|redmi pad|\ypad\y|\ytab\y)' then 'tablet'
    when t ~ '(smart ?phone|mobile phone|\yiphone|galaxy [a-z]?\d|redmi|\ypoco\y|realme|oneplus|\yvivo\y|oppo|infinix|tecno|\yitel\y|symphony|feature phone)' or p ~ '(smartphone|feature phone)' then 'phone'
    when t ~ '(laptop|notebook|macbook|chromebook|thinkpad|ideapad|vivobook|zenbook)' or p ~ '(laptop|notebook)' then 'laptop'
    when t ~ '(smart ?watch|fitness band|smart band|\ywatch\y)' then 'wearable'
    when t ~ '(\ytv\y|television|smart tv|android tv|\yled tv)' or p ~ '(television|\ytv\y)' then 'tv'
    when t ~ '(camera|dslr|gopro|cctv|dash ?cam|\ylens\y|drone|tripod|\ydvr\y|\ynvr\y)' or p ~ '(camera|cctv)' then 'camera'
    when t ~ '(gaming|gamepad|joystick|controller|playstation|\yps[45]\y|xbox|nintendo|console)' or p ~ 'gaming' then 'gaming'
    when t ~ '(refrigerator|\yfridge|freezer|air ?condition|\yac\y|washing machine|\ywasher\y|microwave|\yoven\y|rice cooker|blender|\yfan\y|\yiron\y|geyser|water heater|vacuum|air fryer|cooker|induction|kettle|toaster|juicer|extractor|grinder|mixer|chimney|\yhob\y|purifier|dispenser|heater|humidifier|trimmer|shaver|hair dryer|straightener|\ysplit\y)' or p ~ '(appliance|refrigerator|air condition)' then 'appliance'
    when t ~ '(router|modem|wi-?fi|access point|network|ethernet|gigabit|\ypoe\y|extender|\yonu\y|\yolt\y|tp-link|mercusys|patch cord|\ypbx\y|face plate)' or p ~ '(router|network)' then 'networking'
    when t ~ '(\yssd\y|\yhdd\y|hard ?disk|pen ?drive|flash drive|memory card|micro ?sd|portable drive|\ynvme\y|external drive)' or p ~ '(storage|memory card)' then 'storage'
    else 'electronics_other' end
  when 'home' then case
    when t ~ '(paperback|jersey|perfume|shampoo)' or (t ~ '\ybook\y' and t !~ 'book ?(shelf|case|rack)') then 'nonbeauty'
    when t ~ '(sofa|couch|settee|recliner|\ybed\y|bunk|mattress|wardrobe|almirah|cupboard|dressing|bedside|cabinet|shoe rack|shoe rock|shelf|bookcase|\yrack\y|\ytable\y|\ychair\y|stool|\ydesk\y|bench|\ydiwan|divan|drawer|dinner wagon|cloth stand|console|dresser|trolley)' or p ~ '(furniture|sofa|bedroom|living|dining|office)' then 'furniture'
    when t ~ '(curtain|carpet|\yrug\y|bed ?sheet|bedsheet|pillow|cushion|blanket|quilt|comforter|towel|duvet)' or p ~ '(bedding|curtain|textile|carpet)' then 'bedding'
    when t ~ '(\ypan\y|\ypot\y|cookware|dinner set|\yplate|\ycup\y|\ymug\y|\yglass\y|bowl|knife|cutlery|spoon|lunch box|tiffin|casserole|storage box|container|\ybottle\y|flask|kitchen|\yjar\y|utensil|\ytray\y|thermos)' or p ~ '(kitchen|cookware|dinnerware|tableware)' then 'kitchen'
    when t ~ '(lamp|\ylight\y|chandelier|bulb|\yled\y|candle|lantern)' or p ~ 'light' then 'lighting'
    when t ~ '(vase|frame|\ywall\y|clock|decor|showpiece|artificial|\yplant|mirror|ornament|statue|sculpture|painting|canvas|flower)' or p ~ '(decor|\yart\y|gift)' then 'decor'
    else 'home_other' end
  when 'books' then case
    when t ~ '(novel|উপন্যাস|story|fiction|thriller|romance|poetry|কবিতা|গল্প)' then 'fiction'
    when t ~ '(class|\yssc\y|\yhsc\y|admission|\ybcs\y|guide|textbook|\yjob\y|question|exam|ielts|\ygre\y|math|physics|chemistry|biology|english grammar)' or p ~ '(academic|admission|job|exam|text|education)' then 'academic'
    when t ~ '(kids|children|শিশু|rhyme|alphabet|coloring|colouring|comic)' or p ~ '(children|kids)' then 'kids_books'
    else 'books_other' end
  when 'grocery' then case
    when t ~ '(kurti|\ysaree|\ypcs-\d|\yshirt|jersey|\ytoys?\y|pop it|ski boots|feeding set|\ybra\y|slipper)' or p ~ '(\ytoys?\y|sports|women>|baby accessories|fashion|apparel)' then 'nonbeauty'
    when t ~ '(feature phone|smart ?phone)' or p ~ 'feature phone' then 'phone'
    when p ~ 'appliance' or t ~ '(electric (kettle|fan)|rice cooker)' then 'appliance'
    when p ~ '(electrical|lighting)' or t ~ '(\ybulb\y|tube ?light|\yled\y.*(bulb|light)|string light|fairy light|strip light|\ylamp\y)' then 'lighting'
    when p ~ '(kitchen essentials|cookware|kitchen accessories|dining)' or t ~ '(\ykarai\y|\ytawa\y|lunch box|casserole|water bottle)' then 'kitchen'
    when t ~ '(earbuds|\ybuds\y|charger|cable|speaker|headphone|power ?bank)' or p ~ '(electronic|computer|microphone)' then public.dk_xtype('electronics'::text, title, path)
    when p ~ '(furniture|home decor)' then 'home_other'
    when t ~ '(cat food|dog food|pet food)' or p ~ '(\ypet\y|cat food|dog food)' then 'grocery_other'
    when p ~ '(hair|beauty|personal care|oral|men.s care|skin|handwash|hand wash|shav|deodorant|cosmetic|makeup)' or t ~ '(\yhair\y|\yshav|veet|shampoo|conditioner|toothpaste|tooth ?brush|face ?(wash|cream|pack|serum)|body (wash|lotion|spray|mist)|shower|mouth ?wash|\ylotion\y|serum|moisturi|sunscreen|deodorant|roll.on|sanitary|\ypads?\y|whiten|fairness|vaseline|talc|baby (powder|lotion|oil|bath)|gatsby|hand ?wash|\ysoap\y|cr[eè]me|razor|lipstick|hair oil|perfume|\ylip\y|\ynail\y)' then 'personal'
    when t ~ '(detergent|cleaner|dish|tissue|toilet|bleach|harpic|\yvim\y|\ymop\y|broom|garbage|trash|napkin|diaper|freshener|freshner|insect|mosquito|phenyl|\ysurf\y|antiseptic|dettol|savlon|washing powder|clorox|good ?knight|repellent|\yaer\y|odonil|\ytiles?\y)' or p ~ '(household|cleaning|laundry|home care|dishwash|pest)' then 'household'
    when (t ~ '(coffee|\ytea\y|juice|\ycola\y|soft drink|energy drink|\ysoda\y|squash|lassi|cordial)' and t !~ '(candy|gummy|choc)') or p ~ '(beverage|drinks)' then 'drinks'
    when p ~ 'dairy' or (t ~ '(butter|cheese|yogh?urt|\ydoi\y|ice ?cream|\yegg|paneer|curd|mishti|\ymilk\y)' and t !~ '(biscuit|cookie|cake|chicken|masala|chocolate|dairy milk|curry|wafer)') then 'dairy'
    when (t ~ '(chicken|beef|mutton|fish|prawn|shrimp|\ymeat|sausage|nugget|frozen|kebab|salmon|hilsa|ilish|paratha|samosa|singara)' and t !~ '(noodle|ramen|masala|mix\y|curry|biryani)') or p ~ '(meat|fish|frozen|seafood)' then 'meat_fish'
    when p ~ '(fresh (veg|fruit)|fruits? & veg|^vegetable|^fruits)' and p !~ '(canned|frozen|snack|jam|jelly|baking|breakfast)' and t !~ '(jelly|juice|flavou?r|essence|muesli|roll|singara|shower)' then 'fresh'
    when t ~ '(rice|\ychal\y|atta|flour|maida|\ydal\y|lentil|sugar|salt|\yoil\y|ghee|spice|masala|turmeric|chili|chilli|cumin|noodles|pasta|semolina|suji|oats|cereal|honey|\yjam\y|jelly|sauce|ketchup|pickle|vinegar|spread|nutella|nucella|muesli|canned|\ytin\y)' or p ~ '(staple|cooking|spice|\yoil|rice|\ydal|canned|breakfast)' then 'staples'
    when t ~ '(biscuit|chips|chocolate|candy|snack|cookie|cracker|\ynuts?\y|dates|wafer|popcorn|namkeen|chanachur|\ycake\y|muffin|croissant|\ybar\y)' or p ~ '(snack|biscuit|confection|chocolate|cookie)' then 'snacks'
    else 'grocery_other' end
  else 'other' end
  from (select lower(coalesce(title,'')) t, lower(coalesce(array_to_string(path,' '),'')) p) x
$$;
