const { spawn } = require('child_process');
const path = require('path');
const net = require('net');

const mongodPath = 'C:\\Program Files\\MongoDB\\Server\\9.0\\bin\\mongod.exe';
const dbPath = path.join(__dirname, 'data', 'db');

function checkMongoReady(port = 27017, retries = 30) {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      const socket = new net.Socket();
      socket.setTimeout(1000);
      socket.on('connect', () => {
        socket.destroy();
        clearInterval(interval);
        resolve();
      });
      socket.on('error', () => {
        socket.destroy();
        if (attempts >= retries) {
          clearInterval(interval);
          reject(new Error('Timed out waiting for MongoDB to accept connections.'));
        }
      });
      socket.connect(port, '127.0.0.1');
    }, 500);
  });
}

function runCommand(cmd, args, cwd) {
  return new Promise((resolve, reject) => {
    console.log(`\nExecuting: ${cmd} ${args.join(' ')}`);
    const proc = spawn(cmd, args, { cwd, stdio: 'inherit', shell: true });
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Command failed with exit code ${code}`));
    });
  });
}

async function main() {
  console.log('[Runner] Starting local MongoDB instance...');
  const mongoProc = spawn(mongodPath, ['--dbpath', dbPath, '--bind_ip', '127.0.0.1', '--port', '27017'], {
    stdio: 'ignore'
  });

  try {
    console.log('[Runner] Waiting for MongoDB to become ready...');
    await checkMongoReady(27017);
    console.log('[Runner] MongoDB is READY on port 27017!');

    console.log('\n================ STEP 1: RUN SEED SCRIPT ================');
    await runCommand('node', ['scripts/seedAdmin.js'], path.join(__dirname, 'backend'));

    console.log('\n================ STEP 2: RUN 12-POINT RBAC TEST FLOWS ================');
    await runCommand('node', ['scripts/testFlows.js'], path.join(__dirname, 'backend'));

    console.log('\n[Runner] All tests and seed scripts executed successfully!');
  } catch (err) {
    console.error('\n[Runner Error]:', err.message);
    process.exitCode = 1;
  } finally {
    console.log('[Runner] Shutting down MongoDB process...');
    mongoProc.kill();
  }
}

main();

