const dbName = process.env.MONGO_INITDB_DATABASE || 'myCV';
const appUser = process.env.MYCV_MONGO_APP_USER;
const appPassword = process.env.MYCV_MONGO_APP_PASSWORD;

if (!appUser || !appPassword) {
  throw new Error('MYCV_MONGO_APP_USER and MYCV_MONGO_APP_PASSWORD are required.');
}

const appDb = db.getSiblingDB(dbName);

// Check if user exists by trying to get user info (returns null if not found)
let userExists = false;
try {
  const userInfo = db.getSiblingDB('admin').runCommand({
    usersInfo: { user: appUser, db: dbName }
  });
  userExists = userInfo.users && userInfo.users.length > 0;
} catch {
  // User doesn't exist or error occurred
  userExists = false;
}

if (!userExists) {
  print('Creating user: ' + appUser);
  appDb.createUser({
    user: appUser,
    pwd: appPassword,
    roles: [{ role: 'readWrite', db: dbName }],
  });
} else {
  print('User already exists: ' + appUser);
  // Update password if needed
  appDb.updateUser(appUser, { pwd: appPassword });
}

appDb.resumeTemplates.createIndex({ key: 1 }, { unique: true });
appDb.resumeTemplates.createIndex({ isActive: 1, profession: 1, experienceLevel: 1 });

appDb.resumes.createIndex({ ownerId: 1, id: 1 }, { unique: true });

appDb.resumes.createIndex(
  { publicIdentifier: 1 },
  {
    unique: true,
    partialFilterExpression: { publicIdentifier: { $type: 'string' } },
  }
);

appDb.resumes.createIndex(
  { privateShareToken: 1 },
  {
    unique: true,
    partialFilterExpression: { privateShareToken: { $type: 'string' } },
  }
);