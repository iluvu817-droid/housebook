/* 냉동 집밥 레시피북 — 서비스 워커
 * 앱 껍데기와 레시피 데이터·사진을 미리 받아 두고, 오프라인에서도 열린다.
 * 파일을 고치면 CACHE 이름을 올리면 새로 받는다.
 */
const CACHE = 'ddiane-freezer-v10';
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './data/recipes.json',
  './fonts/Jua-Regular.woff2',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
];

const IDS = [
  'soy-bulgogi', 'gochujang-jeyuk', 'soy-pork-bulgogi', 'boneless-dakgalbi',
  'soy-jjimdak', 'garlic-chicken-thigh', 'tteokgalbi', 'hambak-steak',
  'tomato-meatballs', 'homemade-donkatsu', 'chadol-sukju', 'pad-krapow',
  'duck-jumulleok', 'gungjung-tteokbokki', 'chuck-steak-portion', 'garlic-scape-butter-jangjorim',
  'pork-rib-deopbap', 'four-sauce-chicken', 'chicken-breast-steak', 'baek-sundae-bokkeum',
  'gochujapchae', 'cheongyang-garlic-dakbong', 'beef-radish-soup', 'beef-miyeokguk',
  'hwangtae-radish-soup', 'pork-kimchi-jjigae', 'spinach-doenjang-guk', 'dakgomtang',
  'ugeoji-doenjang-guk', 'zucchini-doenjang-base', 'yukgaejang', 'cod-radish-soup',
  'bajirak-suljjim', 'spam-budae', 'zucchini-gochujang-jjigae', 'gamja-ongsimi-guk',
  'bajirak-miyeokguk', 'siraegi-guk', 'ureong-doenjang-jjigae', 'miso-doenjang-guk',
  'ojingeo-mutguk', 'eomuk-tang', 'sundaeguk', 'gamjatang',
  'haemu-tang', 'shabu-shabu', 'bulgogi-jeongol', 'nakgopsae',
  'motsu-nabe', 'malatang', 'tomato-nabe', 'kimchi-bokkeumbap',
  'beef-veg-bokkeumbap', 'shrimp-egg-bokkeumbap', 'dakgalbi-bokkeumbap', 'mushroom-bulgogi-deopbap',
  'beef-mushroom-jumeokbap', 'soy-chicken-deopbap', 'goguma-broccoli', 'tuna-cupbap',
  'yubu-jorim', 'pita-cheese-hotteok', 'pita-cheese-pocket', 'chicken-pizza-burrito',
  'chicken-tortilla-wrap', 'tteokgalbi-snackwrap', 'tteokgalbi-deopbap', 'spam-mayo-deopbap',
  'basil-tenderloin-poke', 'spam-onigirazu', 'frozen-spaghetti-mealprep', 'kongnamul-sotbap',
  'chadol-naengi-sotbap', 'myeongnan-gaji-sotbap', 'jeonbok-beoseot-sotbap', 'ugeoji-dubu-doenjang-sotbap',
  'muneo-miyeokjulgi-sotbap', 'bibimbap-kit', 'janchi-guksu-kit', 'gimbap-kit',
  'open-toast', 'mushroom-cream-gnocchi', 'miso-ramen', 'memil-soba',
  'maze-soba', 'chadol-jjamppong', 'tuna-mayo-jumeokbap', 'jeonju-bibim-jumeokbap',
  'spicy-eomuk-jumeokbap', 'ham-musubi', 'ham-veg-bokkeumbap', 'junghwa-bokkeumbap',
  'modum-gimbap', 'spicy-garlic-shrimp-poke', 'wasabi-tuna-poke', 'yuja-bulgogi-soba-poke',
  'muneo-miyeok-poke', 'tofu-yubu-poke', 'myeongnan-avocado-poke', 'anchovy-cappellini-salad',
  'chicken-tender-corn-salad', 'honey-garlic-chicken-lemon-salad', 'morning-starter-smoothie', 'energy-boost-smoothie',
  'gut-cleanse-smoothie', 'skin-beauty-smoothie', 'antioxidant-abc-juice', 'eye-health-smoothie',
  'hair-loss-smoothie', 'mackerel-radish-jorim', 'spanish-mackerel-gui', 'flounder-radish-jorim',
  'stir-fried-squid', 'garlic-shrimp', 'cod-jeon', 'salmon-papillote',
  'cream-shrimp', 'non-fried-chili-shrimp', 'samchi-jjim', 'menbosha',
  'beef-jangjorim', 'burdock-jorim', 'lotus-jorim', 'zucchini-jeon',
  'chive-seafood-jeon', 'beef-tofu-wanja', 'shiitake-beef-bokkeum', 'ratatouille-mealprep',
  'spam-mapo-tofu', 'kimchi-jeon-cube', 'jjajo', 'bacon-veg-roll',
  'dubu-gang-doenjang', 'bacon-broccoli-bokkeum', 'shiitake-butter-bokkeum', 'gochujang-tteok',
  'maesaengi-jeon', 'dubu-gangjeong', 'jinmichae-bokkeum', 'chickpea-jorim',
  'kongnamul-eomuk-japchae', 'potato-salad', 'kabocha-salad', 'crab-egg-salad',
  'goguma-corn-cheese-salad', 'guacamole', 'hummus', 'steamed-veg-salad',
  'pork-curry', 'jjajang-sauce', 'bolognese-sauce', 'kabocha-soup',
  'broccoli-soup', 'anchovy-kelp-stock', 'veg-cube', 'beef-soboro',
  'garlic-cube', 'friedrice-veg-cube', 'kabocha-cube', 'beef-veg-stock-cube',
  'shiitake-kelp-stock-cube', 'scallion-chili-cube', 'spinach-clam-block', 'cream-salmon-spinach-block',
  'spicy-seasoning-sauce', 'galbi-seasoning-sauce', 'mat-ganjang', 'bibim-seasoning-sauce',
  'beef-bone-stock', 'vegetable-stock', 'dry-curry', 'myeolchi-bokkeum',
  'baby-chicken-sausage', 'egg-jidan', 'chicken-tender', 'handmade-meatball',
  'gyeran-mari', 'sausage-veg-bokkeum',
];
const MEDIA = IDS.flatMap((id) => [`./assets/img/${id}.jpg`, `./assets/qr/${id}.png`]);

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(
        [...SHELL, ...MEDIA].map((u) =>
          fetch(new Request(u, { cache: 'reload' }))
            .then((res) => (res && res.ok ? c.put(u, res) : null))
            .catch(() => null)
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // 대용량 인쇄용 PDF(약 45MB)는 캐시에 담지 않고 네트워크에서 바로 흘린다
  if (url.pathname.toLowerCase().endsWith('.pdf')) return;

  // 페이지 이동은 네트워크 우선, 실패하면 캐시된 index
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // 데이터는 네트워크 우선(최신 레시피 반영), 나머지는 캐시 우선
  if (url.pathname.endsWith('/data/recipes.json')) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => hit))
  );
});
