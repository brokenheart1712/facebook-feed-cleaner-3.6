'use strict';

const DEFAULTS = {
  suggested: true,
  stories: true,
  reels: true,
  nonFriendFollow: true,
  peopleGroupsPages: true
};

const controls = document.querySelectorAll('[data-k]');

chrome.storage.sync.get(DEFAULTS, settings => {
  for (const control of controls) {
    const key = control.dataset.k;
    control.checked = settings[key] !== false;
    control.addEventListener('change', () => {
      chrome.storage.sync.set({[key]: control.checked});
    });
  }
});