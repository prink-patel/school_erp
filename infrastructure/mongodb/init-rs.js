// Initializes isolated logical databases and indexes on Contabo / Docker MongoDB Replica Set
const serviceDatabases = [
  'identity_db',
  'tenant_school_db',
  'admissions_student_db',
  'academic_db',
  'attendance_db',
  'examination_db',
  'fees_finance_db',
  'staff_hr_db',
  'communication_db',
  'notification_db',
  'transport_db',
  'library_inventory_db',
  'document_db',
  'reporting_analytics_db',
  'integration_db'
];

serviceDatabases.forEach((dbName) => {
  const targetDb = db.getSiblingDB(dbName);
  targetDb.createCollection('outbox_events');
  targetDb.createCollection('processed_events');
  targetDb.outbox_events.createIndex({ publishedAt: 1, createdAt: 1 });
  targetDb.processed_events.createIndex({ eventId: 1, consumerName: 1 }, { unique: true });
});
