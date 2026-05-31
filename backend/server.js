const express = require('express');
const cors = require('cors');
const path = require('path');

const vegetablesRoute = require('./routes/vegetables');
const plantingsRoute = require('./routes/plantings');
const recordsRoute = require('./routes/records');
const remindersRoute = require('./routes/reminders');
const communityRoute = require('./routes/community');
const diagnosisRoute = require('./routes/diagnosis');
const weatherRoute = require('./routes/weather');

const app = express();
const PORT = 8080;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/images', express.static(path.join(__dirname, '..', 'frontend', 'images')));
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.use('/api/vegetables', vegetablesRoute);
app.use('/api/plantings', plantingsRoute);
app.use('/api/records', recordsRoute);
app.use('/api/reminders', remindersRoute);
app.use('/api/community', communityRoute);
app.use('/api/diagnosis', diagnosisRoute);
app.use('/api/weather', weatherRoute);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`家庭菜园智能提醒系统运行在 http://localhost:${PORT}`);
});
