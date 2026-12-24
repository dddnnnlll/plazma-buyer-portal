import { projectItems, rubles, stages, summarize } from './model.mjs';

const byId = id => document.getElementById(id);
const scenario = byId('scenario');
const filter = byId('position-filter');
const table = byId('product-table');
const money = kopecks => rubles.format(kopecks / 100);
let order;

function create(tag, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function setText(id, text) {
  byId(id).textContent = text;
}

function cell(label, text, { className = '', detail = '' } = {}) {
  const td = create('td', '', className);
  td.setAttribute('role', 'cell');
  const caption = create('span', label, 'cell-label');
  caption.setAttribute('aria-hidden', 'true');
  td.append(caption, create('span', text, 'cell-value'));
  if (detail) td.append(create('small', detail, 'cell-detail'));
  return td;
}

function renderRow(item) {
  const pending = item.status === 'pending';
  const tr = create('tr', '', pending ? 'pending' : '');
  tr.setAttribute('role', 'row');
  tr.append(
    cell('В заявке', item.clientName, { className: 'client', detail: 'Поз. ' + item.id }),
    cell('Предложение поставщика', item.supplierName ?? 'Ожидает подбора',
      { className: pending ? 'waiting supplier' : 'supplier', detail: item.supplierSku ?? '' }),
    cell('Кол-во', item.quantity + ' ' + item.unit, { className: 'numeric' }),
    cell('Цена за ед.', pending ? 'Не определена' : money(item.unitPriceKopecks), { className: 'numeric' }),
    cell('Сумма', pending ? 'Не включена' : money(item.lineTotalKopecks), { className: 'numeric line-total' }),
    cell('Отгрузка', item.shippingEta ?? 'Уточняется', { className: 'eta' }),
  );
  return tr;
}

function renderTimeline(active) {
  const timeline = byId('timeline');
  timeline.replaceChildren(...stages.map((stage, index) => {
    const state = index < active ? 'done' : index === active ? 'current' : 'future';
    const li = create('li', '', state);
    if (state === 'current') li.setAttribute('aria-current', 'step');
    const marker = create('span', state === 'done' ? '✓' : String(index + 1), 'marker');
    marker.setAttribute('aria-hidden', 'true');
    const text = create('span', stage.label, 'step-name');
    const status = create('span', { done: 'Пройдено', current: 'Сейчас', future: 'Дальше' }[state], 'step-status');
    li.append(marker, text, status);
    return li;
  }));
}

function render() {
  const active = Number(scenario.value);
  const stage = stages[active];
  const items = projectItems(order.items, stage);
  const summary = summarize(items);
  const visible = filter.value === 'pending' ? items.filter(item => item.status === 'pending') : items;
  setText('process-title', stage.label);
  setText('stage-counter', 'Этап ' + (active + 1) + ' из ' + stages.length);
  setText('stage-description', stage.description);
  setText('next-step', stage.next);
  renderTimeline(active);
  const paid = stage.invoice && (active === 3 || order.paymentStatus === 'paid');
  setText('payment-status', active === 2 && paid ? 'Оплачен' : stage.payment);
  byId('payment-status').dataset.state = paid ? 'paid' : stage.invoice ? 'unpaid' : 'waiting';
  setText('amount-label', stage.invoice ? 'Сумма по счёту' : 'Сумма по подбору');
  setText('amount', summary.matched ? money(summary.totalKopecks) : 'Уточняется');
  setText('invoice-note', stage.invoice
    ? '№ ' + order.invoice.number + ' · ' + summary.matched + ' из ' + summary.count + ' позиций'
    : 'PDF появится после выставления счёта.');
  byId('invoice-download').hidden = !stage.invoice;
  setText('position-summary', 'Подобрано ' + summary.matched + ' из ' + summary.count + ' · ожидают подбора ' + summary.pending);
  byId('positions-body').replaceChildren(...visible.map(renderRow));
  table.hidden = visible.length === 0;
  byId('table-empty').hidden = visible.length !== 0;
  setText('total-label', 'Итого по оценённым позициям');
  setText('total-note', summary.matched
    ? 'Включены только оценённые товары. Общая сумма заявки может измениться после подбора.'
    : 'Цены появятся, когда будут подобраны товары.');
  setText('total-amount', summary.matched ? money(summary.totalKopecks) : 'Уточняется');
}

function renderPayer(payer) {
  const fields = [['Организация', payer.name], ['ИНН', payer.inn], ['КПП', payer.kpp],
    ['Адрес', payer.address], ['Электронная почта', payer.email]];
  byId('payer-data').replaceChildren(...fields.map(([name, value]) => {
    const pair = create('div');
    pair.append(create('dt', name), create('dd', value));
    return pair;
  }));
}

async function initialize() {
  try {
    const response = await fetch(new URL('./materials/order.json', import.meta.url));
    if (!response.ok) throw new Error('HTTP ' + response.status);
    order = await response.json();
    const number = 'Заявка № ' + order.number;
    document.title = number + ' · Кабинет покупателя';
    setText('order-title', number);
    setText('payer-name', order.payer.name);
    renderPayer(order.payer);
    const download = byId('invoice-download');
    download.href = new URL('./materials/' + order.invoice.filename, import.meta.url).href;
    download.download = order.invoice.filename;
    scenario.replaceChildren(...stages.map((stage, index) => new Option(stage.label, String(index))));
    scenario.value = '2';
    scenario.disabled = false;
    scenario.addEventListener('change', render);
    filter.addEventListener('change', render);
    render();
    byId('order-content').hidden = false;
    byId('load-status').hidden = true;
  } catch {
    setText('load-status', 'Не удалось загрузить заявку. Обновите страницу. При локальном запуске откройте приложение через HTTP-сервер.');
  }
}

initialize();
