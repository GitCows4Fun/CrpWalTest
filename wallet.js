#!/usr/bin/env node
'use strict';

const blessed = require('blessed');
const chalk   = require('chalk');

// ─── Wallet State ────────────────────────────────────────────────────────────

const wallet = {
  address: '0x4aF3d8B7c91E2e056A3bD9F12cC4e71A8D5b0293',
  seed: 'obscure valley thunder margin exist proud fossil ceiling absent wolf genuine curve',
  coins: [
    { id: 'BTC',  name: 'Bitcoin',   balance: 0.84712400, price: 67843.21, color: '#F7931A' },
    { id: 'ETH',  name: 'Ethereum',  balance: 4.20913000, price: 3512.88,  color: '#627EEA' },
    { id: 'SOL',  name: 'Solana',    balance: 38.50000000, price: 172.44,  color: '#9945FF' },
    { id: 'BNB',  name: 'BNB',       balance: 12.00000000, price: 608.13,  color: '#F0B90B' },
    { id: 'USDT', name: 'Tether',    balance: 1250.000000, price: 1.00,    color: '#26A17B' },
  ],
};

const txHistory = [
  { type: 'recv', coin: 'BTC',  amount: 0.05,        from: '1A1zP1eP5QGefi2DMPTfTL5SLmv7Divf', date: '2026-06-07 14:22', hash: 'a3f1c9d2' },
  { type: 'send', coin: 'ETH',  amount: 0.75,        to:   '0x742d35Cc6634C0532925a3b844Bc454e4438f44e', date: '2026-06-06 09:11', hash: 'b7e20c41' },
  { type: 'recv', coin: 'SOL',  amount: 10.0,        from: 'DRpbCBMxVnDK7maPM5tGv6MvB3v1sRM7Lw9QxK9BFD2', date: '2026-06-05 18:45', hash: 'c2a8f731' },
  { type: 'send', coin: 'USDT', amount: 500.0,       to:   '0xdAC17F958D2ee523a2206206994597C13D831ec7', date: '2026-06-04 11:30', hash: 'd9b3e512' },
  { type: 'recv', coin: 'ETH',  amount: 1.20,        from: '0x53d284357ec70ce289D6D64134DfAc8E511c8a3D', date: '2026-06-03 22:08', hash: 'e4c17890' },
  { type: 'recv', coin: 'BNB',  amount: 3.50,        from: 'bnb1grpf0955h0ykzq3ar5nmum7y6gdfl6lxfn46h2', date: '2026-06-02 07:55', hash: 'f1d24603' },
  { type: 'send', coin: 'BTC',  amount: 0.012,       to:   'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',  date: '2026-06-01 16:20', hash: '02e38a71' },
  { type: 'recv', coin: 'SOL',  amount: 25.0,        from: '7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV', date: '2026-05-31 13:40', hash: '13f49b82' },
];

function totalUSD() {
  return wallet.coins.reduce((s, c) => s + c.balance * c.price, 0);
}

