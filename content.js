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
  const ARTICLE_SELECTOR = '[role="article"], [data-pagelet^="FeedUnit_"], [data-testid="fbfeed_story"]';
  let settings = {...DEFAULTS};
  let scheduled = false;

  const clean = value => (value || '').replace(/\\s+/g, ' ').trim().toLowerCase();
  const labels = {
    ads: new Set(['ad', 'sponsored', 'được tài trợ', 'được quảng cáo', 'quảng cáo', 'paid partnership']),
    suggested: new Set([
      'suggested for you', 'suggested post', 'suggested', 'gợi ý cho bạn',
      'bài viết được đề xuất', 'bài viết gợi ý', 'đề xuất cho bạn',
      'based on your activity', 'because you follow', 'dựa trên hoạt động của bạn'
    ]),
    follow: new Set(['follow', 'theo dõi']),
    reels: new Set(['reels', 'thước phim', 'reels and short videos', 'video reels'])
  };
  const recommendationLabels = new Set([
    'people you may know', 'những người bạn có thể biết',
    'suggested groups', 'groups you should join', 'nhóm được đề xuất',
    'các nhóm bạn có thể thích', 'pages you may like', 'trang bạn có thể thích',
    'suggested for you to follow', 'gợi ý theo dõi',
    'people to follow', 'người bạn có thể theo dõi'
  ]);

  function hide(element, reason) {
    if (!(element instanceof HTMLElement) || element.classList.contains(HIDE)) return;
    element.classList.add(HIDE);
    element.dataset.cleanFeedReason = reason;
  }

  function matchesLabel(element, set) {
    const text = clean(element.innerText || element.textContent);
    const aria = clean(element.getAttribute('aria-label'));
    return set.has(text) || set.has(aria);
  }

  function scanArticles() {
    const cards = document.querySelectorAll(ARTICLE_SELECTOR);
    for (const card of cards) {
      if (!(card instanceof HTMLElement) || card.classList.contains(HIDE)) continue;

      // Ad / Sponsored: inspect short labels and Facebook's ad-preview markers.
      if (settings.ads) {
        let isAd = !!card.querySelector('[data-ad-preview], [data-ad-comet-preview]');
        if (!isAd) {
          for (const node of card.querySelectorAll('a, span, div, [aria-label]')) {
            const text = clean(node.innerText || node.textContent);
            const aria = clean(node.getAttribute('aria-label'));
            if (labels.ads.has(text) || labels.ads.has(aria)) {
              if (text.length <= 40 || aria.length <= 40) {
                isAd = true;
                break;
              }
            }
          }
        }
        if (isAd) {
          hide(card, 'ads');
          continue;
        }
      }

      if (settings.suggested) {
        let isSuggested = false;
        for (const node of card.querySelectorAll('span, div, [aria-label]')) {
          if (matchesLabel(node, labels.suggested)) {
            isSuggested = true;
            break;
          }
        }
        if (isSuggested) {
          hide(card, 'suggested');
          continue;
        }
      }

      // Follow control is checked across the full story header band, not only
      // the immediate parent of a heading (Facebook changes this DOM frequently).
      if (settings.nonFriendFollow) {
        const cardTop = card.getBoundingClientRect().top;
        for (const control of card.querySelectorAll('button, [role="button"], a[role="button"]')) {
          const label = clean(control.innerText || control.getAttribute('aria-label') || control.getAttribute('title'));
          if (!labels.follow.has(label)) continue;
          const rect = control.getBoundingClientRect();
          if (rect.width && rect.height && rect.top >= cardTop - 4 && rect.top <= cardTop + 170) {
            hide(card, 'nonFriendFollow');
            break;
          }
        }
      }
    }
  }

  function scanReels() {
    if (!settings.reels) return;
    for (const link of document.querySelectorAll('a[href*="/reel/"], a[href*="/reels/"]')) {
      const card = link.closest(ARTICLE_SELECTOR) || link.closest('[role="listitem"]');
      if (card) hide(card, 'reels');
    }
    for (const heading of document.querySelectorAll('[role="heading"], h1, h2, h3')) {
      if (!labels.reels.has(clean(heading.innerText || heading.textContent))) continue;
      const section = heading.closest('[role="region"], [data-pagelet], [role="list"]');
      if (section) hide(section, 'reels');
    }
  }

  function scanRecommendations() {
    if (!settings.peopleGroupsPages) return;
    for (const heading of document.querySelectorAll('[role="heading"], h1, h2, h3, span, div')) {
      if (heading.closest('.' + HIDE)) continue;
      if (!recommendationLabels.has(clean(heading.innerText || heading.textContent))) continue;
      const section = heading.closest('[role="region"], [data-pagelet], [role="list"]')
        || heading.parentElement?.parentElement;
      if (section) hide(section, 'peopleGroupsPages');
    }
  }

  function restoreDisabled() {
    for (const element of document.querySelectorAll('.' + HIDE)) {
      const reason = element.dataset.cleanFeedReason;
      if (reason && settings[reason] === false) {
        element.classList.remove(HIDE);
        delete element.dataset.cleanFeedReason;
      }
    }
  }

  function scan() {
    if (!document.body) return;
    scanArticles();
    scanReels();
    scanRecommendations();
  }

  // Coalesce bursts of Facebook DOM mutations into one scan per animation frame.
  function scheduleScan() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      scan();
    });
  }

  chrome.storage.sync.get(DEFAULTS, values => {
    settings = {...DEFAULTS, ...values};
    scan();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    for (const [key, change] of Object.entries(changes)) {
      if (Object.prototype.hasOwnProperty.call(DEFAULTS, key)) {
        settings[key] = change.newValue;
      }
    }
    restoreDisabled();
    scan();
  });

  const observer = new MutationObserver(scheduleScan);
  observer.observe(document.documentElement, {childList: true, subtree: true});
})();