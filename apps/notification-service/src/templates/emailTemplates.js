const templates = {
  // ──── AUTH ────
  user_created: {
    subject: (d) => `New User Created: ${d.firstName} ${d.lastName}`,
    html: (d) => baseHtml('New User Created', `
      <tr><td class="k">Name:</td><td class="v">${d.firstName} ${d.lastName}</td></tr>
      <tr><td class="k">Email:</td><td class="v">${d.email}</td></tr>
    `),
  },
  user_updated: {
    subject: (d) => `User Updated: ${d.firstName} ${d.lastName}`,
    html: (d) => baseHtml('User Updated', `
      <tr><td class="k">Name:</td><td class="v">${d.firstName} ${d.lastName}</td></tr>
      <tr><td class="k">Email:</td><td class="v">${d.email}</td></tr>
    `),
  },

  // ──── SALES ────
  quotation_sent: {
    subject: (d) => `Quotation ${d.quotationReference} Sent to ${d.customerName}`,
    html: (d) => baseHtml('Quotation Sent', `
      <tr><td class="k">Reference:</td><td class="v">${d.quotationReference}</td></tr>
      <tr><td class="k">Customer:</td><td class="v">${d.customerName}</td></tr>
      <tr><td class="k">Part:</td><td class="v">${d.partNumberName || '-'}</td></tr>
      <tr><td class="k">Quantity:</td><td class="v">${d.quantity || '-'}</td></tr>
      <tr><td class="k">Price:</td><td class="v">${d.price ? '$' + d.price : '-'}</td></tr>
      <tr><td class="k">Lead Time:</td><td class="v">${d.leadTime || '-'}</td></tr>
    `),
  },
  customer_order_created: {
    subject: (d) => `Customer Order ${d.orderNumber} Created`,
    html: (d) => baseHtml('Customer Order Created', `
      <tr><td class="k">Order #:</td><td class="v">${d.orderNumber}</td></tr>
      <tr><td class="k">Customer:</td><td class="v">${d.customerName}</td></tr>
      <tr><td class="k">Part:</td><td class="v">${d.partNumberName || '-'}</td></tr>
    `),
  },
  work_order_created: {
    subject: (d) => `Work Order Created - ${d.partNumberName || 'N/A'}`,
    html: (d) => baseHtml('Work Order Created', `
      <tr><td class="k">Work Order #:</td><td class="v">${d.workOrderNumber || '-'}</td></tr>
      <tr><td class="k">Part:</td><td class="v">${d.partNumberName || '-'}</td></tr>
      <tr><td class="k">Quantity:</td><td class="v">${d.quantity || '-'}</td></tr>
    `),
  },
  sale_invoice_created: {
    subject: (d) => `Sale Invoice ${d.invoiceNumber || ''} Created`,
    html: (d) => baseHtml('Sale Invoice Created', `
      <tr><td class="k">Invoice #:</td><td class="v">${d.invoiceNumber || '-'}</td></tr>
      <tr><td class="k">Customer:</td><td class="v">${d.customerName || '-'}</td></tr>
      <tr><td class="k">Amount:</td><td class="v">${d.totalAmount ? '$' + d.totalAmount : '-'}</td></tr>
    `),
  },

  // ──── MATERIAL ────
  supplier_created: {
    subject: (d) => `New Supplier Added: ${d.name}`,
    html: (d) => baseHtml('New Supplier Added', `
      <tr><td class="k">Name:</td><td class="v">${d.name}</td></tr>
      <tr><td class="k">Code:</td><td class="v">${d.code || '-'}</td></tr>
    `),
  },
  purchase_order_created: {
    subject: (d) => `Purchase Order ${d.poNumber} Created`,
    html: (d) => baseHtml('Purchase Order Created', `
      <tr><td class="k">PO Number:</td><td class="v">${d.poNumber}</td></tr>
      <tr><td class="k">Supplier:</td><td class="v">${d.supplierName || '-'}</td></tr>
      <tr><td class="k">Total:</td><td class="v">${d.totalAmount ? '$' + d.totalAmount : '-'}</td></tr>
    `),
  },
  purchase_order_approved: {
    subject: (d) => `Purchase Order ${d.poNumber} Approved`,
    html: (d) => baseHtml('Purchase Order Approved', `
      <tr><td class="k">PO Number:</td><td class="v">${d.poNumber}</td></tr>
      <tr><td class="k">Supplier:</td><td class="v">${d.supplierName || '-'}</td></tr>
    `),
  },
  batch_completed: {
    subject: (d) => `Batch ${d.batchNumber} Completed`,
    html: (d) => baseHtml('Batch Completed', `
      <tr><td class="k">Batch #:</td><td class="v">${d.batchNumber}</td></tr>
      <tr><td class="k">Quantity:</td><td class="v">${d.quantity || '-'}</td></tr>
      <tr><td class="k">Description:</td><td class="v">${d.description || '-'}</td></tr>
    `),
  },

  // ──── ENGINEERING ────
  product_created: {
    subject: (d) => `New Product: ${d.productNo}`,
    html: (d) => baseHtml('New Product Created', `
      <tr><td class="k">Product No:</td><td class="v">${d.productNo}</td></tr>
      <tr><td class="k">Name:</td><td class="v">${d.name}</td></tr>
      <tr><td class="k">Revision:</td><td class="v">${d.revision || '-'}</td></tr>
    `),
  },
  ecn_created: {
    subject: (d) => `ECN ${d.ecnNumber} Created`,
    html: (d) => baseHtml('Engineering Change Note Created', `
      <tr><td class="k">ECN #:</td><td class="v">${d.ecnNumber}</td></tr>
      <tr><td class="k">Title:</td><td class="v">${d.title || '-'}</td></tr>
      <tr><td class="k">Product:</td><td class="v">${d.productNo || '-'}</td></tr>
    `),
  },
  ecn_approved: {
    subject: (d) => `ECN ${d.ecnNumber} Approved`,
    html: (d) => baseHtml('Engineering Change Note Approved', `
      <tr><td class="k">ECN #:</td><td class="v">${d.ecnNumber}</td></tr>
      <tr><td class="k">Title:</td><td class="v">${d.title || '-'}</td></tr>
      <tr><td class="k">Approved By:</td><td class="v">${d.approvedBy || '-'}</td></tr>
    `),
  },

  // ──── PRODUCTION ────
  route_card_created: {
    subject: (d) => `Route Card ${d.routeCardNumber || ''} Created`,
    html: (d) => baseHtml('Route Card Created', `
      <tr><td class="k">Route Card #:</td><td class="v">${d.routeCardNumber || '-'}</td></tr>
      <tr><td class="k">Product:</td><td class="v">${d.productName || '-'}</td></tr>
    `),
  },

  // ──── MAINTENANCE ────
  planned_maintenance_created: {
    subject: (d) => `Planned Maintenance ${d.pmNumber} Created`,
    html: (d) => baseHtml('Planned Maintenance Created', `
      <tr><td class="k">PM #:</td><td class="v">${d.pmNumber}</td></tr>
      <tr><td class="k">Machine:</td><td class="v">${d.machineName || '-'}</td></tr>
      <tr><td class="k">Frequency:</td><td class="v">${d.frequency || '-'}</td></tr>
    `),
  },

  // ──── TRAINING ────
  training_assigned: {
    subject: (d) => `Training Assigned`,
    html: (d) => baseHtml('Training Assigned', `
      <tr><td class="k">Assignment:</td><td class="v">${d.assignmentId2 || d.assignmentId || '-'}</td></tr>
      <tr><td class="k">User ID:</td><td class="v">${d.userId || '-'}</td></tr>
    `),
  },

  // ──── QUALITY ────
  ncr_created: {
    subject: (d) => `NCR ${d.ncrNumber || d.ncNumber || ''} Created`,
    html: (d) => baseHtml('Non-Conformance Report Created', `
      <tr><td class="k">NCR #:</td><td class="v">${d.ncrNumber || d.ncNumber || '-'}</td></tr>
      <tr><td class="k">Source:</td><td class="v">${d.source || '-'}</td></tr>
      <tr><td class="k">Part:</td><td class="v">${d.partNumber || '-'}</td></tr>
      <tr><td class="k">Severity:</td><td class="v">${d.severity || '-'}</td></tr>
    `),
  },
  eight_d_created: {
    subject: (d) => `8D Report ${d.reportNumber || ''} Created`,
    html: (d) => baseHtml('8D Report Created', `
      <tr><td class="k">Report #:</td><td class="v">${d.reportNumber || d.reportNo || '-'}</td></tr>
      <tr><td class="k">Product:</td><td class="v">${d.productName || d.productNumber || '-'}</td></tr>
      <tr><td class="k">Customer:</td><td class="v">${d.customerName || '-'}</td></tr>
    `),
  },
  fai_submitted: {
    subject: (d) => `FAI Report ${d.reportNumber || ''} Submitted`,
    html: (d) => baseHtml('FAI Report Submitted', `
      <tr><td class="k">Report #:</td><td class="v">${d.reportNumber || d.faiNo || '-'}</td></tr>
      <tr><td class="k">Product:</td><td class="v">${d.productName || d.productNumber || '-'}</td></tr>
    `),
  },
  calibration_due: {
    subject: (d) => `Calibration Due: ${d.instrumentName || ''}`,
    html: (d) => baseHtml('Calibration Due Reminder', `
      <tr><td class="k">Instrument:</td><td class="v">${d.instrumentName || '-'}</td></tr>
      <tr><td class="k">Due Date:</td><td class="v">${d.calibrationDue || '-'}</td></tr>
    `),
  },
  customer_complaint_created: {
    subject: (d) => `Customer Complaint ${d.complaintNumber || ''} Raised`,
    html: (d) => baseHtml('Customer Complaint Raised', `
      <tr><td class="k">Complaint #:</td><td class="v">${d.complaintNumber || '-'}</td></tr>
      <tr><td class="k">Customer:</td><td class="v">${d.customerName || '-'}</td></tr>
      <tr><td class="k">Product:</td><td class="v">${d.productName || '-'}</td></tr>
      <tr><td class="k">Severity:</td><td class="v">${d.severity || '-'}</td></tr>
    `),
  },
}

function baseHtml(title, rows) {
  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
      <div style="background:#1B2A4A;padding:20px;text-align:center;">
        <h1 style="color:#D4AF37;margin:0;font-size:20px;">Aerospace ERP</h1>
      </div>
      <div style="padding:20px;background:#f9f9f9;">
        <h2 style="color:#1B2A4A;">${title}</h2>
        <table style="width:100%;border-collapse:collapse;margin:15px 0;">
          ${rows}
        </table>
      </div>
      <div style="padding:10px;text-align:center;color:#999;font-size:12px;">
        This is an automated notification from Aerospace ERP.
      </div>
    </div>
  `
}

function getTemplate(eventKey) {
  return templates[eventKey] || null
}

function renderSubject(eventKey, data) {
  const tmpl = getTemplate(eventKey)
  if (!tmpl) return `[ERP] ${eventKey}`
  return tmpl.subject(data)
}

function renderHtml(eventKey, data) {
  const tmpl = getTemplate(eventKey)
  if (!tmpl) return `<p>Event: ${eventKey}</p><pre>${JSON.stringify(data, null, 2)}</pre>`
  return tmpl.html(data)
}

module.exports = { getTemplate, renderSubject, renderHtml, templates }
