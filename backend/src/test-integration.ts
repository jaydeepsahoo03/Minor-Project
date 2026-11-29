import app from './app';
import { db } from './db';
import http from 'http';

async function runTests() {
  console.log('=== INSIGHTCART AUTOMATED INTEGRATION TEST SUITE ===\n');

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
    assert(productsRes.products.length >= 97, `Expanded catalog has all 97 SKUs (${productsRes.products.length} items found)`);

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

    const invReport = await getJson(`${baseUrl}/reports/inventory`, { headers: authHeaders });
    assert(invReport.success === true, 'Inventory report endpoint succeeded');
    assert(invReport.summary.totalCostValue > 0, `Total cost valuation: ₹${invReport.summary.totalCostValue}`);
    assert(invReport.summary.totalRetailValue > 0, `Total retail valuation: ₹${invReport.summary.totalRetailValue}`);
    assert(Array.isArray(invReport.categoryBreakdown), 'Category valuation breakdown provided');

    const profitReport = await getJson(`${baseUrl}/reports/profit?startDate=2026-01-01&endDate=2026-12-31`, { headers: authHeaders });
    assert(profitReport.success === true, 'Profitability report endpoint succeeded');
    assert(profitReport.summary.totalRevenue >= 0, `Total revenue calculated: ₹${profitReport.summary.totalRevenue}`);
    assert(Array.isArray(profitReport.categorySummary), 'Category profitability summary provided');

    const csvRes = await fetch(`${baseUrl}/reports/export-csv?type=sales`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const csvText = await csvRes.text();
    assert(csvText.includes('Invoice #'), 'CSV export contains valid headers');

    // 9. Fast-Moving & Slow-Moving Products
    console.log('\n[9] Testing Fast-Moving & Slow-Moving Analytics...');
    const fastRes = await getJson(`${baseUrl}/dashboard/fast-moving?limit=10&category=All&dateRange=30days`, { headers: authHeaders });
    assert(fastRes.success === true, 'Fast-moving products endpoint succeeded');
    assert(fastRes.products.length > 0, `Fast-moving products returned: ${fastRes.products.length}`);

    const slowRes = await getJson(`${baseUrl}/dashboard/slow-moving?limit=10&category=All&dateRange=30days`, { headers: authHeaders });
    assert(slowRes.success === true, 'Slow-moving products endpoint succeeded');
    assert(slowRes.products.length > 0, `Slow-moving products returned: ${slowRes.products.length}`);

    // 10. 10 Visualizations Dashboard Analytics
    console.log('\n[10] Testing 10 Visualizations Dashboard Analytics...');
    const analyticsRes = await getJson(`${baseUrl}/dashboard/analytics`, { headers: authHeaders });
    assert(analyticsRes.success === true, 'Dashboard analytics endpoint succeeded');
    assert(Array.isArray(analyticsRes.analytics.monthlySalesTrend), '1. Monthly Sales Trend generated');
    assert(Array.isArray(analyticsRes.analytics.revenueByCategory), '2. Revenue by Category generated');
    assert(Array.isArray(analyticsRes.analytics.inventoryAging), '3. Inventory Aging Analysis generated');
    assert(Array.isArray(analyticsRes.analytics.stockAvailability.data), '4. Stock Availability Status generated');
    assert(Array.isArray(analyticsRes.analytics.profitContribution), '5. Profit Contribution by Product generated');
    assert(Array.isArray(analyticsRes.analytics.topRevenueProducts), '6. Top Revenue Products generated');
    assert(Array.isArray(analyticsRes.analytics.inventoryValueDistribution), '7. Inventory Value Distribution generated');
    assert(Array.isArray(analyticsRes.analytics.categoryPerformance), '8. Category Performance Comparison generated');
    assert(Array.isArray(analyticsRes.analytics.seasonalDemand), '9. Seasonal Demand Trend generated');
    assert(Array.isArray(analyticsRes.analytics.productLifecycle), '10. Product Lifecycle Analysis generated');

    // 11. Retail Intelligence Hub Charts
    console.log('\n[11] Testing Retail Intelligence Hub Charts...');
    const intelRes = await getJson(`${baseUrl}/recommendations/intelligence-charts`, { headers: authHeaders });
    assert(intelRes.success === true, 'Intelligence charts endpoint succeeded');
    assert(Array.isArray(intelRes.charts.salesVelocity.trend), 'Sales Velocity trend generated');
    assert(Array.isArray(intelRes.charts.inventoryTurns.categoryTurns), 'Inventory Turns category analysis generated');
    assert(Array.isArray(intelRes.charts.grossMargins.byProduct), 'Gross Margins by product generated');
    assert(typeof intelRes.charts.availability.availabilityPercentage === 'number', 'Stock Availability % computed');

    // 12. Apply Discount to Dead Stock Action
    console.log('\n[12] Testing Apply Discount to Dead Stock Action...');
    const deadItems = recRes.data.deadStock;
    if (deadItems.length > 0) {
      const discountItem = deadItems[0];
      const discountRes = await getJson(`${baseUrl}/recommendations/apply-dead-stock-discount`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ productIds: [discountItem.productId], discountPercent: 25 })
      });
      assert(discountRes.success === true, 'Apply dead stock discount succeeded');
      assert(discountRes.data.updatedCount === 1, '1 item discounted');
      assert(discountRes.data.discountAmount > 0, `Discount amount logged: ₹${discountRes.data.discountAmount}`);
      assert(discountRes.data.estimatedRecoveryValue > 0, `Estimated recovery value: ₹${discountRes.data.estimatedRecoveryValue}`);
    }

    // 13. Digital Receipt Token & Public Digital Bill Endpoint
    console.log('\n[13] Testing Digital Receipt & Public Bill Verification...');
    assert(typeof billRes.sale?.receipt_token === 'string' && billRes.sale.receipt_token.length > 0, 'Receipt token generated for sale');

    const publicBillRes = await getJson(`${baseUrl}/sales/public/${billRes.sale.receipt_token}`);
    assert(publicBillRes.success === true, 'Public digital bill accessible without login token');
    assert(publicBillRes.sale.invoice_number === billRes.sale.invoice_number, 'Public bill matches invoice number');
    assert(publicBillRes.sale.items.length === 1, 'Public bill contains purchase items');
    assert(publicBillRes.sale.total_amount === billRes.sale.total_amount, 'Public bill amount matches transaction');

    const publicPdfRes = await fetch(`${baseUrl}/sales/public/${billRes.sale.receipt_token}/pdf`);
    assert(publicPdfRes.status === 200, 'Public bill PDF downloaded without authentication');
    assert(publicPdfRes.headers.get('content-type') === 'application/pdf', 'Public bill response is application/pdf');

    // 14. Profile Page View and Edit
    console.log('\n[14] Testing Profile View and Edit APIs...');
    const profileRes = await getJson(`${baseUrl}/auth/profile`, { headers: authHeaders });
    assert(profileRes.success === true, 'Profile endpoint returned success');
    assert(profileRes.user.username === 'admin', 'Profile username is admin');
    assert(profileRes.user.role === 'admin', 'Profile role is admin');

    const updatedProfileRes = await getJson(`${baseUrl}/auth/profile`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        fullName: 'InsightCart Lead Administrator',
        phone: '+91 98765 43210',
        profilePicture: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'
      })
    });
    assert(updatedProfileRes.success === true, 'Profile updated successfully');
    assert(updatedProfileRes.user?.fullName === 'InsightCart Lead Administrator', 'Updated full name persisted');
    assert(updatedProfileRes.user?.phone === '+91 98765 43210', 'Updated phone number persisted');

    // 15. Password Recovery / Forgot Password Flow
    console.log('\n[15] Testing Forgot Password Endpoint...');
    const forgotRes = await getJson(`${baseUrl}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@insightcart.local' })
    });
    assert(forgotRes.success === true, 'Forgot password request accepted');
    assert(typeof forgotRes.message === 'string', 'Forgot password returned confirmation message');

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
