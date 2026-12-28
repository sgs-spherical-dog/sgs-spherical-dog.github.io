// 每篇文章的两项评级独立设置。null 表示待评级，正整数 表示星数。
const ratings = {
  official:       { threshold: 2, priority: 2 },
  preface:        { threshold: 1, priority: 3 },
  derived:        { threshold: 1, priority: 3 },
  'losing-cards': { threshold: 2, priority: 2 },
};

function badge(label, score) {
  const item = document.createElement('span');
  item.className = 'rule-badge';
  const value = document.createElement('span');
  if (Number.isInteger(score) && score >= 1) {
    value.className = 'stars';
    value.textContent = '★'.repeat(score);
    value.setAttribute('role', 'img');
    value.setAttribute('aria-label', score + ' 星');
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
