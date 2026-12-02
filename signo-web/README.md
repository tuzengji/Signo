# 手诺 · Signo

> 一个温柔安静的手语练习场——森林里的小动物用动作与姿态彼此说话。

手语学习 Web 应用的 MVP 实现，结合 Duolingo 式答题闭环 + 森林段位/徽章游戏化 + 林友异步 PK。

底部三 Tab 切换：**主线**（学习闭环）· **知识竞赛**（PK + 排行）· **个人**（段位 / 徽章 / 林友 / 退出）。

---

## 当前状态（2026-12-02）

线上地址：<https://shouyulove.cn/signo/>。这一节是最新情况，后面各节写于 2026 年 5 月，其中界面、登录和目录结构的描述已经过时，以这一节和代码为准。

**界面**：全部页面换成以手予爱的二维套印风格（暖白底、墨绿线条、错版色块，思源宋体标题）。

- 设计系统在 `src/app/globals.css`，图标和手画线在 `src/components/ui/Riso.tsx`，页面通用块在 `src/components/ui/blocks.tsx`。
- 标题字体是自托管的子集（`src/app/fonts/`），由 `scripts/build-fonts.py` 生成。改了界面文字或课程内容之后要重新生成，否则新出现的字会退回系统字体。
- 旧的森林装饰组件、`Card` 组件和从 jsDelivr 加载的字体已经去掉；七只段位小动物保留（`public/art/mascots/`）。
- 电脑端是顶部导航加宽栏，手机端是底部导航。所有 `data-testid` 保留。

**登录**：改用手语分社统一通行证（<https://shouyulove.cn/auth/>），原来的用户名密码注册和登录已经去掉。

- 登录页 `src/app/(auth)/login/page.tsx` 加载同域的 `/auth/sdk.js`，在当前页弹出通行证登录框；`/register` 跳到 `/login`。
- 后端在 `src/lib/auth/passport.ts`：把浏览器带来的通行证 Cookie 转给本机的通行证服务核验，拿回用户 UUID 和打了码的手机号，手诺不保存手机号。
- 用户表多了一列 `User.passportId`（迁移 `20261202010000_passport_login`）。接口是 `POST /api/auth/passport`（登录，第一次来时带 `nickname` 建档）和 `POST /api/auth/passport/claim`（把接入前的旧账号接到当前通行证上）。
- 通行证退出或换了账号，手诺的登录态跟着失效；手诺的「退出登录」会同时退出通行证。
- 这套登录依赖和通行证部署在同一个域名下。在自己的电脑上开发时，需要在本机起一份通行证服务，并在前面放一个同域代理，把 `/auth/` 转给它、其余转给手诺。

**环境变量**

| 变量 | 说明 |
| --- | --- |
| `DATABASE_URL` | SQLite 路径，例如 `file:./dev.db` |
| `JWT_SECRET` | 手诺登录态的签名密钥，至少 32 个字符 |
| `NEXT_PUBLIC_BASE_PATH` | 部署在子路径时填，例如 `/signo`；构建和运行时都要有 |
| `PASSPORT_URL` | 通行证服务的内部地址，默认 `http://127.0.0.1:8767` |
| `PASSPORT_PROJECT` | 在通行证里登记的项目标识，默认 `signo` |
| `SIGNO_LIBRARY_HOST`、`SIGNO_LIBRARY_AUTH` | 原始视频库的地址和口令，两个都配了才提供词条的原始视频 |

**仓库里没有的数据**：主题章节用到的句子视频（`public/sentence-clips/`）、扩充后的词典库和新增图片（`data/sign-database/`）没有放进这个公开仓库。仓库里的 `data/sign-database/` 仍是 5 月的版本，和现在的代码不完全匹配，主题章节、对话学习和部分词条会缺内容。

**测试**：`pnpm test` 的单元测试已随登录改动更新。`tests/e2e/` 的两个 Playwright 用例还是走旧的注册表单，接入通行证之后需要改写才能运行。

---

## 快速开始

环境要求：Node ≥ 20.19（已在 Node 25 验证），pnpm 10+。

```bash
cd signo-web
pnpm install

# 本地环境变量（Prisma CLI 只读 .env，Next.js 同时读 .env.local）
printf 'DATABASE_URL="file:./dev.db"\n' > .env
printf 'JWT_SECRET="dev-only-secret-change-in-prod-must-be-32-chars-long-x"\n' > .env.local

# 数据库：建表 → 灌入课程 + 徽章
pnpm prisma migrate dev
pnpm prisma db seed

pnpm dev
# 打开 http://localhost:3000。登录需要同域的统一通行证，见上面「当前状态」一节。
```

## 测试

```bash
pnpm test                           # Vitest 23 个单测（auth / scoring / streak / badges）
pnpm playwright install chromium    # 首次
pnpm e2e                            # Playwright happy-path 烟测
```

## 已实现功能

底部 3 Tab 导航（`/login` `/register` 之外的所有页面）：

