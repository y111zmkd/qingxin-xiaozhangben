const CATEGORIES = [
  { id: 'food', name: '餐饮', icon: '餐', color: '#df795c', bg: '#f8e1da' },
  { id: 'transport', name: '交通', icon: '行', color: '#4f7da0', bg: '#dfeaf2' },
  { id: 'shopping', name: '购物', icon: '购', color: '#a76f99', bg: '#f0e1ec' },
  { id: 'home', name: '居住', icon: '住', color: '#b1833c', bg: '#f4e8cf' },
  { id: 'fun', name: '娱乐', icon: '乐', color: '#6577b5', bg: '#e2e6f4' },
  { id: 'health', name: '健康', icon: '健', color: '#4f9272', bg: '#dfefe6' },
  { id: 'social', name: '人情', icon: '礼', color: '#c95757', bg: '#f5dddd' },
  { id: 'other', name: '其他', icon: '其', color: '#757a76', bg: '#e9e9e4' },
];

const STORAGE_KEY = 'xiaozhangben-v2';
const initialState = { budget: 8000, expenses: [] };
let state = loadState();
let selectedCategory = 'food';
let deferredInstallPrompt = null;

const $ = (id) => document.getElementById(id);
const money = (value, digits = 2) => Number(value || 0).toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const localDate = (date = new Date()) => date.toLocaleDateString('sv-SE');
const todayISO = () => localDate();
const monthKey = (date = new Date()) => localDate(date).slice(0, 7);
const categoryOf = (id) => CATEGORIES.find((item) => item.id === id) || CATEGORIES.at(-1);

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.expenses)) return { budget: Number(saved.budget) || 8000, expenses: saved.expenses };
  } catch (_) { /* 使用默认数据 */ }
  return JSON.parse(JSON.stringify(initialState));
}

function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function sum(items) { return items.reduce((total, item) => total + Number(item.amount || 0), 0); }

function render() {
  const now = new Date();
  const currentMonthKey = monthKey(now);
  const monthExpenses = state.expenses.filter((item) => item.date.startsWith(currentMonthKey));
  const todayExpenses = state.expenses.filter((item) => item.date === todayISO());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const monthTotal = sum(monthExpenses);
  const todayTotal = sum(todayExpenses);
  const yesterdayTotal = sum(state.expenses.filter((item) => item.date === localDate(yesterday)));
  const budgetRatio = state.budget > 0 ? monthTotal / state.budget : 0;

  $('todayLabel').textContent = now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
  $('currentMonth').textContent = `${now.getMonth() + 1} 月`;
  $('monthTotal').textContent = money(monthTotal);
  $('todayTotal').textContent = `¥${money(todayTotal)}`;
  $('dailyAverage').textContent = `¥${money(monthTotal / now.getDate())}`;
  $('budgetStatus').textContent = `预算使用 ${Math.round(budgetRatio * 100)}%`;
  const remain = state.budget - monthTotal;
  $('budgetRemain').textContent = remain >= 0 ? `还可以花 ¥${money(remain, 0)}` : `已超出 ¥${money(-remain, 0)}`;
  $('budgetProgress').style.width = `${Math.min(100, budgetRatio * 100)}%`;
  $('budgetProgress').classList.toggle('over', remain < 0);
  $('todayCompare').textContent = todayTotal === 0 ? '暂无支出' : yesterdayTotal === 0 ? '今天的第一笔' : todayTotal > yesterdayTotal ? `比昨天多 ¥${money(todayTotal - yesterdayTotal, 0)}` : `比昨天少 ¥${money(yesterdayTotal - todayTotal, 0)}`;

  renderCategories(monthExpenses, monthTotal);
  renderTrend();
  renderBills();
}

function lastSevenDays() {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const key = localDate(date);
    return {
      key,
      label: index === 6 ? '今天' : ['日', '一', '二', '三', '四', '五', '六'][date.getDay()],
      dateLabel: date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }),
      total: sum(state.expenses.filter((item) => item.date === key)),
    };
  });
}

