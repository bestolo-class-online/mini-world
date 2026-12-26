import { PALETTE } from './world/palette.js';
import { HOLLOW, HOUSES, STATUS_LABEL, houseUrl } from './houses.js';
import { SITE } from './site.js';

export function createUI({
  onSelectLot,
  onCloseCard,
  onEnterHouse,
  onSelectTime,
  initialMood,
  sound,
}) {
  const style = document.createElement('style');
  style.textContent = `
    .mw-sr-nav {
      position: fixed;
      top: 10px;
      left: 10px;
      z-index: 60;
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      pointer-events: none;
    }
    .mw-sr-btn {
      position: absolute;
      left: -9999px;
      background: ${PALETTE.cream};
      color: ${PALETTE.ink};
      border: 2px solid ${PALETTE.ink};
      border-radius: 999px;
      padding: 6px 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      pointer-events: auto;
    }
    .mw-sr-btn:focus {
      position: static;
      outline: 3px solid ${PALETTE.accent};
      outline-offset: 2px;
    }

    .mw-card {
      position: fixed;
      left: 50%;
      bottom: 20px;
      transform: translate(-50%, 16px);
      width: min(380px, calc(100vw - 24px));
      background: ${PALETTE.cream};
      color: ${PALETTE.ink};
      border-radius: 20px;
      padding: 18px 20px;
      box-shadow: 0 14px 36px rgba(45, 35, 25, 0.18);
      border: 2px solid rgba(74, 58, 44, 0.12);
      z-index: 40;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.25s ease, transform 0.25s ease;
    }
    .mw-card.open {
      opacity: 1;
      pointer-events: auto;
      transform: translate(-50%, 0);
    }
    .mw-card-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
    }
    .mw-card-title {
      font-size: 19px;
      font-weight: 700;
      line-height: 1.25;
    }
    .mw-card-en {
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      opacity: 0.65;
      margin-top: 2px;
    }
    .mw-card-close {
      background: rgba(74, 58, 44, 0.08);
      border: none;
      color: ${PALETTE.ink};
      width: 30px;
      height: 30px;
      border-radius: 50%;
      font-size: 18px;
      line-height: 1;
      cursor: pointer;
      flex-shrink: 0;
    }
    .mw-card-close:hover {
      background: rgba(74, 58, 44, 0.16);
    }
    .mw-card-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 10px;
      font-size: 13px;
    }
    .mw-badge {
      display: inline-block;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      background: rgba(74, 58, 44, 0.1);
    }
    .mw-badge[data-status="open"] {
      background: ${PALETTE.grassLight};
    }
    .mw-badge[data-status="soon"] {
      background: ${PALETTE.sand};
    }
    .mw-badge[data-status="building"] {
      background: ${PALETTE.accent};
      color: #fff;
    }
    .mw-card-desc {
      margin-top: 10px;
      font-size: 14px;
      line-height: 1.55;
      opacity: 0.9;
    }
    .mw-card-enter {
      margin-top: 14px;
      width: 100%;
      padding: 10px 16px;
      border: none;
      border-radius: 12px;
      background: ${PALETTE.accent};
      color: #fff;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      display: none;
      text-align: center;
      text-decoration: none;
    }
    .mw-card-enter.visible {
      display: block;
    }
    .mw-card-enter:hover {
      filter: brightness(0.95);
    }

    .mw-fade {
      position: fixed;
      inset: 0;
      background: ${PALETTE.cream};
      opacity: 0;
      pointer-events: none;
      z-index: 100;
      transition: opacity 0.45s ease;
    }
    .mw-fade.active {
      opacity: 1;
      pointer-events: auto;
    }

    .mw-bubble {
      position: fixed;
      left: 0;
      top: 0;
      transform: translate(-50%, -100%);
      max-width: min(240px, calc(100vw - 32px));
      background: ${PALETTE.cream};
      color: ${PALETTE.ink};
      padding: 9px 14px;
      border-radius: 16px;
      font-size: 13px;
      line-height: 1.45;
      box-shadow: 0 8px 20px rgba(45, 35, 25, 0.16);
      border: 2px solid rgba(74, 58, 44, 0.12);
      pointer-events: none;
      z-index: 35;
      opacity: 0;
      transition: opacity 0.2s ease;
    }
    .mw-bubble.visible {
      opacity: 1;
    }
    .mw-bubble::after {
      content: '';
      position: absolute;
      left: 50%;
      bottom: -8px;
      transform: translateX(-50%);
      border-width: 8px 7px 0 7px;
      border-style: solid;
      border-color: ${PALETTE.cream} transparent transparent transparent;
    }

    .mw-time-bar {
      position: fixed;
      top: 16px;
      right: 16px;
      display: flex;
      gap: 4px;
      padding: 4px;
      border-radius: 999px;
      background: rgba(253, 244, 230, 0.88);
      backdrop-filter: blur(8px);
      box-shadow: 0 6px 18px rgba(45, 35, 25, 0.12);
      border: 1px solid rgba(74, 58, 44, 0.1);
      z-index: 30;
    }
    .mw-time-btn {
      border: none;
      background: transparent;
      color: ${PALETTE.ink};
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s ease, color 0.2s ease;
    }
    .mw-time-btn.active {
      background: ${PALETTE.accent};
      color: #fff;
    }

    .mw-brand {
      position: fixed;
      top: 16px;
      left: 16px;
      z-index: 25;
      pointer-events: none;
      color: ${PALETTE.ink};
      text-shadow: 0 1px 10px rgba(255, 255, 255, 0.72);
    }
    .mw-brand-title {
      font-size: 20px;
      font-weight: 700;
      letter-spacing: 0.03em;
      line-height: 1.2;
    }
    .mw-brand-sub {
      font-size: 10px;
      letter-spacing: 0.18em;
      opacity: 0.68;
      margin-top: 2px;
    }

    .mw-gear-wrap {
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 35;
      transition: opacity 0.2s ease, transform 0.2s ease;
    }
    .mw-gear-wrap.hidden {
      opacity: 0;
      pointer-events: none;
      transform: translateY(8px);
    }
    .mw-gear-btn {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      border: 1px solid rgba(74, 58, 44, 0.14);
      background: rgba(253, 244, 230, 0.92);
      color: ${PALETTE.ink};
      font-size: 20px;
      line-height: 1;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(45, 35, 25, 0.14);
      display: grid;
      place-items: center;
    }
    .mw-menu {
      position: absolute;
      right: 0;
      bottom: 52px;
      width: 176px;
      background: ${PALETTE.cream};
      color: ${PALETTE.ink};
      border-radius: 16px;
      padding: 8px;
      box-shadow: 0 12px 28px rgba(45, 35, 25, 0.18);
      border: 1px solid rgba(74, 58, 44, 0.12);
      display: none;
      flex-direction: column;
      gap: 4px;
    }
    .mw-menu.open {
      display: flex;
    }
    .mw-menu-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      padding: 8px 10px;
      border: none;
      border-radius: 10px;
      background: transparent;
      color: ${PALETTE.ink};
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      text-align: left;
    }
    .mw-menu-item:hover {
      background: rgba(74, 58, 44, 0.08);
    }
    .mw-pill {
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(74, 58, 44, 0.12);
    }
    .mw-pill.on {
      background: ${PALETTE.grassLight};
    }

    dialog.mw-dialog {
      margin: auto;
      width: min(380px, calc(100vw - 28px));
      border: none;
      border-radius: 20px;
      padding: 22px;
      background: ${PALETTE.cream};
      color: ${PALETTE.ink};
      box-shadow: 0 18px 42px rgba(35, 25, 18, 0.25);
    }
    dialog.mw-dialog::backdrop {
      background: rgba(30, 26, 22, 0.4);
      backdrop-filter: blur(2px);
    }
    .mw-dialog-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }
    .mw-dialog-title {
      font-size: 18px;
      font-weight: 700;
    }
    .mw-dialog-body {
      font-size: 14px;
      line-height: 1.65;
    }
    .mw-dialog-body ul {
      padding-left: 18px;
      display: grid;
      gap: 6px;
    }
    .mw-dialog-credit {
      margin-top: 14px;
      padding-top: 10px;
      border-top: 1px solid rgba(74, 58, 44, 0.12);
      font-size: 12px;
      opacity: 0.72;
    }
    .mw-dialog-credit a {
      color: ${PALETTE.ink};
    }

    @media (max-width: 480px) {
      .mw-brand {
        top: 12px;
        left: 12px;
      }
      .mw-brand-title {
        font-size: 16px;
      }
      .mw-brand-sub {
        font-size: 9px;
      }
      .mw-time-bar {
        top: 12px;
        right: 12px;
        padding: 3px;
      }
      .mw-time-btn {
        padding: 5px 9px;
        font-size: 12px;
      }
      .mw-card {
        bottom: 14px;
        padding: 15px 16px;
      }
    }
  `;
  document.head.appendChild(style);

  // Keyboard / Screen-reader house list at top of body (excluding vacant lots)
  const nav = document.createElement('nav');
  nav.className = 'mw-sr-nav';
  nav.setAttribute('aria-label', '島上小屋清單');
  const navButtons = new Map();
  const focusableItems = [...HOUSES.filter((h) => h.status !== 'vacant'), HOLLOW];
  for (const item of focusableItems) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mw-sr-btn';
    btn.textContent = `${item.name}（${STATUS_LABEL[item.status] || item.status}）`;
    btn.addEventListener('click', () => {
      lastTriggerBtn = btn;
      onSelectLot(item.lotId);
    });
    nav.appendChild(btn);
    navButtons.set(item.lotId, btn);
  }
  document.body.prepend(nav);

  // House info card
  const card = document.createElement('section');
  card.className = 'mw-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'false');
  card.setAttribute('aria-labelledby', 'mw-card-title');
  card.innerHTML = `
    <div class="mw-card-head">
      <div>
        <h2 class="mw-card-title" id="mw-card-title"></h2>
        <div class="mw-card-en" id="mw-card-en"></div>
      </div>
      <button type="button" class="mw-card-close" aria-label="關閉介紹卡">×</button>
    </div>
    <div class="mw-card-meta">
      <span class="mw-badge" id="mw-card-status"></span>
      <span id="mw-card-owner"></span>
    </div>
    <p class="mw-card-desc" id="mw-card-desc"></p>
    <a class="mw-card-enter" id="mw-card-enter" target="_blank" rel="noopener noreferrer">進入</a>
  `;
  document.body.appendChild(card);

  const elTitle = card.querySelector('#mw-card-title');
  const elEn = card.querySelector('#mw-card-en');
  const elStatus = card.querySelector('#mw-card-status');
  const elOwner = card.querySelector('#mw-card-owner');
  const elDesc = card.querySelector('#mw-card-desc');
  const elClose = card.querySelector('.mw-card-close');
  const elEnter = card.querySelector('#mw-card-enter');

  const fade = document.createElement('div');
  fade.className = 'mw-fade';
  document.body.appendChild(fade);

  // Top-right time-of-day switcher
  const timeBar = document.createElement('div');
  timeBar.className = 'mw-time-bar';
  timeBar.setAttribute('role', 'group');
  timeBar.setAttribute('aria-label', '切換光線時間');
  const timeButtons = new Map();
  for (const [key, label] of [
    ['morning', '早上'],
    ['afternoon', '午後'],
    ['night', '晚上'],
  ]) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mw-time-btn';
    btn.textContent = label;
    if (key === initialMood) btn.classList.add('active');
    btn.addEventListener('click', () => {
      for (const [k, b] of timeButtons) b.classList.toggle('active', k === key);
      onSelectTime?.(key);
    });
    timeBar.appendChild(btn);
    timeButtons.set(key, btn);
  }
  document.body.appendChild(timeBar);

  // Top-left title & subtitle
  const brand = document.createElement('header');
  brand.className = 'mw-brand';
  brand.innerHTML = `
    <div class="mw-brand-title">${SITE.title}</div>
    <div class="mw-brand-sub">${SITE.subtitle}</div>
  `;
  document.body.appendChild(brand);

  // Bottom-right gear menu
  const gearWrap = document.createElement('div');
  gearWrap.className = 'mw-gear-wrap';
  gearWrap.innerHTML = `
    <div class="mw-menu" id="mw-menu">
      <button type="button" class="mw-menu-item" id="mw-sound-toggle">
        <span>音效</span>
        <span class="mw-pill" id="mw-sound-pill">關</span>
      </button>
      <button type="button" class="mw-menu-item" id="mw-help-btn"><span>怎麼玩</span></button>
      <button type="button" class="mw-menu-item" id="mw-about-btn"><span>關於</span></button>
    </div>
    <button type="button" class="mw-gear-btn" id="mw-gear-btn" aria-label="開啟設定選單">⚙</button>
  `;
  document.body.appendChild(gearWrap);

  const gearBtn = gearWrap.querySelector('#mw-gear-btn');
  const menu = gearWrap.querySelector('#mw-menu');
  const soundToggle = gearWrap.querySelector('#mw-sound-toggle');
  const soundPill = gearWrap.querySelector('#mw-sound-pill');
  const helpBtn = gearWrap.querySelector('#mw-help-btn');
  const aboutBtn = gearWrap.querySelector('#mw-about-btn');

  function syncSoundPill() {
    const on = Boolean(sound?.enabled);
    soundPill.textContent = on ? '開' : '關';
    soundPill.classList.toggle('on', on);
  }
  syncSoundPill();

  gearBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    menu.classList.toggle('open');
  });

  soundToggle.addEventListener('click', () => {
    sound?.setEnabled(!sound.enabled);
    syncSoundPill();
  });

  document.addEventListener('pointerdown', (e) => {
    if (!gearWrap.contains(e.target)) {
      menu.classList.remove('open');
    }
  });

  // Dialogs: Help & About
  const helpDialog = document.createElement('dialog');
  helpDialog.className = 'mw-dialog';
  helpDialog.innerHTML = `
    <div class="mw-dialog-head">
      <h3 class="mw-dialog-title">怎麼玩</h3>
      <button type="button" class="mw-card-close" aria-label="關閉">×</button>
    </div>
    <div class="mw-dialog-body">
      <ul>
        <li>拖曳畫面可以旋轉小島視角，滾輪或雙指縮放遠近。</li>
        <li>點擊島上的小屋、樹洞或空地，可以查看介紹與狀態。</li>
        <li>點到正在散步的小熊島主，他會轉向你並跟你說話喔！</li>
        <li>右上角可以隨時切換「早上／午後／晚上」的光線氛圍。</li>
      </ul>
    </div>
  `;
  document.body.appendChild(helpDialog);
  helpDialog.querySelector('.mw-card-close').addEventListener('click', () => helpDialog.close());
  helpDialog.addEventListener('click', (e) => {
    if (e.target === helpDialog) helpDialog.close();
  });

  const aboutDialog = document.createElement('dialog');
  aboutDialog.className = 'mw-dialog';
  aboutDialog.innerHTML = `
    <div class="mw-dialog-head">
      <h3 class="mw-dialog-title">關於${SITE.title}</h3>
      <button type="button" class="mw-card-close" aria-label="關閉">×</button>
    </div>
    <div class="mw-dialog-body">
      <p>${SITE.about}</p>
      <div class="mw-dialog-credit">
        <a href="${SITE.creditUrl}" target="_blank" rel="noopener noreferrer">${SITE.creditText}</a>
      </div>
    </div>
  `;
  document.body.appendChild(aboutDialog);
  aboutDialog.querySelector('.mw-card-close').addEventListener('click', () => aboutDialog.close());
  aboutDialog.addEventListener('click', (e) => {
    if (e.target === aboutDialog) aboutDialog.close();
  });

  helpBtn.addEventListener('click', () => {
    menu.classList.remove('open');
    helpDialog.showModal();
  });
  aboutBtn.addEventListener('click', () => {
    menu.classList.remove('open');
    aboutDialog.showModal();
  });

  const bubble = document.createElement('div');
  bubble.className = 'mw-bubble';
  document.body.appendChild(bubble);
  let bubbleTimer = null;

  function showBubble(text, screenX, screenY) {
    bubble.textContent = text;
    bubble.style.left = `${screenX}px`;
    bubble.style.top = `${screenY - 12}px`;
    bubble.classList.add('visible');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      bubble.classList.remove('visible');
    }, 3800);
  }

  function updateBubblePos(screenX, screenY) {
    if (!bubble.classList.contains('visible')) return;
    bubble.style.left = `${screenX}px`;
    bubble.style.top = `${screenY - 12}px`;
  }

  function hideBubble() {
    clearTimeout(bubbleTimer);
    bubble.classList.remove('visible');
  }

  let currentHouse = null;
  let lastTriggerBtn = null;

  function showCard(def) {
    currentHouse = def;
    elTitle.textContent = def.name;
    elEn.textContent = def.enName || '';
    elStatus.textContent = STATUS_LABEL[def.status] || def.status;
    elStatus.dataset.status = def.status;
    elOwner.textContent = def.owner ? `屋主：${def.owner}` : '';
    elDesc.textContent = def.desc || '';

    const url = houseUrl(def);
    const canEnter = def.status === 'open' && Boolean(url);
    elEnter.classList.toggle('visible', canEnter);
    if (canEnter) {
      elEnter.href = url;
    } else {
      elEnter.removeAttribute('href');
    }
    card.classList.add('open');
    menu.classList.remove('open');
    gearWrap.classList.add('hidden');

    // Move focus to close button for keyboard navigation
    elClose.focus({ preventScroll: true });
  }

  function hideCard() {
    if (!card.classList.contains('open')) return;
    card.classList.remove('open');
    gearWrap.classList.remove('hidden');
    currentHouse = null;
    if (lastTriggerBtn) {
      lastTriggerBtn.focus({ preventScroll: true });
      lastTriggerBtn = null;
    }
    onCloseCard();
  }

  elClose.addEventListener('click', hideCard);
  elEnter.addEventListener('click', (e) => {
    if (!currentHouse) return;
    if (window.self !== window.top) {
      // Inside Google Sites iframe: let <a target="_blank"> open synchronously!
      onEnterHouse(currentHouse, { inIframe: true });
      return;
    }
    e.preventDefault();
    onEnterHouse(currentHouse, { inIframe: false });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && card.classList.contains('open')) {
      hideCard();
    }
  });

  function setFade(active, instant = false) {
    fade.style.transition = instant ? 'none' : 'opacity 0.45s ease';
    fade.classList.toggle('active', active);
    if (instant) {
      void fade.offsetWidth;
      fade.style.transition = 'opacity 0.45s ease';
    }
  }

  return {
    showCard,
    hideCard,
    setFade,
    showBubble,
    updateBubblePos,
    hideBubble,
    isCardOpen: () => card.classList.contains('open'),
  };
}
