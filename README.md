# sgs-spherical-dog.github.io

[sgs 网站](https://sgs-spherical-dog.github.io/) 收录个人将池汇总，首页设有「规则详解」栏目。

- `index.html` 是站点首页。
- `text/` 保存文字版页面和武将技能数据，来源为本地文字版工作簿。
- `cards/` 保存制图版页面、数据和 WebP 图集，来源为本地制图版工作簿。两版共用 `cards.js` 和 `cards.css`。
  `cards.json` 的 `images` 对应工作簿 D 列的卡图，`noteImages` 对应 E 列的备注图，`note` 保留备注文字。
  `noteImageLabels` 保存异画的替代文字，网页将异画和原卡放在同一行。
- `assets/site.css` 保存共享样式。

GitHub Pages 从 `main` 的根目录发布。
