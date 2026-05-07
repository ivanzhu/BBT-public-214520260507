const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const User = sequelize.define('User', {
  username: { type: DataTypes.STRING(64), allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING(128), allowNull: false },
  role: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'veterinarian' },
  failedLoginCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  lockedUntil: { type: DataTypes.DATE, allowNull: true },
}, { tableName: 'users' });

const PetRecord = sequelize.define('PetRecord', {
  ownerName: { type: DataTypes.STRING(64), allowNull: false },
  ownerPhone: { type: DataTypes.STRING(32), allowNull: false },
  petName: { type: DataTypes.STRING(64), allowNull: false },
  petType: { type: DataTypes.STRING(32), allowNull: false },
  chipNumber: { type: DataTypes.STRING(64), allowNull: true, unique: true },
  idNumber: { type: DataTypes.STRING(64), allowNull: true, unique: true },
}, { tableName: 'pet_records' });

const MedicalRecord = sequelize.define('MedicalRecord', {
  petRecordId: { type: DataTypes.INTEGER, allowNull: false },
  summary: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.ENUM('draft', 'signed', 'voided'), allowNull: false, defaultValue: 'draft' },
  doctorName: { type: DataTypes.STRING(64), allowNull: false },
}, { tableName: 'medical_records' });

const ContentItem = sequelize.define('ContentItem', {
  title: { type: DataTypes.STRING(128), allowNull: false },
  body: { type: DataTypes.TEXT, allowNull: false },
  theme: { type: DataTypes.STRING(64), allowNull: false },
  rating: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  price: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  sales: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  popularity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  pinyin: { type: DataTypes.STRING(256), allowNull: true },
  synonymsJson: { type: DataTypes.TEXT, allowNull: false, defaultValue: '[]' },
  deletedAt: { type: DataTypes.DATE, allowNull: true },
  recycleBin: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
}, { tableName: 'content_items', paranoid: false });

const SearchTerm = sequelize.define('SearchTerm', {
  term: { type: DataTypes.STRING(128), allowNull: false, unique: true },
  source: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'query' },
  count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
}, { tableName: 'search_terms' });

const ExposureLog = sequelize.define('ExposureLog', {
  subjectId: { type: DataTypes.STRING(64), allowNull: false },
  contentId: { type: DataTypes.INTEGER, allowNull: false },
  channel: { type: DataTypes.STRING(32), allowNull: false },
  exposedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, { tableName: 'exposure_logs' });

const ParkingSnapshot = sequelize.define('ParkingSnapshot', {
  source: { type: DataTypes.STRING(32), allowNull: false },
  totalSpots: { type: DataTypes.INTEGER, allowNull: false },
  occupiedSpots: { type: DataTypes.INTEGER, allowNull: false },
  turnoverRate: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
}, { tableName: 'parking_snapshots' });

const AlertTicket = sequelize.define('AlertTicket', {
  snapshotId: { type: DataTypes.INTEGER, allowNull: false },
  kind: { type: DataTypes.STRING(64), allowNull: false },
  status: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'open' },
  assignee: { type: DataTypes.STRING(64), allowNull: true },
}, { tableName: 'alert_tickets' });

const IdempotencyRecord = sequelize.define('IdempotencyRecord', {
  idemKey: { type: DataTypes.STRING(128), allowNull: false },
  routeKey: { type: DataTypes.STRING(128), allowNull: false },
  requestHash: { type: DataTypes.STRING(128), allowNull: false },
  statusCode: { type: DataTypes.INTEGER, allowNull: false },
  responseBody: { type: DataTypes.TEXT, allowNull: false },
  expiresAt: { type: DataTypes.DATE, allowNull: false },
}, { tableName: 'idempotency_records' });

const AuditLog = sequelize.define('AuditLog', {
  actor: { type: DataTypes.STRING(64), allowNull: false },
  action: { type: DataTypes.STRING(64), allowNull: false },
  resourceType: { type: DataTypes.STRING(64), allowNull: false },
  resourceId: { type: DataTypes.STRING(64), allowNull: true },
  detailJson: { type: DataTypes.TEXT, allowNull: false, defaultValue: '{}' },
}, { tableName: 'audit_logs' });

module.exports = {
  sequelize,
  User,
  PetRecord,
  MedicalRecord,
  ContentItem,
  SearchTerm,
  ExposureLog,
  ParkingSnapshot,
  AlertTicket,
  IdempotencyRecord,
  AuditLog,
};
