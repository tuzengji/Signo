# 手语多邻国 · Handingo

> 一个温柔安静的手语练习场，森林里的小动物用动作与姿态彼此说话。

手语学习 Web 应用：一关一关闯的答题闭环，加上连对、连胜、等级、落叶、每日宝箱、组队和知识竞赛。线上地址 <https://shouyulove.cn/Handingo/>。

## 功能

导航有四个入口，手机在底部，电脑在顶部。

**主线**

- `/` 首页是一条学习路线（四十多个单元里只画出展开的那一个，其余点开时才画）。每个单元是一条彩色横幅，点开是一段小路；关卡是圆按键，没开的灰色，正在学的是单元的颜色并标着「开始」，学完的变成金色。顶栏常驻连胜天数和落叶数；页面上还有今日宝箱、这一周的连胜格子和等级进度。
- 学习路线一开始开着前 5 个单元，其余锁着。每通关一个单元（学完所有关卡，或者通过综合复习考验）得一个「开放名额」，可以自己挑一个锁着的单元打开：点锁着的单元会弹出一张小卡片。综合复习考验不上锁，锁着的单元也可以直接去考，通过就算通关。开着的单元互不牵连，单元里面的关卡一关一关往下开。主题单元和专项词汇各算各的。
- `/learn/[lessonId]` 答题。三种题型：看手语选词（`sign2word`）、看词选手语（`word2sign`）、看短句视频选句意（`sentence-meaning`）。每题当场判分并给出打法说明，答错的题会排到队尾，全部答对才算通关。键盘 1 到 4 或 A 到 D 选择，回车进下一题。
- `/exam/[unitId]` 综合考验：从本单元抽 20 题，全部答对才算通过。
- `/learn/dialogues/[chapterId]`、`/sentences/...` 主题章节的短句练习和对话学习：先看完整对话，再逐句学。

**知识竞赛**

- `/pk` 上半部分是联机对战：一个人开房间拿到 4 位房间号，另一个人登录后输入房间号进来（不用先加好友，也可以从好友聊天里发邀请）。房主选难度，点开始后两边同时倒计时、同时开局，各做各的同一组 15 题，每题只答一次。答对 +10 分，答错 −5 分，答对得越快还有速度加分（题目出现 1 秒内 +5，之后每过 1 秒少 1 分）；配了演示视频的题不随时间减分，答对固定 +15。两人都答完后比总分；一方先答完时另一方最多还有 60 秒。打完可以回房间再来一局。
- `/pk` 下半部分是现场竞赛：一台设备，不登录也能玩，一轮最多 50 题。
- 题库不分主题，整本词典就是题库，只按难度分成四个大池子（小树苗、小树叶、小树枝、小小树，分别是入门和初级的日常词、再往上的日常词、词典里其余的通用词、各学科的常用词）。线上完整词典下四个池子约 380、750、5200、9800 个词。出题时避开两位选手最近见过的词（现场竞赛按设备记）；涉及性、暴力、毒品的少量词不出题。
- `/leaderboard` 本周排行。

**词典**（导航第三栏，里面两页用顶上的开关切换）

- `/dictionary` 词典：按词语或同义词查，可以按来源和课程主题筛选（选完就生效）；`/dictionary/[signId]` 是一个词的图示、动作说明和视频。
- `/mistakes` 错题本：答题时点「加入错题本」把这道题收下来（答题前在选项下面，出结果后在「继续」旁边；再点一下移出）。系统不会把答错的题自动放进来。这里列出收下的题，可以逐题再练、移出，或者「练一组」（随机 8 题）。旧地址 `/wordbook` 会跳到这里。
- `/review` 不带参数是「今日复习」：把答错过、到了该再看的词练一组。

**好友**（不在导航里：点右上角头像进个人页，第一行就是「好友」；有新消息时头像上有个小红点）

- `/friends` 本周排行：自己和好友按这一周的经验排在一起，每行有头像（今天学过的带一个绿点）、等级、连胜、一条经验条和最近一条消息；好友那一行点进去就是聊天，有未读数。下面是自己的好友码和加好友的输入框（输入对方的好友码，两边立刻互为好友）。
- `/friends/[code]` 聊天：整屏，顶上是这一周两个人的经验对比。可以发一句话（最多 200 字）、点「加油」、点「邀请对战」（开一个房间，把房间号发过去，对方点「加入」就进来）。每 3 秒问一次有没有新消息。只有互为好友才能发，一分钟最多 20 条。
- `/profile/[code]` 公开主页：对好友多一块「和你比一比」（本周经验、累计经验、连胜、这一周哪天学了），可以发消息、删除好友。
- `/leaderboard` 本周排行可以切到只看好友。

