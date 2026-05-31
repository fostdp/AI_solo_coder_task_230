function addDays(date, days) {
  const result = new Date(date);
  result.setUTCHours(0, 0, 0, 0);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function addDaysOldBuggy(date, days) {
  const sowingDate = new Date(date);
  const reminderDate = new Date(sowingDate);
  reminderDate.setDate(sowingDate.getDate() + days);
  return reminderDate;
}

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

function isSameDay(date1, date2) {
  return formatDate(date1) === formatDate(date2);
}

module.exports = { addDays, addDaysOldBuggy, formatDate, isSameDay };
