// 每篇文章的两项评级独立设置。null 表示待评级，整数 1–3 表示星数。
const ratings = {
  official:       { threshold: null, priority: null },
  preface:        { threshold: null, priority: null },
  derived:        { threshold: null, priority: null },
  'losing-cards': { threshold: null, priority: null },
};

function badge(label, score) {
  const item = document.createElement('span');
  item.className = 'rule-badge';
  const value = document.createElement('span');
  if (Number.isInteger(score) && score >= 1 && score <= 3) {
    value.className = 'stars';
    value.textContent = '★'.repeat(score) + '☆'.repeat(3 - score);
    value.setAttribute('role', 'img');
    value.setAttribute('aria-label', score + ' 星，满星 3 星');
  } else {
    value.textContent = '待评级';
  }
  item.append(label, value);
  return item;
}

for (const target of document.querySelectorAll('#rules a.section-link, article h1')) {
  const path = new URL(target.href || location.href).pathname;
  const slug = path.split('/rules/')[1]?.split('/')[0];
  const rating = ratings[slug] || {};
  const row = document.createElement('span');
  row.className = 'rule-ratings';
  row.setAttribute('data-glossary-ignore', '');
  row.append(badge('阅读门槛', rating.threshold), badge('推荐阅读优先级', rating.priority));
  if (target.matches('h1')) target.after(row);
  else target.append(row);
}
