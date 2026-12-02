// apps/api/scripts/setup-admin.ts

import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import * as readline from 'readline';

const prisma = new PrismaClient();

const BCRYPT_WORK_FACTOR = 12;

function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function validatePasswordStrength(password: string): { valid: boolean; message?: string } {
  if (password.length < 12) {
    return { valid: false, message: 'Password must be at least 12 characters long.' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter (A-Z).' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter (a-z).' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number (0-9).' };
  }
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one special character.' };
  }
  return { valid: true };
}

function promptText(query: string, defaultValue: string = ''): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    const promptDisplay = defaultValue ? `${query} [${defaultValue}]: ` : `${query}: `;
    rl.question(promptDisplay, (answer) => {
      rl.close();
      const val = answer.trim();
      resolve(val || defaultValue);
    });
  });
}

function promptPassword(query: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(`${query}: `);
    let password = '';
    const stdin = process.stdin;

    if (stdin.isTTY) {
      stdin.setRawMode(true);
      stdin.resume();
      stdin.setEncoding('utf8');

      const onData = (ch: string) => {
        const charCode = ch.charCodeAt(0);
        if (ch === '\n' || ch === '\r' || ch === '\u0004') {
          // Enter or EOF
          stdin.setRawMode(false);
          stdin.pause();
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          resolve(password);
        } else if (ch === '\u0003') {
          // Ctrl+C
          stdin.setRawMode(false);
          stdin.pause();
          process.stdout.write('\n');
          process.exit(130);
        } else if (charCode === 127 || ch === '\b') {
          // Backspace
          if (password.length > 0) {
            password = password.slice(0, -1);
            process.stdout.write('\b \b');
          }
        } else {
          password += ch;
          process.stdout.write('*');
        }
      };

      stdin.on('data', onData);
    } else {
      // Non-TTY fallback
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      });
      rl.question('', (ans) => {
        rl.close();
        resolve(ans.trim());
      });
    }
  });
}

function parseCliArgs(): Record<string, string> {
  const args: Record<string, string> = {};
  for (let i = 2; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg.startsWith('--') && i + 1 < process.argv.length && !process.argv[i + 1].startsWith('--')) {
      const key = arg.slice(2);
      args[key] = process.argv[++i];
    } else if (arg.startsWith('--') && arg.includes('=')) {
      const [key, ...vals] = arg.slice(2).split('=');
      args[key] = vals.join('=');
    }
  }
  return args;
}

async function main() {
  console.log('====================================================');
  console.log('  Escapde Travels – Super Admin Account Setup');
  console.log('====================================================\n');

  try {
    // 1. Guard against overwriting an existing Super Admin account
    const existingAdmin = await prisma.user.findFirst({
      where: { role: UserRole.SUPER_ADMIN },
    });

    if (existingAdmin) {
      console.log(`[setup-admin] Notice: A Super Admin account already exists in the database.`);
      console.log(`[setup-admin] Existing Admin Email: ${existingAdmin.email}`);
      console.log(`[setup-admin] Execution aborted. Existing credentials will NOT be overwritten.`);
      process.exit(0);
    }

    const cliArgs = parseCliArgs();
    const envEmail = process.env.ADMIN_EMAIL || cliArgs.email;
    const envPassword = process.env.ADMIN_PASSWORD || cliArgs.password;
    const envName = process.env.ADMIN_NAME || cliArgs.name;

    let email = envEmail ? envEmail.trim().toLowerCase() : '';
    let name = envName ? envName.trim() : '';
    let password = envPassword || '';

    // 2. Interactive prompts if credentials are not provided via env/args
    if (!email) {
      while (true) {
        email = (await promptText('Enter Super Admin email')).trim().toLowerCase();
        if (validateEmail(email)) break;
        console.log('Error: Invalid email address format. Please try again.\n');
      }
    } else if (!validateEmail(email)) {
      console.error(`[setup-admin] Error: Provided email "${email}" is invalid.`);
      process.exit(1);
    }

    if (!name) {
      name = await promptText('Enter Super Admin display name', 'Super Admin');
    }

    if (!password) {
      while (true) {
        password = await promptPassword('Enter Super Admin password (min 12 chars, upper, lower, num, sym)');
        const check = validatePasswordStrength(password);
        if (!check.valid) {
          console.log(`Error: ${check.message}\n`);
          continue;
        }

        const confirmPassword = await promptPassword('Confirm Super Admin password');
        if (password !== confirmPassword) {
          console.log('Error: Passwords do not match. Please try again.\n');
          continue;
        }

        break;
      }
    } else {
      const check = validatePasswordStrength(password);
      if (!check.valid) {
        console.error(`[setup-admin] Error: ${check.message}`);
        process.exit(1);
      }
    }

    console.log('\n[setup-admin] Hashing password with bcrypt (work factor 12)...');
    const passwordHash = await bcrypt.hash(password, BCRYPT_WORK_FACTOR);

    console.log('[setup-admin] Creating Super Admin user record...');
    const newAdmin = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: UserRole.SUPER_ADMIN,
        isActive: true,
      },
    });

    // Record setup in activity log
    await prisma.activityLog.create({
      data: {
        action: 'SUPER_ADMIN_PROVISIONED',
        entityType: 'User',
        entityId: newAdmin.id,
        description: `Initial Super Admin account provisioned (${newAdmin.email})`,
        metadata: {
          email: newAdmin.email,
          name: newAdmin.name,
          role: UserRole.SUPER_ADMIN,
        },
        performedById: newAdmin.id,
      },
    });

    console.log('----------------------------------------------------');
    console.log(`[setup-admin] Super Admin account created successfully!`);
    console.log(`[setup-admin] User ID: ${newAdmin.id}`);
    console.log(`[setup-admin] Email:   ${newAdmin.email}`);
    console.log(`[setup-admin] Name:    ${newAdmin.name}`);
    console.log(`[setup-admin] Role:    ${newAdmin.role}`);
    console.log('----------------------------------------------------');
    console.log('Security confirmation: The plain password and hash were NOT logged.');
    console.log('====================================================\n');
  } catch (error) {
    console.error('[setup-admin] Fatal error creating Super Admin:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
