const express = require('express');
const router = express.Router();
const vegetables = require('../data/vegetables');

router.get('/', (req, res) => {
  res.json(vegetables);
});

router.get('/:id', (req, res) => {
  const veg = vegetables.find(v => v.id === req.params.id);
  if (!veg) {
    return res.status(404).json({ error: '蔬菜种类未找到' });
  }
  res.json(veg);
});

module.exports = router;
