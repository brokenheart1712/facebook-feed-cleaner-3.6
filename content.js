(() => {
  'use strict';

  const DEFAULTS = {
    ads: true,
    suggested: true,
    reels: true,
    nonFriendFollow: true,
    peopleGroupsPages: true,
    stories: true
  };
  const HIDE = 'fb-clean-feed-hide';
  const POST_SELECTOR = '[role="article"], [data-pagelet^="FeedUnit"], [aria-posinset]';
  const INVISIBLE_RE = /[\p{Cf}\p{Mn}\p{Co}]/gu;
  const SPONSORED = new Set([
    'ad', 'sponsored', 'được tài trợ', 'quảng cáo', 'được quảng cáo',
    'nội dung được tài trợ', 'publicidad', 'patrocinado', 'sponsorisé',
    'sponsorise', 'anzeige', 'bersponsor', 'hirdetés', 'hirdetes'
  ]);
  const SUGGESTED = new Set([
    'suggested for you', 'suggested post', 'gợi ý cho bạn',
    'bài viết được đề xuất', 'bài viết gợi ý', 'đề xuất cho bạn',
    'basado en tu actividad', 'sugerido para ti'
  ]);
  const UNFOLLOWED = new Set([
    'follow', 'theo dõi', 'seg uir', 'seguir', 'unirte', 'participar',
    'suivre', 'rejoindre', 'beitreten', 'ikuti', 'gabung',
    'متابعة', 'انضمام', 'követem', 'csatlakozás',
    'add friend', 'thêm bạn bè', 'add friend request',
    'add friend on facebook', 'thêm làm bạn bè'
  ]);
  const UNJOINED = new Set([
    'join', 'join group', 'join this group', 'tham gia', 'tham gia nhóm',
    'tham gia group', 'request to join', 'request to join group',
    'yêu cầu tham gia', 'unirte', 'participar', 'rejoindre',
    'beitreten', 'gabung', 'انضمام', 'csatlakozás'
  ]);
  const REELS = new Set(['reels', 'thước phim', 'reels and short videos', 'video reels']);
  const STORIES = new Set(['stories', 'tin', 'story']);
  const RECOMMENDATIONS = new Set([
    'people you may know', 'những người bạn có thể biết',
    'suggested groups', 'groups you should join', 'nhóm được đề xuất',
    'các nhóm bạn có thể thích', 'pages you may like', 'trang bạn có thể thích',
    'people to follow', 'người bạn có thể theo dõi'
  ]);
  const ADS_ABOUT = 'a[href*="/ads/about"]';
  let settings = {...DEFAULTS};
  let queued = false;
  const hidden = new WeakMap();

  const norm = value => (value || '').replace(INVISIBLE_RE, '').replace(/\s+/g, ' ').trim().toLowerCase();

  function hide(el, reason) {
    if (!(el instanceof HTMLElement) || el.classList.contains(HIDE)) return;
    el.classList.add(HIDE);
    el.dataset.feedCleanerReason = reason;
    hidden.set(el, reason);
  }

  function restoreDisabled() {
    document.querySelectorAll('.' + HIDE).forEach(el => {
      const reason = el.dataset.feedCleanerReason;
      if (reason && settings[reason] === false) {
        el.classList.remove(HIDE);
        delete el.dataset.feedCleanerReason;
      }
    });
  }

  function labelVariants(el) {
    const leaves = [];
    const walk = (node, depth=0) => {
      if (depth > 4) return;
      if (node.nodeType === Node.TEXT_NODE) {
        leaves.push({text:node.textContent, count:null, order:0});
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const children = Array.from(node.childNodes).map((child,index) => {
        let order=index, hidden=false;
        if (child.nodeType === Node.ELEMENT_NODE) {
          const style=getComputedStyle(child);
          const n=parseInt(style.order,10);
          if (!Number.isNaN(n)) order=n;
          hidden=style.display==='none'||style.visibility==='hidden';
        }
        return {child,order,hidden};
      }).sort((a,b)=>a.order-b.order);
      for (const item of children) {
        if (item.hidden) continue;
        const child=item.child;
        if (child.nodeType===Node.ELEMENT_NODE && child.tagName==='SPAN' && !child.children.length) {
          leaves.push({text:child.textContent,count:child.classList.length,order:item.order});
        } else walk(child,depth+1);
      }
    };
    walk(el);
    if (!leaves.length) return [];
    const assemble = keep => leaves.filter(x=>x.count===null||keep(x.count)).map(x=>x.text).join('').replace(INVISIBLE_RE,'').trim();
    return [assemble(()=>true),assemble(n=>n>10),assemble(n=>n<=10)];
  }

  function labelPosition(el) {
    if (el.closest(ADS_ABOUT)) return 'explainer';
    let node=el;
    for(let i=0;i<7 && node.parentElement;i++) {
      node=node.parentElement;
      if(i<3 && node.querySelector(ADS_ABOUT)) return 'explainer';
      const heading=node.querySelector('h2,h3,h4,[role="heading"]');
      if(!heading) continue;
      if(heading.contains(el)) return null;
      if(!(heading.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING)) return null;
      return (node.textContent||'').length<=300?'byline':null;
    }
    return null;
  }

  function isAdText(raw, el, viaRef=false) {
    const t=norm(raw).replace(/^[\s·•|]+|[\s·•|]+$/g,'');
    if (t==='ad'||t==='sponsored'||t==='được tài trợ'||t==='quảng cáo'||t==='được quảng cáo'||t==='nội dung được tài trợ') return true;
    if (['publicidad','patrocinado','sponsorisé','sponsorise','anzeige','bersponsor','hirdetés','hirdetes'].includes(t)) {
      const pos=labelPosition(el);
      return pos==='explainer'||(pos==='byline'&&(viaRef||/·\s*$/.test(raw||'')));
    }
    return false;
  }

  function labelRefText(el) {
    const ids=(el.getAttribute('aria-labelledby')||'').split(/\s+/).filter(Boolean);
    return ids.map(id=>document.getElementById(id)?.textContent||'').join(' ');
  }

  function classify(el) {
    if (el.tagName==='A' && /(^|\.)facebook\.com\/ads\/about/i.test(el.href||'')) return 'ads';
    if (el.tagName==='USE') {
      const ref=el.getAttribute('xlink:href')||el.getAttribute('href')||'';
      if(ref.startsWith('#')) {
        const target=document.getElementById(ref.slice(1));
        if(target && isAdText(target.textContent,el,true)) return 'ads';
      }
    }
    const refText=labelRefText(el);
    if(refText && isAdText(refText,el,true)) return 'ads';

    let variants=[];
    if(!el.children.length) variants=[el.textContent||''];
    else {
      let own='';
      for(const n of el.childNodes) if(n.nodeType===Node.TEXT_NODE) own+=n.textContent;
      if(own.trim()) variants.push(own);
      if(el.children.length>=4 && el.children.length<=120 &&
         Array.from(el.children).every(ch=>ch.tagName==='SPAN'&&!ch.children.length)) {
        variants.push(...labelVariants(el));
      }
    }
    for(const raw of variants) {
      const t=norm(raw);
      if(settings.ads && isAdText(raw,el)) return 'ads';
      if(settings.suggested && SUGGESTED.has(t)) return 'suggested';
      if(settings.nonFriendFollow && UNFOLLOWED.has(t)) return 'nonFriendFollow';
      if(settings.peopleGroupsPages && UNJOINED.has(t)) return 'peopleGroupsPages';
    }
    return null;
  }

  function isAuthorLevel(label, post) {
    let body=post;
    while(body.children.length===1) body=body.children[0];
    const first=body.firstElementChild;
    if(first && first!==label && first.contains(label)) return true;
    const heading=post.querySelector('h1,h2,h3,h4,h5,h6');
    return !!heading && label.closest('h1,h2,h3,h4,h5,h6')===heading;
  }

  function resolvePost(label, reason) {
    if (reason==='nonFriendFollow'||reason==='peopleGroupsPages') {
      const post=label.closest(POST_SELECTOR);
      if(post && isAuthorLevel(label,post)) return post;
    } else {
      const post=label.closest(POST_SELECTOR);
      if(post) return post;
    }
    // Fallback for Facebook layouts without ARIA article landmarks.
    let node=label, best=null;
    for(let i=0;i<14 && node.parentElement && node.parentElement!==document.body;i++) {
      const parent=node.parentElement;
      const w=node.getBoundingClientRect().width;
      const pw=parent.getBoundingClientRect().width;
      if(w>=400) {
        best=node;
        if(pw>w*1.2) break;
      }
      node=parent;
    }
    if(best && (reason==='nonFriendFollow'||reason==='peopleGroupsPages') && !isAuthorLevel(label,best)) return null;
    return best;
  }

  function scanLabels(root=document) {
    // Facebook may place the visible "Ad" text in a DIV or an unnamed wrapper,
    // not only in SPAN/A elements. Walk actual text nodes and inspect their
    // immediate parent, then inspect ARIA/SVG references separately.
    const candidates = new Set();
    const scope = root instanceof Element ? root : document.documentElement;
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    let textNode;
    while ((textNode = walker.nextNode())) {
      const value = textNode.nodeValue || '';
      if (!value.trim() || value.length > 300) continue;
      const parent = textNode.parentElement;
      if (parent) candidates.add(parent);
    }

    const ariaSelector = '[aria-label],[aria-labelledby],use,a[href*="/ads/about"],[role="button"],[role="link"]';
    if (scope.matches?.(ariaSelector)) candidates.add(scope);
    for (const el of scope.querySelectorAll(ariaSelector)) candidates.add(el);

    for (const el of candidates) {
      if (!(el instanceof HTMLElement) && el.tagName !== 'USE') continue;
      if (el.closest('.' + HIDE)) continue;
      const reason = classify(el);
      if (!reason) continue;
      const post = resolvePost(el, reason);
      if (post) hide(post, reason);
    }
  }
  function scanSections() {
    const headings=document.querySelectorAll('h1,h2,h3,h4,[role="heading"]');
    for(const h of headings) {
      const t=norm(h.textContent);
      if(settings.stories && STORIES.has(t)) {
        const section=h.closest('[role="region"],[data-pagelet],[role="list"]')||h.parentElement?.parentElement;
        if(section) hide(section,'stories');
      }
      if(settings.reels && REELS.has(t)) {
        const section=h.closest('[role="region"],[data-pagelet],[role="list"]');
        if(section) hide(section,'reels');
      }
      if(settings.peopleGroupsPages && RECOMMENDATIONS.has(t)) {
        const section=h.closest('[role="region"],[data-pagelet],[role="list"]')||h.parentElement?.parentElement;
        if(section) hide(section,'peopleGroupsPages');
      }
    }
  }

  function scan(root=document) {
    if(!document.body) return;
    scanLabels(root);
    scanSections();
  }

  function queue() {
    if(queued) return;
    queued=true;
    requestAnimationFrame(()=>{queued=false;scan();});
  }

  chrome.storage.sync.get(DEFAULTS,values=>{
    settings={...DEFAULTS,...values,ads:true};
    scan();
  });
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area!=='sync') return;
    for(const [key,value] of Object.entries(changes)) {
      if(Object.prototype.hasOwnProperty.call(DEFAULTS,key) && key!=='ads') settings[key]=value.newValue;
    }
    restoreDisabled();
    scan();
  });
  new MutationObserver(queue).observe(document.documentElement,{
    childList:true,subtree:true,characterData:true,attributes:true,
    attributeFilter:['aria-label','aria-labelledby','href','xlink:href']
  });
})();