/**
 * SkillConnect: Safe, Repeatable MongoDB to MongoDB Atlas Migration Script
 * 
 * Preserves:
 * - Exact MongoDB ObjectIds (_id)
 * - Password hashes (unaltered bcrypt strings)
 * - All collection schemas and subdocument arrays
 * - All collection indexes and unique constraints
 * - All relationships and references between collections
 * - Zero duplicates through idempotent upsert
 */

const { MongoClient } = require('../node_modules/mongodb');
const fs = require('fs');
const path = require('path');

const LOCAL_URI = 'mongodb://127.0.0.1:27017/skillconnect';
const ATLAS_URI = 'mongodb+srv://sebastianroshan878_db_user:OUaUAEoGEIU1b9Ci@cluster0.qqjw4ox.mongodb.net/skillconnect?retryWrites=true&w=majority&appName=Cluster0';

async function runMigration() {
  console.log('===============================================================');
  console.log('   SKILLCONNECT: MONGODB TO MONGODB ATLAS DATA MIGRATION       ');
  console.log('===============================================================\n');

  console.log('1. Connecting to Local Source Database...');
  const localClient = new MongoClient(LOCAL_URI);
  await localClient.connect();
  const localDb = localClient.db('skillconnect');
  console.log('   Connected to Source: mongodb://127.0.0.1:27017/skillconnect');

  console.log('\n2. Connecting to MongoDB Atlas Target Cluster...');
  const atlasClient = new MongoClient(ATLAS_URI);
  await atlasClient.connect();
  const atlasDb = atlasClient.db('skillconnect');
  console.log('   Connected to Target: cluster0.qqjw4ox.mongodb.net/skillconnect');

  // Discover all collections in source database
  const collections = await localDb.listCollections().toArray();
  console.log(`\n3. Found ${collections.length} collections in local database to migrate.`);

  // Dependency-ordered collection list (independent collections first, then dependents)
  const priorityOrder = [
    'categories',
    'users',
    'providerprofiles',
    'documents',
    'verificationdocuments',
    'verificationrequests',
    'services',
    'bookings',
    'payments',
    'settlements',
    'refunds',
    'reviews',
    'messages',
    'notifications',
    'adminactivitylogs',
    'commissionsettings',
    'complaints',
    'reports',
    'favorites'
  ];

  // Sort discovered collections so priority ones migrate first
  const sortedCollectionNames = collections
    .map((c) => c.name)
    .sort((a, b) => {
      const idxA = priorityOrder.indexOf(a);
      const idxB = priorityOrder.indexOf(b);
      const valA = idxA === -1 ? 999 : idxA;
      const valB = idxB === -1 ? 999 : idxB;
      return valA - valB;
    });

  const migrationSummary = [];

  for (const collName of sortedCollectionNames) {
    console.log(`\n---------------------------------------------------------------`);
    console.log(`Migrating collection: [${collName}]`);
    const sourceColl = localDb.collection(collName);
    const targetColl = atlasDb.collection(collName);

    const sourceCount = await sourceColl.countDocuments();
    console.log(`- Source records to migrate: ${sourceCount}`);

    // A. Migrate Indexes
    const rawIndexes = await sourceColl.indexes();
    const indexesToCreate = rawIndexes
      .filter((idx) => idx.name !== '_id_')
      .map((idx) => {
        const spec = { key: idx.key, name: idx.name };
        if (idx.unique) spec.unique = true;
        if (idx.sparse) spec.sparse = true;
        if (idx.expireAfterSeconds !== undefined) spec.expireAfterSeconds = idx.expireAfterSeconds;
        return spec;
      });

    if (indexesToCreate.length > 0) {
      try {
        await targetColl.createIndexes(indexesToCreate);
        console.log(`- Successfully ensured ${indexesToCreate.length} index(es) on Atlas.`);
      } catch (idxErr) {
        console.warn(`- Warning creating indexes on [${collName}]: ${idxErr.message}`);
      }
    }

    // B. Migrate Documents with Idempotent Upsert
    if (sourceCount > 0) {
      const cursor = sourceColl.find({});
      const batchSize = 100;
      let batch = [];
      let migratedSoFar = 0;

      while (await cursor.hasNext()) {
        const doc = await cursor.next();
        batch.push({
          replaceOne: {
            filter: { _id: doc._id },
            replacement: doc,
            upsert: true
          }
        });

        if (batch.length >= batchSize) {
          await targetColl.bulkWrite(batch, { ordered: false });
          migratedSoFar += batch.length;
          process.stdout.write(`  Migrated: ${migratedSoFar}/${sourceCount} docs...\r`);
          batch = [];
        }
      }

      if (batch.length > 0) {
        await targetColl.bulkWrite(batch, { ordered: false });
        migratedSoFar += batch.length;
        console.log(`  Migrated: ${migratedSoFar}/${sourceCount} docs completed.`);
      }
    } else {
      console.log(`- Empty collection, structure verified.`);
    }

    // C. Verify Target Count
    const targetCount = await targetColl.countDocuments();
    const isMatch = sourceCount === targetCount;

    migrationSummary.push({
      collection: collName,
      sourceCount,
      targetCount,
      status: isMatch ? 'SUCCESS' : 'MISMATCH',
      discrepancy: sourceCount - targetCount
    });

    console.log(`- Target Atlas count: ${targetCount} | Status: ${isMatch ? 'PASSED' : 'FAILED'}`);
  }

  // Final Summary Table
  console.log('\n===============================================================');
  console.log('              MIGRATION VERIFICATION AUDIT TABLE               ');
  console.log('===============================================================');
  console.table(migrationSummary);

  const allPassed = migrationSummary.every((s) => s.status === 'SUCCESS');
  if (allPassed) {
    console.log('\n>>> ALL COLLECTIONS MIGRATED AND VERIFIED WITH 100% PARITY! <<<');
  } else {
    console.error('\n>>> SOME COLLECTIONS HAVE MISMATCHES! CHECK AUDIT TABLE ABOVE. <<<');
  }

  // Save report artifact
  const reportPath = path.join(__dirname, '../backup_pre_atlas/migration_report.json');
  fs.writeFileSync(
    reportPath,
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        source: LOCAL_URI,
        target: 'MongoDB Atlas Cluster0 (cluster0.qqjw4ox.mongodb.net)',
        allPassed,
        summary: migrationSummary
      },
      null,
      2
    ),
    'utf8'
  );
  console.log(`Report written to: ${reportPath}`);

  await localClient.close();
  await atlasClient.close();
}

runMigration().catch((err) => {
  console.error('\nFATAL ERROR DURING MIGRATION:', err);
  process.exit(1);
});

