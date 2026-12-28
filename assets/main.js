(() => {
  const cn = document.documentElement.lang === 'zh-CN';
  const one = (q) => document.querySelector(q);
  const many = (q) => [...document.querySelectorAll(q)];
  const toggle = one('.toggle'), nav = one('#nav'), language = one('.language');
  const target = language.getAttribute('href');
  const anchors = many('nav a').map(a => [a,one(a.hash)]);
  const preferences = new URLSearchParams(location.search);
  const views = many('.model-control button');
  const filters = many('.filters button'), rows = many('.publication');
  const view = views.find(b => b.dataset.view === preferences.get('view')) || views[0];
  const filter = filters.find(b => b.dataset.tag === preferences.get('papers')) || filters[0];

  function menu(open=false) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open',open);
  }
  toggle.addEventListener('click', () => menu(!nav.classList.contains('open')));
  document.addEventListener('click', e => {
    if (!toggle.contains(e.target)) menu();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      menu();
      toggle.focus();
    }
  });
  document.addEventListener('focusin',e => {
    if (!nav.contains(e.target) && !toggle.contains(e.target)) menu();
  });
  let active;
  function updateLanguageLink() {
    const params = new URLSearchParams();
    const model = views.find(b => b.getAttribute('aria-pressed') === 'true');
    const papers = filters.find(b => b.getAttribute('aria-pressed') === 'true');
    if (model !== views[0]) params.set('view',model.dataset.view);
    if (papers !== filters[0]) params.set('papers',papers.dataset.tag);
    const query = params.toString();
    language.href = target + (query ? '?' + query : '') + (active.hash === '#about' ? '' : active.hash);
  }
  function highlight() {
    const last = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
    const position = one('.bar').offsetHeight + Math.min(innerHeight*.16,135);
    let current = anchors[0][0];
    for (const [link,sec] of anchors) {
      if (sec.getBoundingClientRect().top < position || last) current = link;
    }
    if (last) {
      const requested = anchors.find(([link, sec]) =>
        link.hash === location.hash && sec.getBoundingClientRect().top >= one('.bar').offsetHeight - 2
      );
      if (requested) current = requested[0];
    }
    if (current !== active) {
      active?.removeAttribute('aria-current');
      active = current;
      current.setAttribute('aria-current','location');
      updateLanguageLink();
    }
  }
  window.addEventListener('scroll',highlight,{passive:true});
  window.addEventListener('resize',highlight);
  window.addEventListener('hashchange',highlight);
  window.addEventListener('load',highlight);
  highlight();

  function setView(btn) {
    for (const option of views) {
      option.setAttribute('aria-pressed',String(option === btn));
      document.getElementById(option.dataset.view).hidden = option !== btn;
    }
    updateLanguageLink();
  }
  function setFilter(btn) {
    for (const b of filters) b.setAttribute('aria-pressed',String(b === btn));
    const tag=btn.dataset.tag;
    for (const row of rows) row.hidden = tag !== 'all' && !row.dataset.cat.split(' ').includes(tag);
    highlight();
    updateLanguageLink();
  }
  for (const btn of views) btn.addEventListener('click', () => setView(btn));
  for (const btn of filters) btn.addEventListener('click', () => setFilter(btn));
  setView(view);
  setFilter(filter);

  const box = one('dialog[aria-labelledby="dialog-title"]'), pre = one('dialog pre'), feedback = one('.status');
  for (const button of many('.cite')) {
    button.addEventListener('click', () => {
      pre.textContent = button.closest('.publication').querySelector('template').content.textContent;
      feedback.textContent = '';
      box.showModal();
      pre.scrollTop = 0;
    });
  }
  one('.open-plot').addEventListener('click', () => one('#plot-dialog').showModal());
  // Only request a movie when the visitor chooses to watch it.
  const film = one('#hrt-video');
  const player = film.querySelector('video');
  const error = film.querySelector('.video-error');
  const chapters = many('#hrt-video [data-seconds]');
  const editions = many('#hrt-video [data-edition]');
  let selected = editions[0];
  let position = 0;
  function syncChapter() {
    let current = chapters[0];
    for (const b of chapters) {
      if (position >= Number(b.dataset.seconds)) current = b;
    }
    for (const b of chapters) {
      if (b === current) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    }
  }
  function playFilm() {
    player.play().catch(() => {
      if (player.error && film.open) error.hidden = false;
    });
  }
  function loadEdition(link, start, playing) {
    selected = link;
    for (const option of editions) {
      if (option === selected) option.setAttribute('aria-current', 'true');
      else option.removeAttribute('aria-current');
    }
    error.hidden = true;
    error.querySelector('a').href = link.href;
    position = start;
    const rate = player.playbackRate;
    player.pause();
    player.preload = 'auto';
    player.src = link.href;
    player.defaultPlaybackRate = rate;
    player.playbackRate = rate;
    if (start) player.currentTime = start;
    syncChapter();
    if (playing) playFilm();
  }
  const plainClick = e => !e.ctrlKey && !e.shiftKey && !e.metaKey && !e.altKey;
  for (const link of many('.open-video, .silent-video')) {
    link.addEventListener('click', e => {
      if (!plainClick(e) || !film.showModal) return;
      e.preventDefault();
      film.showModal();
      loadEdition(editions.find(option => option.href === link.href) || editions[0], 0, true);
    });
  }
  for (const option of editions) {
    option.addEventListener('click', e => {
      if (!plainClick(e)) return;
      e.preventDefault();
      if (option === selected && !player.error) return;
      const start = player.ended ? 0 : (player.readyState ? player.currentTime : position);
      loadEdition(option, start, !player.paused || !!player.error);
    });
  }
  for (const b of chapters) {
    b.addEventListener('click', () => {
      position = Number(b.dataset.seconds);
      player.currentTime = position;
      syncChapter();
      playFilm();
    });
  }
  player.addEventListener('timeupdate', () => {
    if (player.readyState && !player.seeking) {
      position = player.currentTime;
      syncChapter();
    }
  });
  player.addEventListener('error', () => {
    if (film.open && player.hasAttribute('src')) error.hidden = false;
  });
  film.addEventListener('close', () => {
    player.pause();
    player.removeAttribute('src');
    player.preload = 'none';
    player.load();
  });
  for(const dialog of many('dialog')) {
    dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click',e => {
      if(e.target !== dialog) return;
      const r=dialog.getBoundingClientRect();
      if (e.clientX<r.left || e.clientY<r.top || e.clientX>r.right || e.clientY>r.bottom) dialog.close();
    });
  }
  async function copy(node) {
    try {
      await navigator.clipboard.writeText(node.textContent.trim());
      return true;
    } catch {
      const range = new Range();
      range.selectNodeContents(node);
      const s = window.getSelection();
      s.removeAllRanges();
      s.addRange(range);
      try {
        if(document.execCommand('copy')) {
          s.removeAllRanges();
          return true;
        }
      } catch {}
      return false;
    }
  }
  let reset;
  for(const button of many('[data-copy]')) {
    button.addEventListener('click',async () => {
      const citation = button.dataset.copy === 'cite';
      const copied = await copy(citation ? pre : one('.mail-address'));
      const status = citation ? feedback : one('#toast');
      const message = citation ? (cn?'已复制 BibTeX':'BibTeX copied') : (cn?'邮箱地址已复制':'Email address copied');
      status.textContent = copied ? message : (cn?'已选中，请手动复制':'Text selected. Copy it with your keyboard.');
      if(!citation) {
        clearTimeout(reset);
        reset = setTimeout(() => status.textContent='',2600);
      }
    });
  }
})();
