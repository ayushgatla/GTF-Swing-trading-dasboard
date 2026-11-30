const XLSX = require('xlsx');

// Sample Groww P&L format data
const sampleGrowwPLData = [
  ['Groww Stocks Realised P&L Report', '', '', '', '', '', '', '', '', ''],
  ['Financial Year: 2023-2024', '', '', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', '', '', ''],
  ['Stock name', 'ISIN', 'Quantity', 'Buy date', 'Buy price', 'Buy value', 'Sell date', 'Sell price', 'Sell value', 'Realised P&L'],
  ['Reliance Industries Ltd', 'INE002A01018', 25, '12-10-2023', '₹ 2,350.00', '₹ 58,750.00', '28-10-2023', '₹ 2,520.00', '₹ 63,000.00', '₹ 4,250.00'],
  ['Tata Consultancy Services Ltd', 'INE467B01029', 15, '05-11-2023', '3,450.00', '51,750.00', '20-11-2023', '3,600.00', '54,000.00', '2,250.00'],
  ['HDFC Bank Ltd', 'INE040A01034', 30, '01-12-2023', '1,620.00', '48,600.00', '15-12-2023', '1,580.00', '47,400.00', '-1,200.00']
];

// Create workbook and write to buffer
const wb = XLSX.utils.book_new();
const ws = XLSX.utils.aoa_to_sheet(sampleGrowwPLData);
XLSX.utils.book_append_sheet(wb, ws, 'Realised P&L');
const excelBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

console.log('Sample Groww Excel generated, size:', excelBuffer.length);

// Read and verify
const readWb = XLSX.read(excelBuffer, { type: 'buffer' });
const readSheet = readWb.Sheets[readWb.SheetNames[0]];
const readRows = XLSX.utils.sheet_to_json(readSheet, { header: 1 });
console.log('Read rows count:', readRows.length);
console.log('Headers row:', readRows[3]);
console.log('Sample row 1:', readRows[4]);
console.log('Sample row 2:', readRows[5]);
console.log('Sample row 3:', readRows[6]);
