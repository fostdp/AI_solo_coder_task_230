const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR = path.join(__dirname, '..', 'data');
const PLANTINGS_FILE = path.join(DATA_DIR, 'plantings.json');
const RECORDS_FILE = path.join(DATA_DIR, 'records.json');
const REMINDERS_FILE = path.join(DATA_DIR, 'reminders.json');
const COMMENTS_FILE = path.join(DATA_DIR, 'comments.json');
const DIAGNOSES_FILE = path.join(DATA_DIR, 'diagnoses.json');
const WEATHER_CACHE_FILE = path.join(DATA_DIR, 'weather_cache.json');

function ensureDataFiles() {
  if (!fs.existsSync(PLANTINGS_FILE)) {
    fs.writeFileSync(PLANTINGS_FILE, JSON.stringify([], null, 2));
  }
  if (!fs.existsSync(RECORDS_FILE)) {
    fs.writeFileSync(RECORDS_FILE, JSON.stringify([], null, 2));
  }
  if (!fs.existsSync(REMINDERS_FILE)) {
    fs.writeFileSync(REMINDERS_FILE, JSON.stringify([], null, 2));
  }
  if (!fs.existsSync(COMMENTS_FILE)) {
    fs.writeFileSync(COMMENTS_FILE, JSON.stringify([], null, 2));
  }
  if (!fs.existsSync(DIAGNOSES_FILE)) {
    fs.writeFileSync(DIAGNOSES_FILE, JSON.stringify([], null, 2));
  }
  if (!fs.existsSync(WEATHER_CACHE_FILE)) {
    fs.writeFileSync(WEATHER_CACHE_FILE, JSON.stringify({}, null, 2));
  }
}

ensureDataFiles();

function readJSON(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(content);
}

