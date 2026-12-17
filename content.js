(() => {
  'use strict';

  /*
   * Facebook Feed Cleaner 3.6
   * Fail-closed feed filtering:
   * - Always hide sponsored/ad stories.
   * - Hide stories whose author header offers Follow/Add Friend.
   * - Hide group stories whose header offers Join/Request to join.
   * - Hide suggested posts, Reels, Stories and recommendation modules.
   *
   * Facebook does not expose a reliable friends/followers/group-membership
   * list in the rendered feed DOM. This script uses visible relationship
   * controls as evidence and never claims to infer private account state.
   */

  const DEFAULTS = {
    ads: true,
    unconnectedAuthors: true,
    unjoinedGroups: true,
    suggested: true,
    reels: true,
    stories: true,
    recommendations: true
  };
  let CFG = {...DEFAULTS};

  const HIDE_CLASS = 'ffc36-hidden';
  const ARTICLE = 'article, [role="article"], [data-pagelet*="FeedUnit"], [data-testid*="feed"]';
  const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g;

  const AD_LABELS = new Set([
    'ad', 'sponsored', 'paid partnership', 'paid promotion',
    'được tài trợ', 'quảng cáo', 'được quảng cáo', 'nội dung được tài trợ',
    'publicidad', 'patrocinado', 'contenido patrocinado',
    'sponsorisé', 'sponsorisée', 'publication sponsorisée',
    'anzeige', 'gesponsert', 'werbung',
    'patrocinato', 'contenuto sponsorizzato',
    'patrocinado', 'conteúdo patrocinado',
    '広告', 'スポンサー', '광고', '협찬',
    'إعلان', 'ممول', 'مموّل',
    'iklan', 'bersponsor', 'diiklankan',
    'hirdetés', 'szponzorált'
  ]);

  const FOLLOW_LABELS = new Set([
    'follow', 'following', 'theo dõi', 'đang theo dõi',
    'seguir', 'siguiendo', 'suivre', 'abonné', 'abonner',
    'folgen', 'abonniert', 'folgen', 'segui', 'seguindo',
    'ikuti', 'mengikuti', 'ติดตาม', '关注', '已关注',
    'フォロー', 'フォロー中', '팔로우', '팔로잉',
    'متابعة', 'يتابع'
  ]);

  const ADD_FRIEND_LABELS = new Set([
    'add friend', 'add friend request', 'thêm bạn bè',
    'thêm làm bạn bè', 'add friend on facebook',
    'aggiungi agli amici', 'agregar amigo', 'añadir amigo',
    'ajouter', 'ajouter un ami', 'freund hinzufügen',
    'freundschaftsanfrage senden', 'adicionar amigo',
    'إضافة صديق', 'إضافة صديقًا'
  ]);

  const JOIN_LABELS = new Set([
    'join', 'join group', 'join this group', 'request to join',
    'request to join group', 'tham gia', 'tham gia nhóm',
    'yêu cầu tham gia', 'solicitar unirse', 'unirse',
    'unirse al grupo', 'rejoindre', 'rejoindre le groupe',
    'beitreten', 'gruppe beitreten', 'grupp beitreten',
    'entra', 'iscriviti', 'aderir', 'participar',
    'gabung', 'bergabung', '加入', '加入社團', '가입',
    'انضمام', 'طلب الانضمام'
  ]);

  const SUGGESTED_LABELS = new Set([
    'suggested for you', 'suggested post', 'suggested',
    'gợi ý cho bạn', 'bài viết được đề xuất', 'bài viết gợi ý',
    'đề xuất cho bạn', 'basado en tu actividad', 'sugerido para ti',
    'sugerencias para ti', 'sponsorisé pour vous'
  ]);

  const SECTION_LABELS = {
    reels: new Set(['reels', 'thước phim', 'reels and short videos', 'video reels']),
    stories: new Set(['stories', 'story', 'tin', 'tin của bạn']),
    recommendations: new Set([
      'people you may know', 'những người bạn có thể biết',
      'suggested groups', 'groups you should join', 'nhóm được đề xuất',
      'các nhóm bạn có thể thích', 'pages you may like',
      'trang bạn có thể thích', 'people to follow',
      'người bạn có thể theo dõi'
    ])
  };

  const normalize = value => (value || '')
    .replace(INVISIBLE, '')
    .replace(/[\u00A0\u2000-\u200A]/g, ' ')
    .replace(/[·•|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase();

  function hide(element, reason) {
    if (!(element instanceof HTMLElement) || element.classList.contains(HIDE_CLASS)) return;
    if (CFG[reason] === false) return;
    element.classList.add(HIDE_CLASS);
    element.dataset.ffc36Reason = reason;
  }

  function restoreDisabled() {
    document.querySelectorAll('.' + HIDE_CLASS).forEach(element => {
      const reason = element.dataset.ffc36Reason;
      if (reason && CFG[reason] === false) {
        element.classList.remove(HIDE_CLASS);
        delete element.dataset.ffc36Reason;
      }
    });
  }

  function loadSettings() {
    chrome.storage.sync.get(DEFAULTS, values => {
      CFG = {...DEFAULTS, ...values};
      restoreDisabled();
      scan(document);
    });
  }

  function getArticle(element) {
    return element.closest(ARTICLE);
  }

  function elementLabel(element) {
    const values = [
      element.innerText,
      element.textContent,
      element.getAttribute('aria-label'),
      element.getAttribute('title'),
      element.getAttribute('data-tooltip-content')
    ];
    return normalize(values.filter(Boolean).join(' '));
  }

  function isVisible(element) {
    if (!(element instanceof HTMLElement)) return false;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    const style = getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  function inHeader(element, article, maxHeight = 190) {
    const er = element.getBoundingClientRect();
    const ar = article.getBoundingClientRect();
    const relativeTop = er.top - ar.top;
    return relativeTop >= -8 && relativeTop <= maxHeight &&
      er.left >= ar.left - 8 && er.right <= ar.right + 8;
  }

  function hasLabel(element, set) {
    const label = elementLabel(element);
    if (!label) return false;
    if (set.has(label)) return true;
    for (const item of set) {
      if (label === item || label.startsWith(item + ' ')) return true;
    }
    return false;
  }

  function scanAd(article) {
    if (!CFG.ads) return false;

    // Strong structural markers used by Facebook ad renderers.
    if (article.matches('[data-ad-preview], [data-ad-comet-preview], [data-testid*="ad"]') ||
        article.querySelector('[data-ad-preview], [data-ad-comet-preview], a[href*="/ads/about"]')) {
      hide(article, 'ads');
      return true;
    }

    const isDisclosure = value => {
      const text = normalize(value).replace(/^[\\s:：]+|[\\s:：]+$/g, '');
      if (!text || text.length > 70) return false;
      if (AD_LABELS.has(text)) return true;
      return /^(ad|sponsored|paid partnership|paid promotion|được tài trợ|quảng cáo|publicidad|patrocinado|sponsorisé|anzeige|werbung|iklan)(?:\\s|$)/i.test(text);
    };

    // Read each actual text node separately. Facebook commonly renders the
    // byline as a text node "Ad" followed by a separate separator/globe icon.
    const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
    let textNode;
    while ((textNode = walker.nextNode())) {
      if (!isDisclosure(textNode.nodeValue)) continue;
      let parent = textNode.parentElement;
      for (let depth = 0; parent && parent !== article && depth < 4; depth++, parent = parent.parentElement) {
        if (!isVisible(parent)) continue;
        if (inHeader(parent, article, 155)) {
          hide(article, 'ads');
          return true;
        }
      }
    }

    // ARIA labels may carry the disclosure even when visible text is absent.
    const nodes = article.querySelectorAll('[aria-label], [aria-labelledby], [title], [data-tooltip-content]');
    for (const node of nodes) {
      if (!(node instanceof HTMLElement) || !isVisible(node)) continue;
      if (!inHeader(node, article, 155)) continue;
      const values = [
        node.getAttribute('aria-label'),
        node.getAttribute('title'),
        node.getAttribute('data-tooltip-content'),
        (node.getAttribute('aria-labelledby') || '').split(/\\s+/)
          .map(id => document.getElementById(id)?.textContent || '').join(' ')
      ];
      if (values.some(isDisclosure)) {
        hide(article, 'ads');
        return true;
      }
    }
    return false;
  }
  function scanRelationship(article) {
    if (!CFG.unconnectedAuthors && !CFG.unjoinedGroups) return;

    const candidates = article.querySelectorAll(
      'a, button, [role="button"], [role="link"], [tabindex], span'
    );

    for (const node of candidates) {
      if (!(node instanceof HTMLElement) || !isVisible(node)) continue;
      if (!inHeader(node, article, 190)) continue;

      const label = elementLabel(node);
      if (!label || label.length > 100) continue;

      if (CFG.unconnectedAuthors &&
          (hasLabel(node, FOLLOW_LABELS) || hasLabel(node, ADD_FRIEND_LABELS))) {
        hide(article, 'unconnectedAuthors');
        return;
      }

      if (CFG.unjoinedGroups && hasLabel(node, JOIN_LABELS)) {
        hide(article, 'unjoinedGroups');
        return;
      }
    }
  }

  function scanArticle(article) {
    if (!(article instanceof HTMLElement) || article.classList.contains(HIDE_CLASS)) return;
    if (scanAd(article)) return;
    if (CFG.suggested) {
      const nodes = article.querySelectorAll('span, div, [aria-label]');
      for (const node of nodes) {
        if (!isVisible(node)) continue;
        if (SUGGESTED_LABELS.has(elementLabel(node))) {
          hide(article, 'suggested');
          return;
        }
      }
    }
    scanRelationship(article);
  }

  function findStoryModule(label) {
    // Fail closed: only hide a verified Stories rail, never a generic
    // navigation/list/region container.
    let node = label;
    for (let depth = 0; depth < 7 && node.parentElement; depth++) {
      node = node.parentElement;
      if (node.closest('nav, [role="navigation"], aside')) return null;

      const rect = node.getBoundingClientRect();
      if (rect.width < 320 || rect.height < 100 || rect.height > 520) continue;

      const storyLinks = node.querySelectorAll(
        'a[href*="/stories/"], a[href*="/story/"], [data-pagelet*="Story"]'
      );
      const cards = Array.from(node.querySelectorAll('a, [role="link"]'))
        .filter(card => {
          const r = card.getBoundingClientRect();
          return r.width >= 70 && r.width <= 190 && r.height >= 100 && r.height <= 360;
        });

      // Require multiple story-like cards or explicit story links.
      if (storyLinks.length >= 2 || cards.length >= 4) return node;
    }
    return null;
  }
  function scanSections(root = document) {
    const scope = root instanceof Element ? root : document;
    const candidates = scope.querySelectorAll
      ? scope.querySelectorAll('h1,h2,h3,h4,[role="heading"],span,div,[aria-label]')
      : [];

    // Explicit selectors cover Facebook variants that do not expose a heading.
    if (CFG.stories) {
      // Do not hide modules by broad data-pagelet or aria-label selectors.
      // The actual rail must be verified by its title and card geometry.
    }

    for (const el of candidates) {
      const label = normalize(el.innerText || el.textContent || el.getAttribute('aria-label'));
      if (!label || label.length > 45) continue;

      if (CFG.stories && SECTION_LABELS.stories.has(label)) {
        const section = findStoryModule(el);
        if (section) hide(section, 'stories');
        continue;
      }

      let reason = null;
      if (CFG.reels && SECTION_LABELS.reels.has(label)) reason = 'reels';
      else if (CFG.recommendations && SECTION_LABELS.recommendations.has(label)) reason = 'recommendations';
      if (!reason) continue;

      const section = el.closest('[role="region"], [data-pagelet], [role="list"]')
        || el.parentElement?.parentElement;
      if (section) hide(section, reason);
    }
  }
  function scan(root = document) {
    if (!document.body) return;
    const articles = new Set();
    if (root instanceof Element) {
      const own = getArticle(root);
      if (own) articles.add(own);
      if (root.matches?.(ARTICLE)) articles.add(root);
      root.querySelectorAll?.(ARTICLE).forEach(article => articles.add(article));
    } else {
      document.querySelectorAll(ARTICLE).forEach(article => articles.add(article));
    }

    articles.forEach(scanArticle);
    scanSections(root instanceof Element ? root : document);
  }

  let scheduled = false;
  function queueScan() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      scan(document);
    });
  }

  // Load persisted filter choices before scanning.
  loadSettings();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    for (const [key, change] of Object.entries(changes)) {
      if (Object.prototype.hasOwnProperty.call(DEFAULTS, key)) {
        CFG[key] = change.newValue;
      }
    }
    restoreDisabled();
    scan(document);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => scan(document), {once:true});
  } else {
    scan(document);
  }

  const observer = new MutationObserver(queueScan);
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['aria-label', 'aria-labelledby', 'href', 'title', 'data-tooltip-content']
  });

  window.addEventListener('load', queueScan, {once:true});
})();