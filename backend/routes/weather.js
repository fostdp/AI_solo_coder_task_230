const express = require('express');
const router = express.Router();
const { weatherCache, reminders, plantings } = require('../models/storage');
const vegetables = require('../data/vegetables');

const weatherConditions = [
  { id: 'sunny', name: '晴天', icon: '☀️', tempRange: [20, 35] },
  { id: 'cloudy', name: '多云', icon: '⛅', tempRange: [15, 28] },
  { id: 'overcast', name: '阴天', icon: '☁️', tempRange: [12, 24] },
  { id: 'light_rain', name: '小雨', icon: '🌦️', tempRange: [10, 22], rain: 5 },
  { id: 'moderate_rain', name: '中雨', icon: '🌧️', tempRange: [8, 20], rain: 15 },
  { id: 'heavy_rain', name: '大雨', icon: '🌧️', tempRange: [6, 18], rain: 30 },
  { id: 'thunderstorm', name: '雷阵雨', icon: '⛈️', tempRange: [15, 28], rain: 20 },
  { id: 'drizzle', name: '毛毛雨', icon: '🌧️', tempRange: [12, 22], rain: 2 }
];

function generateMockWeather(location, date = new Date()) {
  const dateStr = date.toISOString().split('T')[0];
  const seed = location.charCodeAt(0) + location.charCodeAt(location.length - 1) + date.getDate();
  
  const random = (s) => {
    const x = Math.sin(s) * 10000;
    return x - Math.floor(x);
  };
  
  const conditionIndex = Math.floor(random(seed) * weatherConditions.length);
  const condition = weatherConditions[conditionIndex];
  
  const tempVariation = random(seed + 1) * 10 - 5;
  const avgTemp = (condition.tempRange[0] + condition.tempRange[1]) / 2;
  
  return {
    date: dateStr,
    location,
    condition: condition.id,
    conditionName: condition.name,
    icon: condition.icon,
    temperature: {
      high: Math.round(condition.tempRange[1] + tempVariation),
      low: Math.round(condition.tempRange[0] + tempVariation - 5),
      current: Math.round(avgTemp + tempVariation)
    },
    humidity: Math.round(40 + random(seed + 2) * 40),
    windSpeed: Math.round(random(seed + 3) * 20),
    uvIndex: condition.id.includes('rain') || condition.id === 'overcast' 
      ? Math.round(random(seed + 4) * 3) 
      : Math.round(3 + random(seed + 4) * 8),
    rainfall: condition.rain || 0,
    tips: generateWeatherTips(condition)
  };
}

function generateWeatherTips(condition) {
  const tips = [];
  
  if (condition.rain && condition.rain > 0) {
    if (condition.rain >= 20) {
      tips.push('🚨 大雨预警：检查排水系统，避免积水');
      tips.push('⚠️ 浇水提醒自动推迟，请查看调整');
    } else if (condition.rain >= 5) {
      tips.push('🌧️ 有降雨，可适当减少人工浇水');
    } else {
      tips.push('🌦️ 轻微降雨，可能需要少量补充浇水');
    }
  }
  
  if (!condition.rain || condition.rain < 5) {
    tips.push('☀️ 注意保持土壤湿度');
  }
  
  if (condition.tempRange[1] > 30) {
    tips.push('🌡️ 高温天气，注意遮阳和多浇水');
    tips.push('💧 早晚浇水效果更好');
  }
  
  if (condition.tempRange[0] < 10) {
    tips.push('❄️ 低温注意保暖，可能需要覆盖');
  }
  
  return tips;
}

function generateForecast(location, days = 7) {
  const forecast = [];
  const today = new Date();
  
  for (let i = 0; i < days; i++) {
    const forecastDate = new Date(today);
    forecastDate.setDate(forecastDate.getDate() + i);
    forecast.push(generateMockWeather(location, forecastDate));
  }
  
  return forecast;
}

function calculateRainfall(forecast) {
  let totalRainfall = 0;
  let rainDays = 0;
  
  forecast.forEach(day => {
    if (day.rainfall > 0) {
      totalRainfall += day.rainfall;
      rainDays++;
    }
  });
  
  return { totalRainfall, rainDays };
}

function shouldSkipWatering(rainfall, vegetableType) {
  if (rainfall.totalRainfall < 5) {
    return { skip: false, reason: '降雨量不足，需要正常浇水' };
  }
  
  if (rainfall.totalRainfall >= 30) {
    return { skip: true, days: 3, reason: '大雨（30mm+），可推迟浇水3天' };
  }
  
  if (rainfall.totalRainfall >= 15) {
    return { skip: true, days: 2, reason: '中雨（15-30mm），可推迟浇水2天' };
  }
  
  if (rainfall.totalRainfall >= 5) {
    return { skip: true, days: 1, reason: '小雨（5-15mm），可推迟浇水1天' };
  }
  
  return { skip: false };
}