### Tab 1 · 主线
- 🌱 **/** 首页：每日任务进度条 + 错题本/复习快捷入口 + 森林闯关流程图（蜿蜒路径 + 小动物 / 蘑菇 / 蕨叶 / 浆果装饰）
- 📚 **/learn/[lessonId]** 答题：拍立得风格卡片 + 4 选 1，支持 **sign2word**（看手语选词）和 **word2sign**（看词选手语）两种题型
- ✨ 完成页：3 星绽放 + 飘落叶子 + 萤火虫 + 连胜反馈 + 每日任务奖励 + 团队加成横幅
- 📓 **/mistakes** 错题本：按最近错误时间排序，展示所在关卡与错误次数
- 🧺 **/review** 今日复习：抽你最近 6 道错题组复习关，XP 略低于正课

### Tab 2 · 知识竞赛
- ⚔️ **/pk** Hub：林友列表 + 4 关卡 chips 一键发起挑战 + 周排行前 5 + PK 玩法说明
- 🏆 **/leaderboard** 完整排行：按 weeklyXp 排序，前三名金银铜，本人高亮
- 🎯 **/pk/[lessonId]/[friendCode]** 异步 PK：基于双方最近通关星级判定胜负

### Tab 3 · 个人
- 👤 **/me** 个人中心：段位小动物 + 好友码 + 落叶余额 chip + 6 格统计（今日/累计/本周/连胜/最长/通关）+ 团队协作 Section + 林友前 3 + 退出登录
- 🧑‍🤝‍🧑 **/friends** 林友：好友码 + 加好友表单 + 林友列表
- 🤝 **/teams** 团队协作：2-4 人组队，全员当日完成每日任务触发 XP 加成
- 🪪 **/profile/[code]** 公开主页：对 self/friend/stranger/guest 四态按钮

### 进度 / 游戏化（系统层）
- 🔥 **连胜**：同日不累加、连续天 +1、断掉重置；最长连胜独立记录
- 📊 **XP 三种统计**：今日（DailyStat）/ 累计（User.totalXp）/ 本周（User.weeklyXp）
- 🍂 **落叶货币**：通关 5 落叶 + 全对 +5；复习每对 +1 + 全对 +2；暂只显示不消费，配 LeafCoin SVG
- ✅ **每日任务**：当日 XP ≥ 100 自动领 +20 XP + 50 落叶，DailyStat 级幂等
- 🤝 **团队加成**：2 人 +19% / 3 人 +20% / 4 人 +21%，全员当日都完成每日任务时触发，
  TeamBonusEvent @@unique([teamId, date]) 保证同队伍同日只结算一次，每位成员按各自当日 XP × 基点获得 bonus

### 森林视觉系统
- 🎨 **设计令牌**：Tailwind 4 CSS-first `@theme` 定义 oat / cream / moss / sage / hazel(leaf-green) / mist / ochre / bark / ink / firefly
- ✍️ **字体**：HarmonyOS Sans SC（Regular / Medium / Bold，通过 jsDelivr webfont splitted 载入，清晰易读）
- 🌿 **7 只手绘小动物**：L1 小蚂蚁 / L2 萤火虫 / L3 小松鼠 / L4 狐狸 / L5 考拉 / L6 大野猪 / L7 麋鹿神（纯 SVG，可通过 `<Mascot name="fox" />` 复用）
- 🔮 **林间光斑**：左右两道暖光柱 + 5 只脉动萤火虫 + 底栏前森林地面（苔藓 + 鹅卵石 + 蕨叶 + 蘑菇丛）
- 📄 **纸张质感**：`.paper` 类提供内阴影 + 纤维噪点的纸张卡片，`<Card tape tilt="left">` 可加胶带与倾斜
- 🌸 **森林元素**：蘑菇（红/金/丛）、蕨叶、藤蔓、浆果、落叶币分布在页面角落与路径两侧

---

## 目录结构

