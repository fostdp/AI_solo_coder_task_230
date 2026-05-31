const express = require('express');
const router = express.Router();
const { plantings, comments, records } = require('../models/storage');
const vegetables = require('../data/vegetables');

router.get('/public-gardens', (req, res) => {
  try {
    const publicGardens = plantings.getPublic();
    
    const gardensWithDetails = publicGardens.map(garden => {
      const veg = vegetables.find(v => v.id === garden.vegetableId);
      const sowingDate = new Date(garden.sowingDate);
      const today = new Date();
      const daysSinceSowing = Math.floor((today - sowingDate) / (1000 * 60 * 60 * 24));
      const totalDays = veg ? veg.totalDays : 90;
      const progress = Math.min(100, Math.floor((daysSinceSowing / totalDays) * 100));
      
      const recentRecords = records.getByPlantingId(garden.id).slice(0, 3);
      const gardenComments = comments.getByPlantingId(garden.id);
      
      return {
        ...garden,
        vegetable: veg,
        progress,
        daysSinceSowing,
        recentRecords,
        commentsCount: gardenComments.length
      };
    });
    
    res.json(gardensWithDetails.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
  } catch (error) {
    res.status(500).json({ error: '获取公开菜园失败' });
  }
});

router.get('/public-garden/:id', (req, res) => {
  try {
    const garden = plantings.getById(req.params.id);
    
    if (!garden || !garden.isPublic) {
      return res.status(404).json({ error: '菜园不存在或未公开' });
    }
    
    const veg = vegetables.find(v => v.id === garden.vegetableId);
    const sowingDate = new Date(garden.sowingDate);
    const today = new Date();
    const daysSinceSowing = Math.floor((today - sowingDate) / (1000 * 60 * 60 * 24));
    const totalDays = veg ? veg.totalDays : 90;
    const progress = Math.min(100, Math.floor((daysSinceSowing / totalDays) * 100));
    
    const gardenRecords = records.getByPlantingId(garden.id);
    const gardenComments = comments.getByPlantingId(garden.id);
    
    res.json({
      ...garden,
      vegetable: veg,
      progress,
      daysSinceSowing,
      records: gardenRecords,
      comments: gardenComments
    });
  } catch (error) {
    res.status(500).json({ error: '获取菜园详情失败' });
  }
});

router.put('/garden/:id/public', (req, res) => {
  try {
    const { isPublic } = req.body;
    const updated = plantings.update(req.params.id, { isPublic: !!isPublic });
    
    if (!updated) {
      return res.status(404).json({ error: '菜园不存在' });
    }
    
    res.json({ success: true, planting: updated });
  } catch (error) {
    res.status(500).json({ error: '更新失败' });
  }
});

router.get('/garden/:id/comments', (req, res) => {
  try {
    const garden = plantings.getById(req.params.id);
    
    if (!garden) {
      return res.status(404).json({ error: '菜园不存在' });
    }
    
    const gardenComments = comments.getByPlantingId(req.params.id);
    res.json(gardenComments);
  } catch (error) {
    res.status(500).json({ error: '获取评论失败' });
  }
});

router.post('/garden/:id/comments', (req, res) => {
  try {
    const garden = plantings.getById(req.params.id);
    
    if (!garden) {
      return res.status(404).json({ error: '菜园不存在' });
    }
    
    const { author, content } = req.body;
    
    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: '评论内容不能为空' });
    }
    
    const newComment = comments.create({
      plantingId: req.params.id,
      author: author || '匿名邻居',
      content: content.trim()
    });
    
    res.status(201).json(newComment);
  } catch (error) {
    res.status(500).json({ error: '发布评论失败' });
  }
});

router.delete('/comment/:id', (req, res) => {
  try {
    const deleted = comments.delete(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ error: '评论不存在' });
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: '删除评论失败' });
  }
});

module.exports = router;