**个人**（导航里没有这一项：点右上角自己的头像进去）

- `/me` 头像、昵称、个人签名、等级进度、好友码、各项统计、音效开关、退出登录。`/me/edit` 改头像、昵称（最多 20 字）和个人签名（最多 40 字，可以留空）。头像是像素小动物，先选动物再选品种：猫 11 种、狗 12 种、兔子 6 种、熊 4 种、狐狸 4 种、仓鼠 5 种、小鸟 9 种，另有小熊猫、考拉、小猪、青蛙、水豚，一共 56 个。没选过的人是橘猫。
- `/badges` 徽章馆，`/friends` 林友，`/teams` 2 到 4 人的小队，`/profile/[code]` 公开主页。

**进度与奖励**

- 连续天数：同一天不重复累加，断了重置，最长连续单独记录。
- XP 有今日、本周、累计三种统计。
- 落叶：通关 5 片，全对再加 5 片；复习每答对一题 1 片，全对再加 2 片。目前只累计，没有消费的地方。
- 每日任务：当天 XP 满 100，自动领 20 XP 和 50 片落叶。
- 小队加成：全队当天都完成每日任务时结算，2 人加 19%，3 人加 20%，4 人加 21%，同一支队伍每天只结算一次。
- 联机对战：胜 20 XP，负 15 XP，平 10 XP，每天前 3 场计入。
- 徽章 5 枚。等级 7 级，各对应一只小动物，按累计 XP 升级（0、50、150、400、900、1800、3500，见 `src/lib/progress/level.ts`）。
- 答题时连着答对会累计「连对」，进度条旁边亮一团火，答错清零；结算页显示这一关的最高连对。

## 登录

登录用手语分社统一通行证（<https://shouyulove.cn/auth/>，手机号加短信验证码，没注册的自动注册）。手语多邻国自己不再有用户名和密码。

- 登录页 `src/app/(auth)/login/page.tsx` 加载同域的 `/auth/sdk.js`，在当前页弹出通行证登录框。`/register` 会跳到 `/login`。
- 后端在 `src/lib/auth/passport.ts`：把浏览器带来的通行证 Cookie 转给通行证服务核验，拿回用户 UUID 和打了码的手机号。手语多邻国不保存手机号。
- 一个通行证用户对应一个手语多邻国用户（`User.passportId`）。第一次来的用户起一个昵称就建档。
- 接口：`POST /api/auth/passport`（登录；第一次来时带上 `nickname` 建档）、`POST /api/auth/passport/claim`（把接入通行证之前的旧账号接到当前通行证上）、`POST /api/auth/logout`。
- 手语多邻国的登录态（`handingo_session` Cookie）和当时那次通行证会话绑在一起。通行证退出或换了账号，手语多邻国的登录态跟着失效。手语多邻国的「退出登录」会同时退出通行证。

这套登录要求手语多邻国和通行证在同一个域名下。本机开发时用下面「本机运行」里的通行证替身。

## 本机运行

环境要求：Node 20.19 以上，pnpm 10 以上。

```bash
cd handingo-web
pnpm install

# Prisma 命令行只读 .env，Next.js 两个文件都读
printf 'DATABASE_URL="file:./dev.db"\n' > .env
printf 'JWT_SECRET="dev-only-secret-change-in-prod-must-be-32-chars-long-x"\n' > .env.local

pnpm prisma migrate dev      # 建表并生成 Prisma Client
pnpm prisma db seed          # 导入课程和徽章

# 两个终端。3000 端口是通行证替身兼同域入口，3001 端口是手语多邻国
node tests/e2e/support/passport-stub.mjs
PASSPORT_URL=http://127.0.0.1:3000/auth pnpm exec next dev --webpack --port 3001
```

打开 <http://localhost:3000>。通行证替身不发短信，点「用统一通行证登录」会直接以一个测试手机号登录。它只用于开发和测试。

**数据**：仓库里的 `data/sign-database/` 是 2026 年 5 月的词典库和 6699 张图。线上用的是扩充后的数据，其中下面这些没有放进这个公开仓库：

- 扩充后的 `sign_themed.db` 和新增图片
- 词条视频 `data/sign-database/videos/`
- 主题章节的句子视频 `public/sentence-clips/`

