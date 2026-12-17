const d={ads:true,suggested:true,reels:true,nonFriendFollow:true,peopleGroupsPages:true};
chrome.storage.sync.get(d,v=>document.querySelectorAll('[data-k]').forEach(x=>{
  const k=x.dataset.k;
  x.checked=v[k]!==false;
  x.addEventListener('change',()=>chrome.storage.sync.set({[k]:x.checked}));
}));