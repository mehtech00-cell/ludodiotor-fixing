// Gladiamench Arena System
// 10 arenas with Persian names, unlock progression based on cups

const GMArena = (function(){
  'use strict';

  const ARENAS = [
    { id: 0, name: 'جزیره بهشتی', nameEn: 'Paradise Island', cupsRequired: 0, icon: '🏝', league: 'bronze' },
    { id: 1, name: 'ساحل طلایی', nameEn: 'Golden Coast', cupsRequired: 900, icon: '🏖', league: 'silver' },
    { id: 2, name: 'جنگل افسانه', nameEn: 'Mystic Forest', cupsRequired: 1800, icon: '🌳', league: 'gold' },
    { id: 3, name: 'کوه آتشفشان', nameEn: 'Volcano Peak', cupsRequired: 2700, icon: '🌋', league: 'diamond' },
    { id: 4, name: 'صحرای طوفانی', nameEn: 'Storm Desert', cupsRequired: 3600, icon: '🏜', league: 'platinum' },
    { id: 5, name: 'دریاچه یخی', nameEn: 'Frozen Lake', cupsRequired: 4500, icon: '🧊', league: 'legend' },
    { id: 6, name: 'قلمرو اساطیر', nameEn: 'Legendary Realm', cupsRequired: 5400, icon: '👑', league: 'myth' }
  ];

  let LANGUAGE = 'fa';

  function setLanguage(lang) {
    LANGUAGE = lang === 'en' ? 'en' : 'fa';
  }

  function getArenaInfo(cups) {
    let current = ARENAS[0];
    for (let i = ARENAS.length - 1; i >= 0; i--) {
      if (cups >= ARENAS[i].cupsRequired) {
        current = ARENAS[i];
        break;
      }
    }
    return {
      ...current,
      displayName: LANGUAGE === 'en' ? current.nameEn : current.name
    };
  }

  function getArenaById(id) {
    if (id < 0 || id >= ARENAS.length) return ARENAS[0];
    const arena = ARENAS[id];
    return {
      ...arena,
      displayName: LANGUAGE === 'en' ? arena.nameEn : arena.name
    };
  }

  function getAllArenas() {
    return ARENAS.map(a => ({
      ...a,
      displayName: LANGUAGE === 'en' ? a.nameEn : a.name
    }));
  }

  function isArenaUnlocked(userCups, arenaId) {
    if (arenaId < 0 || arenaId >= ARENAS.length) return false;
    return userCups >= ARENAS[arenaId].cupsRequired;
  }

  return {
    setLanguage,
    getArenaInfo,
    getArenaById,
    getAllArenas,
    isArenaUnlocked,
    ARENAS
  };
})();

if (typeof window !== 'undefined') {
  window.GMArena = GMArena;
}