缺了这些，主题章节、对话学习和一部分词条会没有内容，`pnpm prisma db seed` 在 5 月的数据上能否跑完也没有验证过。目录结构见 `data/sign-database/README.md`。

## 环境变量

| 变量 | 说明 |
| --- | --- |
| `DATABASE_URL` | SQLite 路径，例如 `file:./dev.db` |
| `JWT_SECRET` | 手语多邻国登录态的签名密钥，至少 32 个字符 |
| `NEXT_PUBLIC_BASE_PATH` | 部署在子路径时填，例如 `/Handingo`。构建和运行时都要有 |
| `PASSPORT_URL` | 通行证服务的内部地址，默认 `http://127.0.0.1:8767` |
| `PASSPORT_PROJECT` | 在通行证里登记的项目标识，默认 `handingo` |
| `HANDINGO_LIBRARY_HOST`、`HANDINGO_LIBRARY_AUTH` | 原始视频库的地址和口令。两个都配了才提供词条的原始视频。旧名字 `SIGNO_LIBRARY_HOST`、`SIGNO_LIBRARY_AUTH` 仍然有效 |
| `SEED_SEED` | 导入课程时打乱选项用的随机种子，默认 42 |

## 测试

```bash
pnpm test                           # Vitest 单元测试，17 个文件 117 个用例
pnpm playwright install chromium    # 第一次运行端到端测试前
pnpm e2e                            # Playwright 端到端测试，5 个用例
```

- 单元测试里 `signDb.service` 和 `pk.questionBank` 两个文件要读 `data/sign-database/` 里的词典库和图片。
- 端到端测试会自己启动通行证替身和开发服务，要求 `.env` 里没有设置 `NEXT_PUBLIC_BASE_PATH`。七个文件：
  - `login.spec.ts`：通行证登录、起昵称、退出、再次登录，以及通行证退出后手语多邻国登录态失效。
  - `happy-path.spec.ts`：新用户打通第一关，一路检查连对数；结算页有 XP、最高连对和等级条；回到首页后连胜变成 1 天、今天那一格亮了、第一关变成已通过。
  - `profile.spec.ts`：默认头像是橘猫；换一种动物、选一个品种，改昵称和个人签名后，个人页、页眉和公开主页都跟着变。
  - `mistake-book.spec.ts`：答题时把题目加入错题本，在错题本里查看、再练、移出；「词典」一栏里词典和错题本两页来回切换；词典的下拉菜单是页面自己画的，没有系统原生的 `select`。
  - `unlock.spec.ts`：新用户开着前 5 个单元；锁着的单元没有名额时不能开放，但可以直接去考综合复习；把第一个单元学完得到一个名额，挑最后一个锁着的单元打开，它随即展开，名额用掉。
  - `friends.spec.ts`：两个人互加好友，本周排行里有对方；发消息后对方有未读数；回复和「加油」对方不刷新就收到；邀请对战进同一个房间；公开主页有「和你比一比」；删除好友后发不了消息。
  - `pk-duel.spec.ts`：甲开房间，乙凭房间号进入，两边同时开始；乙答错扣分，甲先答完后等乙，两人都答完比总分；回房间再来一局，房主离开后房间关闭。
- 后两个用例靠只在非生产环境开放的接口拿到正确答案（`/api/test/lesson-answers`、`/api/pk/match/[matchId]/answer-key`），生产环境返回 404。它们用的是第一关的题，需要完整的课程数据。

## 目录结构

