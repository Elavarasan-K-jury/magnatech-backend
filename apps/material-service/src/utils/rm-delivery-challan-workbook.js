'use strict'

const ExcelJS = require('exceljs')

const BORDER = {
  top: { style: 'thin', color: { argb: 'FF7A7A7A' } },
  bottom: { style: 'thin', color: { argb: 'FF7A7A7A' } },
  left: { style: 'thin', color: { argb: 'FF7A7A7A' } },
  right: { style: 'thin', color: { argb: 'FF7A7A7A' } },
}

const FONT = { name: 'Arial', size: 9, color: { argb: 'FF111111' } }
const SECTION_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE9EEF6' } }
const HEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCE5F1' } }

const PART_II_ITEMS = [
  'Date & time of despatch of finished goods to Parent Factory / another manufacturere & entry number & date of receipt in the account in the processing factory',
  'Quantity despatched ( NO / Weight / Liter / Meter) as entered in account',
  'Nature of processing / Manufacturing done',
  'Quantity of waste material (if any) returned to the parent factory or cleared for home consumtpon. Invoice No and Date. Quantum of duty paid',
]

function clean(value) {
  return value == null ? '' : String(value)
}

function applyCell(cell, value, options = {}) {
  cell.value = value == null ? '' : value
  cell.font = {
    ...FONT,
    size: options.size || FONT.size,
    bold: Boolean(options.bold),
    italic: Boolean(options.italic),
  }
  cell.alignment = {
    vertical: options.vertical || 'middle',
    horizontal: options.align || 'left',
    wrapText: options.wrap !== false,
  }
  cell.border = BORDER
  if (options.fill) cell.fill = options.fill
  if (options.numFmt) cell.numFmt = options.numFmt
}

function styleRange(ws, r1, c1, r2, c2, options = {}) {
  for (let r = r1; r <= r2; r += 1) {
    for (let c = c1; c <= c2; c += 1) {
      const cell = ws.getCell(r, c)
      cell.border = BORDER
      if (options.fill) cell.fill = options.fill
    }
  }
}

function mergedCell(ws, r1, c1, r2, c2, value, options = {}) {
  ws.mergeCells(r1, c1, r2, c2)
  styleRange(ws, r1, c1, r2, c2, options)
  applyCell(ws.getCell(r1, c1), value, options)
}

function rowHeight(ws, row, height) {
  ws.getRow(row).height = height
}