router.get('/current', (req, res) => {
  try {
    const location = req.query.location || '北京市';
    
    const cached = weatherCache.get(location);
    if (cached) {
      const cacheTime = new Date(cached.cachedAt);
      const now = new Date();
      const diffMinutes = (now - cacheTime) / (1000 * 60);
      
      if (diffMinutes < 30) {
        return res.json({
          ...cached,
          fromCache: true,
          cacheAge: Math.round(diffMinutes)
        });
      }
    }
    
    const weather = generateMockWeather(location);
    const cachedWeather = weatherCache.set(location, weather);
    
    res.json({
      ...cachedWeather,
      fromCache: false
    });
  } catch (error) {
    console.error('天气获取错误:', error);
    res.status(500).json({ error: '获取天气信息失败' });
  }
});

router.get('/forecast', (req, res) => {
  try {
    const location = req.query.location || '北京市';
    const days = Math.min(parseInt(req.query.days) || 7, 14);
    
    const forecast = generateForecast(location, days);
    const rainfall = calculateRainfall(forecast);
    
    res.json({
      location,
      forecast,
      rainfallSummary: {
        totalRainfall: rainfall.totalRainfall,
        rainDays: rainfall.rainDays,
        averageRainfall: rainfall.rainDays > 0 
          ? Math.round(rainfall.totalRainfall / rainfall.rainDays * 10) / 10 
          : 0
      }
    });
  } catch (error) {
    res.status(500).json({ error: '获取天气预报失败' });
  }
});

router.post('/check-and-adjust', async (req, res) => {
  try {
    const location = req.query.location || '北京市';
    const { plantingId } = req.body;
    
    const forecast = generateForecast(location, 3);
    const rainfall = calculateRainfall(forecast);
    
    const adjustment = shouldSkipWatering(rainfall);
    
    let adjustedReminders = [];
    
    if (adjustment.skip) {
      let plantingIds = [];
      
      if (plantingId) {
        plantingIds = [plantingId];
      } else {
        const allPlantings = plantings.getAll();
        plantingIds = allPlantings.map(p => p.id);
      }
      
      plantingIds.forEach(pid => {
        const reminderList = reminders.getByPlantingId(pid);
        const waterReminders = reminderList.filter(r => 
          r.type === 'water' && 
          !r.completed && 
          !r.adjusted
        );
        
        waterReminders.forEach(reminder => {
          const adjusted = reminders.adjustWaterReminder(reminder.id, adjustment.days);
          if (adjusted) {
            adjustedReminders.push({
              original: reminder,
              adjusted,
              reason: adjustment.reason
            });
          }
        });
      });
    }
    
    res.json({
      success: true,
      location,
      forecastSummary: {
        rainfall: rainfall.totalRainfall,
        rainDays: rainfall.rainDays
      },
      adjustment,
      adjustedReminders,
      adjustmentCount: adjustedReminders.length
    });
  } catch (error) {
    console.error('调整浇水提醒错误:', error);
    res.status(500).json({ error: '调整浇水提醒失败' });
  }
});

router.get('/watering-advice', (req, res) => {
  try {
    const location = req.query.location || '北京市';
    const vegetableId = req.query.vegetable;
    
    const current = generateMockWeather(location);
    const forecast = generateForecast(location, 3);
    const rainfall = calculateRainfall(forecast);
    const adjustment = shouldSkipWatering(rainfall);
    
    const veg = vegetables.find(v => v.id === vegetableId);
    
    const advice = {
      location,
      currentWeather: {
        condition: current.conditionName,
        icon: current.icon,
        temperature: current.temperature,
        rainfall: current.rainfall
      },
      rainfallForecast: {
        next3Days: rainfall.totalRainfall,
        rainDays: rainfall.rainDays
      },
      wateringAdvice: adjustment,
      vegetableSpecific: null,
      tips: current.tips
    };
    
    if (veg) {
      const waterFreq = veg.care.water?.frequency || 3;
      advice.vegetableSpecific = {
        name: veg.name,
        normalWaterFrequency: `每${waterFreq}天浇水一次`,
        startDay: veg.care.water?.start || 1,
        adjustedAdvice: adjustment.skip 
          ? `根据天气，建议推迟${adjustment.days}天浇水` 
          : '天气正常，按计划浇水'
      };
    }
    
    res.json(advice);
  } catch (error) {
    res.status(500).json({ error: '获取浇水建议失败' });
  }
});

module.exports = router;
