export const stages = [
  {
    label: 'Заявка принята',
    description: 'Мы получили список товаров и передали его в обработку.',
    next: 'Начнём подбор у поставщиков. От вас пока ничего не требуется.',
    quotes: false, invoice: false, payment: 'Счёт ещё не выставлен',
  },
  {
    label: 'Подбираем товары',
    description: 'Сверяем характеристики, цены и сроки отгрузки. Уже подобранные товары видны в списке.',
    next: 'Проверим оставшиеся позиции. Счёт появится здесь, когда подготовим предложение.',
    quotes: true, invoice: false, payment: 'Счёт ещё не выставлен',
  },
  {
    label: 'Счёт готов',
    description: 'Подготовили счёт на 9 позиций. Для одной позиции продолжаем поиск.',
    next: 'Проверьте товары и реквизиты. Счёт на подобранные позиции можно скачать в блоке оплаты.',
    quotes: true, invoice: true, payment: 'Не оплачен',
  },
  {
    label: 'Готовим отгрузку',
    description: 'Оплата по счёту за 9 позиций получена. Начали готовить эти товары к отгрузке.',
    next: 'Ждите подтверждения отгрузки. По оставшейся позиции подготовим отдельное предложение.',
    quotes: true, invoice: true, payment: 'Оплачен (демо)',
  },
];

export function projectItems(items, stage) {
  if (stage.quotes) return items;
  return items.map(item => ({
    ...item, supplierName: null, supplierSku: null, unitPriceKopecks: null,
    lineTotalKopecks: null, shippingEta: null, status: 'pending',
  }));
}

export function summarize(items) {
  const quoted = items.filter(item => item.status === 'matched');
  return {
    count: items.length,
    matched: quoted.length,
    pending: items.length - quoted.length,
    totalKopecks: quoted.reduce((total, item) => total + item.lineTotalKopecks, 0),
  };
}

export const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2,
});
