# PWA日历备忘录应用开发规范文档

## 1. 项目概述与愿景

**项目定位**：构建一款跨平台的渐进式Web应用（PWA），融合日历与备忘录功能，为用户提供统一的时间与信息管理体验。

**核心价值**：
- 快速记录：随时随地捕获灵感与待办，不遗漏任何重要信息
- 时间感知：将零散信息与日程关联，形成完整的时间线记忆
- 跨端一致：在任何设备上获得一致的体验与数据同步
- 语音驱动：通过语音输入实现免手动操作，高效记录

**目标用户**：
- 需要管理日常日程的职业人士
- 需要随手记录生活灵感的学生和家庭用户
- 追求效率的轻度笔记用户
- 双手不便场景下需要快速记录的用户

---

## 2. 技术架构要求

### 2.1 技术栈选择

**前端框架**：
- 核心框架：React 18+ 或 Vue 3+ 或 Svelte（选择其一并保持一致）
- 状态管理：Zustand / Pinia / Redux Toolkit（根据框架选择配套方案）
- 样式方案：Tailwind CSS 或 CSS Modules + CSS Variables
- 构建工具：Vite 5+
- 类型系统：TypeScript 5+（强制启用严格模式）

**核心依赖**：
- PWA生成：Vite PWA Plugin 或 Workbox
- 日历渲染：完全自研（避免体积过大），或轻量级库如@fullcalendar/core
- 本地存储：IndexedDB（Dexie.js封装） + LocalStorage
- 推送通知：Web Push + Service Worker
- 跨端适配：基于CSS媒体查询 + 可选性Platform Detection
- 语音识别：Web Speech API（原生浏览器API）
- 重复日程：[rrule.js](https://github.com/jakubroztocil/rrule)（**强制使用，禁止手写RRULE解析逻辑**）

**为什么必须使用 rrule.js**：
RRULE（iCalendar重复规则）极其复杂，涉及 FREQ（频率）、INTERVAL（间隔）、BYDAY（按星期）、BYMONTHDAY（按日期）、BYSETPOS（按位置）、UNTIL/COUNT（终止条件）等数十种组合。手写日期计算极易产生边界情况Bug（如"每月最后一个周五"、"每年第100天"等）。使用成熟库保证正确性。

### 2.2 PWA强制特性

| 特性 | 要求 | 验收标准 |
|------|------|----------|
| 可安装 | Web App Manifest 完整配置 | 桌面端出现"安装"提示，添加至主屏幕 |
| 离线可用 | Service Worker缓存策略完善 | 断网状态下核心功能可用（查看、添加、编辑） |
| 增量更新 | 在线更新机制完整 | 版本更新后用户无感知升级，不丢数据 |
| 推送通知 | 订阅-存储-发送全链路 | 日程提醒准时送达，支持点击跳转 |

### 2.3 数据存储架构（关键）

**数据存储位置**：IndexedDB（永久存储）+ LocalStorage（轻量配置）

**为什么不是"浏览器缓存"**：
- IndexedDB 是一个独立的本地数据库，存储在操作系统的用户数据目录中
- 清除浏览器缓存、清理Cookie **不会影响** IndexedDB中的数据
- 用户必须通过浏览器设置手动清除该站点的"站点数据"才会丢失数据
- 即使关闭浏览器、关机、重启，数据依然存在

**存储分层**：
```
┌─────────────────────────────────────────────────┐
│                 用户数据                          │
├─────────────────────────────────────────────────┤
│  IndexedDB（主存储，永久）                         │
│  ├── events（日程）                               │
│  ├── notes（便签）                               │
│  ├── tags（标签）                                │
│  ├── sync_queue（离线操作队列）                    │
│  └── settings（用户设置）                         │
├─────────────────────────────────────────────────┤
│  LocalStorage（轻量配置，5MB上限）                  │
│  ├── theme（主题偏好）                            │
│  ├── language（语言）                            │
│  └── lastSyncTime（最后同步时间戳）                 │
├─────────────────────────────────────────────────┤
│  Service Worker 缓存（应用资源，非用户数据）          │
│  ├── HTML/CSS/JS                                │
│  └── 静态资源                                     │
└─────────────────────────────────────────────────┘
```

**数据持久性保证**：
- 所有用户操作（创建/编辑/删除日程和便签）首先写入IndexedDB
- 操作立即持久化，不依赖网络
- 若启用了服务端同步，离线期间的操作记录到sync_queue，网络恢复后自动上传
- 若无服务端同步，数据完全保存在本地，永不丢失

### 2.4 数据架构

```
用户数据 (User Data)
├── 日历模块 (Calendar)
│   ├── 日程事件 (Events)
│   │   ├── id, title, description
│   │   ├── startTime, endTime, allDay
│   │   ├── recurrence (RRULE字符串，使用rrule.js解析)
│   │   ├── reminders (提醒配置)
│   │   ├── location (可选)
│   │   └── color (用户自定义颜色)
│   └── 日程分类 (Categories)
└── 备忘录模块 (Notes)
    ├── 便签 (Notes)
    │   ├── id, title, content (富文本)
    │   ├── createdAt, updatedAt
    │   ├── tags (标签)
    │   ├── linkedEventId (关联日程，可选)
    │   └── pinned (置顶)
    └── 标签系统 (Tags)
```

**离线数据同步策略**：
- 所有数据操作先写入本地IndexedDB
- 后台维护操作队列（sync_queue）
- 网络恢复后按时间戳顺序同步至服务器
- 冲突解决：最后写入胜出（Last Write Wins）+ 用户确认界面

---

## 3. 离线运行与在线更新机制

### 3.1 离线运行保障

**Service Worker缓存策略（Workbox配置）**：
```javascript
// 缓存策略分层
{
  // 核心资源：Cache First（始终缓存，优先从缓存读取）
  runtimeCache: {
    strategy: 'CacheFirst',
    plugins: [
      { cacheKeyWillBeUsed: ({ request }) => request.url }
    ],
    matchOptions: {
      ignoreSearch: true
    }
  },
  
  // API数据：Network First（网络优先，失败时回退缓存）
  // 用户数据永不回退，只从IndexedDB读取
  
  // 静态资源：StaleWhileRevalidate（返回缓存同时后台更新）
}
```

**离线可用功能清单**：
| 功能 | 离线可用 | 说明 |
|------|----------|------|
| 日历浏览（所有视图） | ✅ | 数据来自IndexedDB |
| 日程创建/编辑/删除 | ✅ | 写入IndexedDB + sync_queue |
| 便签创建/编辑/删除 | ✅ | 写入IndexedDB + sync_queue |
| 语音输入 | ⚠️ | Web Speech API依赖浏览器实现 |
| 推送通知提醒 | ✅ | Service Worker后台定时触发 |
| 数据搜索 | ✅ | IndexedDB全文检索 |

**离线数据同步队列（sync_queue）**：
```typescript
interface SyncQueueItem {
  id: string;
  type: 'event' | 'note' | 'tag';
  action: 'create' | 'update' | 'delete';
  payload: object;
  timestamp: number;  // 操作时间戳，用于排序
  retryCount: number;
  status: 'pending' | 'syncing' | 'failed';
}
```

### 3.2 在线更新机制

**更新检测流程**：
```
用户打开应用
    ↓
Service Worker检查新版本（后台）
    ↓
发现新版本 → 下载到缓存
    ↓
等待下一次页面刷新/导航时
    ↓
跳过等待 + 通知所有客户端 → 新版本生效
```

**更新策略配置（vite-plugin-pwa）**：
```javascript
// 必须配置
registerType: 'skipWaiting',        // 新SW立即激活，不等待旧页面关闭
clientStrategy: 'injectManifest',   // 完全控制SW生命周期

// 推荐配置
{
  injectManifest: {
    srcDir: 'src',
    filename: 'sw.ts',
    strategies: 'injectManifest'
  },
  
  // 更新提示策略
  promptOnUpdatePrompt: ({ showPrompt }) => {
    // 非关键更新：静默更新（用户无感知）
    // 重大更新：显示更新通知，让用户选择时机
  }
}
```

**渐进式更新体验**：
- 小更新（Bug修复、UI调整）：Service Worker自动后台更新，用户无感知
- 大更新（新功能、Breaking Changes）：显示"To update, refresh the page"提示，用户点击后刷新

**版本管理**：
- 每次构建生成版本号（git commit hash + build timestamp）
- Service Worker检查版本差异，决定更新策略
- IndexedDB数据迁移：数据版本号升级时执行migration脚本（向后兼容）

---

## 4. UI/UX设计规范

### 4.1 整体设计语言

**设计系统**：采用现代简约风格，参考Apple Calendar + Notion的融合感

**色彩体系**：
```css
:root {
  /* 主题色 */
  --primary: #007AFF;        /* 主操作色 */
  --primary-light: #E5F1FF;
  
  /* 语义色 */
  --success: #34C759;
  --warning: #FF9500;
  --danger: #FF3B30;
  
  /* 中性色 */
  --bg-primary: #FFFFFF;
  --bg-secondary: #F2F2F7;
  --text-primary: #000000;
  --text-secondary: #8E8E93;
  --border: #E5E5EA;
  
  /* 日程颜色盘（用户选择） */
  --event-blue: #007AFF;
  --event-green: #34C759;
  --event-purple: #AF52DE;
  --event-orange: #FF9500;
  --event-red: #FF3B30;
  --event-gray: #8E8E93;
}
```

**字体系统**：
- 主字体：系统字体栈 `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
- 标题层级：16px(正文) / 20px(小标题) / 28px(大标题) / 40px(页头)
- 行高：1.5（正文）、1.3（标题）

**间距系统**：
- 基准单位：4px
- 常用间距：8px, 12px, 16px, 24px, 32px, 48px
- 触控目标：最小 44px × 44px（iOS HIG标准）

**圆角系统**：
- 小组件：8px
- 卡片/按钮：12px
- 模态框/弹窗：16px

### 4.2 页面结构与导航

**主要视图**：
```
┌─────────────────────────────────────────┐
│           日历视图 (默认)                │
│  ┌─────────────────────────────────┐    │
│  │      月份切换 / 今日跳转          │    │
│  ├─────────────────────────────────┤    │
│  │      日历网格 / 日程列表          │    │
│  │                                 │    │
│  │  ← 日 │ 日程卡片 │ 日 →          │    │
│  │      │ 备忘录   │              │    │
│  └─────────────────────────────────┘    │
├─────────────────────────────────────────┤
│  [日历]    [备忘录]    [搜索]    [设置]   │
└─────────────────────────────────────────┘
         ↑ 悬浮语音按钮（右下角）
```

**底部导航（Tab Bar）**：
- 高度：49px + safe-area-inset-bottom
- 图标尺寸：24px
- 标签：日历、备忘录、搜索、设置

**语音按钮（Floating Action Button）**：
- 位置：固定在右下角，距底部Tab Bar上方
- 尺寸：56px × 56px（符合触控标准）
- 图标：麦克风图标 🎤
- 样式：圆形、阴影、与主题色一致
- 动效：录音时呼吸动画 + 声波扩散效果

### 4.3 关键组件规范

**日历组件**：
- 月视图：7列×6行网格，日期数字+日程小圆点指示
- 周视图：7列时间轴，当前时刻指示线
- 日视图：24小时时间轴，支持拖拽调整时间
- 交互：点击日期展开详情，点击日程卡片编辑

**日程卡片**：
- 左侧4px色条表示分类颜色
- 标题（单行截断）+ 时间范围
- 右滑快捷操作：编辑/删除
- 长按弹出上下文菜单

**备忘录编辑器**：
- 标题输入：单行，最大50字符
- 内容编辑：富文本，支持粗体、斜体、列表、链接
- 标签选择：多选标签_chip
- 关联日程：下拉选择已有日程或创建新日程

**语音录制面板**：
- 全屏/半屏模态框
- 实时显示识别文本（打字机效果）
- 录音波形可视化
- 取消/确认按钮
- 解析结果预览卡片

**模态框与表单**：
- 新增/编辑日程表单字段：
  - 标题（必填）
  - 日期时间选择器（必填）
  - 结束时间（可选，勾选"全天事件"则隐藏）
  - 重复规则（一次性/每天/每周/每月/每年，支持复杂RRULE）
  - 提醒设置（5分钟/15分钟/30分钟/1小时/1天前）
  - 备注（可选）
  - 颜色标记（6选1）
- 新增便签表单：
  - 标题（可选，默认"无标题便签"）
  - 内容（必填）
  - 标签（可选）
  - 关联日程（可选）

---

## 5. 功能模块详细设计

### 5.1 日历模块（Calendar）

**核心功能**：
| 功能 | 描述 | 优先级 |
|------|------|--------|
| 日历浏览 | 月/周/日视图切换，支持手势滑动 | P0 |
| 日程创建 | 快速添加完整日程信息 | P0 |
| 日程编辑 | 修改日程任意字段 | P0 |
| 日程删除 | 支持撤销的软删除 | P0 |
| 日程提醒 | 本地推送 + 推送通知 | P0 |
| 重复日程 | RRULE规则支持（必须使用rrule.js） | P1 |
| 日程搜索 | 按标题/内容/日期范围搜索 | P1 |
| 日程导出 | 导出为.ics文件 | P2 |

**交互细节**：
- 长按日历格子：快速创建该日起始的日程
- 拖拽日程卡片：调整时间（周/日视图）
- 双指缩放：切换月/周视图
- 连续点击两天：选中日期范围

**重复日程规则（RRULE）**：
- 必须使用[rrule.js](https://github.com/jakubroztocil/rrule)库
- 支持规则：每天/每周/每月/每年
- 支持高级规则：
  - "每月最后一个周五"
  - "每周一、三、五"
  - "每年5月15日"
  - "每隔两天"
- 重复日程的例外日期（EXDATE）需单独存储
- 重复序列编辑选项：仅本次/此后所有/全局

### 5.2 备忘录模块（Notes）

**核心功能**：
| 功能 | 描述 | 优先级 |
|------|------|--------|
| 便签创建 | 随时创建纯文本或富文本便签 | P0 |
| 便签编辑 | 实时保存，支持撤销重做 | P0 |
| 便签删除 | 支持撤销的软删除 | P0 |
| 标签管理 | 创建/编辑/删除/筛选标签 | P0 |
| 搜索过滤 | 全文搜索 + 标签筛选 | P0 |
| 置顶功能 | 将重要便签固定在顶部 | P1 |
| 关联日程 | 便签可关联一个日程事件 | P1 |
| 自动归档 | 30天未修改的便签移入归档 | P2 |

**交互细节**：
- 右滑便签：删除（带确认）
- 左滑便签：置顶/取消置顶
- 下拉列表：刷新同步状态
- 空状态：显示引导插图和"创建第一条便签"按钮

### 5.3 语音输入模块（Voice Input）

#### 5.3.1 核心功能概述

语音输入模块允许用户通过语音快速创建日程或便签，无需手动输入。用户通过点击语音按钮，说出自然语言描述，系统自动解析并创建对应的日程或便签。

**核心流程**：
```
用户点击 🎤 按钮
    ↓
检查麦克风权限（未授权则请求）
    ↓
开始录音，UI显示"请说话..."
    ↓
实时语音识别，屏幕显示识别文本
    ↓
用户停止说话（超时5秒无声音）
    ↓
语义解析（规则匹配）
    ↓
展示预览卡片，用户确认
    ↓
创建日程或便签
```

#### 5.3.2 技术实现

**语音识别（Web Speech API）**：
```typescript
// 核心实现
interface VoiceRecognitionOptions {
  lang: string;           // 语言：zh-CN
  continuous: boolean;    // 是否连续识别
  interimResults: boolean; // 是否返回中间结果
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// 权限申请
async function requestMicPermission(): Promise<boolean> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach(track => track.stop()); // 获取后立即释放
    return true;
  } catch (err) {
    return false;
  }
}

