console.log('\n' + '='.repeat(70));
console.log('🧪 家庭菜园智能提醒系统 - 测试套件');
console.log('='.repeat(70));
console.log('\n测试时间: ' + new Date().toLocaleString('zh-CN'));
console.log('Node版本: ' + process.version);

const tests = [
  {
    name: '日期计算测试',
    file: './dateCalculation.test.js',
    description: '跨月日期验证'
  },
  {
    name: '图片压缩测试',
    file: './imageCompression.test.js',
    description: '压缩算法逻辑验证'
  },
  {
    name: '通知恢复测试',
    file: './notificationRecovery.test.js',
    description: '后台任务恢复机制'
  }
];

let totalPassed = 0;
let totalFailed = 0;
let totalTests = 0;

async function runAllTests() {
  console.log('\n📋 测试计划:');
  tests.forEach((t, i) => {
    console.log(`   ${i + 1}. ${t.name} - ${t.description}`);
  });
  
  for (let i = 0; i < tests.length; i++) {
    const test = tests[i];
    
    console.log('\n' + '─'.repeat(70));
    console.log(`运行测试 ${i + 1}/${tests.length}: ${test.name}`);
    console.log('─'.repeat(70));
    
    try {
      const result = require(test.file);
      
      if (result.passed !== undefined) {
        totalPassed += result.passed;
        totalFailed += result.failed || 0;
        totalTests += result.total;
      }
      
      console.log(`\n✅ ${test.name} 完成`);
    } catch (error) {
      console.error(`\n❌ ${test.name} 执行失败:`, error.message);
      totalFailed++;
    }
  }
  
  console.log('\n' + '='.repeat(70));
  console.log('📊 整体测试结果');
  console.log('='.repeat(70));
  
  console.log(`\n   测试套件: ${tests.length} 个`);
  console.log(`   测试用例: ${totalTests} 个`);
  console.log(`   通过: ${totalPassed} ✅`);
  console.log(`   失败: ${totalFailed} ❌`);
  console.log(`   通过率: ${totalTests > 0 ? ((totalPassed / totalTests) * 100).toFixed(1) : 0}%`);
  
  console.log('\n' + '─'.repeat(70));
  if (totalFailed === 0) {
    console.log('🎉 所有测试通过！代码质量优秀！');
  } else {
    console.log('⚠️ 部分测试失败，请检查以上输出');
    process.exit(1);
  }
  console.log('='.repeat(70) + '\n');
}

runAllTests();