```
handingo-web/
├─ prisma/
│  ├─ schema.prisma            # 20 个表
│  ├─ migrations/
│  ├─ seed.ts                  # 导入基础章节、主题章节和徽章
│  └─ seed-data/               # 各章节的选词；authorized-expansion.json 是扩充章节的目录
├─ public/art/                 # 像素画：avatars 头像，mascots 七只段位小动物，badges 徽章，scenery 路边的花草树木
│                              # （都由 scripts/build-avatars.py 和 scripts/build-mascots.py 画出来，不要手改）
├─ scripts/
│  ├─ build-fonts.py           # 生成标题和数字的字体子集
│  ├─ install-themed-chapters.ts
│  └─ bootstrap-sign-db.ts
├─ src/
│  ├─ app/                     # 页面和接口
│  │  ├─ (auth)/               # 登录
│  │  ├─ (home)/               # 首页
│  │  ├─ api/                  # auth、learn、exam、pk、signs、teams、friends、test
│  │  ├─ fonts/                # 自托管的字体子集
│  │  └─ globals.css           # 设计系统
│  ├─ components/
│  │  ├─ ui/                   # Riso（图标）、button、blocks、Avatar、CountUp、SoundSwitch、AppImage
│  │  ├─ nav/                  # 顶栏、底部导航
│  │  ├─ forest/               # 森林之路、小动物、段位徽记
│  │  └─ auth、learn、exam、review、sentences、pk、social、teams、home
│  ├─ config/                  # scoring、economy、exam
│  └─ lib/                     # 领域服务，所有数据库访问都在这里
│     ├─ auth/                 # 通行证核验、登录态、建档
│     ├─ curriculum/           # 课程树、取题、判分、答错重排
│     ├─ progress/             # 通关结算、连续天数、每日任务、综合考验
│     ├─ mistakeBook/          # 错题本
│     ├─ vocabulary/           # 今日复习
│     ├─ sentences/            # 主题章节、短句、对话
│     ├─ signDb/               # 只读的词典库、词库、视频
│     ├─ pk/                   # 联机对战和现场竞赛
│     ├─ badges、social、teams
│     └─ db.ts、env.ts、basePath.ts、errorText.ts、logger.ts
├─ tests/
│  ├─ unit/
│  └─ e2e/                     # support/ 里是通行证替身和登录辅助函数
└─ gateway.cjs                 # 子路径部署时用的小转发器
```

约定：页面和接口只做请求解析和渲染，数据库访问放在 `src/lib/<领域>/` 里。前后端共用同一份 zod 定义（`*.schema.ts`）。数值参数集中在 `src/config/`。

## 界面

「林间积木」：每个能按的东西都是一块有厚度的积木，上面是颜色面，下面露出一道深色的边，按下去沉到底。

- 颜色分工固定：金色是「去做」和奖励，绿色是答对和进度，红色是答错，蓝色是选中，橙色是连胜。
- 设计系统在 `src/app/globals.css`，新页面直接用里面的类名。一种颜色的浅底和深边用 `color-mix` 从 `--plate` 推出来。
- 图标和标识在 `src/components/ui/Riso.tsx`（粗墨线加实色，组件名沿用早先套印风格时的名字），加图标就在 `ICONS` 里加一项。
- 标题和按钮用思源黑体特粗，数字和西文用 Rubik 特粗，都是自托管的子集（`src/app/fonts/`）。正文用系统黑体。
- 反馈以看得见的为主：使用者里有听不见声音的人，所以颜色、位移、数字跳动是第一层，声音和震动（`src/lib/feel.ts`，Web Audio 现场合成，「个人」页可以关）只是再加一层。系统开启「减少动态效果」时动效全部停下。
- 改了界面文字或课程内容之后要重新生成字体子集，否则新出现的字会退回系统字体。两个源字体在 <https://github.com/google/fonts> 的 `ofl/notosanssc` 和 `ofl/rubik`：

  ```bash
  python3 -B scripts/build-fonts.py <放有 NotoSansSC[wght].ttf 和 Rubik[wght].ttf 的目录>
  ```

- 测试用的 `data-testid` 改动时要同步更新 `tests/e2e/`。
- 系统开了「减少动态效果」时动画全部关闭。

## 部署在子路径

线上部署在 `/Handingo/` 下：

- 构建和运行时都设置 `NEXT_PUBLIC_BASE_PATH=/Handingo`。代码里的站内地址用 `src/lib/basePath.ts` 的 `withBasePath` 和 `appFetch`。
- 反向代理如果会去掉 `/Handingo` 前缀，用 `gateway.cjs` 把前缀补回来再转给 `next start`。
- 发布新版本：`pnpm prisma migrate deploy`，再 `pnpm build`（即 `next build --webpack`），然后 `next start`。
- 通行证服务要和手语多邻国在同一个域名下，并在通行证里登记项目 `handingo`。

## 数据来源与许可

- 手语图示和释义改编自《国家通用手语词典》，仅用于非商业的教学和无障碍用途。公开部署时要保留出处。
- 标题字体思源黑体（Noto Sans SC）和数字字体 Rubik 均为 SIL OFL 1.1 许可。

## 立项时的设计稿

`../docs/specs/2026-05-06-signo-mvp-design.md` 是 2026 年 5 月的设计稿，开头标了哪些地方已经和现在不同。
