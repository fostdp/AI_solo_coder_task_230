const vegetables = [
  {
    id: 'tomato',
    name: '番茄',
    icon: '🍅',
    totalDays: 90,
    stages: [
      { name: '发芽期', days: 10, color: '#4CAF50' },
      { name: '幼苗期', days: 25, color: '#8BC34A' },
      { name: '开花期', days: 30, color: '#FFC107' },
      { name: '结果期', days: 25, color: '#FF5722' }
    ],
    care: {
      water: { frequency: 2, start: 0, message: '番茄需要保持土壤湿润，每周浇水2-3次' },
      fertilize: { frequency: 14, start: 20, message: '每两周施肥一次，使用复合肥' },
      pest: { frequency: 7, start: 30, message: '每周检查病虫害，注意防治蚜虫和白粉病' }
    }
  },
  {
    id: 'lettuce',
    name: '生菜',
    icon: '🥬',
    totalDays: 60,
    stages: [
      { name: '发芽期', days: 7, color: '#4CAF50' },
      { name: '莲座期', days: 20, color: '#8BC34A' },
      { name: '结球期', days: 33, color: '#2E7D32' }
    ],
    care: {
      water: { frequency: 2, start: 0, message: '生菜喜湿，每周浇水3次，保持土壤湿润' },
      fertilize: { frequency: 10, start: 10, message: '每10天施一次氮肥，促进叶片生长' },
      pest: { frequency: 10, start: 15, message: '注意防治蜗牛和蚜虫' }
    }
  },
  {
    id: 'cucumber',
    name: '黄瓜',
    icon: '🥒',
    totalDays: 70,
    stages: [
      { name: '发芽期', days: 8, color: '#4CAF50' },
      { name: '抽蔓期', days: 22, color: '#8BC34A' },
      { name: '开花期', days: 15, color: '#FFC107' },
      { name: '结瓜期', days: 25, color: '#0288D1' }
    ],
    care: {
      water: { frequency: 3, start: 0, message: '黄瓜需水量大，隔天浇水一次' },
      fertilize: { frequency: 10, start: 15, message: '每10天施一次肥，结果期增加钾肥' },
      pest: { frequency: 7, start: 20, message: '每周检查，防治霜霉病和瓜蚜' }
    }
  },
  {
    id: 'pepper',
    name: '辣椒',
    icon: '🌶️',
    totalDays: 100,
    stages: [
      { name: '发芽期', days: 12, color: '#4CAF50' },
      { name: '幼苗期', days: 30, color: '#8BC34A' },
      { name: '开花期', days: 25, color: '#FFC107' },
      { name: '结果期', days: 33, color: '#E53935' }
    ],
    care: {
      water: { frequency: 3, start: 0, message: '辣椒耐旱，每周浇水2次即可' },
      fertilize: { frequency: 14, start: 20, message: '每两周施肥一次，开花后增加磷钾肥' },
      pest: { frequency: 10, start: 25, message: '注意防治炭疽病和红蜘蛛' }
    }
  },
  {
    id: 'radish',
    name: '萝卜',
    icon: '🥕',
    totalDays: 50,
    stages: [
      { name: '发芽期', days: 6, color: '#4CAF50' },
      { name: '叶生长期', days: 20, color: '#8BC34A' },
      { name: '肉质根膨大期', days: 24, color: '#FF9800' }
    ],
    care: {
      water: { frequency: 2, start: 0, message: '保持土壤湿润，每周浇水2次' },
      fertilize: { frequency: 15, start: 15, message: '膨大期增施钾肥，促进根部生长' },
      pest: { frequency: 10, start: 10, message: '注意防治菜青虫和根蛆' }
    }
  },
  {
    id: 'spinach',
    name: '菠菜',
    icon: '🥬',
    totalDays: 45,
    stages: [
      { name: '发芽期', days: 5, color: '#4CAF50' },
      { name: '幼苗期', days: 15, color: '#8BC34A' },
      { name: '旺长期', days: 25, color: '#2E7D32' }
    ],
    care: {
      water: { frequency: 3, start: 0, message: '菠菜喜湿，每2天浇水一次' },
      fertilize: { frequency: 10, start: 10, message: '每10天施一次氮肥，促进叶片生长' },
      pest: { frequency: 10, start: 15, message: '注意防治潜叶蝇和蚜虫' }
    }
  }
];

module.exports = vegetables;