function renderTrend() {
  const days = lastSevenDays();
  const max = Math.max(...days.map((item) => item.total), 1);
  const total = days.reduce((acc, item) => acc + item.total, 0);
  const previousThree = days.slice(0, 3).reduce((acc, item) => acc + item.total, 0);
  const recentThree = days.slice(4).reduce((acc, item) => acc + item.total, 0);
  $('trendTotal').textContent = `¥${money(total, 0)}`;
  $('trendSummary').textContent = total === 0 ? '最近 7 天暂无支出' : recentThree > previousThree ? '最近几天支出上升' : recentThree < previousThree ? '最近几天支出下降' : '支出较为平稳';
  $('trendChart').innerHTML = days.map((day, index) => `
    <div class="bar-wrap">
      <span class="bar-value">${day.total ? `¥${money(day.total, 0)}` : ''}</span>
      <div class="bar ${index === 6 ? 'today' : ''}" style="height:${Math.max(4, day.total / max * 96)}px" title="${day.dateLabel}：¥${money(day.total)}"></div>
      <label>${day.label}</label>
    </div>`).join('');
}

function renderCategories(expenses, total) {
  const data = CATEGORIES.map((category) => ({
    ...category,
    total: sum(expenses.filter((item) => item.category === category.id)),
  })).filter((item) => item.total > 0).sort((a, b) => b.total - a.total);

  $('topCategory').textContent = data.length ? `最多：${data[0].name}` : '暂无记录';
  $('categoryList').innerHTML = data.length ? data.map((category) => {
    const ratio = total ? category.total / total * 100 : 0;
    return `<div class="category-row">
      <span class="category-icon" style="background:${category.bg};color:${category.color}">${category.icon}</span>
      <div class="category-info"><div><strong>${category.name}</strong><small>${Math.round(ratio)}%</small></div><div class="mini-track"><i style="width:${ratio}%;background:${category.color}"></i></div></div>
      <strong>¥${money(category.total, 0)}</strong>
    </div>`;
  }).join('') : emptyState('还没有本月支出，记下第一笔就能看到分类占比');
}

function renderBills() {
  const sorted = [...state.expenses].sort((a, b) => b.date.localeCompare(a.date) || Number(b.createdAt) - Number(a.createdAt));
  $('billCount').textContent = `${sorted.length} 笔记录`;
  $('clearAll').hidden = sorted.length === 0;
  $('billList').innerHTML = sorted.length ? sorted.slice(0, 12).map((item) => {
    const category = categoryOf(item.category);
    const dateText = item.date === todayISO() ? '今天' : new Date(`${item.date}T12:00:00`).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
    return `<div class="bill-row">
      <span class="bill-icon" style="background:${category.bg};color:${category.color}">${category.icon}</span>
      <div class="bill-main"><strong>${escapeHTML(item.note || category.name)}</strong><small>${category.name} · ${dateText}</small></div>
      <div class="bill-amount"><strong>-¥${money(item.amount)}</strong><button class="delete-bill" type="button" data-id="${item.id}">删除</button></div>
    </div>`;
  }).join('') : emptyState('账单会安静地待在这里');
}

function emptyState(message) { return `<div class="empty"><span aria-hidden="true">○</span>${message}</div>`; }
function escapeHTML(text) { return String(text).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char])); }

function renderCategoryPicker() {
  $('categoryPicker').innerHTML = CATEGORIES.map((category) => `<button type="button" class="category-choice ${category.id === selectedCategory ? 'selected' : ''}" data-category="${category.id}" aria-pressed="${category.id === selectedCategory}"><b style="color:${category.color}">${category.icon}</b>${category.name}</button>`).join('');
}

function openSheet(id) { $(id).hidden = false; document.body.style.overflow = 'hidden'; }
function closeSheet(id) { $(id).hidden = true; if ($('entryBackdrop').hidden && $('budgetBackdrop').hidden) document.body.style.overflow = ''; }

let toastTimer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2000);
}

