# sgs-spherical-dog.github.io

[sgs 网站](https://sgs-spherical-dog.github.io/) 收录个人将池汇总、面杀工具与规则详解。

- `index.html` 是站点首页。
- `text/` 保存文字版页面和武将技能数据，来源为本地文字版工作簿。
- `cards/` 保存制图版页面、数据和 WebP 图集，来源为本地制图版工作簿。两版共用 `cards.js` 和 `cards.css`。
  `cards.json` 的 `images` 对应工作簿 D 列的卡图，`noteImages` 对应 E 列的备注图，`note` 保留备注文字。
  `noteImageLabels` 保存异画的替代文字，网页将异画和原卡放在同一行。
- `tools/bolan/` 是钟琰的「博览」抽取工具，可查看完整技能池。技能池从文字版的技能列实时生成，收录描述以「出牌阶段限一次」开头的技能，并排除「博览」和标记为「不在将池」的武将技能。
- `tools/yizhao/` 是神张角的「异兆」点数记录工具，可累加牌面点数、撤回最近一次加点和归零。
- `tools/dianmo/` 是陈寿的「点墨」工具。`skills.json` 以本地 `自印表.xlsx`「陈寿」工作表为底稿，按选定的技能调整。页面显示技能名称和描述。每次抽两个候选，选择一个放入空栏或替换已有技能。
- `tools/shefu/` 是程昱的「设伏」牌名记录工具。`card-names.json` 取自本地 `自印表.xlsx`「正面」工作表中各个「伏兵」下方的牌名。移去确认页只展示选中的记录。
- `assets/site.css` 保存共享样式。

GitHub Pages 从 `main` 的根目录发布。发布将池更新时，同步上传有变动的文字版数据，并核对博览的技能池列表和抽取结果。
