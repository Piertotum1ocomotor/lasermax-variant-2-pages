(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function setup(root) {
    const track = root.querySelector(':scope > .track');
    const prev = root.querySelector('.railNav [data-prev]');
    const next = root.querySelector('.railNav [data-next]');
    const count = root.querySelector('.railNav [data-count]');
    const auto = root.querySelector('.railNav [data-auto]');
    if (!track || !prev || !next || !count || track.children.length < 2) return;

    const cards = [...track.children];
    const size = cards.length;
    const controls = cards.flatMap((card, index) =>
      [card, ...card.querySelectorAll('a, button, input, select, textarea, [tabindex]')]
        .filter(node => node.tabIndex >= 0)
        .map(node => ({ node, index, tabIndex: node.getAttribute('tabindex') }))
    );
    const delay = Number(root.dataset.autoplay);
    const wrap = i => (i + size) % size;
    let first = 0, shown, step, frame, destination = 0, ordered;
    let drag, blockClick = false;
    let playing = !!auto && delay > 0, visible = false, hover = false, timer;

    const nameTrack = !track.hasAttribute('aria-label') && !track.hasAttribute('aria-labelledby');
    if (!root.hasAttribute('role')) root.setAttribute('role', 'group');
    if (track.matches('div:not([role])')) track.setAttribute('role', 'group');

    function schedule() {
      clearTimeout(timer);
      const enabled = playing && !reduced.matches && shown < size;
      if (auto) {
        auto.hidden = reduced.matches || !(delay > 0);
        auto.textContent = enabled ? 'Пауза' : 'Пуск';
        auto.setAttribute('aria-label', enabled ? 'Пауза в смене карточек' : 'Пуск автоматической смены карточек');
      }
      count.setAttribute('aria-live', enabled ? 'off' : 'polite');
      if (enabled && visible && !hover && !document.hidden && !drag) {
        timer = setTimeout(() => move(1, false), delay);
      }
    }

    function pause() {
      playing = false;
      schedule();
    }

    // Reorder the flex items only. Card nodes and their event handlers stay intact.
    function order(start) {
      if (ordered === start) return;
      ordered = start;
      cards.forEach((card, i) => { card.style.order = i < start ? '1' : ''; });
    }

    function settle() {
      cancelAnimationFrame(frame);
      frame = 0;
      first = wrap(first + destination);
      destination = 0;
      order(first);
      track.scrollLeft = 0;
      // Tab visits visible controls only. The full content stays in the accessibility tree.
      for (const { node, index, tabIndex } of controls) {
        if (wrap(index - first) >= shown) node.tabIndex = -1;
        else if (tabIndex === null) node.removeAttribute('tabindex');
        else node.setAttribute('tabindex', tabIndex);
      }
      count.value = (first + 1) + ' / ' + size;
      schedule();
    }

    // When dragging right, place the preceding card just outside the left edge.
    function position(distance) {
      order(distance < 0 ? wrap(first - 1) : first);
      track.scrollLeft = distance < 0 ? step + distance : distance;
    }

    function move(direction, manual = true, from = 0) {
      if (shown >= size || drag) return;
      if (frame) settle();
      if (manual) pause();
      const active = cards.findIndex(card => card.contains(document.activeElement));
      if (active >= 0 && wrap(active - first - direction) >= shown) {
        track.focus({ preventScroll: true });
      }
      destination = direction;
      if (reduced.matches) return settle();
      const start = performance.now();
      const end = direction * step;
      function tick(now) {
        const t = Math.min(1, Math.max(0, (now - start) / 330));
        if (t === 1) return settle();
        position(end + (from - end) * (1 - t) ** 3);
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }

    function layout() {
      drag = null;
      const style = getComputedStyle(track);
      shown = Number(style.getPropertyValue('--shown')) || 1;
      step = (track.clientWidth + (parseFloat(style.columnGap) || 0)) / shown;
      root.toggleAttribute('data-movable', shown < size);
      if (shown < size) {
        track.tabIndex = 0;
        root.setAttribute('aria-roledescription', 'карусель');
        if (nameTrack) track.setAttribute('aria-label', 'Листайте клавишами влево и вправо');
        const i = cards.findIndex(card => card.contains(document.activeElement));
        if (i >= 0 && wrap(i - first - destination) >= shown) {
          first = i;
          destination = 0;
        }
      } else {
        first = destination = 0;
        track.removeAttribute('tabindex');
        root.removeAttribute('aria-roledescription');
        if (nameTrack) track.removeAttribute('aria-label');
      }
      settle();
    }

    prev.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    root.addEventListener('keydown', event => {
      if (event.key === 'Tab' && frame) settle();
      if (shown >= size || event.altKey || event.metaKey || event.ctrlKey ||
          event.target.closest('input, textarea, select, [contenteditable]')) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    root.addEventListener('focusin', event => {
      if (event.target !== auto || event.target.matches(':focus-visible')) pause();
      const i = cards.findIndex(card => card.contains(event.target));
      if (i >= 0 && wrap(i - first) >= shown) {
        first = i;
        destination = 0;
        settle();
      }
    });

    track.addEventListener('dragstart', event => event.preventDefault());
    track.addEventListener('pointerdown', event => {
      if (shown >= size || !event.isPrimary || event.button !== 0 ||
          event.target.closest('input, textarea, select, [contenteditable]')) return;
      blockClick = false;
      if (frame) settle();
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, offset: 0 };
      event.target.setPointerCapture(drag.id);
      clearTimeout(timer);
    });
    track.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      const dx = drag.x - event.clientX;
      const dy = drag.y - event.clientY;
      if (!blockClick) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
        blockClick = true;
        if (Math.abs(dy) >= Math.abs(dx)) {
          drag = null;
          schedule();
          return;
        }
        pause();
      }
      drag.offset = Math.min(step, Math.max(-step, dx));
      if (!reduced.matches) position(drag.offset);
    });
    function release(event) {
      if (drag?.id !== event.pointerId) return;
      const { offset } = drag;
      drag = null;
      if (!blockClick) return schedule();
      const advance = event.type === 'pointerup' && Math.abs(offset) >= Math.min(step * .18, 48);
      move(advance ? Math.sign(offset) : 0, true, offset);
    }
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      track.addEventListener(event, release);
    }
    track.addEventListener('click', event => {
      if (!blockClick || !event.detail) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      blockClick = false;
    }, true);

    if (auto) {
      auto.addEventListener('click', () => { playing = !playing; schedule(); });
      root.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') { hover = true; schedule(); }
      });
      root.addEventListener('pointerleave', () => { hover = false; schedule(); });
      document.addEventListener('visibilitychange', schedule);
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        schedule();
      }).observe(track);
    }
    reduced.addEventListener('change', layout);
    const resize = new ResizeObserver(layout);
    resize.observe(track);
    resize.observe(cards[0]);
    layout();
  }

  document.querySelectorAll('[data-slider]').forEach(setup);
})();
