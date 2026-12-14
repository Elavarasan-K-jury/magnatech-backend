const crypto = require('crypto')

const UNITS = [
  ['pcs', 'Pieces', 'Quantity'],
  ['set', 'Set', 'Quantity'],
  ['pair', 'Pair', 'Quantity'],
  ['box', 'Box', 'Quantity'],
  ['roll', 'Roll', 'Quantity'],
  ['sheet', 'Sheet', 'Quantity'],
  ['kg', 'Kilogram', 'Mass'],
  ['g', 'Gram', 'Mass'],
  ['mg', 'Milligram', 'Mass'],
  ['t', 'Metric Ton', 'Mass'],
  ['lb', 'Pound', 'Mass'],
  ['oz', 'Ounce', 'Mass'],
  ['m', 'Metre', 'Length'],
  ['mm', 'Millimetre', 'Length'],
  ['cm', 'Centimetre', 'Length'],
  ['um', 'Micrometre', 'Length'],
  ['nm', 'Nanometre', 'Length'],
  ['km', 'Kilometre', 'Length'],
  ['in', 'Inch', 'Length'],
  ['ft', 'Foot', 'Length'],
  ['m2', 'Square Metre', 'Area'],
  ['cm2', 'Square Centimetre', 'Area'],
  ['mm2', 'Square Millimetre', 'Area'],
  ['l', 'Litre', 'Volume'],
  ['ml', 'Millilitre', 'Volume'],
  ['m3', 'Cubic Metre', 'Volume'],
  ['MPa', 'Megapascal', 'Pressure'],
  ['GPa', 'Gigapascal', 'Pressure'],
  ['kPa', 'Kilopascal', 'Pressure'],
  ['psi', 'Pounds per Square Inch', 'Pressure'],
  ['bar', 'Bar', 'Pressure'],
  ['C', 'Celsius', 'Temperature'],
  ['F', 'Fahrenheit', 'Temperature'],
  ['K', 'Kelvin', 'Temperature'],
  ['HRC', 'Rockwell C', 'Hardness'],
  ['HRB', 'Rockwell B', 'Hardness'],
  ['HV', 'Vickers Hardness', 'Hardness'],
  ['HB', 'Brinell Hardness', 'Hardness'],
  ['Ra', 'Arithmetic Average Roughness', 'Surface Finish'],
  ['Rz', 'Average Maximum Height', 'Surface Finish'],
  ['RMS', 'Root Mean Square', 'Surface Finish'],
  ['N', 'Newton', 'Force'],
  ['kN', 'Kilonewton', 'Force'],
  ['V', 'Volt', 'Electrical'],
  ['A', 'Ampere', 'Electrical'],
  ['ohm', 'Ohm', 'Electrical'],
  ['Hz', 'Hertz', 'Electrical'],
  ['deg', 'Degree', 'Angle'],
  ['rad', 'Radian', 'Angle'],
  ['hr', 'Hour', 'Time'],
  ['min', 'Minute', 'Time'],
  ['s', 'Second', 'Time'],
  ['%', 'Percent', 'Ratio'],
  ['ppm', 'Parts per Million', 'Ratio'],
  ['no unit', 'Dimensionless', 'Other'],
]

const UNIT_ALIASES = {
  pcs: 'pcs', pc: 'pcs', 'pcs.': 'pcs', piece: 'pcs', pieces: 'pcs', nos: 'pcs', 'nos.': 'pcs', no: 'pcs', number: 'pcs', numbers: 'pcs',
  set: 'set', sets: 'set',
  pair: 'pair', pairs: 'pair', pr: 'pair',
  box: 'box', boxes: 'box',
  roll: 'roll', rolls: 'roll',
  sheet: 'sheet', sheets: 'sheet',
  kg: 'kg', kgs: 'kg', 'kg.': 'kg', kilogram: 'kg', kilograms: 'kg', kilo: 'kg', kilos: 'kg',
  g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g',
  mg: 'mg', milligram: 'mg', milligrams: 'mg',
  t: 't', ton: 't', tons: 't', tonne: 't', tonnes: 't', mt: 't', 'metric ton': 't', 'metric tons': 't',
  lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb',
  oz: 'oz', ozs: 'oz', ounce: 'oz', ounces: 'oz',
  m: 'm', mtr: 'm', mtrs: 'm', meter: 'm', meters: 'm', metre: 'm', metres: 'm',
  mm: 'mm', mms: 'mm', millimeter: 'mm', millimeters: 'mm', millimetre: 'mm', millimetres: 'mm',
  cm: 'cm', cms: 'cm', centimeter: 'cm', centimeters: 'cm', centimetre: 'cm', centimetres: 'cm',
  um: 'um', 'µm': 'um', 'μm': 'um', micron: 'um', microns: 'um', micrometer: 'um', micrometers: 'um', micrometre: 'um', micrometres: 'um',
  nm: 'nm', nanometer: 'nm', nanometers: 'nm', nanometre: 'nm', nanometres: 'nm',
  km: 'km', kilometer: 'km', kilometers: 'km', kilometre: 'km', kilometres: 'km',
  in: 'in', inch: 'in', inches: 'in',
  ft: 'ft', foot: 'ft', feet: 'ft',
  m2: 'm2', 'm²': 'm2', sqm: 'm2', 'sq m': 'm2', 'sq.m': 'm2', 'square meter': 'm2', 'square meters': 'm2', 'square metre': 'm2', 'square metres': 'm2',
  cm2: 'cm2', 'cm²': 'cm2', 'sq cm': 'cm2', 'sq.cm': 'cm2', 'square centimeter': 'cm2', 'square centimetre': 'cm2',
  mm2: 'mm2', 'mm²': 'mm2', 'sq mm': 'mm2', 'sq.mm': 'mm2', 'square millimeter': 'mm2', 'square millimetre': 'mm2',
  l: 'l', lt: 'l', ltr: 'l', ltrs: 'l', litre: 'l', litres: 'l', liter: 'l', liters: 'l',
  ml: 'ml', mls: 'ml', millilitre: 'ml', millilitres: 'ml', milliliter: 'ml', milliliters: 'ml',
  m3: 'm3', 'm³': 'm3', cum: 'm3', 'cubic meter': 'm3', 'cubic meters': 'm3', 'cubic metre': 'm3', 'cubic metres': 'm3',
  mpa: 'MPa', gpa: 'GPa', kpa: 'kPa', psi: 'psi', bar: 'bar',
  c: 'C', '°c': 'C', celsius: 'C', f: 'F', '°f': 'F', fahrenheit: 'F', k: 'K', kelvin: 'K',
  hrc: 'HRC', hrb: 'HRB', hv: 'HV', hb: 'HB',
  ra: 'Ra', rz: 'Rz', rms: 'RMS',
  n: 'N', newton: 'N', newtons: 'N', kn: 'kN', kilonewton: 'kN', kilonewtons: 'kN',
  v: 'V', volt: 'V', volts: 'V', a: 'A', amp: 'A', amps: 'A', ampere: 'A', amperes: 'A', ohm: 'ohm', ohms: 'ohm', 'ω': 'ohm', hz: 'Hz', hertz: 'Hz',
  deg: 'deg', degree: 'deg', degrees: 'deg', rad: 'rad', radian: 'rad', radians: 'rad',
  hr: 'hr', hrs: 'hr', hour: 'hr', hours: 'hr', min: 'min', mins: 'min', minute: 'min', minutes: 'min', s: 's', sec: 's', secs: 's', second: 's', seconds: 's',
  '%': '%', percent: '%', pct: '%', ppm: 'ppm',
  'no unit': 'no unit', 'no-unit': 'no unit', nounit: 'no unit', none: 'no unit', dimensionless: 'no unit', unit: 'no unit', other: 'no unit',
}

