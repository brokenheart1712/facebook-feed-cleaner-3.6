(() => {
  'use strict';

  const DEFAULTS = {
    ads: true,
    suggested: true,
    reels: true,
    nonFriendFollow: true,
    peopleGroupsPages: true
  };

  const HIDE_CLASS = 'fb-clean-feed-hide';
  const ARTICLE_SELECTOR = '[role="article"], [data-pagelet^="FeedUnit_"], [data-testid="fbfeed_story"]';
  const LABELS = {
    ads: new Set(['ad', 'sponsored', 'được tài trợ', 'được quảng cáo', 'quảng cáo', 'paid partnership']),
    suggested: new Set([
      'suggested for you', 'suggested post', 'suggested', 'gợi ý cho bạn',
      'bài viết được đề xuất', 'bài viết gợi ý', 'đề xuất cho bạn',
      'based on your activity', 'because you follow', 'dựa trên hoạt động của bạn'
    ]),
    follow: new Set(['follow', 'theo dõi']),
    reels: new Set(['reels', 'thước phim', 'reels and short videos', 'video reels'])
  };
  const RECOMMENDATIONS = new Set([
    'people you may know', 'những người bạn có thể biết',
    'suggested groups', 'groups you should join', 'nhóm được đề xuất',
    'các nhóm bạn có thể thích', 'pages you may like', 'trang bạn có thể thích',
    'suggested for you to follow', 'gợi ý theo dõi',
    'people to follow', 'người bạn có thể theo dõi'
  ]);

  let settings = {...DEFAULTS};
  let framePending = false;
  const dirtyArticles = new Set();
  const dirtyRoots = new Set();

  const normalize = value => (value || '').replace(/\s+/g, ' ').trim().toLowerCase();

  function isVisible(el) {
    return el instanceof HTMLElement &&
      el.getClientRects().length > 0;
  }

  function hide(el, reason) {
    if (!(el instanceof HTMLElement) || el.classList.contains(HIDE_CLASS)) return;
    el.classList.add(HIDE_CLASS);
    el.dataset.feedCleanerReason = reason;
  }

  function restoreDisabled() {
    for (const el of document.querySelectorAll('.' + HIDE_CLASS)) {
      const reason = el.dataset.feedCleanerReason;
      if (reason && settings[reason] === false) {
        el.classList.remove(HIDE_CLASS);
        delete el.dataset.feedCleanerReason;
      }
    }
  }

  function hasExactLabel(root, labels) {
    const nodes = root.querySelectorAll('span, [aria-label], [data-ad-preview]');
    for (const el of nodes) {
      const text = normalize(el.textContent);
      const aria = normalize(el.getAttribute('aria-label'));
      if (labels.has(text) || labels.has(aria) || el.hasAttribute('data-ad-preview')) {
        return true;
      }
    }
    return false;
  }

  function scanArticle(card) {
    if (!(card instanceof HTMLElement) || card.classList.contains(HIDE_CLASS)) return;

    if (settings.ads &&
        (card.querySelector('[data-ad-preview], [data-ad-comet-preview]') ||
         hasExactLabel(card, LABELS.ads))) {
      hide(card, 'ads');
      return;
    }

    if (settings.suggested && hasExactLabel(card, LABELS.suggested)) {
      hide(card, 'suggested');
      return;
    }

    if (settings.nonFriendFollow) {
      const header = card.querySelector('h1, h2, h3, [data-ad-rendering-role="profile_name"], [role="heading"]')?.parentElement
        || card;
      for (const control of header.querySelectorAll('button, [role="button"], a[role="button"]')) {
        const label = normalize(control.innerText || control.getAttribute('aria-label') || control.getAttribute('title'));
        if (LABELS.follow.has(label)) {
          hide(card, 'nonFriendFollow');
          return;
        }
      }
    }
  }

  function scanReels(root) {
    if (!settings.reels) return;
    const links = [];
    if (root.matches?.('a[href*="/reel/"], a[href*="/reels/"]')) links.push(root);
    links.push(...root.querySelectorAll?.('a[href*="/reel/"], a[href*="/reels/"]') || []);
    for (const link of links) {
      const card = link.closest(ARTICLE_SELECTOR) || link.closest('[role="listitem"]');
      if (card) hide(card, 'reels');
    }

    const headings = [];
    if (root.matches?.('[role="heading"], h1, h2, h3')) headings.push(root);
    headings.push(...root.querySelectorAll?.('[role="heading"], h1, h2, h3') || []);
    for (const heading of headings) {
      if (!LABELS.reels.has(normalize(heading.textContent))) continue;
      const section = heading.closest('[role="region"], [data-pagelet], [role="list"]');
      if (section) hide(section, 'reels');
    }
  }

  function scanRecommendations(root) {
    if (!settings.peopleGroupsPages) return;
    const candidates = [];
    if (root.matches?.('[role="heading"], h1, h2, h3')) candidates.push(root);
    candidates.push(...root.querySelectorAll?.('[role="heading"], h1, h2, h3') || []);

    for (const el of candidates) {
      if (!RECOMMENDATIONS.has(normalize(el.textContent))) continue;
      const section = el.closest('[role="region"], [data-pagelet], [role="list]')
        || el.parentElement?.parentElement;
      if (section) hide(section, 'peopleGroupsPages');
    }
  }

  function scanRoot(root) {
    if (!(root instanceof HTMLElement)) return;
    if (root.matches(ARTICLE_SELECTOR)) scanArticle(root);
    for (const article of root.querySelectorAll(ARTICLE_SELECTOR)) scanArticle(article);
    scanReels(root);
    scanRecommendations(root);
  }

  function flush() {
    framePending = false;
    for (const article of dirtyArticles) scanArticle(article);
    for (const root of dirtyRoots) scanRoot(root);
    dirtyArticles.clear();
    dirtyRoots.clear();
  }

  function schedule() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(flush);
  }

  function onMutations(mutations) {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        const article = node.closest(ARTICLE_SELECTOR);
        if (article) dirtyArticles.add(article);
        if (node.matches(ARTICLE_SELECTOR)) dirtyArticles.add(node);
        for (const nested of node.querySelectorAll(ARTICLE_SELECTOR)) dirtyArticles.add(nested);
        dirtyRoots.add(node);
      }
    }
    if (dirtyArticles.size || dirtyRoots.size) schedule();
  }

  chrome.storage.sync.get(DEFAULTS, values => {
    settings = {...DEFAULTS, ...values};
    restoreDisabled();
    scanRoot(document.documentElement);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    for (const [key, change] of Object.entries(changes)) settings[key] = change.newValue;
    restoreDisabled();
    scanRoot(document.documentElement);
  });

  const observer = new MutationObserver(onMutations);
  observer.observe(document.documentElement, {childList: true, subtree: true});
})();