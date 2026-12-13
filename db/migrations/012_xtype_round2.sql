-- Product types for electronics, home, books and groceries, round 2: shops such as Diamu and Big Basket sell books, football
-- kits and fashion next to gadgets, so anything outside the category goes to 'nonbeauty' (hidden); accessories are matched
-- before the device they fit; "AC Milan" is not an air conditioner.
create or replace function dk_xtype(cat text, title text, path text[]) returns text
language sql immutable as $$
  select case cat
  when 'electronics' then case
    when t ~ '(jersey|retro kit|away kit|home kit|third kit|paperback|hardcover|\ynovel\y|\ybook\y|perfume|shampoo|lipstick|\ysaree|panjabi|t-?shirt|football kit|sandal|\yshoe)' or p ~ '(jersey|\ybooks?\y|fashion|beauty|\ytoys?\y|apparel|clothing|\ysports?\y|health|grocery|perfume|cosmetic)' then 'nonbeauty'
    when t ~ '(charger|cable|adapter|adaptor|power ?bank|\ycase\y|\ycover\y|screen protector|glass protector|\yprotector\y|\ystand\y|\yholder\y|\yhub\y|\ymouse\y|keyboard|\yusb\y|\yhdmi\y|\ybag\y|sleeve|stylus|cleaner|\yups\y|stabilizer|battery|extension|socket|\yplug\y|gimbal|legrand|\ygang\y|breaker|\ymcb\y|blanking plate|mouse pad|\ystrap\y|\yband\y|dock|converter|cooling pad|webcam|\ycard reader|screen guard)' then 'e_accessories'
    when t ~ '(processor|motherboard|graphics card|\ygpu\y|\yram\y|casing|cabinet|power supply|\ypsu\y|cooler|\ycpu\y|ryzen|core i[3579]|geforce|radeon|all.in.one|desktop pc|mini pc|\ydesktop\y)' or p ~ '(component|processor|motherboard|desktop|graphics)' then 'pc'
    when t ~ '(headphone|earphone|earbud|airpod|headset|speaker|soundbar|neckband|microphone|\ymic\y|buds|home theater)' or p ~ '(headphone|earphone|speaker|audio)' then 'audio'
    when t ~ '(smart ?phone|mobile phone|\yiphone|galaxy [a-z]?\d|redmi|\ypoco\y|realme|oneplus|\yvivo\y|oppo|infinix|tecno|\yitel\y|symphony|feature phone)' or p ~ '(smartphone|feature phone)' then 'phone'
    when t ~ '(laptop|notebook|macbook|chromebook|thinkpad|ideapad|vivobook|zenbook)' or p ~ '(laptop|notebook)' then 'laptop'
    when t ~ '(\ytablet|\yipad|galaxy tab|redmi pad)' then 'tablet'
    when t ~ '(smart ?watch|fitness band|smart band|\ywatch\y)' then 'wearable'
    when t ~ '(\ytv\y|television|smart tv|android tv|\yled tv)' or p ~ '(television|\ytv\y)' then 'tv'
    when t ~ '(monitor)' or p ~ 'monitor' then 'monitor'
    when t ~ '(camera|dslr|gopro|cctv|dash ?cam|\ylens\y|drone|tripod)' or p ~ '(camera|cctv)' then 'camera'
    when t ~ '(gaming|gamepad|joystick|controller|playstation|\yps[45]\y|xbox|nintendo|console)' or p ~ 'gaming' then 'gaming'
    when t ~ '(refrigerator|\yfridge|freezer|air ?condition|\yac\y|washing machine|\ywasher\y|microwave|\yoven\y|rice cooker|blender|\yfan\y|\yiron\y|geyser|water heater|vacuum|air fryer|cooker|induction|kettle|toaster|juicer|chimney|\yhob\y|purifier|dispenser|heater|humidifier|trimmer|shaver|hair dryer|straightener|\ysplit\y)' or p ~ '(appliance|refrigerator|air condition)' then 'appliance'
    when t ~ '(router|modem|wi-?fi|access point|network|ethernet|gigabit|\ypoe\y|extender|\yonu\y|\yolt\y|tp-link|mercusys)' or p ~ '(router|network)' then 'networking'
    when t ~ '(printer|toner|cartridge|scanner|\yink\y|projector|photocopier)' or p ~ '(printer|projector)' then 'printer'
    when t ~ '(\yssd\y|\yhdd\y|hard ?disk|pen ?drive|flash drive|memory card|micro ?sd|portable drive|\ynvme\y|external drive)' or p ~ '(storage|memory card)' then 'storage'
    else 'electronics_other' end
  when 'home' then case
    when t ~ '(paperback|jersey|perfume|shampoo)' or (t ~ '\ybook\y' and t !~ 'book ?(shelf|case|rack)') then 'nonbeauty'
    when t ~ '(sofa|couch|settee|recliner|\ybed\y|bunk|mattress|wardrobe|almirah|cupboard|dressing|bedside|cabinet|shoe rack|shelf|bookcase|\yrack\y|\ytable\y|\ychair\y|stool|\ydesk\y|bench|\ydiwan)' or p ~ '(furniture|sofa|bedroom|living|dining|office)' then 'furniture'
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
    when t ~ '(\yled\y|\ylight\y|lamp|\yphone|earbuds|\ybuds\y|charger|cable|speaker|headphone|\ycase\y|jersey|\yshirt|\ybag\y|toy\y|\yfan\y)' or p ~ '(electronic|fashion|sports|furniture|home decor|lamp|computer|microphone|phone|\ylight|kitchen|baby care)' then 'nonbeauty'
    when p ~ '(hair|beauty|personal care|oral|men.s care|skin|handwash|hand wash|shav|deodorant|cosmetic|makeup)' or t ~ '(\yhair\y|veet|shampoo|conditioner|toothpaste|face wash|lotion|\ycream\y.*skin|deodorant|razor|lipstick|hair oil|perfume)' then 'personal'
    when t ~ '(detergent|soap\y|cleaner|dish|tissue|toilet|bleach|harpic|\yvim\y|\ymop\y|broom|garbage|trash|napkin|diaper|freshener|freshner|insect|mosquito|phenyl|\ysurf\y|handwash|antiseptic|dettol|savlon)' or p ~ '(household|cleaning|laundry|home care|dishwash)' then 'household'
    when t ~ '(rice|\ychal\y|atta|flour|maida|\ydal\y|lentil|sugar|salt|\yoil\y|ghee|spice|masala|turmeric|chili|chilli|cumin|noodles|pasta|semolina|suji|oats|cereal|honey|\yjam\y|sauce|ketchup|pickle|vinegar)' or p ~ '(staple|cooking|spice|\yoil|rice|\ydal)' then 'staples'
    when t ~ '(biscuit|chips|chocolate|candy|snack|cookie|cracker|\ynuts?\y|dates|wafer|popcorn|namkeen|chanachur|\ycake\y)' or p ~ '(snack|biscuit|confection|chocolate|cookie)' then 'snacks'
    when t ~ '(juice|drink|soda|cola|\ywater\y|\ytea\y|coffee|milk|energy|squash|syrup|lassi|cordial)' or p ~ '(beverage|drink|\ytea\y|coffee)' then 'drinks'
    when t ~ '(butter|cheese|yogh?urt|\ydoi\y|cream|\yegg|paneer|curd|mishti)' or p ~ '(dairy|egg)' then 'dairy'
    when t ~ '(chicken|beef|mutton|fish|prawn|shrimp|\ymeat|sausage|nugget|frozen|kebab|salmon|hilsa|ilish)' or p ~ '(meat|fish|frozen|seafood)' then 'meat_fish'
    when t ~ '(vegetable|fruit|potato|onion|tomato|\yapple\y|banana|mango|orange|grape|garlic|ginger|salad|spinach)' or p ~ '(fresh|vegetable|fruit)' then 'fresh'
    else 'grocery_other' end
  else 'other' end
  from (select lower(coalesce(title,'')) t, lower(coalesce(array_to_string(path,' '),'')) p) x
$$;
