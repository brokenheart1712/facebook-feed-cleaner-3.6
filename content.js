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
  const AD_MARKERS = [
    '[data-ad-preview]',
    '[data-ad-comet-preview]',
    '[data-ad-rendering-role]',
    '[data-ad-comet-preview]'
  ].join(',');
  const AD_LABELS = new Set([
    'ad', 'sponsored', 'được tài trợ', 'được quảng cáo',
    'quảng cáo', 'paid partnership', 'nội dung được tài trợ'
  ]);
  const SUGGESTED_LABELS = new Set([
    'suggested for you', 'suggested post', 'suggested',
    'gợi ý cho bạn', 'bài viết được đề xuất', 'bài viết gợi ý',
    'đề xuất cho bạn', 'based on your activity', 'because you follow',
    'dựa trên hoạt động của bạn'
  ]);
  const UNCONNECTED_AUTHOR_LABELS = new Set([
    'follow', 'theo dõi',
    'add friend', 'add friend request', 'thêm bạn bè',
    'add friend on facebook', 'thêm làm bạn bè'
  ]);
  const JOIN_LABELS = new Set([
    'join', 'join group', 'join this group', 'tham gia',
    'tham gia nhóm', 'tham gia group', 'request to join',
    'request to join group', 'yêu cầu tham gia'
  ]);
  const JOINED_LABELS = new Set([
    'joined', 'member', 'đã tham gia', 'thành viên',
    'đã là thành viên', 'following', 'đang theo dõi',
    'invited', 'đã mời'
  ]);
  const REELS_LABELS = new Set(['reels', 'thước phim', 'reels and short videos', 'video reels']);
  const RECOMMENDATION_LABELS = new Set([
    'people you may know', 'những người bạn có thể biết',
    'suggested groups', 'groups you should join', 'nhóm được đề xuất',
    'các nhóm bạn có thể thích', 'pages you may like', 'trang bạn có thể thích',
    'suggested for you to follow', 'gợi ý theo dõi',
    'people to follow', 'người bạn có thể theo dõi'
  ]);

  let settings = {...DEFAULTS};
  let scanQueued = false;

  const normalize = value => (value || '').replace(/\s+/g, ' ').trim().toLowerCase();

  function hide(element, reason) {
    if (!(element instanceof HTMLElement) || element.classList.contains(HIDE_CLASS)) return;
    element.classList.add(HIDE_CLASS);
    element.dataset.feedCleanerReason = reason;
  }

  function restoreDisabledFilters() {
    for (const element of document.querySelectorAll('.' + HIDE_CLASS)) {
      const reason = element.dataset.feedCleanerReason;
      if (reason && settings[reason] === false) {
        element.classList.remove(HIDE_CLASS);
        delete element.dataset.feedCleanerReason;
      }
    }
  }

  const labelCache = new Map();

  function readableText(element) {
    if (!element) return '';
    let value = '';
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      if (!parent) continue;
      const style = getComputedStyle(parent);
      if (style.display === 'none' || style.visibility === 'hidden' ||
          style.fontSize === '0px' || style.opacity === '0') continue;
      value += ' ' + node.nodeValue;
    }
    return normalize(value).replace(/[\\u200B-\\u200D\\uFEFF]/g, '');
  }

  function labelText(element) {
    const direct = readableText(element);
    if (direct) return direct;

    const labelledBy = element.getAttribute?.('aria-labelledby');
    if (labelledBy) {
      const resolved = labelledBy.split(/\\s+/).map(id =>
        document.getElementById(id)?.textContent || labelCache.get(id) || ''
      ).join(' ');
      if (resolved) return normalize(resolved);
    }

    const aria = element.getAttribute?.('aria-label');
    if (aria) return normalize(aria);

    const use = element.matches?.('use') ? element : element.querySelector?.('use');
    const href = use?.getAttribute('href') || use?.getAttribute('xlink:href');
    if (href?.startsWith('#')) {
      const symbol = document.getElementById(href.slice(1));
      if (symbol?.textContent) return normalize(symbol.textContent);
    }
    return '';
  }

  function isAdLabel(value) {
    const label = normalize(value).replace(/[·•|]/g, ' ').replace(/\\s+/g, ' ').trim();
    return AD_LABELS.has(label) ||
      /^ad\\b/i.test(label) ||
      /^sponsored\\b/i.test(label) ||
      /^được tài trợ\\b/i.test(label) ||
      /\\bsponsored\\b/i.test(label) ||
      /\\bpaid partnership\\b/i.test(label) ||
      /\\bđược tài trợ\\b/i.test(label);
  }

  function hasAdMarker(card) {
    if (card.matches(AD_MARKERS) || card.querySelector(AD_MARKERS)) return true;

    const selector = 'span, a, [aria-label], [aria-labelledby], [role="link"], svg text, use';
    for (const node of card.querySelectorAll(selector)) {
      const text = labelText(node);
      if (isAdLabel(text)) return true;
    }
    return false;
  }

  function isInStoryHeader(element, cardTop) {
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 &&
      rect.top >= cardTop - 8 && rect.top <= cardTop + 190;
  }

  function controlLabel(element) {
    return normalize(
      element.innerText ||
      readableText(element) ||
      element.getAttribute('aria-label') ||
      element.getAttribute('title')
    );
  }

  function hasRelationshipLabel(element, labels) {
    const candidates = [element, element.closest('a, button, [role="button"], [role="link"]')].filter(Boolean);
    return candidates.some(candidate => {
      const value = controlLabel(candidate);
      return labels.has(value) || [...labels].some(label => value === label + ' ');
    });
  }

  // Facebook may render Follow / Add Friend as a plain link, not a button.
  // Any such relationship CTA in the author header means the author is not
  // currently in the viewer's followed/friend network.
  function hasUnconnectedAuthorControl(card) {
    const top = card.getBoundingClientRect().top;
    const controls = card.querySelectorAll(
      'a, button, [role="button"], [role="link"], [tabindex], span'
    );

    for (const control of controls) {
      if (!isInStoryHeader(control, top)) continue;
      if (hasRelationshipLabel(control, UNCONNECTED_AUTHOR_LABELS)) return true;
    }
    return false;
  }

  // A Join CTA in the story header means the viewer has not joined that group.
  // Joined/member states are deliberately not treated as a reason to hide.
  function hasNotJoinedGroupControl(card) {
    const top = card.getBoundingClientRect().top;
    const controls = card.querySelectorAll(
      'a, button, [role="button"], [role="link"], [tabindex], span'
    );

    for (const control of controls) {
      if (!isInStoryHeader(control, top)) continue;
      if (hasRelationshipLabel(control, JOIN_LABELS)) return true;
    }
    return false;
  }

  function scanArticles() {
    for (const card of document.querySelectorAll(ARTICLE_SELECTOR)) {
      if (!(card instanceof HTMLElement) || card.classList.contains(HIDE_CLASS)) continue;

      if (settings.ads && hasAdMarker(card)) {
        hide(card, 'ads');
        continue;
      }

      if (settings.suggested) {
        let suggested = false;
        for (const node of card.querySelectorAll('span, [aria-label], a')) {
          const text = normalize(node.innerText || node.textContent);
          const aria = normalize(node.getAttribute('aria-label'));
          if (SUGGESTED_LABELS.has(text) || SUGGESTED_LABELS.has(aria)) {
            suggested = true;
            break;
          }
        }
        if (suggested) {
          hide(card, 'suggested');
          continue;
        }
      }

      if (settings.nonFriendFollow && hasUnconnectedAuthorControl(card)) {
        hide(card, 'nonFriendFollow');
        continue;
      }

      if (settings.peopleGroupsPages && hasNotJoinedGroupControl(card)) {
        hide(card, 'peopleGroupsPages');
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
      if (!REELS_LABELS.has(normalize(heading.innerText || heading.textContent))) continue;
      const section = heading.closest('[role="region"], [data-pagelet], [role="list"]');
      if (section) hide(section, 'reels');
    }
  }

  function scanRecommendations() {
    if (!settings.peopleGroupsPages) return;

    for (const heading of document.querySelectorAll('[role="heading"], h1, h2, h3')) {
      if (!RECOMMENDATION_LABELS.has(normalize(heading.innerText || heading.textContent))) continue;
      const section = heading.closest('[role="region"], [data-pagelet], [role="list"]')
        || heading.parentElement?.parentElement;
      if (section) hide(section, 'peopleGroupsPages');
    }
  }

  function scan() {
    if (!document.body) return;
    scanArticles();
    scanReels();
    scanRecommendations();
  }

  function queueScan() {
    if (scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(() => {
      scanQueued = false;
      scan();
    });
  }

  chrome.storage.sync.get(DEFAULTS, values => {
    settings = {...DEFAULTS, ...values, ads: true};
    scan();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    for (const [key, change] of Object.entries(changes)) {
      if (Object.prototype.hasOwnProperty.call(DEFAULTS, key) && key !== 'ads') {
        settings[key] = change.newValue;
      }
    }
    restoreDisabledFilters();
    scan();
  });

  new MutationObserver(mutations => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') {
        const target = mutation.target;
        const id = target?.id;
        if (id) labelCache.set(id, target.textContent || '');
      }
      if (mutation.type === 'childList' || mutation.type === 'characterData') {
        const target = mutation.target.nodeType === Node.TEXT_NODE
          ? mutation.target.parentElement
          : mutation.target;
        if (target?.id) labelCache.set(target.id, target.textContent || '');
      }
    }
    queueScan();
  }).observe(document.documentElement, {
    childList: true,
    characterData: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-label', 'aria-labelledby', 'href', 'xlink:href']
  });
})();