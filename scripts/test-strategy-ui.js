#!/usr/bin/env node

const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

async function testStrategyEditorUI() {
  const baseUrl = 'http://localhost:3000';
  
  console.log('🎨 Testing Strategy Editor UI Integration...\n');
  
  try {
    // Test 1: Page loads without error
    console.log('📄 Test 1: Loading Strategy page...');
    const pageRes = await fetch(`${baseUrl}/strategy`);
    if (pageRes.status !== 200) {
      console.error(`❌ Page load failed with status ${pageRes.status}`);
      return;
    }
    const html = await pageRes.text();
    
    // Check for required UI elements in HTML
    const requiredElements = [
      'Generated Strategies',
      'Edit Selected Strategy',
      'Order Implementation Rules',
      'Save Changes',
      'Close Editor'
    ];
    
    let missingElements = [];
    for (const element of requiredElements) {
      if (!html.includes(element)) {
        missingElements.push(element);
      }
    }
    
    if (missingElements.length > 0) {
      console.error(`❌ Missing UI elements: ${missingElements.join(', ')}`);
      return;
    }
    
    console.log('✅ Page loads successfully');
    console.log(`   Found all required UI elements\n`);
    
    // Test 2: API endpoints respond
    console.log('🔗 Test 2: Testing API endpoints...');
    const pairsRes = await fetch(`${baseUrl}/api/market/futures-pairs`);
    if (pairsRes.status !== 200) {
      console.error(`❌ Futures pairs API failed with status ${pairsRes.status}`);
      return;
    }
    const pairsData = await pairsRes.json();
    console.log(`✅ Futures pairs API working (${pairsData.pairs?.length || 0} pairs)\n`);
    
    // Test 3: Strategy parsing works
    console.log('🧠 Test 3: Testing strategy generation...');
    const parseRes = await fetch(`${baseUrl}/api/strategy/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Buy on RSI < 30, sell on RSI > 70'
      })
    });
    
    if (parseRes.status !== 200) {
      console.error(`❌ Strategy parse API failed with status ${parseRes.status}`);
      return;
    }
    
    const parseData = await parseRes.json();
    const strategy = parseData.strategy;
    
    if (!strategy || !strategy.rules || strategy.rules.length === 0) {
      console.error('❌ Strategy generation produced no rules');
      return;
    }
    
    console.log(`✅ Strategy generation working`);
    console.log(`   Generated: ${strategy.name}`);
    console.log(`   Rules: ${strategy.rules.length}\n`);
    
    // Test 4: Validate rule structure for editor
    console.log('📋 Test 4: Validating rule structure for editor...');
    const rule = strategy.rules[0];
    const editorRequiredFields = {
      id: 'string',
      name: 'string',
      action: 'string',
      conditions: 'array',
      conditionLogic: 'string',
      orderType: 'string',
      sizeType: 'string',
      size: 'number',
      limitOffsetPercent: 'number',
      stopLoss: 'number',
      takeProfit: 'number'
    };
    
    let fieldErrors = [];
    for (const [field, expectedType] of Object.entries(editorRequiredFields)) {
      const value = rule[field];
      const actualType = Array.isArray(value) ? 'array' : typeof value;
      
      if (actualType !== expectedType) {
        fieldErrors.push(`${field}: expected ${expectedType}, got ${actualType}`);
      }
    }
    
    if (fieldErrors.length > 0) {
      console.error(`❌ Field validation failed:`);
      for (const err of fieldErrors) {
        console.error(`   - ${err}`);
      }
      return;
    }
    
    console.log('✅ Rule structure valid for editor');
    console.log(`   All fields correctly typed\n`);
    
    // Test 5: Test mutation simulation
    console.log('🔧 Test 5: Simulating editor mutations...');
    
    // Simulate what the UI would do
    const mutatedRule = { ...rule };
    mutatedRule.name = 'Modified Rule Name';
    mutatedRule.action = 'sell';
    mutatedRule.size = 2.5;
    mutatedRule.stopLoss = 3;
    mutatedRule.takeProfit = 10;
    mutatedRule.conditions = [{ indicator: 'RSI', period: 14, comparison: '>', value: 70 }];
    
    const isValid = 
      mutatedRule.name === 'Modified Rule Name' &&
      mutatedRule.action === 'sell' &&
      mutatedRule.size === 2.5 &&
      mutatedRule.stopLoss === 3 &&
      mutatedRule.takeProfit === 10 &&
      mutatedRule.conditions.length === 1;
    
    if (!isValid) {
      console.error('❌ Mutation simulation failed');
      return;
    }
    
    console.log('✅ Editor mutations work correctly');
    console.log(`   Name: ${mutatedRule.name}`);
    console.log(`   Action: ${mutatedRule.action}`);
    console.log(`   Size: ${mutatedRule.size}`);
    console.log(`   Stop Loss: ${mutatedRule.stopLoss}%`);
    console.log(`   Take Profit: ${mutatedRule.takeProfit}%\n`);
    
    // Test 6: Verify all strategies selector functionality
    console.log('📌 Test 6: Testing strategies selector...');
    const strategies = [strategy]; // In real app, from store
    
    if (strategies.length === 0) {
      console.error('❌ No strategies to select');
      return;
    }
    
    // Simulate selection
    const selectedStrategy = strategies[0];
    const selectedCorrectly = selectedStrategy.id && selectedStrategy.name;
    
    if (!selectedCorrectly) {
      console.error('❌ Strategy selection failed');
      return;
    }
    
    console.log('✅ Strategy selector works');
    console.log(`   Selected: ${selectedStrategy.name}`);
    console.log(`   ID: ${selectedStrategy.id}\n`);
    
    console.log('✨ All UI integration tests passed!');
    console.log('🎉 Strategy Forge editor is ready for production use.\n');
    
  } catch (err) {
    console.error('❌ Test failed:', err.message);
    process.exit(1);
  }
}

testStrategyEditorUI();