// 开始录音
function startListening(onResult: (text: string) => void, onError: (err: string) => void) {
  const recognition = new SpeechRecognition();
  recognition.lang = 'zh-CN';
  recognition.continuous = false;
  recognition.interimResults = true;
  
  recognition.onresult = (event) => {
    const transcript = Array.from(event.results)
      .map(result => result[0].transcript)
      .join('');
    onResult(transcript);
  };
  
  recognition.onerror = (event) => {
    onError(event.error);
  };
  
  recognition.start();
}
```

**浏览器兼容性**：
| 平台 | 浏览器 | 支持状态 | 备注 |
|------|--------|----------|------|
| Windows | Chrome | ✅ 完整支持 | 实时语音识别效果最佳 |
| Windows | Edge | ✅ 完整支持 | 基于Chromium |
| Windows | Firefox | ⚠️ 部分支持 | 需检测可用性 |
| macOS | Chrome | ✅ 完整支持 | |
| macOS | Safari | ✅ 支持 | 需使用webkit前缀 |
| iOS | Safari | ✅ 支持 | iOS 14+ |
| Android | Chrome | ✅ 完整支持 | 实时语音识别效果佳 |

**权限处理**：
- 权限请求时机：用户首次点击语音按钮时
- 权限被拒绝：显示引导说明，告知如何开启权限
- iOS特殊：需在系统设置中单独开启麦克风权限

#### 5.3.3 语义解析引擎

**解析策略**：规则匹配（正则表达式 + 关键词）

**解析流程**：
```
识别文本
    ↓