$('openEntry').addEventListener('click', () => {
  $('entryForm').reset();
  $('dateInput').value = todayISO();
  selectedCategory = 'food';
  renderCategoryPicker();
  openSheet('entryBackdrop');
  setTimeout(() => $('amountInput').focus(), 250);
});
$('closeEntry').addEventListener('click', () => closeSheet('entryBackdrop'));
$('entryBackdrop').addEventListener('click', (event) => { if (event.target === event.currentTarget) closeSheet('entryBackdrop'); });
$('categoryPicker').addEventListener('click', (event) => {
  const choice = event.target.closest('[data-category]');
  if (!choice) return;
  selectedCategory = choice.dataset.category;
  renderCategoryPicker();
});
document.querySelector('.quick-amounts').addEventListener('click', (event) => {
  const button = event.target.closest('[data-amount]');
  if (!button) return;
  $('amountInput').value = button.dataset.amount;
  $('amountInput').focus();
});
$('entryForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const amount = Number($('amountInput').value);
  if (!amount || amount <= 0) return;
  state.expenses.push({
    id: globalThis.crypto?.randomUUID?.() || String(Date.now()),
    amount,
    category: selectedCategory,
    note: $('noteInput').value.trim(),
    date: $('dateInput').value,
    createdAt: Date.now(),
  });
  saveState();
  render();
  closeSheet('entryBackdrop');
  toast(`已记下 ¥${money(amount)} · ${categoryOf(selectedCategory).name}`);
});

$('billList').addEventListener('click', (event) => {
  const button = event.target.closest('[data-id]');
  if (!button || !confirm('删除这笔记录？')) return;
  state.expenses = state.expenses.filter((item) => item.id !== button.dataset.id);
  saveState(); render(); toast('这笔记录已删除');
});
$('clearAll').addEventListener('click', () => {
  if (!confirm('确定清空全部账单吗？这个操作不能撤销。')) return;
  state.expenses = []; saveState(); render(); toast('账单已清空');
});

function showBudget() { $('budgetInput').value = state.budget; openSheet('budgetBackdrop'); setTimeout(() => $('budgetInput').select(), 180); }
$('budgetShortcut').addEventListener('click', showBudget);
$('settingsNav').addEventListener('click', showBudget);
$('closeBudget').addEventListener('click', () => closeSheet('budgetBackdrop'));
$('budgetBackdrop').addEventListener('click', (event) => { if (event.target === event.currentTarget) closeSheet('budgetBackdrop'); });
$('budgetForm').addEventListener('submit', (event) => {
  event.preventDefault();
  state.budget = Number($('budgetInput').value);
  saveState(); render(); closeSheet('budgetBackdrop'); toast('新预算已生效');
});

$('billNav').addEventListener('click', () => document.querySelector('.bills-panel').scrollIntoView({ behavior: 'smooth' }));
$('statsNav').addEventListener('click', () => document.querySelector('.trend-panel').scrollIntoView({ behavior: 'smooth' }));
$('monthSwitch').addEventListener('click', () => toast('当前展示本月数据'));
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') { closeSheet('entryBackdrop'); closeSheet('budgetBackdrop'); } });

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function showInstallCard() {
  if (!isStandalone() && localStorage.getItem('xiaozhangben-install-dismissed') !== '1') $('installCard').hidden = false;
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  showInstallCard();
});

$('installApp').addEventListener('click', async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    if (outcome === 'accepted') $('installCard').hidden = true;
    return;
  }
  const isiOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  toast(isiOS ? '点 Safari 底部「分享」，再选「添加到主屏幕」' : '打开浏览器菜单，选择「安装应用」或「添加到主屏幕」');
});

$('dismissInstall').addEventListener('click', () => {
  $('installCard').hidden = true;
  localStorage.setItem('xiaozhangben-install-dismissed', '1');
});

window.addEventListener('appinstalled', () => {
  $('installCard').hidden = true;
  toast('小账本已安装到手机');
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      registration.update().catch(() => {});
    } catch (_) { /* 离线缓存不可用时不影响正常记账 */ }
  });
}

setTimeout(showInstallCard, 1200);

render();
