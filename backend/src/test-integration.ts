import app from './app';
import { db } from './db';
import http from 'http';

async function runTests() {
  console.log('=== RETAILIQ AUTOMATED INTEGRATION TEST SUITE ===\n');

  // Start in-memory / test server on port 4001
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(4001, resolve));
  const baseUrl = 'http://localhost:4001/api';

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`  ✓ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${testName}`);
      failed++;
    }
  }

  try {
    const getJson = async (url: string, opts?: any): Promise<any> => {
      const res = await fetch(url, opts);
      return res.json() as Promise<any>;
    };

    // 1. Health Check
    console.log('[1] Testing System Health Check...');
    const healthRes = await getJson(`${baseUrl}/health`);
    assert(healthRes.status === 'ok', 'Health endpoint returns status: ok');

    // 2. Authentication
    console.log('\n[2] Testing Authentication...');
    const loginRes = await getJson(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });

    assert(loginRes.success === true, 'Admin login succeeded');
    assert(typeof loginRes.token === 'string', 'JWT token issued');
    assert(loginRes.user.role === 'admin', 'User role is admin');
    const token = loginRes.token;
    const authHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };

    // 3. Products
    console.log('\n[3] Testing Products...');
    const productsRes = await getJson(`${baseUrl}/products`, { headers: authHeaders });
    assert(productsRes.success === true, 'Products endpoint succeeded');
    assert(productsRes.products.length > 0, `Products returned (${productsRes.products.length} items)`);

    const testProduct = productsRes.products.find((p: any) => p.stock >= 10);
    assert(!!testProduct, `Found test product: "${testProduct?.name}" with stock ${testProduct?.stock}`);

    // 4. POS Billing & Automatic Inventory Updates
    console.log('\n[4] Testing POS Billing & Automatic Inventory Updates...');
    const initialStock = testProduct.stock;

    // Count initial transactions
    const initialTxRes = await getJson(`${baseUrl}/inventory/transactions?productId=${testProduct.id}`, { headers: authHeaders });
    const initialTxCount = initialTxRes.transactions.length;

    // Checkout 2 units of testProduct
    const qtyToBuy = 2;
    const billRes = await getJson(`${baseUrl}/sales`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        customer: { name: 'Test Integration Customer', phone: '9999988888', email: '' },
        items: [{ productId: testProduct.id, quantity: qtyToBuy }],
        discountRate: 5,
        taxRate: 12,
        paymentMethod: 'card',
        notes: 'Automated integration test bill'
      })
    });

    assert(billRes.success === true, `Sale bill created: ${billRes.sale?.invoice_number}`);
    assert(billRes.sale?.total_amount > 0, `Total amount calculated: ₹${billRes.sale?.total_amount}`);

    // Verify stock decreased by exactly qtyToBuy
    const updatedProdRes = await getJson(`${baseUrl}/products/${testProduct.id}`, { headers: authHeaders });
    const newStock = updatedProdRes.product.stock;
    assert(newStock === initialStock - qtyToBuy, `Stock decremented: ${initialStock} -> ${newStock}`);

    // Verify inventory_transactions logged SALE record
    const updatedTxRes = await getJson(`${baseUrl}/inventory/transactions?productId=${testProduct.id}`, { headers: authHeaders });
    assert(updatedTxRes.transactions.length === initialTxCount + 1, 'New inventory transaction was created');
    const latestTx = updatedTxRes.transactions[0];
    assert(latestTx.type === 'SALE', 'Transaction type is SALE');
    assert(latestTx.quantity_change === -qtyToBuy, `Transaction quantity change is -${qtyToBuy}`);
    assert(latestTx.stock_after === newStock, `Transaction stock_after matches live stock (${newStock})`);
    assert(latestTx.reference_id === billRes.sale.invoice_number, `Reference ID matches invoice number`);

    // Verify negative stock rejection
    const invalidBillRes = await fetch(`${baseUrl}/sales`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        items: [{ productId: testProduct.id, quantity: 999999 }],
        paymentMethod: 'cash'
      })
    });
    assert(invalidBillRes.status === 400, 'Attempt to sell more than available stock rejected with 400 Bad Request');

    // 5. PDF Invoice Generation
    console.log('\n[5] Testing PDF Invoice Generation...');
    const pdfRes = await fetch(`${baseUrl}/sales/${billRes.sale.id}/invoice-pdf`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const contentType = pdfRes.headers.get('content-type');
    const pdfBuffer = await pdfRes.arrayBuffer();
    assert(contentType === 'application/pdf', `Content-Type is application/pdf`);
    assert(pdfBuffer.byteLength > 1000, `PDF stream received valid byte length (${pdfBuffer.byteLength} bytes)`);

    // 6. Demand Forecasting (7-Day Moving Average)
    console.log('\n[6] Testing 7-Day Moving Average Demand Forecasting...');
    const forecastRes = await getJson(`${baseUrl}/forecast`, { headers: authHeaders });
    assert(forecastRes.success === true, 'Forecast endpoint returned success');
    assert(forecastRes.method === '7-Day Moving Average', 'Method is 7-Day Moving Average');
    assert(forecastRes.forecasts.length > 0, `Forecasts generated for ${forecastRes.forecasts.length} products`);
    const sampleForecast = forecastRes.forecasts[0];
    assert(typeof sampleForecast.dailyVelocity === 'number', `Daily velocity computed: ${sampleForecast.dailyVelocity}/day`);
    assert(typeof sampleForecast.forecast7dDemand === 'number', `7-day demand projected: ${sampleForecast.forecast7dDemand} units`);

    // 7. Recommendations & Health Score
    console.log('\n[7] Testing Recommendations & Retail Health Score...');
    const recRes = await getJson(`${baseUrl}/recommendations`, { headers: authHeaders });
    assert(recRes.success === true, 'Recommendations endpoint returned success');
    assert(recRes.data.lowStock.length > 0, `Low-stock products identified (${recRes.data.lowStock.length} items)`);
    assert(recRes.data.deadStock.length > 0, `Dead-stock products identified (${recRes.data.deadStock.length} items)`);
    assert(recRes.data.reorders.length > 0, `Smart reorder recommendations generated (${recRes.data.reorders.length} items)`);
    assert(recRes.data.healthScore.overallScore >= 0 && recRes.data.healthScore.overallScore <= 100, `Retail Health Score valid (${recRes.data.healthScore.overallScore}/100, Grade ${recRes.data.healthScore.grade})`);

    // 8. Financial & CSV Reports
    console.log('\n[8] Testing Reports & CSV Export...');
    const salesReport = await getJson(`${baseUrl}/reports/sales`, { headers: authHeaders });
    assert(salesReport.success === true, 'Sales report endpoint succeeded');
    assert(salesReport.summary.totalSales > 0, `Report total sales: ₹${salesReport.summary.totalSales}`);

    const csvRes = await fetch(`${baseUrl}/reports/export-csv?type=sales`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const csvText = await csvRes.text();
    assert(csvText.includes('Invoice #'), 'CSV export contains valid headers');

    console.log(`\n=== RESULTS: ${passed} PASSED, ${failed} FAILED ===\n`);
  } finally {
    server.close();
  }

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch(err => {
  console.error('Integration test failed with error:', err);
  process.exit(1);
});
