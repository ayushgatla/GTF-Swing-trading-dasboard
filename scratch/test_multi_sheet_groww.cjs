const XLSX = require('xlsx');

// Mock Multi-sheet Groww Capital Gains Workbook
const wb = XLSX.utils.book_new();

// Sheet 1: Summary (No stock rows, just totals)
const summarySheetData = [
  ['Groww Tax P&L Report Summary', ''],
  ['Assessment Year', '2024-2025'],
  ['Financial Year', '2023-2024'],
  ['Total Short Term Capital Gain (STCG)', '₹ 45,210.00'],
  ['Total Long Term Capital Gain (LTCG)', '₹ 1,12,000.00']
];
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summarySheetData), 'Summary');

// Sheet 2: Equity - Delivery (Actual Trades)
const deliverySheetData = [
  ['Groww Capital Gains - Equity Delivery', '', '', '', '', '', '', '', '', ''],
  ['Client: Ayush', '', '', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', '', '', ''],
  ['Scrip Name', 'ISIN', 'Quantity', 'Buy Date', 'Buy Price', 'Buy Value', 'Sell Date', 'Sell Price', 'Sell Value', 'Realized P&L'],
  ['RELIANCE INDUSTRIES LTD', 'INE002A01018', 20, '10-08-2023', '2450.00', '49000.00', '25-08-2023', '2580.00', '51600.00', '2600.00'],
  ['TATA MOTORS LIMITED', 'INE155A01022', 50, '01-09-2023', '610.00', '30500.00', '18-09-2023', '645.00', '32250.00', '1750.00'],
  ['INFOSYS LIMITED', 'INE009A01021', 15, '12-09-2023', '1420.00', '21300.00', '05-10-2023', '1480.00', '22200.00', '900.00']
];
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(deliverySheetData), 'Equity - Delivery');

const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

console.log('Created multi-sheet test workbook with sheets:', wb.SheetNames);

// Test sorting and parsing
const priorityRegex = /equity|stock|delivery|scrip|trade|order|transaction/i;
const deprioritizeRegex = /summary|disclaimer|overview|instruction|tax summary/i;

const sortedSheetNames = [...wb.SheetNames].sort((a, b) => {
  const aPrio = priorityRegex.test(a) ? -1 : deprioritizeRegex.test(a) ? 1 : 0;
  const bPrio = priorityRegex.test(b) ? -1 : deprioritizeRegex.test(b) ? 1 : 0;
  return aPrio - bPrio;
});

console.log('Sorted sheet inspection order:', sortedSheetNames);
if (sortedSheetNames[0] === 'Equity - Delivery') {
  console.log('✓ SUCCESS: Priority sheet correctly sorted before Summary!');
} else {
  console.error('✗ ERROR: Summary was not deprioritized!');
}
