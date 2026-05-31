const express = require('express');
const router = express.Router();
const { reminders, plantings } = require('../models/storage');
const vegetables = require('../data/vegetables');

router.get('/upcoming', (req, res) => {
  const upcoming = reminders.getUpcoming();
  const enriched = upcoming.map(r => {
    const planting = plantings.getById(r.plantingId);
    const veg = planting ? vegetables.find(v => v.id === planting.vegetableId) : null;
    return {
      ...r,
      planting,
      vegetable: veg
    };
  });
  res.json(enriched);
});

router.get('/planting/:plantingId', (req, res) => {
  const plantingReminders = reminders.getByPlantingId(req.params.plantingId);
  res.json(plantingReminders);
});

router.put('/:id/complete', (req, res) => {
  const completed = reminders.markCompleted(req.params.id);
  if (!completed) {
    return res.status(404).json({ error: '提醒未找到' });
  }
  res.json(completed);
});

module.exports = router;
