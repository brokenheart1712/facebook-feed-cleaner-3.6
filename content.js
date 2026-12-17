(() => {
  'use strict';

  const DEFAULTS = {
    ads: true,
    suggested: true,
    reels: true,
    nonFriendFollow: true,
    peopleGroupsPages: true
  };
  const HIDE = 'fb-clean-feed-hide';
  let cfg = {...DEFAULTS};
  let scheduled = false;

  const clean = s => (s || '').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
  const labels = {
    ad: new Set(['ad', 'sponsored', 'được tài trợ', 'được quảng cáo', 'quảng cáo', 'paid partnership']),
    suggested: [
      'suggested for you', 'suggested post', 'suggested', 'gợi ý cho bạn',
      'bài viết được đề xuất', 'bài viết gợi ý', 'đề xuất cho bạn',
      'based on your activity', 'because you follow', 'dựa trên hoạt động của bạn'
    ],
    follow: new Set(['follow', 'theo dõi']),
    reels: new Set(['reels', 'thước phim', 'reels and short videos', 'video reels'])
  };

  function articleOf(el) {
    return el.closest('[role="article"]') ||
      el.closest('[data-pagelet^="FeedUnit_"]') ||
      el.closest('[data-testid="fbfeed_story"]');
  }

  function hide(card, reason) {
    if (!(card instanceof HTMLElement)) return;
    if (!card.classList.contains(HIDE)) {
      card.classList.add(HIDE);
      card.dataset.cleanFeedReason = reason;
    }
  }

  function visible(el) {
    if (!(el instanceof HTMLElement)) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function textMatches(el, list) {
    const t = clean(el.innerText || el.textContent);
    const a = clean(el.getAttribute('aria-label'));
    return list.some(x => t === x || a === x);
  }

  function scanAdAndSuggested() {
    const articles = document.querySelectorAll('[role="article"], [data-pagelet^="FeedUnit_"], [data-testid="fbfeed_story"]');
    for (const card of articles) {
      if (!visible(card) || card.classList.contains(HIDE)) continue;

      if (cfg.ads) {
        const adNodes = card.querySelectorAll('a, span, div, [aria-label], [data-ad-preview]');
        let ad = false;
        for (const el of adNodes) {
          if (!visible(el)) continue;
          const t = clean(el.innerText || el.textContent);
          const a = clean(el.getAttribute('aria-label'));
          if (labels.ad.has(t) || labels.ad.has(a) ||
              el.hasAttribute('data-ad-preview') ||
              el.closest('[data-ad-comet-preview]')) {
            if ((t.length <= 30 || a.length <= 30) &&
                (labels.ad.has(t) || labels.ad.has(a) || el.hasAttribute('data-ad-preview'))) {
              ad = true;
              break;
            }
          }
        }
        if (ad) { hide(card, 'ads'); continue; }
      }

      if (cfg.suggested) {
        const nodes = card.querySelectorAll('span, div, [aria-label]');
        let suggested = false;
        for (const el of nodes) {
          if (!visible(el)) continue;
          if (textMatches(el, labels.suggested)) { suggested = true; break; }
        }
        if (suggested) { hide(card, 'suggested'); continue; }
      }

      if (cfg.nonFriendFollow) {
        const top = card.getBoundingClientRect().top;
        const controls = card.querySelectorAll('button, [role="button"], a[role="button"]');
        let followsAuthor = false;
        for (const el of controls) {
          if (!visible(el)) continue;
          const label = clean(el.innerText || el.getAttribute('aria-label') || el.getAttribute('title'));
          if (!labels.follow.has(label)) continue;
          const r = el.getBoundingClientRect();
          if (r.top >= top - 4 && r.top <= top + 150) {
            followsAuthor = true;
            break;
          }
        }
        if (followsAuthor) { hide(card, 'nonFriendFollow'); continue; }
      }
    }
  }

  function scanReels() {
    if (!cfg.reels) return;
    for (const a of document.querySelectorAll('a[href*="/reel/"], a[href*="/reels/"]')) {
      const card = articleOf(a) || a.closest('[role="listitem"]');
      if (card) hide(card, 'reels');
    }
    const headings = document.querySelectorAll('[role="heading"], h1, h2, h3');
    for (const h of headings) {
      if (!visible(h) || !textMatches(h, labels.reels)) continue;
      const section = h.closest('[role="region"], [data-pagelet], [role="list"]');
      if (section) hide(section, 'reels');
    }
  }

  function scanPeopleGroupsPages() {
    if (!cfg.peopleGroupsPages) return;
    const phrases = [
      'people you may know', 'những người bạn có thể biết',
      'suggested groups', 'groups you should join', 'nhóm được đề xuất',
      'các nhóm bạn có thể thích', 'pages you may like', 'trang bạn có thể thích',
      'suggested for you to follow', 'gợi ý theo dõi',
      'people to follow', 'người bạn có thể theo dõi'
    ];
    const candidates = document.querySelectorAll('[role="heading"], h1, h2, h3, span, div');
    for (const el of candidates) {
      if (!visible(el) || el.closest('.' + HIDE)) continue;
      const t = clean(el.innerText || el.textContent);
      if (!phrases.includes(t)) continue;
      const section = el.closest('[role="region"], [data-pagelet], [role="list"]') || el.parentElement?.parentElement;
      if (section) hide(section, 'peopleGroupsPages');
    }
  }

  function restoreDisabled() {
    for (const el of document.querySelectorAll('.' + HIDE)) {
      const reason = el.dataset.cleanFeedReason;
      if (reason && cfg[reason] === false) {
        el.classList.remove(HIDE);
        delete el.dataset.cleanFeedReason;
      }
    }
  }

  function scan() {
    if (!document.body) return;
    scanAdAndSuggested();
    scanReels();
    scanPeopleGroupsPages();
  }

  function apply() {
    restoreDisabled();
    scan();
  }

  function queue() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      scan();
    });
  }

  chrome.storage.sync.get(DEFAULTS, values => {
    cfg = {...DEFAULTS, ...values};
    apply();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    for (const [k, v] of Object.entries(changes)) cfg[k] = v.newValue;
    apply();
  });

  new MutationObserver(queue).observe(document.documentElement, {childList: true, subtree: true});
  document.addEventListener('scroll', queue, {passive: true});
  window.addEventListener('load', queue);
})();