意图分类：日程 vs 便签
    ↓
提取实体：时间、日期、标题、地点、提醒
    ↓
生成结构化数据
    ↓
返回解析结果
```

**意图分类规则**：

| 触发词/模式 | 意图 | 示例 |
|-------------|------|------|
| "提醒"、"日程"、"会议"、"约会"、"约"、"见面"、"安排" | 日程 | "明天上午九点开会" |
| 无时间触发词，描述性内容 | 便签 | "记得买牛奶和鸡蛋" |
| 问句（"吗？"、"？"） | 便签 | "今天要交报告吗？" |
| "待办"、"要做"、"必须" | 日程（带待办属性） | "这周要完成方案" |

**时间表达式解析**：
```
关键词 → 解析结果
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
"今天"、"今天下午"、"今晚" → 今日 + 对应时间段
"明天"、"明天下午" → 明日 + 对应时间段  
"后天"、"大后天" → 对应日期
"下周一/二/三..." → 下周对应星期
"这个周五"、"这周六" → 本周对应星期
"12月25日"、"12月25" → 指定日期
"上午九点"、"下午三点" → 当日 + 指定时间
"九点"、"三点半" → 默认今日 + 指定时间（无日期时）
"半小时后"、"一小时后" → 当前时间 + 偏移量
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**日程解析输出结构**：
```typescript
interface ParsedEvent {
  type: 'event';
  title: string;           // 日程标题
  startDate?: Date;       // 开始日期
  startTime?: string;      // 开始时间 "09:00"
  endTime?: string;       // 结束时间 "10:00"
  duration?: number;      // 持续时长（分钟），默认60
  location?: string;      // 地点
  description?: string;   // 描述/备注
  reminder?: number;      // 提醒提前分钟数
  color?: string;        // 颜色标记
}

interface ParsedNote {
  type: 'note';
  content: string;        // 便签内容
  title?: string;        // 便签标题（可选）
}
```

