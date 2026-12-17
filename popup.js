'use strict';

const DEFAULTS = {
  ads: true,
  unconnectedAuthors: true,
  unjoinedGroups: true,
  suggested: true,
  reels: true,
  stories: true,
  recommendations: true
};

const controls = [...document.querySelectorAll('[data-setting]')];

chrome.storage.sync.get(DEFAULTS, settings => {
  for (const control of controls) {
    const key = control.dataset.setting;
    control.checked = settings[key] !== false;
    control.addEventListener('change', () => {
      chrome.storage.sync.set({[key]: control.checked});
    });
  }
});