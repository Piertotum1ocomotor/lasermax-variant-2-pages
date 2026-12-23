(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (!Element.prototype.animate) return;
  const curve = 'cubic-bezier(.2,.75,.25,1)';

  // Keep native keyboard and screen reader behavior when motion is disabled.
  for (const box of document.querySelectorAll('details')) {
    const head = box.querySelector('summary');
    let running;
    let target = box.open;
    function finish() {
      box.open = target;
      box.style.removeProperty('overflow');
      running = undefined;
    }
    head.addEventListener('click', e => {
      if (reduce.matches) return;
      e.preventDefault();
      target = !(running ? target : box.open);
      const start = box.getBoundingClientRect().height;
      running?.cancel();
      box.open = target;
      const end = box.getBoundingClientRect().height;
      box.open = true;
      box.style.overflow = 'clip';
      running = box.animate([{height:start+'px'},{height:end+'px'}],{duration:265,easing:curve});
      running.onfinish = finish;
      if (target) box.querySelector('p')?.animate([{opacity:.12},{opacity:1}],{duration:260,easing:'ease-out'});
    });
    reduce.addEventListener('change', () => { if (running) running.finish(); });
  }

  if (!('IntersectionObserver' in window) || reduce.matches) return;
  const watch = new IntersectionObserver(entries => {
    let sequence=0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const node = entry.target;
      watch.unobserve(node);
      if (reduce.matches || entry.boundingClientRect.top < 0 || node.matches(':focus-within')) continue;
      const delay = Math.min(sequence++ * 48,144);
      node.animate([{opacity:.1,translate:'0 14px'}, {opacity:1,translate:'0 0'}],
        {duration:480, delay, easing:curve, fill:'backwards'});
    }
  },{rootMargin:'0px 0px -18px'});
  const selectors = 'main section:not(#home) h2, .zone, .notes article, .benefit, .steps article, .review blockquote, .end h2';
  document.querySelectorAll(selectors).forEach(node => {
    if (node.getBoundingClientRect().top >= innerHeight-10) watch.observe(node);
  });
})();