**规则匹配示例**：

| 输入文本 | 解析结果 |
|----------|----------|
| "明天上午九点开会" | `{ type: 'event', title: '开会', startDate: '明天', startTime: '09:00', reminder: 15 }` |
| "下周三下午两点在会议室A讨论方案" | `{ type: 'event', title: '讨论方案', startDate: '下周三', startTime: '14:00', location: '会议室A' }` |
| "今天晚上提醒我给妈妈打电话" | `{ type: 'event', title: '给妈妈打电话', startDate: '今天', startTime: '20:00', reminder: 30 }` |
| "记得买牛奶和鸡蛋" | `{ type: 'note', content: '买牛奶和鸡蛋' }` |
| "下午三点半有个会" | `{ type: 'event', title: '开会', startDate: '今天', startTime: '15:30' }` |

#### 5.3.4 交互设计

**语音按钮状态**：
| 状态 | 视觉表现 |
|------|----------|
| 默认 | 麦克风图标，静态 |
| 按下 | 放大效果，轻微缩放 |
| 录音中 | 呼吸动画 + 红色圆点闪烁 |
| 识别中 | 声波动画，实时显示文本 |
| 解析完成 | 预览卡片弹出 |
| 错误 | 震动反馈 + 错误提示 |

**录音面板UI**：
```
┌─────────────────────────────────────────┐
│            ✕                            │  ← 关闭按钮
│                                         │
│         🎤 (大号动画图标)                │
│                                         │
│     "正在聆听..." 或 "识别中..."          │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │   "明天上午九点在北京开会"         │  │  ← 实时识别文本
│  └───────────────────────────────────┘  │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │  📅 日程：明天 09:00               │  │
│  │  📝 标题：开会                      │  │
│  │  📍 地点：北京                      │  │
│  │  ⏰ 提醒：15分钟前                  │  │
│  └───────────────────────────────────┘  │  ← 解析结果预览
│                                         │
│  [ 取消 ]              [ 确认创建 ]      │
└─────────────────────────────────────────┘
```