```
signo-web/
├─ prisma/
│  ├─ schema.prisma          # 模型定义（11 个表）
│  ├─ migrations/            # 自动迁移（init → streak-totalxp → badges → friendships）
│  └─ seed.ts                # 课程 + 徽章 seed
├─ prisma.config.ts
├─ public/signs/             # 12 张临时手语图占位
├─ src/
│  ├─ app/                   # App Router 页面与 API（不直接访问 prisma）
│  │  ├─ (auth)/             # 注册 / 登录
│  │  ├─ api/
│  │  │  ├─ auth/            # register / login / logout
│  │  │  ├─ learn/           # lesson/[id] / clear-lesson / review / clear-review
│  │  │  └─ friends/add      # 加好友
│  │  ├─ badges/             # 徽章馆
│  │  ├─ friends/            # 林友列表 + 加好友
│  │  ├─ leaderboard/        # 周排行榜
│  │  ├─ learn/[lessonId]/   # 答题闭环
│  │  ├─ mistakes/           # 错题本
│  │  ├─ pk/[lessonId]/[code]/  # 异步 PK
│  │  ├─ profile/[code]/     # 公开个人主页
│  │  ├─ review/             # 今日复习
│  │  ├─ layout.tsx          # 顶栏 + 氛围层
│  │  └─ page.tsx            # 首页（仪表盘 + 快捷入口 + 课程树）
│  ├─ components/
│  │  ├─ ui/                 # Button / Card 原子（业务无关）
│  │  ├─ forest/             # Mascot / Firefly / Leaf / StreakFlame / TierBadge / AntTrail / SketchDivider
│  │  ├─ home/               # UnitClearing
│  │  ├─ learn/              # QuestionCard / CompletionScreen
│  │  └─ social/             # AddFriendForm / AddProfileButton
│  ├─ config/scoring.ts      # XP / 星级参数集中处
│  ├─ lib/
│  │  ├─ auth/               # password / jwt / session / service / auth.schema
│  │  ├─ badges/             # defs / rules / service
│  │  ├─ curriculum/         # getLessonTree / getQuestionsForLesson / getRecentMistakes / getReviewSet / scoring
│  │  ├─ progress/           # onLessonClear / onReviewClear / streak / getUserProgress / getWeeklyLeaders
│  │  ├─ social/             # friends / challenge / friends.schema
│  │  ├─ db.ts               # Prisma 单例（better-sqlite3 driver adapter）
│  │  ├─ env.ts              # zod 校验的环境变量
│  │  └─ logger.ts           # pino
│  └─ generated/prisma/      # Prisma Client 生成物（gitignore）
└─ tests/
   ├─ unit/                  # auth.password / auth.jwt / scoring / streak / badges
   └─ e2e/happy-path.spec.ts
```

---

## 架构原则（贯穿实现）

严格按 W1 plan §"模块化与可扩展性原则" 实施：

1. **三层切分**：`app/`（路由/展示）→ `lib/<domain>/`（service）→ `db.ts`（Prisma 单例）。**API route 不直接 import prisma**，全部通过 service。
2. **共享契约**：`*.schema.ts` 导出 zod + 类型，前后端 import 同一份（auth / learn / friends）。
3. **Domain 隔离**：curriculum / progress / badges / social / auth 各自独立；跨域协作在 route/orchestration 层组合。
4. **配置集中**：XP 系数、星级阈值、徽章定义分别在 `config/scoring.ts` 和 `lib/badges/defs.ts`，调参不改函数签名。
5. **扩展锚点**：
   - `Question.type` 分支（已用 sign2word / word2sign，可继续扩展）
   - `progress.onLessonClear` hook（W2 追加了 streak / XP / 徽章评估；W3 可继续追加段位结算）
   - `evaluateBadgeRules` 纯函数（新徽章 = defs + 一条 if）
   - `curriculum.getQuestionsForLesson` 隐藏 answerIndex（W3 PK 实时模式同源复用）

---

## 数据模型

11 个表，覆盖：
- 身份：`User` + 身份字段（含 `tier / totalXp / weeklyXp / currentStreak / bestStreak / lastClearDate / friendCode`）
- 课程：`Unit / Lesson / Question / Media`
- 进度：`Attempt / LessonClear / DailyStat`
- 游戏化：`Badge / UserBadge`
- 社交：`Friendship`（canonical ordered pair）

---

## 未实现 / 延后事项

以下功能需要额外素材或超出 MVP 范围，已在代码里留好接入锚点：

| 功能 | 延后原因 | 锚点 |
|---|---|---|
| 实时 WebSocket PK（标准 + 闪电） | 基础设施（WS 网关 / 会话管理） | 当前异步 PK 已实现，可演进为实时 |
| 段位周日结算 cron | 运维（cron / 调度器） | `User.weeklyXp` 已累计，`getWeeklyLeaders` 现成 |
| Lottie 段位升级动画 | 需美术资源 | 升段事件可在 `onLessonClear` 触发 |
| 正式拍摄手语素材 | 需拍摄 + 授权 | `Media.path` + `Media.license` 字段已就位 |
| Admin 后台 | 角色已入库（`User.role = admin`），页面未建 | route guard 可加中间件 |
| 昵称搜索加好友 | 现以好友码为主 | `prisma.user` 索引可扩展 |
| 生产部署 | 需域名 + 证书 + 托管方案 | Next.js 标准部署，SQLite 需改 Postgres |

其他占位说明：
- `public/signs/*` 是 12 张临时自用占位图，**正式上线前必须替换为有拍摄授权的正式素材**
- 题目正确选项位置 = 题号（Q1=0 / Q2=1 / …），E2E 可确定性断言；W3 随机化后需改 E2E 策略

---

## 版本

Next.js 16.2.4 · React 19 · Tailwind 4 · Prisma 7（better-sqlite3 driver adapter）· Vitest 4 · Playwright 1.59 · HarmonyOS Sans SC webfont · Node 25 验证。

标签：`w1-mvp-foundation`（W1 脚手架）· main 分支最新为 W2/W3 完整实现。