function writeJSON(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

const plantings = {
  getAll: () => readJSON(PLANTINGS_FILE),
  getById: (id) => {
    const all = readJSON(PLANTINGS_FILE);
    return all.find(p => p.id === id);
  },
  getPublic: () => {
    const all = readJSON(PLANTINGS_FILE);
    return all.filter(p => p.isPublic === true);
  },
  create: (planting) => {
    const all = readJSON(PLANTINGS_FILE);
    const newPlanting = {
      ...planting,
      isPublic: planting.isPublic || false,
      id: uuidv4(),
      createdAt: new Date().toISOString()
    };
    all.push(newPlanting);
    writeJSON(PLANTINGS_FILE, all);
    return newPlanting;
  },
  update: (id, updates) => {
    const all = readJSON(PLANTINGS_FILE);
    const index = all.findIndex(p => p.id === id);
    if (index === -1) return null;
    all[index] = { ...all[index], ...updates, updatedAt: new Date().toISOString() };
    writeJSON(PLANTINGS_FILE, all);
    return all[index];
  },
  delete: (id) => {
    const all = readJSON(PLANTINGS_FILE);
    const filtered = all.filter(p => p.id !== id);
    writeJSON(PLANTINGS_FILE, filtered);
    return filtered.length < all.length;
  }
};

const records = {
  getAll: () => readJSON(RECORDS_FILE),
  getByPlantingId: (plantingId) => {
    const all = readJSON(RECORDS_FILE);
    return all.filter(r => r.plantingId === plantingId).sort((a, b) => 
      new Date(b.date) - new Date(a.date)
    );
  },
  create: (record) => {
    const all = readJSON(RECORDS_FILE);
    const newRecord = {
      ...record,
      id: uuidv4(),
      createdAt: new Date().toISOString()
    };
    all.push(newRecord);
    writeJSON(RECORDS_FILE, all);
    return newRecord;
  },
  delete: (id) => {
    const all = readJSON(RECORDS_FILE);
    const filtered = all.filter(r => r.id !== id);
    writeJSON(RECORDS_FILE, filtered);
    return filtered.length < all.length;
  }
};

const reminders = {
  getAll: () => readJSON(REMINDERS_FILE),
  getByPlantingId: (plantingId) => {
    const all = readJSON(REMINDERS_FILE);
    return all.filter(r => r.plantingId === plantingId).sort((a, b) => 
      new Date(a.reminderDate) - new Date(b.reminderDate)
    );
  },
  getUpcoming: () => {
    const all = readJSON(REMINDERS_FILE);
    const now = new Date();
    const twoDaysLater = new Date();
    twoDaysLater.setDate(twoDaysLater.getDate() + 2);
    return all.filter(r => 
      !r.completed && 
      new Date(r.reminderDate) >= now && 
      new Date(r.reminderDate) <= twoDaysLater
    ).sort((a, b) => new Date(a.reminderDate) - new Date(b.reminderDate));
  },
  create: (reminder) => {
    const all = readJSON(REMINDERS_FILE);
    const newReminder = {
      ...reminder,
      id: uuidv4(),
      completed: false,
      createdAt: new Date().toISOString()
    };
    all.push(newReminder);
    writeJSON(REMINDERS_FILE, all);
    return newReminder;
  },
  markCompleted: (id) => {
    const all = readJSON(REMINDERS_FILE);
    const index = all.findIndex(r => r.id === id);
    if (index === -1) return null;
    all[index].completed = true;
    all[index].completedAt = new Date().toISOString();
    writeJSON(REMINDERS_FILE, all);
    return all[index];
  },
  adjustWaterReminder: (id, skipDays) => {
    const all = readJSON(REMINDERS_FILE);
    const index = all.findIndex(r => r.id === id);
    if (index === -1) return null;
    const reminder = all[index];
    const originalDate = new Date(reminder.reminderDate);
    originalDate.setDate(originalDate.getDate() + skipDays);
    all[index].reminderDate = originalDate.toISOString();
    all[index].adjusted = true;
    all[index].adjustReason = 'rain';
    all[index].adjustDays = skipDays;
    writeJSON(REMINDERS_FILE, all);
    return all[index];
  },
  deleteByPlantingId: (plantingId) => {
    const all = readJSON(REMINDERS_FILE);
    const filtered = all.filter(r => r.plantingId !== plantingId);
    writeJSON(REMINDERS_FILE, filtered);
  }
};

const comments = {
  getAll: () => readJSON(COMMENTS_FILE),
  getByPlantingId: (plantingId) => {
    const all = readJSON(COMMENTS_FILE);
    return all.filter(c => c.plantingId === plantingId).sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );
  },
  create: (comment) => {
    const all = readJSON(COMMENTS_FILE);
    const newComment = {
      ...comment,
      id: uuidv4(),
      createdAt: new Date().toISOString()
    };
    all.push(newComment);
    writeJSON(COMMENTS_FILE, all);
    return newComment;
  },
  delete: (id) => {
    const all = readJSON(COMMENTS_FILE);
    const filtered = all.filter(c => c.id !== id);
    writeJSON(COMMENTS_FILE, filtered);
    return filtered.length < all.length;
  }
};

const diagnoses = {
  getAll: () => readJSON(DIAGNOSES_FILE),
  getByPlantingId: (plantingId) => {
    const all = readJSON(DIAGNOSES_FILE);
    return all.filter(d => d.plantingId === plantingId).sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );
  },
  create: (diagnosis) => {
    const all = readJSON(DIAGNOSES_FILE);
    const newDiagnosis = {
      ...diagnosis,
      id: uuidv4(),
      createdAt: new Date().toISOString()
    };
    all.push(newDiagnosis);
    writeJSON(DIAGNOSES_FILE, all);
    return newDiagnosis;
  },
  delete: (id) => {
    const all = readJSON(DIAGNOSES_FILE);
    const filtered = all.filter(d => d.id !== id);
    writeJSON(DIAGNOSES_FILE, filtered);
    return filtered.length < all.length;
  }
};

const weatherCache = {
  get: (location) => {
    const cache = readJSON(WEATHER_CACHE_FILE);
    return cache[location] || null;
  },
  set: (location, data) => {
    const cache = readJSON(WEATHER_CACHE_FILE);
    cache[location] = {
      ...data,
      cachedAt: new Date().toISOString()
    };
    writeJSON(WEATHER_CACHE_FILE, cache);
    return cache[location];
  },
  clear: () => {
    writeJSON(WEATHER_CACHE_FILE, JSON.stringify({}, null, 2));
  }
};

module.exports = { plantings, records, reminders, comments, diagnoses, weatherCache };