**解析结果确认**：
- 用户可修改解析结果（时间、标题、地点等）
- 支持选择创建为"日程"或"便签"（意图不确定时）
- 确认后自动填充到对应表单或直接创建

#### 5.3.5 语音功能配置项

| 配置项 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| 语音输入开关 | 开关 | 开启 | 关闭后隐藏语音按钮 |
| 默认语言 | 单选 | 跟随系统 | zh-CN / en-US |
| 录音超时时间 | 数字 | 5秒 | 无声音自动停止 |
| 自动创建 | 开关 | 关闭 | 识别清晰时无需确认直接创建 |

#### 5.3.6 错误处理

| 错误场景 | 用户提示 | 应对措施 |
|----------|----------|----------|
| 麦克风权限被拒绝 | "请允许使用麦克风" | 显示权限开启引导 |
| 浏览器不支持语音 | "当前浏览器不支持语音输入" | 隐藏语音按钮 |
| 录音失败 | "录音失败，请重试" | 提供手动输入入口 |
| 解析失败 | "无法理解，请重说或手动输入" | 保留文本供手动编辑 |
| 网络离线 | "离线状态下语音功能不可用" | 隐藏语音按钮或提示 |

---

### 5.4 搜索功能

**全局搜索**：
- 顶部搜索栏，支持：
  - 日程标题/描述全文搜索
  - 便签标题/内容全文搜索
  - 日期短语解析（如"下周三"、"12月25日"）
- 搜索结果分组显示：日程/便签
- 搜索历史：最近10条，支持一键清除

### 5.5 设置模块

