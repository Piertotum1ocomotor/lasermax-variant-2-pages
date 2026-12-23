(() => {
  'use strict';

  // Группы филиалов и контакты.
  const lines = {
    41: {
      tel: '+79303551041',
      label: '8 (930) 355-10-41',
      max: 'https://max.ru/u/f9LHodD0cOJON7ppXsXSVp40ZTUQDKGOO0VcrDKkWzNtGV-2z5ZngFsWRuc'
    },
    42: {
      tel: '+79303551042',
      label: '8 (930) 355-10-42',
      max: 'https://max.ru/u/f9LHodD0cOLs_RHe2T8rnXSm0ZqoMOCjanVfkLie5LcK-jjx5cnAGRlu8xc'
    }
  };
  const cities = [
    ['Архангельск', 'arhangelsk', 42],
    ['Владимир', 'vladimir', 42],
    ['Вологда', 'vologda', 42],
    ['Иваново', 'ivanovo', 41],
    ['Кострома', 'kostroma', 41],
    ['Петрозаводск', 'petrozavodsk', 41],
    ['Рыбинск', 'rybinsk', 41],
    ['Череповец', 'cherepovets', 42],
    ['Ярославль', 'yaroslavl', 42]
  ].map(([name, slug, line]) => ({ name, slug, line: lines[line] }));

  // Разовая цена из #price. Во Владимире берём колонку «1 сеанс» без абонемента.
  const rates = new Map([
    ['Лицо', { title: 'Лицо полностью', regular: 3310, vladimir: 3650 }],
    ['Подмышки', { regular: 1330, vladimir: 1450 }],
    ['Бикини', { title: 'Бикини классическое', regular: 1840, vladimir: 2000 }],
    ['Ноги', { title: 'Ноги полностью', regular: 5690, vladimir: 6250 }],
    ['Руки', { title: 'Руки полностью', regular: 3310, vladimir: 3650 }],
    ['Всё тело', { regular: 11380, vladimir: 12550 }],
    ['Подмышки + бикини', { regular: 3970, vladimir: 4350 }],
    ['Подмышки + бикини + голени', { regular: 6880, vladimir: 7550 }],
    ['Подмышки + бикини + голени + бёдра', { regular: 9550, vladimir: 10500 }]
  ]);
  const rubles = amount => amount.toLocaleString('ru-RU', { useGrouping: true }) + '\u00a0₽';

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (tag === 'button') node.type = 'button';
    if (text) node.textContent = text;
    return node;
  }

  function icon(path) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const shape = document.createElementNS(ns, 'path');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '24');
    svg.setAttribute('height', '24');
    shape.setAttribute('d', path);
    shape.setAttribute('fill', 'none');
    shape.setAttribute('stroke', 'currentColor');
    shape.setAttribute('stroke-width', '1.7');
    shape.setAttribute('stroke-linecap', 'round');
    shape.setAttribute('stroke-linejoin', 'round');
    svg.append(shape);
    return svg;
  }

  function cityChoice(city, className) {
    const link = element('button', className);
    link.dataset.open = 'cities';
    link.dataset.city = city.slug;
    if (className === 'city') {
      link.append(icon('M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM12 12a3 3 0 1 0 0-6 3 3 0 1 0 0 6'));
    }
    link.append(element('span', '', city.name));
    return link;
  }

  const list = document.querySelector('[data-cities]');
  if (list) {
    const links = cities.map(city => cityChoice(city, 'city'));
    list.replaceChildren(...links);
  }

  const cityMenu = document.querySelector('.cityMenu');
  const cityButton = cityMenu.querySelector('.cityPicker');
  const dropdown = document.getElementById('cityDropdown');
  const cityLinks = cities.map(city => {
    const link = cityChoice(city, 'cityChoice');
    link.append(icon('M9 5l7 7-7 7'));
    return link;
  });
  dropdown.append(...cityLinks);

  function setCitiesOpen(open) {
    dropdown.hidden = !open;
    cityButton.setAttribute('aria-expanded', String(open));
    if (open) dropdown.scrollTop = 0;
  }
  cityButton.addEventListener('click', () => setCitiesOpen(dropdown.hidden));
  function closeOutside(event) {
    if (!dropdown.hidden && !cityMenu.contains(event.target)) setCitiesOpen(false);
  }
  document.addEventListener('click', closeOutside);
  document.addEventListener('focusin', closeOutside);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !dropdown.hidden) {
      setCitiesOpen(false);
      cityButton.focus({ preventScroll: true });
    }
  });
  cityMenu.addEventListener('keydown', event => {
    const { key, target } = event;
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return;
    if (dropdown.hidden) {
      if (key === 'Home' || key === 'End') return;
      setCitiesOpen(true);
    }
    event.preventDefault();
    const index = cityLinks.indexOf(target);
    const last = cityLinks.length - 1;
    if (key === 'Home' || (key === 'ArrowDown' && index === last)) cityLinks[0].focus();
    else if (key === 'End' || (key === 'ArrowUp' && index <= 0)) cityLinks[last].focus();
    else cityLinks[index + (key === 'ArrowDown' ? 1 : -1)].focus();
  });

  const nav = document.getElementById('nav');
  const strip = nav.parentElement;
  function updateEdges() {
    const remaining = nav.scrollWidth - nav.offsetWidth - nav.scrollLeft;
    strip.classList.toggle('more-left', nav.scrollLeft > 1);
    strip.classList.toggle('more-right', remaining > 1);
  }
  nav.addEventListener('scroll', updateEdges, { passive: true });
  window.addEventListener('resize', updateEdges, { passive: true });
  document.fonts.ready.then(updateEdges);
  updateEdges();

  const links = Array.from(nav.querySelectorAll('a'));
  const sections = links.map(link => document.querySelector(link.hash));
  let active = -1;
  function updateSection() {
    const offset = strip.getBoundingClientRect().bottom + 34;
    const current = sections.findIndex(section => {
      const rect = section.getBoundingClientRect();
      return rect.top <= offset && rect.bottom > offset;
    });
    if (current === active) return;
    active = current;
    links.forEach((link, index) => {
      if (current === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  let pending = false;
  function trackSection() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; updateSection(); });
  }
  window.addEventListener('scroll', trackSection, { passive: true });
  window.addEventListener('resize', trackSection, { passive: true });
  updateSection();

  // Keep the tapped or focused label visible without moving the page vertically.
  function revealLink(event) {
    const link = event.target.closest('a');
    if (!link || nav.scrollWidth <= nav.clientWidth) return;
    const box = nav.getBoundingClientRect(), target = link.getBoundingClientRect();
    const dx = target.left < box.left + 20 ? target.left - box.left - 20
      : Math.max(0, target.right - box.right + 20);
    if (dx) nav.scrollBy({left:dx, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }
  nav.addEventListener('click', revealLink);
  nav.addEventListener('focusin', event => {
    if (event.target.matches(':focus-visible')) revealLink(event);
  });

  function externalLink(label, href) {
    const link = element('a', 'lm-option', label);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function pricePair(city, rate) {
    const single = city.slug === 'vladimir' ? rate.vladimir : rate.regular;
    return [rubles(single / 2), rubles(single)];
  }

  function studioDetails(city) {
    const details = element('div', 'lm-studio');
    const names = Array.from(document.querySelectorAll('.specialist'))
      .filter(card => card.dataset.city === city.slug)
      .map(card => card.querySelector('strong').textContent);
    if (names.length) details.append(element('p', 'lm-note',
      (names.length === 1 ? 'Мастер — ' : 'Мастера — ') + names.join(', ')));
    const table = element('table', 'lm-tariffs');
    const head = table.createTHead().insertRow();
    for (const label of ['Зона', 'Первый сеанс', 'Обычная цена']) {
      const cell = element('th', '', label);
      cell.scope = 'col';
      head.append(cell);
    }
    const body = table.createTBody();
    for (const [zone, rate] of rates) {
      const row = body.insertRow();
      const [first, regular] = pricePair(city, rate);
      row.append(element('th', '', rate.title || zone), element('td', 'lm-first', first),
        element('td', 'lm-regular', regular));
    }
    details.append(table);
    return details;
  }

  function priceRow(city, link, rate, contact) {
    const row = element('div', 'lm-price-row');
    if (rate) {
      const [first, regular] = pricePair(city, rate);
      link.append(element('span', 'lm-first', first), element('span', 'lm-regular', regular));
      link.setAttribute('aria-label', city.name + '. Первый сеанс ' + first + ', обычный ' + regular + '. Цены и контакты студии');
    }
    contact.setAttribute('aria-label', city.name + ' — связаться со студией');
    contact.append(icon('M21 11a9 9 0 0 1-9 9H3l1.6-4A9 9 0 1 1 21 11ZM8 10h8m-8 4h5'));
    row.append(link, contact);
    return row;
  }

  function chooseCity(title, content, mode, zone, selectedCity) {
    const prices = mode === 'prices';
    const rate = prices && rates.get(zone);
    const booking = mode === 'booking';
    const heading = rate ? rate.title || zone : booking ? 'Запись на процедуру'
      : mode === 'contact' ? 'Контакты студии' : 'Выберите город';
    title.textContent = heading;
    const note = element('p', 'lm-note', 'Если первая процедура не понравится, платить не нужно. Объяснять причину не придётся.');
    if (mode === 'cities') note.textContent = 'Выберите студию, чтобы посмотреть цены и связаться с администратором.';
    if (booking) note.textContent = 'Выберите город, чтобы позвонить или написать в студию.';
    const picker = element('div');
    content.append(note, picker);
    const options = element('div', prices ? 'lm-prices' : 'lm-options');
    if (prices) {
      picker.append(element('p', 'lm-note', rate
        ? 'Расчёт для первого сеанса — 50% от разовой цены без абонемента.'
        : 'Выберите город, чтобы посмотреть цены по зонам.'));
      const head = element('div', 'lm-price-head');
      head.append(element('span', '', 'Город'));
      if (rate) {
        options.classList.add('lm-rates');
        head.append(element('span', 'lm-first', 'Первый'), element('span', 'lm-regular', 'Обычный'));
      }
      head.append(element('span', '', 'Связь'));
      options.append(head);
    }
    picker.append(options);

    function showContact(city, choice, showPrices = false) {
      const offset = content.scrollTop;
      title.textContent = city.name;
      const { label, tel, max } = city.line;
      const local = city.slug === 'vladimir';
      const phone = element('a', 'lm-phone', local ? '+7 (900) 480-00-68' : label);
      phone.href = 'tel:' + (local ? '+79004800068' : tel);
      const chats = element('div', 'lm-chats');
      chats.append(externalLink('Telegram', 'https://t.me/' + tel), externalLink('MAX', max));
      const back = element('button', 'lm-back', prices ? 'Вернуться к ценам' : 'Выбрать другой город');
      back.addEventListener('click', () => {
        title.textContent = heading;
        content.replaceChildren(note, picker);
        content.scrollTop = offset;
        choice.focus();
      });
      const prompt = element('p', 'lm-note', 'Позвоните или напишите администратору, чтобы выбрать дату и время процедуры.');
      content.replaceChildren(prompt);
      if (local) content.append(element('p', 'lm-label', 'Запись в студию'));
      content.append(phone);
      if (local) content.append(element('p', 'lm-label', 'Написать в сеть LaserMax'));
      content.append(chats);
      if (showPrices) content.append(studioDetails(city));
      content.append(back);
      content.scrollTop = 0;
      phone.focus();
    }

    for (const city of cities) {
      const choice = element('button', 'lm-option');
      choice.append(element('span', '', city.name));
      choice.addEventListener('click', () => showContact(city, choice, prices || mode === 'cities'));
      if (prices) {
        const contact = element('button', 'lm-contact');
        contact.addEventListener('click', () => showContact(city, contact));
        options.append(priceRow(city, choice, rate, contact));
      } else {
        options.append(choice);
      }
      if (city.slug === selectedCity) showContact(city, choice, true);
    }
  }

  function openDialog(trigger) {
    const fromMenu = dropdown.contains(trigger);
    if (fromMenu) setCitiesOpen(false);
    const dialog = element('dialog', 'lm-dialog');
    const panel = element('div', 'lm-panel');
    const title = element('h2', 'lm-title');
    title.id = 'lm-dialog-title';
    dialog.setAttribute('aria-labelledby', title.id);
    const close = element('button', 'lm-close');
    close.setAttribute('aria-label', 'Закрыть');
    close.append(icon('M6 6l12 12M18 6 6 18'));
    const content = element('div', 'lm-content');
    panel.append(title, close, content);
    dialog.append(panel);
    chooseCity(title, content, trigger.dataset.open, trigger.dataset.zone?.trim(), trigger.dataset.city);
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      (fromMenu ? cityButton : trigger).focus({ preventScroll: true });
    });
    document.body.append(dialog);
    dialog.showModal();
  }

  document.querySelectorAll('[data-open="prices"],[data-open="cities"],[data-open="contact"],[data-open="booking"]').forEach(trigger => {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', event => {
      event.preventDefault();
      openDialog(trigger);
    });
  });
})();

(() => {
 const header = document.querySelector('header');
 const update = () => header.classList.toggle('fixed', scrollY > 50);
 addEventListener('scroll', update, {passive:true});
 update();
})();