function fmtUSD(n) {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtCoin(n, decimals = 8) {
  return n.toFixed(decimals);
}

// ─── Screen Setup ────────────────────────────────────────────────────────────

const screen = blessed.screen({
  smartCSR: true,
  title: 'CryptoVault Pro',
  fullUnicode: true,
  dockBorders: true,
  autoPadding: true,
});

// ─── Header ──────────────────────────────────────────────────────────────────

const header = blessed.box({
  top: 0, left: 0,
  width: '100%', height: 5,
  style: { bg: 'black' },
});

const logo = blessed.text({
  parent: header,
  top: 0, left: 2,
  content:
    '{bold}{#F7931A-fg}₿{/} {white-fg}CryptoVault Pro{/}{/bold}  ' +
    '{gray-fg}v2.4.1  |  Connected  ●{/}',
  tags: true,
  style: { bg: 'black' },
});

const addrBox = blessed.text({
  parent: header,
  top: 1, left: 2,
  tags: true,
  content: `{gray-fg}Wallet:{/} {cyan-fg}${wallet.address}{/}`,
  style: { bg: 'black' },
});

const totalBox = blessed.text({
  parent: header,
  top: 2, left: 2,
  tags: true,
  style: { bg: 'black' },
});

const divider = blessed.line({
  parent: header,
  top: 4, left: 0,
  orientation: 'horizontal',
  type: 'line',
  style: { fg: '#333333', bg: 'black' },
});

// ─── Left Panel – Portfolio ───────────────────────────────────────────────────

const portfolioBox = blessed.box({
  top: 5, left: 0,
  width: '50%', height: '60%-5',
  label: ' {bold}Portfolio{/bold} ',
  tags: true,
  border: { type: 'line' },
  style: { border: { fg: '#444444' }, bg: 'black', label: { fg: 'white' } },
  padding: { left: 1, right: 1 },
});

const portfolioTable = blessed.listtable({
  parent: portfolioBox,
  top: 0, left: 0,
  width: '100%-2', height: '100%-2',
  align: 'left',
  tags: true,
  style: {
    bg: 'black',
    header: { fg: 'gray', bold: true },
    cell: { fg: 'white' },
    selected: { bg: '#1a1a2e', fg: 'white' },
  },
  noCellBorders: true,
  interactive: false,
});

// ─── Right Panel – Transactions ───────────────────────────────────────────────

const txBox = blessed.box({
  top: 5, right: 0,
  width: '50%', height: '60%-5',
  label: ' {bold}Recent Transactions{/bold} ',
  tags: true,
  border: { type: 'line' },
  style: { border: { fg: '#444444' }, bg: 'black', label: { fg: 'white' } },
  padding: { left: 1, right: 1 },
});

const txList = blessed.list({
  parent: txBox,
  top: 0, left: 0,
  width: '100%-2', height: '100%-2',
  tags: true,
  style: {
    bg: 'black',
    item: { fg: 'white' },
    selected: { bg: '#1a1a2e' },
  },
  mouse: true,
  keys: true,
});

// ─── Bottom Panel – Log / Detail ──────────────────────────────────────────────

const logBox = blessed.log({
  top: '60%', left: 0,
  width: '100%', height: '40%',
  label: ' {bold}Activity Log{/bold} ',
  tags: true,
  border: { type: 'line' },
  style: { border: { fg: '#444444' }, bg: 'black', label: { fg: 'white' } },
  padding: { left: 1 },
  scrollable: true,
  alwaysScroll: true,
  scrollbar: { style: { bg: '#333333' } },
  mouse: true,
});

// ─── Admin Overlay ───────────────────────────────────────────────────────────

let adminOpen = false;

const adminOverlay = blessed.box({
  top: 'center', left: 'center',
  width: 62, height: 22,
  hidden: true,
  label: ' {red-fg}{bold}⚙  Admin Panel{/bold}{/red-fg} ',
  tags: true,
  border: { type: 'line' },
  style: { border: { fg: 'red' }, bg: '#0a0a0a' },
  padding: { left: 2, right: 2, top: 1, bottom: 1 },
  shadow: true,
  draggable: true,
});

const adminTitle = blessed.text({
  parent: adminOverlay,
  top: 0, left: 0,
  tags: true,
  content: '{yellow-fg}Edit balances — press {bold}Enter{/bold} to confirm, {bold}Esc{/bold} to close{/yellow-fg}',
  style: { bg: '#0a0a0a' },
});

const adminForm = blessed.form({
  parent: adminOverlay,
  top: 2, left: 0,
  width: '100%', height: '100%-4',
  style: { bg: '#0a0a0a' },
  keys: true,
});

const adminInputs = [];

wallet.coins.forEach((coin, i) => {
  blessed.text({
    parent: adminForm,
    top: i * 3, left: 0,
    tags: true,
    content: `{cyan-fg}${coin.id.padEnd(5)}{/}  balance:`,
    style: { bg: '#0a0a0a' },
  });

  const inp = blessed.textbox({
    parent: adminForm,
    top: i * 3, left: 17,
    width: 22, height: 1,
    inputOnFocus: true,
    style: {
      bg: '#1a1a1a', fg: 'white',
      focus: { bg: '#2a2a4a', fg: 'white' },
    },
    value: String(coin.balance),
  });

  blessed.text({
    parent: adminForm,
    top: i * 3 + 1, left: 17,
    tags: true,
    content: `{gray-fg}≈ ${fmtUSD(coin.balance * coin.price)}{/}`,
    style: { bg: '#0a0a0a' },
  });

  adminInputs.push({ inp, coin });
});

const adminStatus = blessed.text({
  parent: adminOverlay,
  bottom: 1, left: 0,
  tags: true,
  content: '',
  style: { bg: '#0a0a0a' },
});

// ─── Render Functions ─────────────────────────────────────────────────────────

function renderPortfolio() {
  const rows = [
    [' Coin', ' Balance', ' Price', ' Value (USD)', ' 24h'],
  ];
  const changes = { BTC: '+2.14%', ETH: '-0.87%', SOL: '+5.32%', BNB: '+1.09%', USDT: '0.00%' };
  wallet.coins.forEach(c => {
    const val = c.balance * c.price;
    const chg = changes[c.id];
    const chgTag = chg.startsWith('+') ? `{green-fg}${chg}{/}` : chg === '0.00%' ? `{gray-fg}${chg}{/}` : `{red-fg}${chg}{/}`;
    rows.push([
      ` {bold}${c.id}{/}`,
      ` ${fmtCoin(c.balance, c.id === 'USDT' ? 2 : 8)}`,
      ` ${fmtUSD(c.price)}`,
      ` {green-fg}${fmtUSD(val)}{/}`,
      ` ${chgTag}`,
    ]);
  });
  portfolioTable.setData(rows);
}

function renderTransactions() {
  const items = txHistory.map(tx => {
    const icon  = tx.type === 'recv' ? '{green-fg}▼ RECV{/}' : '{red-fg}▲ SEND{/}';
    const amt   = tx.type === 'recv'
      ? `{green-fg}+${tx.amount} ${tx.coin}{/}`
      : `{red-fg}-${tx.amount} ${tx.coin}{/}`;
    return `${icon}  ${amt}  {gray-fg}${tx.date}  #${tx.hash}{/}`;
  });
  txList.setItems(items);
}

function renderTotal() {
  const total = totalUSD();
  totalBox.setContent(
    `{bold}{white-fg}Total Balance: {green-fg}${fmtUSD(total)}{/}{/bold}  ` +
    `{gray-fg}Last sync: ${new Date().toLocaleTimeString()}{/}`
  );
}

function render() {
  renderTotal();
  renderPortfolio();
  renderTransactions();
  screen.render();
}

// ─── Live Price Ticker ────────────────────────────────────────────────────────

const NOISE = { BTC: 200, ETH: 15, SOL: 1.2, BNB: 3, USDT: 0 };

function tickPrices() {
  wallet.coins.forEach(c => {
    const delta = (Math.random() - 0.5) * 2 * (NOISE[c.id] || 0);
    c.price = Math.max(0.01, c.price + delta);
  });
  render();

  const ts = new Date().toLocaleTimeString();
  logBox.log(
    `{gray-fg}[${ts}]{/} Price tick — BTC {yellow-fg}${fmtUSD(wallet.coins[0].price)}{/}  ` +
    `ETH {yellow-fg}${fmtUSD(wallet.coins[1].price)}{/}  ` +
    `SOL {yellow-fg}${fmtUSD(wallet.coins[2].price)}{/}`
  );
}

// ─── Fake Transaction Stream ──────────────────────────────────────────────────

const FAKE_ADDRS = [
  '0x3f5CE5FBFe3E9af3971dD833D26bA9b5C936f0bE',
  'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
  'DdZR6zRFiUt4S5mg7AV1uKB2z1LEYoDAB1USj75W1vc',
];

function fakeIncomingTx() {
  const coin   = wallet.coins[Math.floor(Math.random() * (wallet.coins.length - 1))];
  const amount = parseFloat((Math.random() * 2).toFixed(6));
  coin.balance += amount;
  const addr = FAKE_ADDRS[Math.floor(Math.random() * FAKE_ADDRS.length)];
  const hash = Math.random().toString(16).slice(2, 10);
  const now  = new Date();
  const dateStr = `${now.toISOString().slice(0, 10)} ${now.toLocaleTimeString()}`;

  txHistory.unshift({ type: 'recv', coin: coin.id, amount, from: addr, date: dateStr, hash });
  if (txHistory.length > 20) txHistory.pop();

  logBox.log(
    `{green-fg}[INCOMING]{/} Received {bold}+${amount} ${coin.id}{/} ` +
    `from {cyan-fg}${addr.slice(0, 16)}…{/}  hash: {gray-fg}#${hash}{/}`
  );
  render();
}

// ─── Admin Open/Close ─────────────────────────────────────────────────────────

function openAdmin() {
  if (adminOpen) return;
  adminOpen = true;
  adminOverlay.show();
  logBox.log('{yellow-fg}[ADMIN] Panel opened{/}');
  screen.render();
  // pre-fill current values
  adminInputs.forEach(({ inp, coin }) => inp.setValue(String(coin.balance)));
  adminInputs[0].inp.focus();
  screen.render();
}

function closeAdmin() {
  adminOpen = false;
  adminOverlay.hide();
  screen.render();
}

function applyAdmin() {
  let changed = false;
  adminInputs.forEach(({ inp, coin }) => {
    const raw = parseFloat(inp.getValue());
    if (!isNaN(raw) && raw >= 0) {
      if (raw !== coin.balance) {
        logBox.log(
          `{yellow-fg}[ADMIN]{/} ${coin.id} balance: ` +
          `{red-fg}${fmtCoin(coin.balance)}{/} → {green-fg}${fmtCoin(raw)}{/}`
        );
        coin.balance = raw;
        changed = true;
      }
    }
  });
  if (changed) {
    adminStatus.setContent('{green-fg}✓ Balances updated{/}');
    render();
  } else {
    adminStatus.setContent('{gray-fg}No changes detected{/}');
  }
  setTimeout(() => { adminStatus.setContent(''); screen.render(); }, 2000);
}

// ─── Key Bindings ─────────────────────────────────────────────────────────────

// Hidden trigger: Ctrl+Shift+A  (sent as C-A in most terminals)
// Also secret key sequence: type  "vault"
let secretBuffer = '';

screen.on('keypress', (ch, key) => {
  if (!adminOpen) {
    secretBuffer = (secretBuffer + (ch || '')).slice(-5);
    if (secretBuffer === 'vault') {
      secretBuffer = '';
      openAdmin();
      return;
    }
  }

  if (key.name === 'escape' && adminOpen) { closeAdmin(); return; }
  if (key.name === 'enter'  && adminOpen) { applyAdmin(); return; }

  // Tab between admin inputs
  if (key.name === 'tab' && adminOpen) {
    const focused = adminInputs.findIndex(({ inp }) => inp.focused);
    const next = (focused + 1) % adminInputs.length;
    adminInputs[next].inp.focus();
    screen.render();
    return;
  }

  if (key.name === 'q' && !adminOpen) process.exit(0);
});

screen.key(['C-c'], () => process.exit(0));

// ─── Help Footer ──────────────────────────────────────────────────────────────

blessed.text({
  parent: screen,
  bottom: 0, left: 0,
  width: '100%', height: 1,
  tags: true,
  content:
    '  {gray-fg}[q] Quit   [↑/↓] Scroll transactions   [Tab] Navigate{/}',
  style: { bg: '#111111' },
});

// ─── Boot Sequence ────────────────────────────────────────────────────────────

render();
txList.focus();
screen.render();

// Delay log messages until screen is fully rendered
const bootMsgs = [
  [0,   '{cyan-fg}[SYSTEM]{/} CryptoVault Pro initializing…'],
  [200, '{cyan-fg}[SYSTEM]{/} Loading wallet data from secure enclave…'],
  [500, `{cyan-fg}[SYSTEM]{/} Address: {cyan-fg}${wallet.address}{/}`],
  [900, '{green-fg}[SYSTEM]{/} Connected to mainnet nodes ✓'],
  [1200,'{green-fg}[SYSTEM]{/} Price feeds active ✓'],
  [1600,'{gray-fg}[SYSTEM]{/} Monitoring mempool for incoming transactions…'],
];
bootMsgs.forEach(([delay, msg]) => setTimeout(() => { logBox.log(msg); screen.render(); }, delay));

// price tick every 8s, fake tx every 45s
setInterval(tickPrices, 8000);
setInterval(fakeIncomingTx, 45000);
