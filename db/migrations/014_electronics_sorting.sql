-- Electronics sorting (thread "Fix Minister products in electronics").
-- Minister sells fridges, cleaners and cookware under 'electronics' with model codes as titles; the old rules put
-- them in "More electronics" or "Gadget accessories". Also fixes washing machines, dishwashers, vacuums, stoves, ACs,
-- routers and fitness bands caught by the wrong rule. Misfiled products move to their existing category.
-- No view rebuild: run the Match / refresh workflow after this.

create or replace function dk_xtype(cat text, title text, path text[]) returns text
language sql immutable as $$
  select case cat
  when 'electronics' then case
    when t ~ '(trimmer|clipper|shaver|straighten|hair dryer|epilator)' then 'appliance'
    when t ~ '(laptop bag|backpack)' then 'e_accessories'
    when t ~ '(surgical mask|^test\y)' then 'nonbeauty'
    when t ~ '(washing machine|dish ?washer|dishwasher)' then 'appliance'
    when t ~ '(vacuum|robot cleaner|gas (stove|burner)|burner stove|(double|single|triple) burner|kitchen hood|cooker hood|coffee maker|espresso|air.?condition|\d ton\y|\ycassette\y|french door|\ysbs\y|side by side|\yfreezer|refrigerator|mosquito (bat|racket))' and t !~ '(cable|\ycase\y|cover|\ystand\y)' then 'appliance'
    when t ~ '^minister[ -]+(m-?)?\d\d( |$)' or t ~ '(tandid|tanjim)' or t ~ '^minister .*\yled\y' then 'tv'
    when t ~ '^minister' and t !~ '(stabilizer|\yups\y|\yips\y)' then 'appliance'
    when t ~ '(\yrouters?\y|access point|range extender|wi-?fi (adapter|extender|repeater|dongle))' and t !~ '(cable|\ycase\y|cover|holder)' then 'networking'
    when t ~ '(nothing phone|motorola|nokia|google pixel|smartphone)' or p ~ '(mobile phone|^mobile|mobile>)' then 'phone'
    when t ~ '(jersey|retro kit|away kit|home kit|third kit|paperback|hardcover|\ynovel\y|\ybook\y|perfume|shampoo|lipstick|\ysaree|panjabi|t-?shirt|football kit|sandal|\yshoe|guitar|ukulele|pastels|\ydrums?\y|piano|\ytops\y|rayon|kurti|\yboots?\y)' or p ~ '(jersey|\ybooks?\y|fashion|beauty|\ytoys?\y|apparel|clothing|\ysports?\y|health|grocery|perfume|cosmetic|stationery|music inst|gifts (and|&) crafts|tops and shirts|western wear|western & fusion|deshi dress)' or t ~ '(umbrella|dish ?wash|musical instrument|harmonica|cajon)' then 'nonbeauty'
    when t ~ '(mid tower|full tower|mini tower|\yatx\y|gaming case|\ypc case|computer case)' then 'pc'
    when t ~ '(charger|cable|adapter|adaptor|power ?bank|\ycase\y|\ycover\y|screen protector|glass protector|\yprotector\y|\ystand\y|\yholder\y|\yhub\y|\ymouse\y|keyboard|keycap|\yusb\y|\yhdmi\y|\ybag\y|sleeve|stylus|smart pen|cleaner|\yups\y|stabilizer|regulator|power station|voltage|battery|extension|socket|\yplug\y|gimbal|legrand|\ygang\y|breaker|\ymcb\y|blanking plate|mouse ?pad|trackpad|\ystrap\y|watch ?bands?|dock|converter|cooling pad|webcam|\ycard reader|screen guard|tempered|\yglass\y|privacy screen|\ylamp\y|drawing tablet|graphics? tablet|pen tablet|pen display)' then 'e_accessories'
    when t ~ '(monitor|interactive flat panel|interactive display)' or p ~ 'monitor' then 'monitor'
    when t ~ '(printer|toner|cartridge|scanner|\yink\y|projector|projection screen|photocopier)' or p ~ '(printer|projector)' then 'printer'
    when t ~ '(processor|motherboard|graphics card|\ygpu\y|\yram\y|casing|cabinet|power supply|\ypsu\y|cooler|\ycpu\y|ryzen|core i[3579]|geforce|radeon|all.in.one|desktop pc|mini pc|\ydesktop\y|\yserver\y)' or p ~ '(component|processor|motherboard|desktop|graphics)' then 'pc'
    when t ~ '(headphone|earphone|earbud|airpod|headset|speaker|soundbar|neckband|microphone|\ymic\y|buds|home theater|amplifier)' or p ~ '(headphone|earphone|speaker|audio)' then 'audio'
    when t ~ '(\ytablet|\yipad|galaxy tab|redmi pad|\ypad\y|\ytab\y)' then 'tablet'
    when t ~ '(smart ?phone|mobile phone|\yiphone|galaxy [a-z]?\d|redmi|\ypoco\y|realme|oneplus|\yvivo\y|oppo|infinix|tecno|\yitel\y|symphony|feature phone)' or p ~ '(smartphone|feature phone)' then 'phone'
    when t ~ '(laptop|notebook|macbook|chromebook|thinkpad|ideapad|vivobook|zenbook)' or p ~ '(laptop|notebook)' then 'laptop'
    when t ~ '(smart ?watch|fitness band|smart band|(honor|mi|redmi|huawei|oppo|realme) band|\ywatch\y)' then 'wearable'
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
    when t ~ '(toilet cleaner|floor cleaner|glass cleaner|dish ?wash|cleaning liquid|(bright|one|ultra) wash|brightener|hexin)' then 'household'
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

-- Minister cleaners and washes belong with groceries (household), cookware with home (kitchen).
update listings set category_id=(select id from categories where slug='grocery')
 where shop_id=(select id from shops where name='Minister Hi-Tech')
   and category_id=(select id from categories where slug='electronics')
   and title ~* '(cleaner|\ywash\y|brightener|hexin|flush)';
update listings set category_id=(select id from categories where slug='home')
 where shop_id=(select id from shops where name='Minister Hi-Tech')
   and category_id=(select id from categories where slug='electronics')
   and title ~* 'fry pan';
-- Fashion watches (not smartwatches) belong with clothing > watches.
update listings set category_id=(select id from categories where slug='clothing')
 where category_id=(select id from categories where slug='electronics')
   and title ~* '\ywatch\y'
   and (title ~* '(analog|quartz|chronograph)' or title ~* '^(casio|titan|sonata|fastrack|timex|citizen|seiko|fossil|skmei|curren|naviforce|olevs|poedagar|g-shock|tommy|guess|daniel wellington)')
   and title !~* '(smart|amoled|bluetooth|\ygps\y|fitness|apple|galaxy|strap only|watch (strap|band|case|charger|cable|glass|box))';