function buildRmPicklistDeliveryChallanWorkbook(data = {}) {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Aerospace ERP'
  wb.created = new Date()

  const ws = wb.addWorksheet('Job Work Challan')
  ws.columns = [
    { width: 19 },
    { width: 22 },
    { width: 30 },
    { width: 14 },
    { width: 12 },
    { width: 10 },
    { width: 17 },
    { width: 19 },
  ]
  ws.pageSetup = {
    paperSize: 9,
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 },
  }

  const company = data.company || {}
  const vendor = data.vendor || {}
  const product = data.product || {}
  const header = data.header || {}
  const items = Array.isArray(data.items) && data.items.length > 0 ? data.items : [{}]
  const companyName = clean(company.name) || '[Your Company Name]'

  mergedCell(ws, 1, 1, 1, 8, 'JOB WORK DELIVERY CHALLAN', { bold: true, size: 14, align: 'center' })
  mergedCell(ws, 2, 1, 2, 8, '(For Movement of inputs or partially processed goods from one factory to another factory for further processing / operation)', { align: 'center', size: 9 })
  mergedCell(ws, 3, 1, 3, 8, '[  ] Original for Consignee (Job Worker)      |      [  ] Duplicate for Transporter      |      [  ] Triplicate for Consignor (Principal)', { align: 'center', size: 8 })
  rowHeight(ws, 1, 26)
  rowHeight(ws, 2, 20)
  rowHeight(ws, 3, 18)

  mergedCell(ws, 4, 1, 4, 4, 'CONSIGNOR (PRINCIPAL / YOUR COMPANY)', { bold: true, align: 'center', fill: SECTION_FILL })
  mergedCell(ws, 4, 5, 4, 8, 'CHALLAN & PROCESSING DETAILS', { bold: true, align: 'center', fill: SECTION_FILL })

  const leftRightRow = (row, leftLabel, leftValue, rightLabel, rightValue) => {
    mergedCell(ws, row, 1, row, 2, leftLabel, { bold: true })
    mergedCell(ws, row, 3, row, 4, leftValue)
    if (rightLabel != null) {
      mergedCell(ws, row, 5, row, 6, rightLabel, { bold: true })
      mergedCell(ws, row, 7, row, 8, rightValue)
    } else {
      mergedCell(ws, row, 5, row, 8, rightValue)
    }
    rowHeight(ws, row, 23)
  }

  leftRightRow(5, 'Company Name:', companyName, 'Challan No.:', header.challanNo)
  leftRightRow(6, 'Address:', company.address, 'Challan Date:', header.challanDate)
  leftRightRow(7, 'GSTIN:', company.gstin, 'PO / Work Order Ref:', header.outsourcingPoNumber)
  leftRightRow(8, 'State & Code:', company.state, 'Nature of Job Work:', header.natureOfJobWork)

  mergedCell(ws, 9, 1, 9, 4, 'CONSIGNEE (JOB WORKER / VENDOR)', { bold: true, align: 'center', fill: SECTION_FILL })
  mergedCell(ws, 9, 5, 9, 8, 'TRANSPORT & DISPATCH DETAILS', { bold: true, align: 'center', fill: SECTION_FILL })

  leftRightRow(10, 'Vendor Name:', vendor.name, 'Mode of Transport:', header.modeOfTransport)
  leftRightRow(11, 'Delivery Address:', vendor.address, 'Date and time of Issue', header.issueAt)
  leftRightRow(12, 'Vendor GSTIN:', vendor.gstin, null, '')
  leftRightRow(13, 'Place of Supply:', vendor.state, 'Expected duration of processing', header.expectedDuration)

  mergedCell(ws, 14, 1, 14, 8, 'Product and process details which is to be processe', { bold: true, align: 'center', fill: SECTION_FILL })
  mergedCell(ws, 15, 1, 15, 2, 'Product No to be processed', { bold: true })
  mergedCell(ws, 15, 3, 15, 4, product.productNo)
  mergedCell(ws, 15, 5, 15, 6, 'Revision', { bold: true })
  mergedCell(ws, 15, 7, 15, 8, product.revision)
  mergedCell(ws, 16, 1, 16, 2, 'Description of the product to be processed', { bold: true })
  mergedCell(ws, 16, 3, 16, 8, product.description)
  rowHeight(ws, 14, 22)
  rowHeight(ws, 15, 24)
  rowHeight(ws, 16, 24)
  rowHeight(ws, 17, 6)

  const tableHeaders = ['S. No.', 'Part No / Material No', 'Description of Goods', 'HSN Code', 'Quantity', 'Unit', 'Rate per Unit (₹)', 'Taxable Value (₹)']
  tableHeaders.forEach((label, index) => {
    applyCell(ws.getCell(18, index + 1), label, { bold: true, align: index === 0 || index >= 4 ? 'center' : 'left', fill: HEADER_FILL })
  })
  rowHeight(ws, 18, 30)

  let row = 19
  let totalQty = 0
  let totalTaxable = 0
  items.forEach((item, index) => {
    const qty = Number(item.quantity) || 0
    const unitPrice = item.unitPrice == null || item.unitPrice === '' ? null : Number(item.unitPrice)
    const taxableValue = unitPrice == null || !Number.isFinite(unitPrice) ? null : Math.round(qty * unitPrice * 100) / 100
    totalQty += qty
    if (taxableValue != null) totalTaxable += taxableValue
    applyCell(ws.getCell(row, 1), index + 1, { align: 'center' })
    applyCell(ws.getCell(row, 2), item.partNumber)
    applyCell(ws.getCell(row, 3), item.description)
    applyCell(ws.getCell(row, 4), item.heatCode, { align: 'center' })
    applyCell(ws.getCell(row, 5), qty || '', { align: 'right', numFmt: '0.####' })
    applyCell(ws.getCell(row, 6), item.unit)
    applyCell(ws.getCell(row, 7), unitPrice == null ? '' : unitPrice, { align: 'right', numFmt: '#,##0.00' })
    applyCell(ws.getCell(row, 8), taxableValue == null ? '' : taxableValue, { align: 'right', numFmt: '#,##0.00' })
    rowHeight(ws, row, 22)
    row += 1
  })

  mergedCell(ws, row, 1, row, 4, 'TOTAL', { bold: true, align: 'center' })
  applyCell(ws.getCell(row, 5), totalQty || '', { bold: true, align: 'right', numFmt: '0.####' })
  applyCell(ws.getCell(row, 6), '')
  applyCell(ws.getCell(row, 7), '', { bold: true, align: 'right' })
  applyCell(ws.getCell(row, 8), Math.round(totalTaxable * 100) / 100, { bold: true, align: 'right', numFmt: '#,##0.00' })
  rowHeight(ws, row, 22)
  row += 1

  mergedCell(ws, row, 1, row, 8, '*Note: No GST is payable at the time of sending goods for job work. Notional tax is displayed per Rule 55 of CGST Rules for valuation & E-Way Bill compliance.', { size: 8 })
  rowHeight(ws, row, 26)
  row += 1
  mergedCell(ws, row, 1, row, 8, 'Expected Return Timeline: Within 1 year from dispatch date (for inputs) | Remarks: Goods sent strictly for assembly / job work.', { size: 8 })
  rowHeight(ws, row, 24)
  row += 1
  mergedCell(ws, row, 1, row, 8, 'Declaration: Certified that the goods mentioned above are being dispatched for Job Work (Assembly/Processing) only and NOT FOR SALE.', { size: 8 })
  rowHeight(ws, row, 24)
  row += 1
  mergedCell(ws, row, 1, row, 8, "Receiver's Acknowledgment (Job Worker)", { bold: true })
  rowHeight(ws, row, 22)
  row += 1
  mergedCell(ws, row, 1, row, 6, 'Signature, Date & Stamp', { size: 8 })
  mergedCell(ws, row, 7, row, 8, `For ${companyName}`, { bold: true, align: 'right' })
  rowHeight(ws, row, 30)
  row += 1
  mergedCell(ws, row, 1, row, 6, '')
  mergedCell(ws, row, 7, row, 8, 'Authorized Signatory & Company Stamp', { size: 8, align: 'right' })
  rowHeight(ws, row, 34)
  row += 2

  mergedCell(ws, row, 1, row, 8, '(TO BE FILLED IN BY PROCESSING  FACTORY IN ORIGINAL & DUPLICATE CHALLANS}\nPART II', { bold: true, fill: SECTION_FILL })
  rowHeight(ws, row, 32)
  row += 1

  PART_II_ITEMS.forEach((label, index) => {
    applyCell(ws.getCell(row, 1), index + 1, { align: 'center', vertical: 'middle' })
    mergedCell(ws, row, 2, row, 4, label, { vertical: 'top' })
    mergedCell(ws, row, 5, row, 8, '')
    rowHeight(ws, row, 52)
    row += 1
  })

  mergedCell(ws, row, 1, row, 2, 'Place :', { bold: true })
  mergedCell(ws, row, 3, row, 8, '')
  rowHeight(ws, row, 22)
  row += 1
  mergedCell(ws, row, 1, row, 2, 'Date :', { bold: true })
  mergedCell(ws, row, 3, row, 8, '')
  rowHeight(ws, row, 22)
  row += 2
  mergedCell(ws, row, 1, row, 8, '(Name of the processor & address seal)', { align: 'right', italic: true, size: 8 })
  rowHeight(ws, row, 22)
  row += 2
  if (data.docSeries) {
    mergedCell(ws, row, 1, row, 8, `Doc No: ${data.docSeries}`, { bold: true, align: 'right', size: 9 })
    rowHeight(ws, row, 22)
  }

  return wb
}

module.exports = { buildRmPicklistDeliveryChallanWorkbook }
