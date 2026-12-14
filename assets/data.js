(function (global) {
  "use strict";

  var NUTRIENTS = [
    {
      id: "protein",
      label: "たんぱく質",
      target: 3,
      advice: "体をつくる材料になる栄養です。あと少し足せると安心です。"
    },
    {
      id: "veg",
      label: "野菜・食物繊維",
      target: 3,
      advice: "食事の色や種類を増やすと補いやすい項目です。"
    },
    {
      id: "iron",
      label: "鉄分",
      target: 2,
      advice: "赤身の食材や葉もの野菜、大豆製品などで補いやすくなります。"
    },
    {
      id: "calcium",
      label: "カルシウム",
      target: 2,
      advice: "乳製品や大豆製品、海藻などで補いやすくなります。"
    },
    {
      id: "vitc",
      label: "ビタミンC",
      target: 2.5,
      advice: "野菜や果物で、食事全体を豊かにしやすくなります。"
    }
  ];

  var AMOUNTS = [
    { id: "small", label: "少なめ", factor: 0.6 },
    { id: "normal", label: "普通", factor: 1 },
    { id: "large", label: "多め", factor: 1.4 }
  ];

  // points は医療的な正確値ではなく、普通の1食分を「目安ポイント化」した試作用データ。
  var INGREDIENTS = [
    { id: "rice", label: "ご飯", category: "主食", color: "白", points: { protein: 0.3, veg: 0, iron: 0.2, calcium: 0.1, vitc: 0 } },
    { id: "bread", label: "パン", category: "主食", color: "茶", points: { protein: 0.5, veg: 0, iron: 0.2, calcium: 0.2, vitc: 0 } },
    { id: "noodles", label: "麺類", category: "主食", color: "黄", points: { protein: 0.6, veg: 0.1, iron: 0.2, calcium: 0.1, vitc: 0 } },

    { id: "egg", label: "卵", category: "たんぱく質", color: "黄", points: { protein: 2, veg: 0, iron: 0.6, calcium: 0.5, vitc: 0 } },
    { id: "natto", label: "納豆", category: "たんぱく質", color: "茶", points: { protein: 2, veg: 0.3, iron: 1, calcium: 0.8, vitc: 0.2 } },
    { id: "tofu", label: "豆腐", category: "たんぱく質", color: "白", points: { protein: 1.5, veg: 0.2, iron: 0.8, calcium: 1.5, vitc: 0 } },
    { id: "chicken", label: "鶏肉", category: "たんぱく質", color: "赤", points: { protein: 2.5, veg: 0, iron: 0.5, calcium: 0.2, vitc: 0 } },
    { id: "pork", label: "豚肉", category: "たんぱく質", color: "赤", points: { protein: 2.2, veg: 0, iron: 0.4, calcium: 0.2, vitc: 0.1 } },
    { id: "fish", label: "魚", category: "たんぱく質", color: "赤", points: { protein: 2.3, veg: 0, iron: 0.6, calcium: 1, vitc: 0 } },
    { id: "tuna", label: "ツナ缶", category: "たんぱく質", color: "赤", points: { protein: 2, veg: 0, iron: 0.4, calcium: 0.3, vitc: 0 } },

    { id: "milk", label: "牛乳", category: "乳製品", color: "白", points: { protein: 1.2, veg: 0, iron: 0.1, calcium: 2, vitc: 0 } },
    { id: "yogurt", label: "ヨーグルト", category: "乳製品", color: "白", points: { protein: 1.2, veg: 0, iron: 0.1, calcium: 1.8, vitc: 0.2 } },
    { id: "cheese", label: "チーズ", category: "乳製品", color: "黄", points: { protein: 1.5, veg: 0, iron: 0.1, calcium: 2.5, vitc: 0 } },

    { id: "leafy", label: "葉もの野菜", category: "野菜・果物", color: "緑", points: { protein: 0.5, veg: 2, iron: 1.2, calcium: 0.8, vitc: 1.8 } },
    { id: "tomato", label: "トマト", category: "野菜・果物", color: "赤", points: { protein: 0.3, veg: 1.5, iron: 0.2, calcium: 0.3, vitc: 1.8 } },
    { id: "broccoli", label: "ブロッコリー", category: "野菜・果物", color: "緑", points: { protein: 0.8, veg: 2, iron: 0.6, calcium: 0.8, vitc: 2.5 } },
    { id: "carrot", label: "にんじん", category: "野菜・果物", color: "赤", points: { protein: 0.2, veg: 1.5, iron: 0.2, calcium: 0.5, vitc: 1 } },
    { id: "mushroom", label: "きのこ", category: "野菜・果物", color: "茶", points: { protein: 0.5, veg: 1.2, iron: 0.4, calcium: 0.2, vitc: 0.3 } },
    { id: "potato", label: "じゃがいも", category: "野菜・果物", color: "黄", points: { protein: 0.5, veg: 1, iron: 0.4, calcium: 0.2, vitc: 1.2 } },
    { id: "fruit", label: "果物", category: "野菜・果物", color: "黄", points: { protein: 0.3, veg: 0.8, iron: 0.2, calcium: 0.3, vitc: 2 } },
    { id: "seaweed", label: "わかめ・海藻", category: "野菜・果物", color: "緑", points: { protein: 0.5, veg: 1.5, iron: 1, calcium: 1.5, vitc: 0.2 } }
  ];

  var SAMPLES = [
    {
      id: "sample-ramen",
      label: "インスタントラーメンだけ",
      description: "麺が中心の食事",
      items: { noodles: "large" }
    },
    {
      id: "sample-karaage",
      label: "唐揚げ＋ご飯",
      description: "肉とご飯が中心の食事",
      items: { rice: "normal", chicken: "large" }
    },
    {
      id: "sample-curry",
      label: "カレーライス",
      description: "具材入りのカレーとご飯",
      items: { rice: "large", pork: "normal", carrot: "normal", potato: "normal" }
    },
    {
      id: "sample-natto",
      label: "納豆ご飯＋豆腐とわかめの味噌汁",
      description: "大豆製品と海藻のある食事",
      items: { rice: "normal", natto: "normal", tofu: "normal", seaweed: "normal" }
    },
    {
      id: "sample-breakfast",
      label: "パン＋目玉焼き＋牛乳",
      description: "軽めの朝食",
      items: { bread: "normal", egg: "normal", milk: "normal" }
    }
  ];

  // 提案レシピ。points は、不足栄養を補う目安としての内部スコア材料。
  var RECIPES = [
    {
      id: "cheese",
      name: "チーズ",
      minutes: 0,
      type: "そのまま",
      ingredients: ["チーズ"],
      steps: ["そのまま食べるだけです。コンビニやスーパーで買えるもので十分です。"],
      points: { protein: 1.5, veg: 0, iron: 0.1, calcium: 2.5, vitc: 0 },
      avoids: ["dairy"]
    },
    {
      id: "milk",
      name: "牛乳1杯",
      minutes: 0,
      type: "そのまま",
      ingredients: ["牛乳"],
      steps: ["コップ1杯を食事と一緒に飲みます。"],
      points: { protein: 1.2, veg: 0, iron: 0.1, calcium: 2, vitc: 0 },
      avoids: ["dairy"]
    },
    {
      id: "yogurt",
      name: "ヨーグルト",
      minutes: 0,
      type: "そのまま",
      ingredients: ["ヨーグルト"],
      steps: ["そのまま食べます。果物があれば一緒にどうぞ。"],
      points: { protein: 1.2, veg: 0, iron: 0.1, calcium: 1.8, vitc: 0.2 },
      avoids: ["dairy"]
    },
    {
      id: "yogurt-fruit",
      name: "ヨーグルトと果物",
      minutes: 0,
      type: "そのまま",
      ingredients: ["ヨーグルト", "果物"],
      steps: ["ヨーグルトに果物をのせるだけで完成です。"],
      points: { protein: 1.5, veg: 0.8, iron: 0.3, calcium: 2, vitc: 2 },
      avoids: ["dairy"]
    },
    {
      id: "boiled-egg-store",
      name: "コンビニのゆで卵",
      minutes: 0,
      type: "買う",
      ingredients: ["ゆで卵"],
      steps: ["買ってそのまま食べます。自宅でゆでる場合は8分ほどが目安です。"],
      points: { protein: 2, veg: 0, iron: 0.5, calcium: 0.5, vitc: 0 },
      avoids: ["egg"]
    },
    {
      id: "natto",
      name: "納豆（そのまま）",
      minutes: 0,
      type: "そのまま",
      ingredients: ["納豆"],
      steps: ["タレとからしを混ぜて、そのまま添えます。"],
      points: { protein: 2, veg: 0.3, iron: 1, calcium: 0.8, vitc: 0.2 },
      avoids: ["soy"]
    },
    {
      id: "saba-can",
      name: "サバ缶",
      minutes: 0,
      type: "そのまま",
      ingredients: ["サバ缶"],
      steps: ["缶を開けてそのまま添えます。温めるとさらに食べやすいです。"],
      points: { protein: 2.3, veg: 0, iron: 0.6, calcium: 1, vitc: 0 },
      avoids: ["fish"]
    },
    {
      id: "mini-tomato",
      name: "ミニトマト",
      minutes: 0,
      type: "そのまま",
      ingredients: ["ミニトマト"],
      steps: ["洗ってそのまま食べます。"],
      points: { protein: 0.3, veg: 1.5, iron: 0.2, calcium: 0.3, vitc: 1.8 },
      avoids: []
    },
    {
      id: "fruit",
      name: "果物",
      minutes: 0,
      type: "そのまま",
      ingredients: ["みかん、キウイ、りんごなど好きな果物"],
      steps: ["皮をむいて、そのまま食べます。"],
      points: { protein: 0.3, veg: 0.8, iron: 0.2, calcium: 0.3, vitc: 2 },
      avoids: []
    },
    {
      id: "frozen-broccoli",
      name: "冷凍ブロッコリー",
      minutes: 0,
      type: "そのまま",
      ingredients: ["冷凍ブロッコリー"],
      steps: ["表示どおりに電子レンジで解凍して添えます。"],
      points: { protein: 0.8, veg: 2, iron: 0.6, calcium: 0.8, vitc: 2.5 },
      avoids: []
    },
    {
      id: "tuna-tomato",
      name: "ツナ缶とトマト",
      minutes: 2,
      type: "そのまま",
      ingredients: ["ツナ缶", "トマト"],
      steps: ["ツナ缶を開け、切ったトマトと一緒に皿に盛ります。"],
      points: { protein: 2.3, veg: 1.5, iron: 0.6, calcium: 0.6, vitc: 1.8 },
      avoids: ["fish"]
    },
    {
      id: "cold-tofu",
      name: "冷奴",
      minutes: 2,
      type: "作る",
      ingredients: ["豆腐", "しょうゆ"],
      steps: ["豆腐を食べやすい大きさに切り、しょうゆを少しだけかけます。"],
      points: { protein: 1.5, veg: 0.2, iron: 0.8, calcium: 1.5, vitc: 0 },
      avoids: ["soy"]
    },
    {
      id: "carrot-sticks",
      name: "にんじんスティック",
      minutes: 2,
      type: "そのまま",
      ingredients: ["にんじん"],
      steps: ["にんじんを細長く切って添えます。ディップはなしでも大丈夫です。"],
      points: { protein: 0.2, veg: 1.5, iron: 0.2, calcium: 0.5, vitc: 1 },
      avoids: []
    },
    {
      id: "spinach-ohitashi",
      name: "ほうれん草のおひたし",
      minutes: 5,
      type: "作る",
      ingredients: ["ほうれん草（または冷凍ほうれん草）", "しょうゆ"],
      steps: [
        "ほうれん草を電子レンジ用容器に入れ、表示時間どおり加熱します。",
        "水気を軽く絞り、しょうゆを少しだけかけます。"
      ],
      points: { protein: 0.5, veg: 2, iron: 1.2, calcium: 0.8, vitc: 1.8 },
      avoids: []
    },
    {
      id: "mushroom-range",
      name: "きのこのレンジ蒸し",
      minutes: 5,
      type: "作る",
      ingredients: ["きのこ", "しょうゆ"],
      steps: [
        "きのこを耐熱容器に入れ、ふんわりラップをして電子レンジで加熱します。",
        "しょうゆを少しだけかけて混ぜます。"
      ],
      points: { protein: 0.5, veg: 1.2, iron: 0.4, calcium: 0.2, vitc: 0.3 },
      avoids: []
    },
    {
      id: "wakame-soup",
      name: "わかめスープ",
      minutes: 5,
      type: "作る",
      ingredients: ["わかめ", "水", "味噌または鶏ガラスープの素"],
      steps: [
        "水を沸かし、わかめを戻して入れます。",
        "味噌またはスープの素で味を整えます。"
      ],
      points: { protein: 0.5, veg: 1.5, iron: 1, calcium: 1.5, vitc: 0.2 },
      avoids: []
    },
    {
      id: "potato-range",
      name: "じゃがいものレンジ蒸し",
      minutes: 7,
      type: "作る",
      ingredients: ["じゃがいも", "塩"],
      steps: [
        "じゃがいもを一口大に切り、耐熱容器でラップをして電子レンジで加熱します。",
        "塩を少々ふります。"
      ],
      points: { protein: 0.5, veg: 1, iron: 0.4, calcium: 0.2, vitc: 1.2 },
      avoids: []
    },
    {
      id: "tofu-wakame-miso",
      name: "豆腐とわかめの味噌汁",
      minutes: 8,
      type: "作る",
      ingredients: ["豆腐", "わかめ", "味噌"],
      steps: [
        "鍋のお湯に豆腐とわかめを入れます。",
        "火を止める直前に味噌を溶かします。"
      ],
      points: { protein: 2, veg: 1.7, iron: 1.8, calcium: 3, vitc: 0.2 },
      avoids: ["soy"]
    },
    {
      id: "egg-spinach-soup",
      name: "卵とほうれん草のスープ",
      minutes: 8,
      type: "作る",
      ingredients: ["卵", "ほうれん草", "鶏ガラスープの素"],
      steps: [
        "スープを沸かし、ほうれん草を入れます。",
        "溶き卵を流し入れて、ふんわり混ぜます。"
      ],
      points: { protein: 2.5, veg: 2, iron: 1.8, calcium: 0.8, vitc: 1.8 },
      avoids: ["egg"]
    },
    {
      id: "boiled-egg",
      name: "ゆで卵",
      minutes: 8,
      type: "作る",
      ingredients: ["卵"],
      steps: [
        "卵を水からゆで、沸いてから7〜8分が目安です。",
        "冷水で冷やして殻をむきます。"
      ],
      points: { protein: 2, veg: 0, iron: 0.5, calcium: 0.5, vitc: 0 },
      avoids: ["egg"]
    }
  ];

  var data = {
    nutrients: NUTRIENTS,
    amounts: AMOUNTS,
    ingredients: INGREDIENTS,
    samples: SAMPLES,
    recipes: RECIPES
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = data;
  } else {
    global.APP_DATA = data;
  }
})(typeof window !== "undefined" ? window : globalThis);