const UNIT_TABLES = [
  'batches', 'boms', 'fg_credits', 'incoming_inspections', 'material_issues',
  'material_requirements', 'material_returned_notes', 'order_registers',
  'outsourcing_inward_lines', 'outsourcing_order_line_materials', 'outsourcing_order_lines',
  'purchase_inward_lines', 'purchase_order_lines', 'quality_plan_lines',
  'sale_invoice_lines', 'spares_management', 'stock_register', 'stock_shortages',
  'sub_assembly_materials',
]

function sqlText(value) {
  return `'${String(value).replace(/'/g, "''")}'`
}

async function tableExists(queryInterface, table) {
  const rows = await queryInterface.sequelize.query(
    `SELECT to_regclass(${sqlText(`public.${table}`)}) AS t`,
    { type: 'SELECT' }
  )
  return Boolean(rows[0]?.t)
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const exists = await tableExists(queryInterface, 'units')
    if (!exists) {
      await queryInterface.createTable('units', {
        id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
        code: { type: Sequelize.STRING(30), allowNull: false },
        name: { type: Sequelize.STRING(100), allowNull: false },
        symbol: { type: Sequelize.STRING(30), allowNull: true },
        category: { type: Sequelize.STRING(50), allowNull: false, defaultValue: 'Other' },
        sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
        is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
        is_system: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
        deleted_at: { type: Sequelize.DATE },
      })
    }

    await queryInterface.sequelize.query(
      'CREATE UNIQUE INDEX IF NOT EXISTS units_code_lower_unique ON units (LOWER(code)) WHERE deleted_at IS NULL'
    )
    await queryInterface.sequelize.query(
      'CREATE INDEX IF NOT EXISTS units_category_idx ON units (category) WHERE deleted_at IS NULL'
    )
    await queryInterface.sequelize.query(
      'CREATE INDEX IF NOT EXISTS units_active_idx ON units (is_active) WHERE deleted_at IS NULL'
    )

    for (let index = 0; index < UNITS.length; index++) {
      const [code, name, category] = UNITS[index]
      await queryInterface.sequelize.query(
        `INSERT INTO units (id, code, name, symbol, category, sort_order, is_active, is_system, created_at, updated_at)
         VALUES (:id, :code, :name, :symbol, :category, :sortOrder, true, true, NOW(), NOW())
         ON CONFLICT DO NOTHING`,
        {
          replacements: {
            id: crypto.randomUUID(),
            code,
            name,
            symbol: code,
            category,
            sortOrder: index * 10,
          },
        }
      )
    }

    const aliasEntries = Object.entries(UNIT_ALIASES)
    const cases = aliasEntries.map(([alias, canonical]) => `WHEN ${sqlText(alias)} THEN ${sqlText(canonical)}`).join(' ')
    const aliases = aliasEntries.map(([alias]) => sqlText(alias)).join(', ')

    for (const table of UNIT_TABLES) {
      if (!(await tableExists(queryInterface, table))) continue
      await queryInterface.sequelize.query(
        `UPDATE "${table}"
         SET "unit" = CASE LOWER(TRIM("unit")) ${cases} ELSE "unit" END
         WHERE "unit" IS NOT NULL AND LOWER(TRIM("unit")) IN (${aliases})`
      )
      await queryInterface.sequelize.query(
        `UPDATE "${table}" SET "unit" = TRIM("unit") WHERE "unit" IS NOT NULL AND "unit" <> TRIM("unit")`
      )
      await queryInterface.sequelize.query(
        `UPDATE "${table}" SET "unit" = NULL WHERE "unit" = ''`
      )
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable('units')
  },
}
