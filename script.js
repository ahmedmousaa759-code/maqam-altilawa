// مقام التلاوة — مكتبة الشيخ محمد صديق المنشاوي

const surahs = [
"الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام",
"الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد",
"إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه",
"الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء",
"النمل","القصص","العنكبوت","الروم","لقمان","السجدة",
"الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر",
"فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف",
"محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم",
"القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر",
"الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق",
"التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن",
"المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ",
"النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق",
"البروج","الطارق","الأعلى","الغاشية","الفجر","البلد",
"الشمس","الليل","الضحى","الشرح","التين","العلق","القدر",
"البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر",
"الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون",
"النصر","المسد","الإخلاص","الفلق","الناس"
];

const list = document.getElementById('surahList');
const search = document.getElementById('search');
const audio = document.getElementById('audio');
const type = document.getElementById('type');
const favoritesBox = document.getElementById('favoriteList');
const favoriteCount = document.getElementById('favoriteCount');
const playingLabel = document.getElementById('playing');
const installButton = document.getElementById('installBtn');

let favorites = loadFavorites();
let currentFiles = {};
let currentSurahNumber = 1;
let installPromptEvent = null;

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem('minshawiFavorites') || '[]');
    if (!Array.isArray(saved)) return [];
    return [...new Set(saved.map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= 114))];
  } catch {
    return [];
  }
}

function saveFavorites() {
  try {
    localStorage.setItem('minshawiFavorites', JSON.stringify(favorites));
  } catch (error) {
    console.warn('تعذر حفظ المفضلة على هذا الجهاز.', error);
  }
}

function makeSurahCard(number, name, isFavorite = false) {
  const card = document.createElement('article');
  card.className = 'surah-card museum-card';

  const info = document.createElement('div');
  info.className = 'surah-info';

  const numberBadge = document.createElement('span');
  numberBadge.className = 'surah-number';
  numberBadge.textContent = String(number).padStart(3, '0');

  const details = document.createElement('div');
  details.className = 'surah-details';
  const title = document.createElement('strong');
  title.textContent = name;
  const subtitle = document.createElement('small');
  subtitle.textContent = `السورة رقم ${number}`;
  details.append(title, subtitle);
  info.append(numberBadge, details);

  const actions = document.createElement('div');
  actions.className = 'surah-actions';

  const playButton = document.createElement('button');
  playButton.type = 'button';
  playButton.dataset.play = String(number);
  playButton.title = `تشغيل سورة ${name}`;
  playButton.setAttribute('aria-label', `تشغيل سورة ${name}`);
  playButton.textContent = '▶';

  const favButton = document.createElement('button');
  favButton.type = 'button';
  favButton.dataset.fav = String(number);
  favButton.title = isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة';
  favButton.setAttribute('aria-label', favButton.title);
  favButton.textContent = isFavorite ? '★' : '☆';

  actions.append(playButton, favButton);
  card.append(info, actions);
  return card;
}

function renderSurahs() {
  if (!list) return;
  const term = search ? search.value.trim() : '';
  const fragment = document.createDocumentFragment();
  let count = 0;

  surahs.forEach((name, index) => {
    if (term && !name.includes(term)) return;
    const number = index + 1;
    fragment.appendChild(makeSurahCard(number, name, favorites.includes(number)));
    count++;
  });

  list.replaceChildren(fragment);
  if (count === 0) list.textContent = 'لم يتم العثور على السورة.';
}

function renderFavorites() {
  if (!favoritesBox) return;
  favoritesBox.replaceChildren();
  if (favoriteCount) {
    favoriteCount.textContent = `عدد السور المفضلة: ${favorites.length}`;
  }

  if (favorites.length === 0) {
    favoritesBox.textContent = 'لم تضف أي سورة للمفضلة بعد.';
    return;
  }

  const fragment = document.createDocumentFragment();
  [...favorites].sort((a, b) => a - b).forEach(number => {
    fragment.appendChild(makeSurahCard(number, surahs[number - 1], true));
  });
  favoritesBox.appendChild(fragment);
}

function toggleFavorite(number) {
  if (favorites.includes(number)) {
    favorites = favorites.filter(item => item !== number);
  } else {
    favorites.push(number);
  }
  saveFavorites();
  renderSurahs();
  renderFavorites();
}

