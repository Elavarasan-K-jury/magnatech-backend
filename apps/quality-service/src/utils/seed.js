const { sequelize, QualityPlan, IncomingInspection, InprocessInspection, FinalInspection, FAIReport, FAILine, DimensionReport, DimensionLine, Instrument, CalibrationPlan } = require('../models')

async function seed() {
  await sequelize.sync({ force: true })

  const plans = await QualityPlan.bulkCreate([
    { planId: 'QP-001', productPartNo: 'BRACKET-001', revision: 'A', characteristic: 'Overall Length', specification: '100 ± 0.5 mm', tolerance: '±0.5', inspectionStage: 'Final', instrumentRequired: 'Vernier Caliper', samplingPlan: 'AQL 1.0', remarks: '' },
    { planId: 'QP-002', productPartNo: 'BRACKET-001', revision: 'A', characteristic: 'Hole Diameter', specification: '12.5 H7', tolerance: '+0.018 / -0', inspectionStage: 'In-process', instrumentRequired: 'Plug Gauge', samplingPlan: '100%', remarks: 'Critical feature' },
    { planId: 'QP-003', productPartNo: 'HOUSING-LV-01', revision: 'B', characteristic: 'Surface Finish', specification: 'Ra 1.6 µm', tolerance: 'max', inspectionStage: 'Final', instrumentRequired: 'Surface Profilometer', samplingPlan: 'AQL 0.65', remarks: '' },
    { planId: 'QP-004', productPartNo: 'FITTING-DR-02', revision: 'A', characteristic: 'Thread Depth', specification: 'M8 x 1.25 - 6H', tolerance: '6H', inspectionStage: 'In-process', instrumentRequired: 'Thread Gauge', samplingPlan: 'AQL 1.0', remarks: '' },
  ])

  await IncomingInspection.bulkCreate([
    { inspectionNo: 'IQC-2024-001', date: '2024-06-05', supplierName: 'Alcoa Aerospace', orderNumber: 'PO-2024-001', partNumber: 'AL-7075 Plate', qpRef: null, quantityInspected: 500, quantityAccepted: 490, quantityRejected: 10, rejectionReason: 'Surface scratches beyond limit', inspectedBy: 'QA Inspector R', result: 'Conditional Accept' },
    { inspectionNo: 'IQC-2024-002', date: '2024-06-20', supplierName: 'Titanium Alloys Inc', orderNumber: 'PO-2024-002', partNumber: 'Ti-6Al-4V Rod', qpRef: null, quantityInspected: 200, quantityAccepted: 200, quantityRejected: 0, rejectionReason: null, inspectedBy: 'QA Inspector S', result: 'Accepted' },
  ])

  await InprocessInspection.bulkCreate([
    { inspectionNo: 'IPQC-2024-001', date: '2024-06-15', routeCardNo: 'RC-2024-001', operationDetail: 'Rough Milling', partNumber: 'BRACKET-001', qpRef: null, quantityChecked: 50, quantityAccepted: 48, quantityRejected: 2, rejectionReason: 'Surface finish out of spec', inspectedBy: 'QA Inspector R', result: 'Rejected' },
    { inspectionNo: 'IPQC-2024-002', date: '2024-06-18', routeCardNo: 'RC-2024-001', operationDetail: 'Rough Milling', partNumber: 'BRACKET-001', qpRef: null, quantityChecked: 48, quantityAccepted: 48, quantityRejected: 0, rejectionReason: null, inspectedBy: 'QA Inspector R', result: 'Accepted' },
  ])

  await FinalInspection.bulkCreate([
    { inspectionNo: 'FQC-2024-001', date: '2024-07-10', workOrderBatchNumber: 'WO-BA-001', partNumber: 'BRACKET-001', qpRef: 'QP-001', quantityInspected: 100, quantityAccepted: 98, quantityRejected: 2, rejectionReason: 'Hole diameter oversize', inspectedBy: 'QA Inspector T', result: 'Conditional Accept' },
  ])

  const faiReports = await FAIReport.bulkCreate([
    { faiNo: 'FAI-2024-001', date: '2024-07-05', partNumber: 'BRACKET-001', revision: 'A', workOrderBatchNumber: 'WO-BA-001', preparedBy: 'QA Inspector T', overallStatus: 'Pass', remarks: 'First article approved' },
    { faiNo: 'FAI-2024-002', date: '2024-08-01', partNumber: 'HOUSING-LV-01', revision: 'B', workOrderBatchNumber: 'WO-IS-001', preparedBy: 'QA Inspector U', overallStatus: 'Fail', remarks: 'Critical dimension out of tolerance' },
  ])

  await FAILine.bulkCreate([
    { faiReportId: faiReports[0].id, characteristicNo: 'CH-001', characteristicDesc: 'Overall Length', specification: '100 ± 0.5 mm', tolerance: '±0.5', actualValue: '100.23 mm', instrumentUsed: 'Vernier Caliper', result: 'Pass' },
    { faiReportId: faiReports[0].id, characteristicNo: 'CH-002', characteristicDesc: 'Hole Diameter', specification: '12.5 H7', tolerance: '+0.018 / -0', actualValue: '12.512 mm', instrumentUsed: 'Plug Gauge', result: 'Pass' },
    { faiReportId: faiReports[0].id, characteristicNo: 'CH-003', characteristicDesc: 'Surface Finish', specification: 'Ra 1.6 µm', tolerance: 'max', actualValue: 'Ra 1.2 µm', instrumentUsed: 'Surface Profilometer', result: 'Pass' },
    { faiReportId: faiReports[1].id, characteristicNo: 'CH-001', characteristicDesc: 'Inner Diameter', specification: '200 H7', tolerance: '+0.046 / -0', actualValue: '200.089 mm', instrumentUsed: 'Bore Gauge', result: 'Fail' },
  ])

  const dimReports = await DimensionReport.bulkCreate([
    { reportNo: 'DR-2024-001', date: '2024-07-06', partNumber: 'BRACKET-001', linkedInspectionType: 'FAI', linkedInspectionNo: 'FAI-2024-001', measuredBy: 'QA Inspector T', overallResult: 'Pass', remarks: 'All dimensions within spec' },
    { reportNo: 'DR-2024-002', date: '2024-08-02', partNumber: 'HOUSING-LV-01', linkedInspectionType: 'FAI', linkedInspectionNo: 'FAI-2024-002', measuredBy: 'QA Inspector U', overallResult: 'Fail', remarks: 'ID oversize - needs rework' },
  ])

  await DimensionLine.bulkCreate([
    { dimensionReportId: dimReports[0].id, featureName: 'Overall Length', nominalValue: '100.00', tolerance: '±0.5', actualValue: '100.23', instrumentUsed: 'Caliper', result: 'Pass' },
    { dimensionReportId: dimReports[0].id, featureName: 'Width', nominalValue: '50.00', tolerance: '±0.3', actualValue: '50.12', instrumentUsed: 'Caliper', result: 'Pass' },
    { dimensionReportId: dimReports[0].id, featureName: 'Hole Diameter', nominalValue: '12.50', tolerance: '+0.018/-0', actualValue: '12.512', instrumentUsed: 'Bore Gauge', result: 'Pass' },
    { dimensionReportId: dimReports[1].id, featureName: 'Inner Diameter', nominalValue: '200.00', tolerance: '+0.046/-0', actualValue: '200.089', instrumentUsed: 'Bore Gauge', result: 'Fail' },
  ])

  const instruments = await Instrument.bulkCreate([
    { instrumentId: 'INST-001', instrumentName: 'Digital Vernier Caliper', type: 'Dimensional', range: '0-200mm', leastCount: '0.01mm', makeModel: 'Mitutoyo 500-196', location: 'QA Lab', calibrationStatus: 'Calibrated', remarks: 'Cert valid until Dec 2024' },
    { instrumentId: 'INST-002', instrumentName: 'Micrometer Set', type: 'Dimensional', range: '0-100mm', leastCount: '0.001mm', makeModel: 'Mitutoyo 293-340', location: 'QA Lab', calibrationStatus: 'Calibrated', remarks: '' },
    { instrumentId: 'INST-003', instrumentName: 'Surface Profilometer', type: 'Surface Finish', range: 'Ra 0.01-50 µm', leastCount: '0.01µm', makeModel: 'Taylor Hobson Surtronic', location: 'QA Lab', calibrationStatus: 'Due for Calibration', remarks: 'Next calibration Aug 2024' },
    { instrumentId: 'INST-004', instrumentName: 'Bore Gauge Set', type: 'Dimensional', range: '50-250mm', leastCount: '0.001mm', makeModel: 'Mahr 844 K', location: 'Shop Floor', calibrationStatus: 'Calibrated', remarks: '' },
  ])

  await CalibrationPlan.bulkCreate([
    { calibrationId: 'CAL-001', instrumentId: 'INST-001', instrumentName: 'Digital Vernier Caliper', agency: 'NABL Accredited Lab A', frequency: '6 Months', lastCalibrationDate: '2024-06-01', nextDueDate: '2024-12-01', certNo: 'CERT-2024-001', status: 'Active', remarks: '' },
    { calibrationId: 'CAL-002', instrumentId: 'INST-002', instrumentName: 'Micrometer Set', agency: 'NABL Accredited Lab A', frequency: '6 Months', lastCalibrationDate: '2024-05-15', nextDueDate: '2024-11-15', certNo: 'CERT-2024-002', status: 'Active', remarks: '' },
    { calibrationId: 'CAL-003', instrumentId: 'INST-003', instrumentName: 'Surface Profilometer', agency: 'OEM Service', frequency: '12 Months', lastCalibrationDate: '2023-08-20', nextDueDate: '2024-08-20', certNo: 'CERT-2023-008', status: 'Overdue', remarks: 'Schedule ASAP' },
  ])

  console.log(`Seeded ${plans.length} quality plans, 2 incoming, 2 inprocess, 1 final inspections, 2 FAI reports, 4 FAI lines, 2 dimension reports, 4 dimension lines, ${instruments.length} instruments, 3 calibration plans`)
  process.exit(0)
}

seed().catch((err) => { console.error('Seed failed:', err); process.exit(1) })