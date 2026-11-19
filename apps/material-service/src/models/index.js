const sequelize = require('../config/database')
const { registerPlantScopeHooks } = require('@aerospace/shared-utils')
const OrderRegister = require('./OrderRegister')
const Customer = require('./Customer')
const Supplier = require('./Supplier')
const MaterialInward = require('./MaterialInward')
const MaterialInwardLine = require('./MaterialInwardLine')
const Batch = require('./Batch')
const BatchEvent = require('./BatchEvent')
const DeliveryChallan = require('./DeliveryChallan')
const DeliveryChallanLine = require('./DeliveryChallanLine')
const PurchaseOrder = require('./PurchaseOrder')
const PurchaseOrderLine = require('./PurchaseOrderLine')
const PurchaseOrderTerm = require('./PurchaseOrderTerm')
const PurchaseOrderTermSelection = require('./PurchaseOrderTermSelection')
const StockRegister = require('./StockRegister')
const MaterialIssue = require('./MaterialIssue')
const MaterialReturn = require('./MaterialReturn')
const MaterialReturnedNote = require('./MaterialReturnedNote')
const MaterialRequirement = require('./MaterialRequirement')
const RejectionReturn = require('./RejectionReturn')
const PurchaseInward = require('./PurchaseInward')
const PurchaseInwardLine = require('./PurchaseInwardLine')
const Location = require('./Location')
const StockShortage = require('./StockShortage')

Customer.hasMany(OrderRegister, { foreignKey: 'customerId', as: 'orders' })
OrderRegister.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' })

Customer.hasMany(MaterialInward, { foreignKey: 'customerId', as: 'materialInwards' })
MaterialInward.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' })

Customer.hasMany(DeliveryChallan, { foreignKey: 'customerId', as: 'deliveryChallans' })
DeliveryChallan.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' })

Supplier.hasMany(DeliveryChallan, { foreignKey: 'supplierId', as: 'deliveryChallans' })
DeliveryChallan.belongsTo(Supplier, { foreignKey: 'supplierId', as: 'supplier' })

Supplier.hasMany(PurchaseOrder, { foreignKey: 'supplierId', as: 'purchaseOrders' })
PurchaseOrder.belongsTo(Supplier, { foreignKey: 'supplierId', as: 'supplier' })

MaterialInward.hasMany(MaterialInwardLine, { foreignKey: 'materialInwardId', as: 'lines' })
MaterialInwardLine.belongsTo(MaterialInward, { foreignKey: 'materialInwardId', as: 'materialInward' })

MaterialInwardLine.hasMany(Batch, { foreignKey: 'materialInwardLineId', as: 'batches' })
Batch.belongsTo(MaterialInwardLine, { foreignKey: 'materialInwardLineId', as: 'materialInwardLine' })

Batch.hasMany(Batch, { foreignKey: 'parentBatchId', as: 'childBatches' })
Batch.belongsTo(Batch, { foreignKey: 'parentBatchId', as: 'parentBatch' })

Batch.hasMany(BatchEvent, { foreignKey: 'batchId', as: 'events' })
BatchEvent.belongsTo(Batch, { foreignKey: 'batchId', as: 'batch' })

DeliveryChallan.hasMany(DeliveryChallanLine, { foreignKey: 'deliveryChallanId', as: 'lines' })
DeliveryChallanLine.belongsTo(DeliveryChallan, { foreignKey: 'deliveryChallanId', as: 'deliveryChallan' })

DeliveryChallanLine.belongsTo(MaterialInwardLine, { foreignKey: 'sourceChallanLineId', as: 'sourceChallanLine' })
MaterialInwardLine.hasMany(DeliveryChallanLine, { foreignKey: 'sourceChallanLineId', as: 'dcLines' })

PurchaseOrder.hasMany(PurchaseOrderLine, { foreignKey: 'purchaseOrderId', as: 'lines' })
PurchaseOrderLine.belongsTo(PurchaseOrder, { foreignKey: 'purchaseOrderId', as: 'purchaseOrder' })

PurchaseOrder.hasMany(PurchaseOrderTermSelection, { foreignKey: 'purchaseOrderId', as: 'termSelections' })
PurchaseOrderTermSelection.belongsTo(PurchaseOrder, { foreignKey: 'purchaseOrderId', as: 'purchaseOrder' })

PurchaseOrderTerm.hasMany(PurchaseOrderTermSelection, { foreignKey: 'termId', as: 'selections' })
PurchaseOrderTermSelection.belongsTo(PurchaseOrderTerm, { foreignKey: 'termId', as: 'term' })

PurchaseInward.hasMany(PurchaseInwardLine, { foreignKey: 'purchaseInwardId', as: 'lines' })
PurchaseInwardLine.belongsTo(PurchaseInward, { foreignKey: 'purchaseInwardId', as: 'purchaseInward' })

PurchaseOrder.hasMany(PurchaseInward, { foreignKey: 'purchaseOrderId', as: 'purchaseInwards' })
PurchaseInward.belongsTo(PurchaseOrder, { foreignKey: 'purchaseOrderId', as: 'purchaseOrder' })

registerPlantScopeHooks(sequelize)

module.exports = {
  OrderRegister, Customer, Supplier, MaterialInward, MaterialInwardLine, Batch, BatchEvent,
  DeliveryChallan, DeliveryChallanLine, PurchaseOrder, PurchaseOrderLine,
  PurchaseOrderTerm, PurchaseOrderTermSelection,
  StockRegister, MaterialIssue, MaterialRequirement, RejectionReturn,
  MaterialReturn, MaterialReturnedNote,
  PurchaseInward, PurchaseInwardLine, Location, StockShortage, sequelize,
}
module.exports.default = sequelize