async function getAudioFile(number) {
  const style = type ? type.value : 'murattal';

  if (!currentFiles[style]) {
    const response = await fetch('https://www.mp3quran.net/api/v3/reciters?language=ar');
    if (!response.ok) throw new Error('تعذر تحميل قائمة القراء.');
    const data = await response.json();
    const reciters = Array.isArray(data.reciters) ? data.reciters : [];
    const reciter = reciters.find(item => (item.name || '').includes('المنشاوي'));
    if (!reciter) throw new Error('لم يتم العثور على الشيخ المنشاوي في دليل القراء.');

    const moshafList = Array.isArray(reciter.moshaf) ? reciter.moshaf : [];
    const read = moshafList.find(item => {
      const name = item.name || '';
      return style === 'murattal' ? name.includes('مرتل') : name.includes('مجود');
    });
    if (!read || !read.server) throw new Error('نوع التلاوة غير متاح حاليًا.');
    currentFiles[style] = read;
  }

  const read = currentFiles[style];
  const numberText = String(number).padStart(3, '0');
  return read.server + numberText + '.mp3';
}

async function playSurah(number, name) {
  if (!Number.isInteger(number) || number < 1 || number > 114) return;
  currentSurahNumber = number;
  const safeName = name || surahs[number - 1];
  if (playingLabel) playingLabel.textContent = `جارٍ تحميل سورة ${safeName}...`;

  try {
    const url = await getAudioFile(number);
    audio.src = url;
    await audio.play();
    if (playingLabel) playingLabel.textContent = `سورة ${safeName} — الشيخ المنشاوي`;
  } catch (error) {
    if (playingLabel) playingLabel.textContent = 'تعذر تشغيل السورة';
    alert(`${error.message || 'حدث خطأ أثناء التشغيل.'} تأكد من اتصال الإنترنت.`);
  }
}

function playRelative(step) {
  let next = currentSurahNumber + step;
  if (next > 114) next = 1;
  if (next < 1) next = 114;
  playSurah(next, surahs[next - 1]);
}

// Delegated actions: library and favorites.
document.addEventListener('click', event => {
  const playButton = event.target.closest('[data-play]');
  const favButton = event.target.closest('[data-fav]');

  if (playButton) {
    const number = Number(playButton.dataset.play);
    if (number >= 1 && number <= 114) playSurah(number, surahs[number - 1]);
    return;
  }

  if (favButton) {
    const number = Number(favButton.dataset.fav);
    if (number >= 1 && number <= 114) toggleFavorite(number);
  }
});

if (search) search.addEventListener('input', renderSurahs);
if (type) {
  type.addEventListener('change', () => {
    audio.pause();
    audio.removeAttribute('src');
    if (playingLabel) playingLabel.textContent = 'اختر سورة للاستماع';
  });
}

const prevButton = document.getElementById('prevBtn');
const nextButton = document.getElementById('nextBtn');
if (prevButton) prevButton.addEventListener('click', () => playRelative(-1));
if (nextButton) nextButton.addEventListener('click', () => playRelative(1));
if (audio) audio.addEventListener('ended', () => playRelative(1));

// Day / night theme.
const themeButton = document.getElementById('themeBtn');
function updateThemeButton() {
  if (!themeButton) return;
  const light = document.body.classList.contains('light-mode');
  themeButton.textContent = light ? '🌙 الوضع الليلي' : '☀️ الوضع النهاري';
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.content = light ? '#eee5d0' : '#0c251b';
}

try {
  if (localStorage.getItem('museumTheme') === 'light') {
    document.body.classList.add('light-mode');
  }
} catch {}
updateThemeButton();
if (themeButton) {
  themeButton.addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    try { localStorage.setItem('museumTheme', isLight ? 'light' : 'dark'); } catch {}
    updateThemeButton();
  });
}

// Featured selections.
const selectionSection = document.getElementById('selections');
if (selectionSection) {
  selectionSection.addEventListener('click', event => {
    const button = event.target.closest('[data-museum-surah]');
    if (!button) return;
    const number = Number(button.dataset.museumSurah);
    if (!Number.isInteger(number) || number < 1 || number > 114) return;
    playSurah(number, surahs[number - 1]);
    audio.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

// PWA installation prompt (supported Chromium browsers).
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPromptEvent = event;
  if (installButton) installButton.hidden = false;
});

if (installButton) {
  installButton.addEventListener('click', async () => {
    if (!installPromptEvent) {
      alert('للتثبيت: افتح قائمة المتصفح واختر «تثبيت مقام التلاوة» أو «إضافة إلى الشاشة الرئيسية».');
      return;
    }
    installPromptEvent.prompt();
    await installPromptEvent.userChoice;
    installPromptEvent = null;
    installButton.hidden = true;
  });
}

window.addEventListener('appinstalled', () => {
  if (installButton) installButton.hidden = true;
  installPromptEvent = null;
});

// Cache the app shell for offline opening. Audio streaming still needs internet.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(error => {
      console.warn('تعذر تسجيل خدمة التطبيق:', error);
    });
  });
}

renderSurahs();
renderFavorites();
