const express = require('express');
const router = express.Router();
const { plantings, reminders } = require('../models/storage');
const vegetables = require('../data/vegetables');
const { addDays } = require('../utils/dateUtils');

function generateReminders(planting) {
  const veg = vegetables.find(v => v.id === planting.vegetableId);
  if (!veg) return [];

  const sowingDate = new Date(planting.sowingDate);
  const remindersList = [];

  const careTypes = [
    { type: 'water', name: '浇水', icon: '💧' },
    { type: 'fertilize', name: '施肥', icon: '🌱' },
    { type: 'pest', name: '除虫', icon: '🐛' }
  ];

  careTypes.forEach(({ type, name, icon }) => {
    const care = veg.care[type];
    if (!care) return;

    let day = care.start;
    while (day < veg.totalDays) {
      const reminderDate = addDays(sowingDate, day);
      
      remindersList.push({
        plantingId: planting.id,
        type,
        typeName: name,
        icon,
        day,
        reminderDate: reminderDate.toISOString(),
        message: care.message
      });

      day += care.frequency;
    }
  });

  return remindersList;
}

router.get('/', (req, res) => {
  const allPlantings = plantings.getAll();
  const enriched = allPlantings.map(p => {
    const veg = vegetables.find(v => v.id === p.vegetableId);
    const sowingDate = new Date(p.sowingDate);
    const today = new Date();
    const daysPlanted = Math.floor((today - sowingDate) / (1000 * 60 * 60 * 24));
    
    let currentStage = null;
    let stageProgress = 0;
    let daysInStage = 0;
    let cumulativeDays = 0;

    if (veg) {
      for (const stage of veg.stages) {
        if (daysPlanted < cumulativeDays + stage.days) {
          currentStage = stage;
          daysInStage = daysPlanted - cumulativeDays;
          stageProgress = (daysInStage / stage.days) * 100;
          break;
        }
        cumulativeDays += stage.days;
      }
    }

    return {
      ...p,
      vegetable: veg,
      daysPlanted: Math.max(0, daysPlanted),
      currentStage,
      stageProgress,
      daysInStage,
      totalProgress: Math.min(100, (daysPlanted / (veg?.totalDays || 90)) * 100)
    };
  });
  res.json(enriched);
});

router.get('/:id', (req, res) => {
  const planting = plantings.getById(req.params.id);
  if (!planting) {
    return res.status(404).json({ error: '种植记录未找到' });
  }
  
  const veg = vegetables.find(v => v.id === planting.vegetableId);
  const sowingDate = new Date(planting.sowingDate);
  const today = new Date();
  const daysPlanted = Math.floor((today - sowingDate) / (1000 * 60 * 60 * 24));

  res.json({
    ...planting,
    vegetable: veg,
    daysPlanted: Math.max(0, daysPlanted)
  });
});

router.post('/', (req, res) => {
  const { vegetableId, sowingDate, location, notes } = req.body;

  if (!vegetableId || !sowingDate) {
    return res.status(400).json({ error: '蔬菜种类和播种日期为必填项' });
  }

  const veg = vegetables.find(v => v.id === vegetableId);
  if (!veg) {
    return res.status(400).json({ error: '无效的蔬菜种类' });
  }

  const planting = plantings.create({
    vegetableId,
    sowingDate,
    location: location || '',
    notes: notes || ''
  });

  const newReminders = generateReminders(planting);
  newReminders.forEach(r => reminders.create(r));

  res.status(201).json(planting);
});

router.put('/:id', (req, res) => {
  const { location, notes } = req.body;
  const updated = plantings.update(req.params.id, { location, notes });
  if (!updated) {
    return res.status(404).json({ error: '种植记录未找到' });
  }
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const deleted = plantings.delete(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: '种植记录未找到' });
  }
  reminders.deleteByPlantingId(req.params.id);
  res.json({ success: true });
});

module.exports = router;
