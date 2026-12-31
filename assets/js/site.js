/* Tenesli — sayfa davranışları: dil, arşiv, detay penceresi, menü, görünüm animasyonu */
(function () {
  'use strict';

  const kok = document.documentElement;
  kok.classList.add('js');

  const METIN = window.METIN;
  // one: true olan kayıtlar başta; kalanlar yeniden eskiye
  const ARSIV = (window.ARSIV || []).slice().sort((a, b) => (b.one ? 1 : 0) - (a.one ? 1 : 0) || (b.yil || 0) - (a.yil || 0));
  const OLC = window.OLCULER || {};
  const TASLAK = !!document.querySelector('.taslak-bant');

  // ---------- yardımcılar ----------
  const depoOku = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const depoYaz = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* yok say */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let dil = ilkDil();
  let filtre = 'tumu';
  let acikId = null;

  function ilkDil() {
    const p = new URLSearchParams(location.search).get('dil');
    if (p === 'tr' || p === 'en') return p;
    const d = depoOku('tenesli-dil');
    if (d === 'tr' || d === 'en') return d;
    return (navigator.language || 'tr').toLowerCase().indexOf('tr') === 0 ? 'tr' : 'en';
  }
  const t = (k) => (METIN[dil] && METIN[dil][k]) || METIN.tr[k] || '';
  const sec = (o) => (o == null ? '' : typeof o === 'string' ? o : o[dil] || o.tr || '');

  // ---------- görsel üretimi ----------
  const fotoYol = (ad, g) => `assets/img/${ad}-${g}.jpg`;
  const fotoOlcu = (ad, g) => OLC[fotoYol(ad, g)] || [700, 900];

  function fotoHtml(ad, alt, sizes) {
    const k = fotoOlcu(ad, 700);
    const b = fotoOlcu(ad, 1400);
    const srcset = b[0] > k[0] ? `${fotoYol(ad, 700)} ${k[0]}w, ${fotoYol(ad, 1400)} ${b[0]}w` : `${fotoYol(ad, 700)} ${k[0]}w`;
    return `<img src="${fotoYol(ad, 700)}" srcset="${srcset}" sizes="${sizes}" width="${k[0]}" height="${k[1]}" loading="lazy" decoding="async" alt="${esc(alt)}">`;
  }

  function cizimOlcu(ad) {
    return OLC[`assets/img/cizim/${ad}.png`] || [1000, 1000];
  }

  function cizimHtml(ad, etiket) {
    const [w, h] = cizimOlcu(ad);
    const url = `url(assets/img/cizim/${ad}.png)`;
    return `<span class="cizim" role="img" aria-label="${esc(etiket)}" style="aspect-ratio:${w}/${h};-webkit-mask-image:${url};mask-image:${url}"></span>`;
  }

  // ---------- arşiv ızgarası ----------
  const izgara = document.getElementById('arsiv-izgara');
  const filtreKutu = document.getElementById('arsiv-filtre');

  function filtreCiz() {
    const turler = [];
    ARSIV.forEach((k) => { if (turler.indexOf(k.tur) < 0) turler.push(k.tur); });
    const dugme = (anahtar, yazi, sayi) =>
      `<button type="button" data-filtre="${anahtar}" aria-pressed="${filtre === anahtar}">${esc(yazi)}<span class="sayi">${sayi}</span></button>`;
    filtreKutu.innerHTML = dugme('tumu', t('arsiv.tumu'), ARSIV.length) +
      turler.map((tur) => dugme(tur, t('arsiv.tur.' + tur), ARSIV.filter((k) => k.tur === tur).length)).join('');
  }

  function kartHtml(k) {
    const sayi = (k.gorseller || []).length;
    const gorsel = k.kapakCizim
      ? `<div class="kart-gorsel kart-gorsel--cizim">${cizimHtml(k.kapakCizim, sec(k.baslik))}</div>`
      : `<div class="kart-gorsel">${fotoHtml(k.kapak, sec(k.baslik), '(min-width: 1080px) 30vw, (min-width: 600px) 46vw, 100vw')}</div>`;
    return `<li class="kart${k.genis ? ' kart--genis' : ''}" data-tur="${k.tur}">
      <a class="kart-link" href="#arsiv/${k.id}" data-detay="${k.id}">
        ${gorsel}
        <div class="kart-meta"><span>${esc(t('arsiv.tur.' + k.tur))}</span><span>${k.yil || ''}</span></div>
        <h3 class="kart-baslik">${esc(sec(k.baslik))}</h3>
        <p class="kart-alt">${esc(sec(k.alt))}</p>
        <span class="kart-incele">${esc(t('arsiv.incele'))}<span class="ok-sag" aria-hidden="true"></span><span class="sayi">${sayi} ${esc(t(sayi === 1 ? 'arsiv.gorsel.tek' : 'arsiv.gorsel'))}</span></span>
      </a>
    </li>`;
  }

  function sonrakiHtml() {
    return `<li class="kart kart--sonraki" data-tur="tumu">
      <div class="kart-ic">
        <span class="cizim cizim--tek-kanat" aria-hidden="true"></span>
        <div><h3>${esc(t('arsiv.sonraki.baslik'))}</h3><p>${esc(t('arsiv.sonraki.metin'))}</p></div>
      </div>
    </li>`;
  }

  function arsivCiz() {
    filtreCiz();
    izgara.innerHTML = ARSIV.map(kartHtml).join('') + sonrakiHtml();
    filtreUygula();
  }

  function filtreUygula() {
    izgara.querySelectorAll('.kart').forEach((li) => {
      const tur = li.getAttribute('data-tur');
      li.hidden = !(filtre === 'tumu' || tur === filtre);
    });
    filtreKutu.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtre === filtre)));
  }

  filtreKutu.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-filtre]');
    if (!b) return;
    filtre = b.dataset.filtre;
    filtreUygula();
  });

  // ---------- detay penceresi ----------
  const detay = document.getElementById('detay');
  const govde = document.getElementById('detay-govde');
  let oncekiOdak = null;

  function detayCiz(id) {
    const k = ARSIV.find((x) => x.id === id);
    if (!k) return false;
    const bilgiler = (k.yil ? [{ anahtar: 'arsiv.yil', deger: String(k.yil) }] : []).concat(k.bilgi || []);
    const tekFoto = (k.gorseller || []).filter((g) => g.foto).length === 1;  // tek fotoğraf varsa tam genişlik
    const galeri = (k.gorseller || []).map((g) => {
      if (g.cizim) {
        const [w, h] = cizimOlcu(g.cizim);
        return `<figure class="galeri-cizim${w / h > 1.4 ? ' galeri-cizim--tam' : ''}">${cizimHtml(g.cizim, sec(g.alt))}</figure>`;
      }
      return `<figure${tekFoto ? ' class="galeri-tam"' : ''}>${fotoHtml(g.foto, sec(g.alt), tekFoto ? '(min-width: 900px) 60vw, 100vw' : '(min-width: 900px) 30vw, 100vw')}<figcaption>${esc(sec(g.alt))}</figcaption></figure>`;
    }).join('');
    govde.innerHTML = `
      <div class="detay-bilgi">
        <div class="kart-meta"><span>${esc(t('arsiv.tur.' + k.tur))}</span><span>${k.yil || ''}</span></div>
        <h2 id="detay-baslik">${esc(sec(k.baslik))}</h2>
        <p class="detay-alt">${esc(sec(k.alt))}</p>
        <p class="detay-ozet">${esc(sec(k.ozet))}</p>
        ${bilgiler.length ? `<dl class="detay-bilgiler">${bilgiler.map((b) => `<div><dt>${esc(t(b.anahtar))}</dt><dd>${esc(sec(b.deger))}</dd></div>`).join('')}</dl>` : ''}
      </div>
      <div class="detay-galeri">${galeri}</div>`;
    return true;
  }

  function detayAc(id, gecmiseEkle) {
    if (!detayCiz(id)) return;
    acikId = id;
    if (!detay.open) {
      oncekiOdak = document.activeElement;
      detay.showModal();
      document.body.classList.add('menu-acik');
    }
    detay.scrollTop = 0;
    if (gecmiseEkle) history.pushState({ detay: id }, '', '#arsiv/' + id);
  }

  function detayKapatIstegi() {
    if (history.state && history.state.detay) {
      history.back(); // popstate pencereyi kapatır
    } else {
      detay.close();
      history.replaceState(null, '', location.pathname + location.search + '#arsiv');
    }
  }

  detay.addEventListener('close', () => {
    acikId = null;
    document.body.classList.remove('menu-acik');
    if (oncekiOdak && oncekiOdak.focus) oncekiOdak.focus({ preventScroll: true });
  });
  detay.addEventListener('cancel', (e) => { e.preventDefault(); detayKapatIstegi(); });
  detay.addEventListener('click', (e) => { if (e.target.closest('[data-kapat]')) detayKapatIstegi(); });

  izgara.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-detay]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    detayAc(a.dataset.detay, true);
  });

  function hashOku() {
    const m = location.hash.match(/^#arsiv\/([\w-]+)$/);
    if (m) detayAc(m[1], false);
    else if (detay.open) detay.close();
  }
  window.addEventListener('popstate', hashOku);

  // ---------- dil ----------
  function dilUygula() {
    kok.lang = dil;
    document.title = t('meta.baslik') + (TASLAK ? (dil === 'tr' ? ' (test sürümü)' : ' (test version)') : '');
    const md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', t('meta.aciklama'));
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      el.dataset.i18nAttr.split(';').forEach((cift) => {
        const [ad, anahtar] = cift.split(':');
        el.setAttribute(ad.trim(), t(anahtar.trim()));
      });
    });
    document.querySelectorAll('.dil button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dil === dil)));
    menuYazi();
    arsivCiz();
    if (acikId) detayCiz(acikId);
  }

  document.querySelectorAll('.dil button').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.dil === dil) return;
      dil = b.dataset.dil;
      depoYaz('tenesli-dil', dil);
      const u = new URL(location.href);
      if (dil === 'tr') u.searchParams.delete('dil'); else u.searchParams.set('dil', dil);
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
      dilUygula();
    });
  });

  // ---------- mobil menü ----------
  const menuDugme = document.querySelector('.menu-ac');
  const mobilMenu = document.getElementById('mobil-menu');

  function menuYazi() {
    const acik = menuDugme.getAttribute('aria-expanded') === 'true';
    menuDugme.querySelector('.menu-ac-yazi').textContent = acik ? t('nav.kapat') : t('nav.menu');
  }
  function menuAyarla(acik) {
    menuDugme.setAttribute('aria-expanded', String(acik));
    mobilMenu.hidden = !acik;
    document.body.classList.toggle('menu-acik', acik);
    menuYazi();
  }
  menuDugme.addEventListener('click', () => menuAyarla(menuDugme.getAttribute('aria-expanded') !== 'true'));
  mobilMenu.addEventListener('click', (e) => { if (e.target.closest('a')) menuAyarla(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !mobilMenu.hidden) menuAyarla(false); });
  window.matchMedia('(min-width: 901px)').addEventListener('change', (m) => { if (m.matches) menuAyarla(false); });

  // ---------- üst çubuk ve bölüm takibi ----------
  const ust = document.getElementById('ust');
  const menuLinkleri = Array.from(document.querySelectorAll('.menu a'));
  const bolumler = [['hikaye', 'hikaye'], ['kimlik', 'hikaye'], ['ada', 'ada'], ['arsiv', 'arsiv'], ['iletisim', 'iletisim']]
    .map(([id, menu]) => ({ el: document.getElementById(id), menu }));

  let bekleyen = false;
  function kaydirma() {
    bekleyen = false;
    ust.classList.toggle('ust--dolu', window.scrollY > 24);
    const cizgi = window.innerHeight * 0.4;
    let aktif = null;
    bolumler.forEach((b) => { if (b.el && b.el.getBoundingClientRect().top < cizgi) aktif = b.menu; });
    menuLinkleri.forEach((a) => {
      if (a.getAttribute('href') === '#' + aktif) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', () => { if (!bekleyen) { bekleyen = true; requestAnimationFrame(kaydirma); } }, { passive: true });

  // ---------- görünüm animasyonu ----------
  const gorunenler = document.querySelectorAll('.gor');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((girdiler) => {
      girdiler.forEach((g) => {
        if (g.isIntersecting) { g.target.classList.add('gorundu'); io.unobserve(g.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    gorunenler.forEach((el) => io.observe(el));
  } else {
    gorunenler.forEach((el) => el.classList.add('gorundu'));
  }

  // ---------- başlat ----------
  dilUygula();
  kaydirma();
  hashOku();
})();
