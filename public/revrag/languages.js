// The languages section: one conversation, and every star you pick carries it on in that star's language.
// After changing any line in an Indian script, run `node fonts.mjs` so the font files include its letters.
// Each language: code, English name, own name, letter "a", font, then three turns of [customer, agent].
const LANGS = [
  ['hi', 'Hindi', 'हिन्दी', 'अ', 'Devanagari', ['मेरा पेमेंट फिर से फेल हो गया।', 'मुझे दिख रहा है। क्या मैं एक बार और कोशिश करूँ?'], ['हाँ, कर दीजिए।', 'हो गया। इस बार पेमेंट पूरा हो गया।'], ['बहुत-बहुत धन्यवाद!', 'खुशी हुई। मेरी क्रिसमस!']],
  ['ta', 'Tamil', 'தமிழ்', 'அ', 'Tamil', ['என் பேமெண்ட் மறுபடியும் ஃபெயில் ஆயிடுச்சு.', 'எனக்குத் தெரியுது. இன்னொரு தடவை முயற்சி பண்ணட்டுமா?'], ['ஆமா, பண்ணுங்க.', 'முடிஞ்சது. இந்த தடவை பேமெண்ட் போயிடுச்சு.'], ['ரொம்ப நன்றி!', 'மகிழ்ச்சி. கிறிஸ்துமஸ் வாழ்த்துகள்!']],
  ['bn', 'Bengali', 'বাংলা', 'অ', 'Bengali', ['আমার পেমেন্ট আবার ফেল হয়ে গেছে।', 'আমি দেখতে পাচ্ছি। আরেকবার চেষ্টা করব?'], ['হ্যাঁ, করুন।', 'হয়ে গেছে। এবার পেমেন্ট হয়েছে।'], ['অনেক ধন্যবাদ!', 'খুশি হলাম। শুভ বড়দিন!']],
  ['te', 'Telugu', 'తెలుగు', 'అ', 'Telugu', ['నా పేమెంట్ మళ్ళీ ఫెయిల్ అయింది.', 'నాకు కనిపిస్తోంది. ఇంకోసారి ప్రయత్నించనా?'], ['అవును, చేయండి.', 'అయిపోయింది. ఈసారి పేమెంట్ పూర్తయింది.'], ['చాలా థాంక్స్!', 'సంతోషం. క్రిస్మస్ శుభాకాంక్షలు!']],
  ['hi-Latn', 'Hinglish', 'Hinglish', 'Aअ', 'Devanagari', ['Mera payment phir se fail ho gaya yaar.', 'Haan, mujhe dikh raha hai. Ek baar aur try karun?'], ['Haan please, kar do.', 'Ho gaya. Is baar payment ho gaya hai.'], ['Thank you so much yaar!', 'Anytime! Merry Christmas!']],
  ['mr', 'Marathi', 'मराठी', 'अ', 'Devanagari', ['माझं पेमेंट पुन्हा फेल झालं.', 'मला दिसतंय. पुन्हा एकदा प्रयत्न करू का?'], ['हो, करा.', 'झालं. या वेळी पेमेंट पूर्ण झालं.'], ['खूप खूप धन्यवाद!', 'आनंद झाला. मेरी ख्रिसमस!']],
  ['kn', 'Kannada', 'ಕನ್ನಡ', 'ಅ', 'Kannada', ['ನನ್ನ ಪೇಮೆಂಟ್ ಮತ್ತೆ ಫೇಲ್ ಆಯ್ತು.', 'ನನಗೆ ಕಾಣಿಸ್ತಿದೆ. ಇನ್ನೊಂದು ಸಲ ಪ್ರಯತ್ನಿಸಲಾ?'], ['ಹೌದು, ಮಾಡಿ.', 'ಆಯ್ತು. ಈ ಸಲ ಪೇಮೆಂಟ್ ಆಗಿದೆ.'], ['ತುಂಬಾ ಥ್ಯಾಂಕ್ಸ್!', 'ಸಂತೋಷ. ಕ್ರಿಸ್ಮಸ್ ಶುಭಾಶಯಗಳು!']],
  ['ml', 'Malayalam', 'മലയാളം', 'അ', 'Malayalam', ['എന്റെ പേയ്മെന്റ് വീണ്ടും ഫെയിലായി.', 'എനിക്ക് കാണാം. ഒന്നുകൂടി ശ്രമിക്കട്ടെ?'], ['ശരി, ചെയ്തോളൂ.', 'കഴിഞ്ഞു. ഇത്തവണ പേയ്മെന്റ് നടന്നു.'], ['ഒരുപാട് നന്ദി!', 'സന്തോഷം. ക്രിസ്മസ് ആശംസകൾ!']],
  ['gu', 'Gujarati', 'ગુજરાતી', 'અ', 'Gujarati', ['મારું પેમેન્ટ ફરીથી ફેલ થયું.', 'મને દેખાય છે. ફરી એક વાર પ્રયત્ન કરું?'], ['હા, કરી દો.', 'થઈ ગયું. આ વખતે પેમેન્ટ પૂરું થયું.'], ['ખૂબ ખૂબ આભાર!', 'આનંદ થયો. મેરી ક્રિસમસ!']],
  ['pa', 'Punjabi', 'ਪੰਜਾਬੀ', 'ਅ', 'Gurmukhi', ['ਮੇਰੀ ਪੇਮੈਂਟ ਫਿਰ ਫੇਲ੍ਹ ਹੋ ਗਈ।', 'ਮੈਨੂੰ ਦਿਖ ਰਿਹਾ ਹੈ। ਇੱਕ ਵਾਰ ਹੋਰ ਕੋਸ਼ਿਸ਼ ਕਰਾਂ?'], ['ਹਾਂ ਜੀ, ਕਰ ਦਿਓ।', 'ਹੋ ਗਿਆ। ਇਸ ਵਾਰ ਪੇਮੈਂਟ ਪੂਰੀ ਹੋ ਗਈ।'], ['ਬਹੁਤ ਬਹੁਤ ਧੰਨਵਾਦ!', 'ਖੁਸ਼ੀ ਹੋਈ। ਮੈਰੀ ਕ੍ਰਿਸਮਸ!']],
  ['or', 'Odia', 'ଓଡ଼ିଆ', 'ଅ', 'Oriya', ['ମୋ ପେମେଣ୍ଟ ପୁଣି ଫେଲ୍ ହୋଇଗଲା।', 'ମୁଁ ଦେଖିପାରୁଛି। ଆଉ ଥରେ ଚେଷ୍ଟା କରିବି କି?'], ['ହଁ, କରନ୍ତୁ।', 'ହୋଇଗଲା। ଏଥର ପେମେଣ୍ଟ ହୋଇଗଲା।'], ['ବହୁତ ଧନ୍ୟବାଦ!', 'ଖୁସି ଲାଗିଲା। ଶୁଭ ବଡ଼ଦିନ!']],
  ['en', 'English', 'English', 'A', null, ['My payment failed again.', 'I can see it. Shall I try once more?'], ['Yes, please do.', 'Done. It went through this time.'], ['Thank you so much!', 'Happy to help. Merry Christmas!']],
];
if (typeof module !== 'undefined') module.exports = LANGS;
else (() => {
  const $ = (s) => document.querySelector(s), box = $('#stars'), log = $('#talk');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
  const english = LANGS.at(-1).slice(5);
  const font = (l) => (l[4] ? `"Funnel Sans","Noto ${l[4]}","Nirmala UI",sans-serif` : 'var(--sans)');
  const { Art, scenes, star: fold } = window.Pixel;
  const PAPER = [[6, 5], [12, 11], [14, 13], [7, 6]], LIT = [10, 9]; // light and dark paper, as palette numbers
  const DROP = [64, 128, 34, 100, 148, 52, 116, 26, 92, 140, 46, 108];
  const sky = { gx: 0, gy: 0 }, art = new Art($('#lang-art'), () => (innerWidth < 821 ? 3 : 4), scenes.night, sky);

  LANGS.forEach((l, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'star'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', l[1]);
    b.style.cssText = `--star-ink:${i % 4 === 1 || i % 4 === 2 ? '#fff' : '#3a139c'};--drop:${DROP[i]}px`;
    b.innerHTML = `<i class="thread"></i><canvas width="26" height="26" aria-hidden="true"></canvas><em lang="${l[0]}"${l[3].length > 1 ? ' class="two"' : ''}>${l[3]}</em><span lang="${l[0]}">${l[2]}</span>`;
    b.querySelector('em').style.fontFamily = b.querySelector('span').style.fontFamily = font(l);
    b.onclick = () => pick(i);
    box.append(b); fold(b.querySelector('canvas'), PAPER[i % 4]);
  });

  const rows = [...log.children];
  let turn = 0, job = 0;
  const hint = ['Pick a star to start talking.', 'Now pick a different star.', 'Switch once more.'];
  const blank = (r, n) => { r.className = 'turn blank'; r.innerHTML = `<p class="hint">${n === turn ? hint[n] : ''}</p>`; };
  // the whole line is in the page at once; only its words fade in, so screen readers get it in one go
  const line = (l, text, en, cls) => `<div class="${cls}"><p class="line" lang="${l[0]}" style='font-family:${font(l)}'>${text.split(' ').map((w) => `<s>${w}</s>`).join(' ')}</p>${l[0] === 'en' ? '' : `<p class="en">${en}</p>`}</div>`;
  async function speak(el, me) {
    el.classList.add('speaking');
    for (const w of el.querySelectorAll('s')) { if (me !== job) break; w.className = 'on'; await wait(105); }
    if (me !== job) el.querySelectorAll('s').forEach((w) => { w.className = 'on'; });
    el.classList.remove('speaking'); el.classList.add('spoken');
  }
  async function pick(i) {
    const me = ++job, l = LANGS[i], n = turn;
    [...box.children].forEach((b, k) => { b.setAttribute('aria-pressed', k === i); b.classList.remove('swing'); fold(b.querySelector('canvas'), k === i ? LIT : PAPER[k % 4]); });
    const star = box.children[i]; void star.offsetWidth; star.classList.add('swing');
    lightUp(star);
    if (box.scrollWidth > box.clientWidth) box.scrollTo({ left: star.offsetLeft - (box.clientWidth - star.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
    turn = (turn + 1) % 3;
    const [c, a] = l[5 + n], [ce, ae] = english[n], r = rows[n];
    rows.forEach((x, k) => { if (k > n) blank(x, k); });
    r.className = 'turn';
    r.innerHTML = `<p class="heard"><canvas width="13" height="13" aria-hidden="true"></canvas>${l[1]}</p>${line(l, c, ce, 'them')}${line(l, a, ae, 'agent-says')}`;
    fold(r.querySelector('canvas'), [9, 8]);
    const [them, says] = [r.querySelector('.them'), r.querySelector('.agent-says')];
    await speak(them, me); await wait(me === job ? 380 : 0); await speak(says, me);
  }
  function lightUp(star) { // the lit star brightens the sky behind it
    const s = art.canvas.getBoundingClientRect(), r = star.querySelector('canvas').getBoundingClientRect();
    sky.gx = r.left - s.left + r.width / 2; sky.gy = r.top - s.top + r.height / 2; if (calm) art.draw();
  }
  const relight = () => { const on = box.querySelector('[aria-pressed=true]'); if (on) lightUp(on); };
  addEventListener('resize', relight); box.addEventListener('scroll', relight, { passive: true });
  rows.forEach(blank);
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); if (!job) pick(0); } }, { threshold: .25 }).observe(log);
})();
