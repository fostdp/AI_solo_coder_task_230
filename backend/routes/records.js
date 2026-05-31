const express = require('express');
const router = express.Router();
const { records, plantings } = require('../models/storage');
const vegetables = require('../data/vegetables');

router.get('/planting/:plantingId', (req, res) => {
  const plantingRecords = records.getByPlantingId(req.params.plantingId);
  res.json(plantingRecords);
});

router.post('/', (req, res) => {
  const { plantingId, type, date, notes, imageUrl } = req.body;

  if (!plantingId || !type || !date) {
    return res.status(400).json({ error: '种植ID、类型和日期为必填项' });
  }

  const planting = plantings.getById(plantingId);
  if (!planting) {
    return res.status(400).json({ error: '种植记录不存在' });
  }

  const record = records.create({
    plantingId,
    type,
    date,
    notes: notes || '',
    imageUrl: imageUrl || null
  });

  res.status(201).json(record);
});

router.delete('/:id', (req, res) => {
  const deleted = records.delete(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: '记录未找到' });
  }
  res.json({ success: true });
});

module.exports = router;
