import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';

const PORT = process.env.API_PORT || '8000';
const arg = (process.argv[2] || '').trim();

const all = [];

for (const [name, list] of Object.entries(networkInterfaces())) {
  for (const i of list ?? []) {
    if (i.family === 'IPv4' && !i.internal) all.push({ name, address: i.address });
  }
}

// Ignore virtual adapters (Docker, WSL, VirtualBox, VPN)
const virtual = /vethernet|virtual|vmware|vbox|wsl|docker|hyper-v|loopback|tailscale|zerotier|bluetooth/i;
const real = all.filter((c) => !virtual.test(c.name));

let url;

if (/^https?:\/\//i.test(arg)) {
  url = arg.replace(/\/$/, '');                    // a tunnel address
} else if (/^\d{1,3}(\.\d{1,3}){3}$/.test(arg)) {
  url = `http://${arg}:${PORT}`;                   // an address you typed
} else {
  const pick = real[0] ?? all[0];

  if (!pick) {
    console.error('No network connection found. Connect to Wi-Fi first.');
    process.exit(1);
  }

  url = `http://${pick.address}:${PORT}`;
}

const line = `EXPO_PUBLIC_API_URL=${url}`;
let text = existsSync('.env') ? readFileSync('.env', 'utf8') : '';

text = /^EXPO_PUBLIC_API_URL=.*$/m.test(text)
  ? text.replace(/^EXPO_PUBLIC_API_URL=.*$/m, line)
  : (text.trimEnd() + '\n' + line + '\n').trimStart();

writeFileSync('.env', text);

console.log('\nThe app will talk to: ' + url);

if (all.length > 1) {
  console.log('\nAddresses on this PC:');
  all.forEach((c) => console.log(`  ${c.address}  (${c.name})`));
  console.log('If the phone cannot connect, try one of the others: npm run api -- <address>');
}