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
    slug: 'vacant-0',
    name: '空地',
    enName: 'Vacant Lot',
    owner: '尚無住民',
    status: 'vacant',
    desc: '這塊地還沒有人住，等一位新鄰居搬來。',
    url: '',
  },
  {
    lotId: 1,
    slug: 'vacant-1',
    name: '空地',
    enName: 'Vacant Lot',
    owner: '尚無住民',
    status: 'vacant',
    desc: '這塊地還沒有人住，等一位新鄰居搬來。',
    url: '',
  },
  {
    lotId: 2,
    slug: 'slow-brew-tea-house',
    name: '慢煮茶屋',
    enName: 'Slow Brew Tea House',
    owner: '小上石',
    builder: 'teapot',
    status: 'soon',
    desc: '茶壺裡正慢慢熬著熱茶與靈感，屋內的點心和作品也還在準備中。',
    url: '',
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
    slug: 'vacant-4',
    name: '空地',
    enName: 'Vacant Lot',
    owner: '尚無住民',
    status: 'vacant',
    desc: '這塊地還沒有人住，等一位新鄰居搬來。',
    url: '',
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