**可配置项**：
| 配置项 | 类型 | 默认值 |
|--------|------|--------|
| 通知权限 | 开关 | 关闭 |
| 语音输入 | 开关 | 开启 |
| 默认提醒时间 | 单选 | 15分钟前 |
| 主题模式 | 单选 | 跟随系统 |
| 开始星期 | 单选 | 周一 |
| 日程默认时长 | 单选 | 1小时 |
| 数据导出 | 按钮 | - |
| 数据清除 | 按钮（危险） | - |
| 关于/版本 | 文本 | - |

### 5.6 推送通知

#### 5.6.1 通知类型

| 通知类型 | 触发时机 | 内容 |
|----------|----------|------|
| 日程提醒 | 日程开始前（按用户设置的提前时间） | 标题 + 时间 + 地点（若有） |
| 重复日程实例 | 每个重复实例的前述提前时间 | 同上 |
| 同步失败 | 网络恢复后同步失败 | "数据同步失败，请检查网络" |
| 每天摘要（可选） | 每天早上9点 | 今日日程数量 + 待办便签 |

#### 5.6.2 技术实现

**通知订阅流程**：
```
用户开启通知权限
    ↓
生成PushSubscription对象
    ↓
保存subscription到IndexedDB
    ↓
（若有服务端）上传subscription到服务器
    ↓
Service Worker监听push事件
    ↓
显示系统通知
```

**Service Worker后台提醒**：
```typescript
// 定时检查即将到来的日程
async function scheduleNotifications() {
  const now = Date.now();
  const events = await db.events.where('startTime').between(now, now + 24 * 60 * 60 * 1000).toArray();
  
  for (const event of events) {
    for (const reminder of event.reminders) {
      const notifyTime = event.startTime - reminder * 60 * 1000;
      if (notifyTime > now && notifyTime < now + 5 * 60 * 1000) {
        self.registration.showNotification(event.title, {
          body: formatTime(event.startTime),
          tag: event.id,
          // 点击后打开应用并定位到该日程
          data: { url: `/event/${event.id}` }
        });
      }
    }
  }
}

// 每分钟检查一次
setInterval(scheduleNotifications, 60 * 1000);
```

#### 5.6.3 iOS推送通知特殊要求（关键）

**iOS Web Push限制**：
- iOS Safari **不支持** Web Push API（即使用户在系统设置中允许通知也不行）
- 用户必须将PWA**添加到主屏幕（Standalone模式）** 才能接收推送通知
- 这是Apple的限制，无法绕过

**权限状态检查器（必须实现）**：
```typescript
interface PermissionStatus {
  deviceType: 'ios' | 'android' | 'desktop';
  standaloneMode: boolean;  // 是否添加到主屏幕
  notificationPermission: 'granted' | 'denied' | 'default' | 'unsupported';
  canReceivePush: boolean;  // 综合判断是否能收到推送
}

async function checkPermissionStatus(): Promise<PermissionStatus> {
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua);
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
  
  let notificationPermission = 'default';
  let canReceivePush = false;
  
  if ('Notification' in window) {
    notificationPermission = Notification.permission;
    canReceivePush = Notification.permission === 'granted';
  }
  
  const status: PermissionStatus = {
    deviceType: isIOS ? 'ios' : 'android',
    standaloneMode: isStandalone,
    notificationPermission,
    canReceivePush
  };
  
  // iOS特殊处理
  if (isIOS) {
    if (!isStandalone) {
      status.canReceivePush = false;
      // 检测到iOS但未添加主屏幕，需要引导
    }
  }
  
  return status;
}
```

**iOS安装引导卡片（自动触发）**：
当检测到用户使用iOS Safari且应用未处于standalone模式时，自动弹出安装引导：

```
┌─────────────────────────────────────────┐
│  ┌───────────────────────────────────┐  │
│  │  📱 将应用添加到主屏幕              │  │
│  │                                   │  │
│  │  这样你可以：                       │  │
│  │  ✅ 离线使用日历和备忘录            │  │
│  │  ✅ 接收日程提醒通知               │  │
│  │  ✅ 获得更流畅的使用体验           │  │
│  │                                   │  │
│  │  操作方法：                         │  │
│  │  1. 点击Safari底部"分享"按钮       │  │
│  │  2. 向下滚动，找到"添加到主屏幕"    │  │
│  │  3. 点击"添加"即可                 │  │
│  │                                   │  │
│  │        [ 知道了 ]                   │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

**引导触发时机**：
- 用户首次访问应用时检测
- 用户尝试开启通知但未安装到主屏幕时触发
- 引导卡片只显示一次（存入LocalStorage标记已显示）

#### 5.6.4 通知交互

| 操作 | 响应 |
|------|------|
| 点击通知 | 打开应用，跳转到对应日程详情页 |
| 滑动关闭 | 关闭通知，无其他操作 |
| 点击"稍后提醒" | 延后5分钟后再次提醒 |

---

## 6. 跨平台适配策略

### 6.1 iOS适配（关键）

**PWA在iOS的特殊要求**：
- Service Worker：iOS Safari 16.4+完整支持，16.4之前功能受限
- Web App Manifest：支持"添加到主屏幕"，但不能自定义图标形状
- 推送通知：iOS不支持Web Push，必须添加至主屏幕
- Safe Area：必须处理刘海屏和Home Indicator区域
- 麦克风权限：需在系统设置中单独授权

**适配清单**：
```css
/* 底部导航安全区 */
padding-bottom: env(safe-area-inset-bottom);

