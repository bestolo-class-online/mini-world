export const DOMAIN = '';

export const STATUS_LABEL = {
  open: '營業中',
  building: '施工中',
  soon: '即將開放',
  vacant: '招募住民',
};

export const HOUSES = [
  {
    lotId: 0,
    slug: 'campus-repair-house',
    name: '校園教室配置及報修屋',
    enName: 'Campus Map & Repair House',
    owner: '小狸師傅',
    builder: 'workshop',
    status: 'open',
    desc: '認識學校教室位置及關心學校公物',
    url: 'https://sites.google.com/st.tc.edu.tw/hsesaffairs/%E6%A0%A1%E5%9C%92%E6%95%99%E5%AE%A4%E9%85%8D%E7%BD%AE%E7%B3%BB%E7%B5%B1?authuser=0',
  },
  {
    lotId: 1,
    slug: 'bill-data-hub',
    name: '帳單數據中心',
    enName: 'Bill Data Hub',
    owner: '小緊張管家',
    builder: 'ledger',
    status: 'open',
    desc: '校園的日常生活費資訊。',
    url: 'https://sites.google.com/st.tc.edu.tw/hsesaffairs/%E5%B8%B3%E5%96%AE%E6%95%B8%E6%93%9A%E5%88%86%E6%9E%90?authuser=0',
  },
  {
    lotId: 2,
    slug: 'slow-brew-tea-house',
    name: '慢煮茶屋',
    enName: 'Slow Brew Tea House',
    owner: '小上石',
    builder: 'teapot',
    status: 'open',
    desc: '茶壺裡正慢慢熬著熱茶與靈感，屋內的點心和作品靠你的創意來產出。',
    url: 'https://sites.google.com/st.tc.edu.tw/digital-learning-aids/%E5%AD%B8%E7%BF%92%E8%B3%87%E6%BA%90/%E7%AB%B6%E8%B3%BD%E4%BD%9C%E5%93%81%E4%B8%8A%E5%82%B3%E5%8F%8A%E8%A9%95%E5%AF%A9?authuser=0',
  },
  {
    lotId: 3,
    slug: 'vacant-3',
    name: '空地',
    enName: 'Vacant Lot',
    owner: '尚無住民',
    status: 'vacant',
    desc: '這塊地還沒有人住，等一位新鄰居搬來。',
    url: '',
  },
  {
    lotId: 4,
    slug: 'water-filter-care',
    name: '飲水機分布及濾心保養',
    enName: 'Water Station & Filter Care',
    owner: '小企鵝管家',
    builder: 'filter',
    status: 'open',
    desc: '每日要喝的水，當然要知道位置及定期更換濾心',
    url: 'https://sites.google.com/st.tc.edu.tw/hsesaffairs/%E9%A3%B2%E6%B0%B4%E6%A9%9F%E5%88%86%E5%B8%83%E5%8F%8A%E6%BF%BE%E5%BF%83%E4%BF%9D%E9%A4%8A?authuser=0',
  },
];

export const HOLLOW = {
  lotId: 'hollow',
  slug: 'tree-hollow',
  name: '神秘樹洞',
  enName: 'Mysterious Hollow',
  owner: '???',
  status: 'soon',
  desc: '這是一棵神祕的大樹，不過現在還看不出裡面有什麼。',
  url: '',
};

export function houseUrl(house) {
  if (!house || !house.url) return null;
  const raw = house.url.trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;

  const sep = raw.includes('?') ? '&' : '?';
  const path = `${raw}${sep}from=village`;
  if (import.meta.env.DEV && DOMAIN) {
    return `${DOMAIN.replace(/\/$/, '')}${path.startsWith('/') ? path : '/' + path}`;
  }
  return path;
}
