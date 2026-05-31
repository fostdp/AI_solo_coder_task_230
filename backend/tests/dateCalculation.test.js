const assert = require('assert');
const { addDays, addDaysOldBuggy, formatDate } = require('../utils/dateUtils');

console.log('='.repeat(60));
console.log('📅 测试1: 跨月日期计算验证');
console.log('='.repeat(60));

const testCases = [
  {
    name: '月末+5天（跨月）',
    startDate: '2024-04-26',
    days: 5,
    expected: '2024-05-01',
    description: '4月26日 + 5天 = 5月1日'
  },
  {
    name: '45天跨月（bug场景）',
    startDate: '2024-04-20',
    days: 45,
    expected: '2024-06-04',
    description: '4月20日 + 45天 = 6月4日（bug会错误返回5月20日）'
  },
  {
    name: '月末最后一天+1天',
    startDate: '2024-04-30',
    days: 1,
    expected: '2024-05-01',
    description: '4月30日 + 1天 = 5月1日'
  },
  {
    name: '2月闰年跨月',
    startDate: '2024-02-26',
    days: 5,
    expected: '2024-03-02',
    description: '闰年2月26日 + 5天 = 3月2日（2024是闰年，2月有29天：26+5=31→3月2日）'
  },
  {
    name: '2月平年跨月',
    startDate: '2023-02-26',
    days: 5,
    expected: '2023-03-03',
    description: '平年2月26日 + 5天 = 3月3日（2023是平年，2月有28天：26+5=31→3月3日）'
  },
  {
    name: '跨年计算',
    startDate: '2024-12-25',
    days: 10,
    expected: '2025-01-04',
    description: '2024年12月25日 + 10天 = 2025年1月4日'
  },
  {
    name: '大月跨月（31天）',
    startDate: '2024-07-28',
    days: 7,
    expected: '2024-08-04',
    description: '7月28日 + 7天 = 8月4日'
  },
  {
    name: '番茄第45天提醒（真实场景）',
    startDate: '2024-04-15',
    days: 45,
    expected: '2024-05-30',
    description: '4月15日播种 + 45天 = 5月30日'
  },
  {
    name: '0天（播种日当天）',
    startDate: '2024-05-01',
    days: 0,
    expected: '2024-05-01',
    description: '播种日当天 = 同一天'
  },
  {
    name: '30天正好跨月',
    startDate: '2024-06-15',
    days: 30,
    expected: '2024-07-15',
    description: '6月15日 + 30天 = 7月15日'
  },
  {
    name: '90天整周期（番茄完整周期）',
    startDate: '2024-03-01',
    days: 90,
    expected: '2024-05-30',
    description: '3月1日 + 90天 = 5月30日'
  }
];

let passed = 0;
let failed = 0;

console.log('\n✅ 使用修复后的 addDays 函数:');
console.log('-'.repeat(60));

testCases.forEach((tc, index) => {
  const resultDate = addDays(tc.startDate, tc.days);
  const result = formatDate(resultDate);
  const isCorrect = result === tc.expected;
  
  if (isCorrect) {
    console.log(`✅ ${index + 1}. ${tc.name}`);
    console.log(`   ${tc.description}`);
    console.log(`   结果: ${result} ✓`);
    passed++;
  } else {
    console.log(`❌ ${index + 1}. ${tc.name}`);
    console.log(`   ${tc.description}`);
    console.log(`   期望: ${tc.expected}`);
    console.log(`   实际: ${result} ✗`);
    failed++;
  }
  console.log('');
});

console.log('-'.repeat(60));
console.log('\n❌ 对比旧的 buggy 实现（展示问题）:');
console.log('-'.repeat(60));

const bugDemoCases = testCases.filter(tc => {
  const buggyResult = addDaysOldBuggy(tc.startDate, tc.days);
  const buggyFormatted = formatDate(buggyResult);
  return buggyFormatted !== tc.expected;
});

if (bugDemoCases.length > 0) {
  bugDemoCases.forEach((tc, index) => {
    const fixedResult = formatDate(addDays(tc.startDate, tc.days));
    const buggyResult = addDaysOldBuggy(tc.startDate, tc.days);
    const buggyFormatted = formatDate(buggyResult);
    
    console.log(`⚠️  ${index + 1}. ${tc.name}`);
    console.log(`   ${tc.description}`);
    console.log(`   buggy实现: ${buggyFormatted} (同号错误!)`);
    console.log(`   修复后:  ${fixedResult} ✓`);
    console.log(`   说明: 旧实现错误地将日期加到下个月的同一天号`);
    console.log('');
  });
} else {
  console.log('   所有测试用例在buggy实现中也巧合正确');
}

console.log('='.repeat(60));
console.log(`📊 测试结果: ${passed}/${testCases.length} 通过`);
if (failed === 0) {
  console.log('🎉 所有日期计算测试通过！');
} else {
  console.log(`❌ ${failed} 个测试失败`);
  process.exit(1);
}
console.log('='.repeat(60));

module.exports = { passed, failed, total: testCases.length };
