const { PDFDocument, rgb } = require('pdf-lib');
const fs = require('fs');
const path = require('path');
const fontkit = require('fontkit');

const createInvoice = async (orderData) => {
  const pdfDoc = await PDFDocument.create();
  
  // Register fontkit to handle custom fonts
  pdfDoc.registerFontkit(fontkit);
  
  const page = pdfDoc.addPage();
  const { width, height } = page.getSize();
  
  // Load and embed the custom font
  const fontBytes = fs.readFileSync(path.join(__dirname, '../assets/fonts/NotoSans-Regular.ttf'));
  const customFont = await pdfDoc.embedFont(fontBytes);
  const customBoldFont = customFont; // Use the same font for bold for simplicity
  
  let y = height - 50;

  // Header
  page.drawText('Invoice', { x: 50, y: y, font: customBoldFont, size: 24 });
  y -= 30;

  // App Name
  page.drawText('Print Service App', { x: 50, y: y, font: customFont, size: 12, color: rgb(0.5, 0.5, 0.5) });
  y -= 40;

  // Order Details
  page.drawText(`Order ID: ${orderData.order_id}`, { x: 50, y: y, font: customFont, size: 12 });
  y -= 20;
  page.drawText(`Date: ${new Date(orderData.created_at).toLocaleDateString()}`, { x: 50, y: y, font: customFont, size: 12 });
  y -= 40;

  // Billed To & Sold By
  page.drawText('Billed To:', { x: 50, y: y, font: customBoldFont, size: 12 });
  page.drawText('Sold By:', { x: 300, y: y, font: customBoldFont, size: 12 });
  y -= 20;

  page.drawText(orderData.customer_email, { x: 50, y: y, font: customFont, size: 12 });
  page.drawText(orderData.vendor_name, { x: 300, y: y, font: customFont, size: 12 });
  y -= 20;
  page.drawText(orderData.vendor_contact_email, { x: 300, y: y, font: customFont, size: 12 });
  y -= 50;
  
  // Line item header
  page.drawLine({ start: { x: 50, y: y }, end: { x: width - 50, y: y }, thickness: 1, color: rgb(0, 0, 0) });
  y -= 20;

  page.drawText('Description', { x: 50, y: y, font: customBoldFont, size: 12 });
  page.drawText('Amount', { x: 450, y: y, font: customBoldFont, size: 12 });
  y -= 20;
  
  page.drawLine({ start: { x: 50, y: y }, end: { x: width - 50, y: y }, thickness: 1, color: rgb(0, 0, 0) });
  y -= 20;

  // Line item
  const requirements = JSON.stringify(orderData.print_requirements);
  page.drawText(`Print Job: ${requirements}`, { x: 50, y: y, font: customFont, size: 12 });
  page.drawText(`₹${orderData.total_price}`, { x: 450, y: y, font: customFont, size: 12 });
  y -= 40;

  // Total - THIS IS THE CORRECTED PART
  page.drawText('Total:', { x: 380, y: y, font: customBoldFont, size: 14 });
  page.drawText(`₹${orderData.total_price}`, { x: 450, y: y, font: customBoldFont, size: 14 });

  const pdfBytes = await pdfDoc.save();
  return pdfBytes;
};

module.exports = { createInvoice };
