import { runAllQualityAssuranceTests } from '../src/utils/qaTestSuite';

console.log('================================================================================');
console.log('CREDITVISION — Automated Quality Assurance & Mathematical Verification Suite');
console.log('================================================================================\n');

const results = runAllQualityAssuranceTests();
let passedCount = 0;

for (const res of results) {
  const status = res.passed ? 'PASS' : 'FAIL';
  if (res.passed) passedCount++;
  console.log(`[${status}] ${res.id} | ${res.suiteCategory}`);
  console.log(`       Test:   ${res.testName}`);
  console.log(`       Result: ${res.actualValue} (${res.executionMs}ms)\n`);
}

console.log('--------------------------------------------------------------------------------');
console.log(`Total Tests: ${results.length} | Passed: ${passedCount} | Failed: ${results.length - passedCount}`);
console.log('--------------------------------------------------------------------------------');

if (passedCount !== results.length) {
  process.exit(1);
}