/* 顶部状态栏（沉浸模式） */
padding-top: env(safe-area-inset-top);

/* 防止iOS弹性滚动 */
overscroll-behavior: none;

/* iOS点击延迟 */
touch-action: manipulation;

/* iOS输入框聚焦 */
input, textarea {
  -webkit-appearance: none;
}
```

**iOS特定优化**：
- 安装提示：检测到iOS Safari且未处于standalone模式，自动弹出安装引导卡片
- 图标：提供192px和512px PNG + apple-touch-icon
- 启动画面：指定splashscreen图片
- 语音权限引导：检测到iOS时，在语音按钮旁显示小型引导图标

### 6.2 Android/桌面适配

- 浏览器安装提示：自动显示PWA安装横幅
- 桌面快捷方式支持
- 键盘快捷键：N新建便签，T新建日程，/全局搜索，V语音输入

### 6.3 响应式断点

| 断点 | 布局调整 |
|------|----------|
| < 480px | 单列，底部Tab导航，语音按钮固定右下角 |
| 480-768px | 单列，底部Tab，保持触控友好 |
| 768-1024px | 侧边栏导航，日历/备忘录并排 |
| > 1024px | 侧边栏展开，完整功能区 |

---

## 7. 性能要求

### 7.1 核心指标

| 指标 | 目标值 | 测量方法 |
|------|--------|----------|
| 首屏加载(FCP) | < 1.5s | Lighthouse |
| 完全可交互(TTI) | < 3s | Lighthouse |
| 累计布局偏移(CLS) | < 0.1 | Core Web Vitals |
| 离线可用性 | 100%核心功能 | 断网测试 |
| 语音识别延迟 | < 500ms | 端到端延迟 |

### 7.2 优化策略

- 代码分割：路由级懒加载
- 图片优化：WebP格式，懒加载
- 数据缓存：IndexedDB全量缓存+内存缓存
- Service Worker：预缓存核心资源，运行时缓存API响应
- 防抖节流：搜索输入、滚动事件
- 语音识别：使用interimResults减少感知延迟

---

## 8. 数据安全与隐私

- 所有数据本地优先存储（IndexedDB）
- 语音数据处理：仅在用户设备上实时处理，不上传录音至服务器
- 若存在服务端同步：
  - 传输使用HTTPS/TLS 1.3
  - 密码/Token不存储于LocalStorage，使用HttpOnly Cookie或Keychain
  - 敏感操作需二次确认
- 隐私政策链接（若收集用户数据）
- GDPR合规：数据导出权、删除权

---

## 9. 可访问性（Accessibility）

- 语义化HTML标签
- ARIA标签正确使用
- 键盘完全可操作（包括语音功能的键盘快捷键）
- 色彩对比度符合WCAG 2.1 AA级
- 支持屏幕阅读器（VoiceOver/NVDA）
- 焦点管理：模态框打开/关闭时焦点正确跳转
- 语音按钮需提供文字标签（"语音输入"）

---

## 10. 测试策略

### 10.1 测试覆盖

| 测试类型 | 覆盖要求 |
|----------|----------|
| 单元测试 | 工具函数、业务逻辑、语义解析规则 > 80% |
| 组件测试 | 关键UI组件行为 |
| E2E测试 | 核心流程：创建日程、创建便签、语音输入、搜索、设置 |
| 兼容性测试 | Chrome/Firefox/Safari/Edge最新版 |
| 跨平台测试 | iOS Safari、Android Chrome、桌面Chrome |
| 离线测试 | 断网场景完整覆盖（包括语音功能离线提示） |
| 性能测试 | Lighthouse评分 > 90 |
| 语音功能测试 | 各浏览器语音识别准确率测试 |
| RRULE测试 | 复杂重复规则边界情况测试（最后一天、闰年等） |

### 10.2 测试工具

- 单元/组件：Vitest + React Testing Library / Vue Test Utils
- E2E：Playwright（跨平台覆盖好）
- 视觉回归：可选Storybook + Chromatic

---

## 11. 项目结构与规范

### 11.1 目录结构

```
src/
├── assets/            # 静态资源
├── components/       # UI组件
│   ├── common/        # 通用组件（Button, Input, Modal等）
│   ├── calendar/      # 日历相关组件
│   ├── notes/         # 备忘录相关组件
│   ├── voice/         # 语音输入相关组件
│   │   ├── VoiceButton.tsx      # 语音浮动按钮
│   │   ├── VoicePanel.tsx       # 录音面板
│   │   ├── Waveform.tsx         # 波形动画
│   │   └── ParsedPreview.tsx    # 解析结果预览
│   ├── install/       # 安装引导组件
│   │   └── IOSInstallGuide.tsx  # iOS安装引导卡片
│   └── layout/        # 布局组件（Header, TabBar等）
├── pages/             # 页面级组件
├── hooks/             # 自定义Hooks
│   ├── useVoiceRecognition.ts   # 语音识别Hook
│   ├── useSpeechParse.ts        # 语义解析Hook
│   └── usePermissionStatus.ts   # 权限状态检查Hook
├── stores/            # 状态管理
├── services/          # 数据服务层
│   ├── db/            # IndexedDB操作（Dexie.js封装）
│   ├── notifications/  # 推送通知服务
│   └── parser/        # 语义解析模块
│       ├── index.ts              # 解析入口
│       ├── intentClassifier.ts   # 意图分类
│       ├── timeExtractor.ts      # 时间提取
│       ├── entityExtractor.ts   # 实体提取
│       └── rules/               # 规则库
│           ├── timePatterns.ts
│           ├── intentPatterns.ts
│           └── locationPatterns.ts
├── utils/             # 工具函数
├── styles/            # 全局样式
├── types/             # TypeScript类型定义
└── workers/           # Service Worker相关
    ├── sw.ts                    # Service Worker主文件
    ├── sw-register.ts          # SW注册
    └── notifications.ts         # 定时通知逻辑
