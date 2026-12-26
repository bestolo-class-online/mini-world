import { PALETTE } from '../world/palette.js';

export const RESIDENTS = [
  {
    id: 'xiaoshangshi',
    name: '小上石',
    species: 'bear',
    lotId: 2,
    height: 1.15, // 依個性偏精巧（0.96 × 1.2）
    speed: 0.9, // 悠閒從容的散步速度
    shirtColor: PALETTE.cream,
    overallsColor: PALETTE.accent,
    pocketColor: PALETTE.woodDark,
    lines: [
      '歡迎來到快樂小島，這裡有好玩的事物，等待你來發掘。',
      '唔……那個，茶剛泡好，要稍微吹涼一點再喝喔。',
      '只要看著壺嘴冒出來的白煙，心情就會慢慢靜下來呢。',
      '如果不嫌棄的話，可以在島上多逛逛再走喔。',
    ],
    chatLines: [
      '嗨！好朋友有空來泡泡茶聊聊天呀。',
      '今天的水溫剛剛好，我留了一壺給你。',
      '其實我還在練習新茶點……下次請你試吃看看好嗎？',
    ],
    weights: {
      stroll: 26,
      idle: 18,
      bench: 16,
      nap: 14,
      home: 10,
      plaza: 8,
      beach: 4,
      dock: 2,
      field: 2,
      lighthouse: 2,
    },
    nightWeights: {
      home: 34,
      stroll: 18,
      idle: 16,
      bench: 14,
      nap: 10,
      plaza: 4,
      lighthouse: 4,
    },
  },
];