```

### 11.2 代码规范

- 强制使用TypeScript strict模式
- ESLint + Prettier配置
- Git提交规范：Conventional Commits
- 分支策略：Git Flow（main, develop, feature/*, release/*）

---

## 12. 部署与发布

### 12.1 部署要求

- 构建产物需支持SPA路由回退（所有路径返回index.html）
- Service Worker更新策略：Skip Waiting + Clients Claim
- CDN加速：静态资源部署至CDN
- HTTPS强制（Service Worker和语音API要求）

**关于服务器和域名**：
- **MVP阶段**：不需要自有服务器，可使用以下免费托管方案
  - Vercel（免费，支持自定义域名）
  - Netlify（免费，支持自定义域名）
  - GitHub Pages（免费，无自定义域名SSL需额外配置）
- **后续扩展**：若需要服务端同步功能，可考虑
  - Firebase（免费套餐足够个人使用）
  - Supabase（开源，免费套餐）
  - 自建服务器 + 域名（如需完全控制）

### 12.2 发布检查清单

- [ ] Web App Manifest完整且可访问
- [ ] Service Worker注册成功
- [ ] 所有图标资源正常加载
- [ ] iOS安装引导卡片功能正常
- [ ] 权限状态检查器工作正常
- [ ] 推送通知权限测试通过（Android/桌面）
- [ ] 语音输入功能各浏览器测试通过
- [ ] Lighthouse评分 > 90
- [ ] iOS添加到主屏幕功能验证
- [ ] 核心功能离线测试通过
- [ ] RRULE复杂规则测试通过

---

## 13. 未来扩展预留

架构需预留以下扩展能力（当前可不实现，但需考虑）：
- 多人协作/共享日历
- 第三方日历订阅（Google Calendar, iCloud）
- 更丰富的提醒方式（邮件、短信）
- 看板视图（Kanban）
- AI助手自动整理日程
- **语音解析升级**：从规则匹配升级为LLM API解析（提升准确度）

---

## 开发优先级建议

**Phase 1 - MVP（核心体验）**：
1. 日历月视图浏览
2. 日程创建/编辑/删除（基础重复规则）
3. 便签创建/编辑/删除
4. 基础PWA（可安装+离线可用）
5. iOS安装引导 + 权限状态检查器
6. 语音输入基础功能（规则匹配解析）

**Phase 2 - 完善**：
1. 周/日视图
2. 提醒通知 + Service Worker后台提醒
3. 搜索功能
4. 标签系统
5. 数据同步（可选）
6. 复杂RRULE支持（使用rrule.js）

**Phase 3 - 优化**：
1. 性能优化
2. 可访问性完善
3. 测试覆盖
4. 响应式布局完善
5. 语义解析准确度优化