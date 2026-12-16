# V1.3.18 — ERP Reconciliation: Complete First / 已完成优先排序

ERP Inventory Reconciliation 列表现在每次渲染时将 status=done (Complete) 排在最前面，其余未完成项目排在下方；相同状态分组保留 ERP 报表的原有顺序。扫描成功及云端同步更新后自动重新排序。搜索和状态过滤逻辑不变。仅影响网页显示顺序，不修改 ERP 数据、扫描记录、云端同步及 Excel 导出。

# V1.3.17 — 多个实际仓库 / Multiple Actual Warehouses

- Actual Warehouse 可输入多个仓库编号，以逗号、分号或换行分隔；最多 20 个，重复值自动去重。
- Actual Racking No. 继续支持多个储位。两组均视为同一张实物标签的实际位置集合，**不代表逐个仓库 / 储位已准确分配**。
- ERP 位置比对确认 ERP 仓库在实际仓库清单内、ERP 储位在实际储位清单内；多个仓库或储位时保留多位置提示与人工复核，重量只计一次。
- 位置确认时保留整组资料；切换后不改动既有扫描记录。
- 旧记录以及 Supabase 表结构仍兼容，毋须 SQL 升级。
- 更新前请备份 JSON/Excel。将 ZIP 全部文件上传到 GitHub Pages 原仓库根目录、覆盖同名文件，切勿删除浏览器储存。
- 注意：仓库清单与储位清单分别记录，不自动建立仓库-储位的精确对应关系。

# V1.3.17 — 2D 扫描枪即时自动确认 / Immediate scanner submit

基于原有 V1.3.14 完整 ZIP 开发。扫描页面的 2D Scanner 输入框现在支持：

- 扫描枪自动输入完标准六段 QR 标签后，最后一个字符输入后立即自动确认（不使用计时等待），无需触碰绿色「确认扫描」按钮。
- 若扫描枪自动发送 Enter，也会立即确认一次。
- 若扫码内容未完整或不符合六段 QR 格式，则不自动提交，可检查或使用绿色按钮手动提交。
- 自动确认时防止单次提交过程中重复触发；如 ERP 多库存项目需人工选择，仍保留 ERP 选择步骤。
- 扫完后输入框自动恢复焦点，方便下一张标签连续扫描。
- 保持 V1.3.14 的 8 处隐藏说明、ERP 单笔数量匹配、实际位置/Racking/Row、历史记录、Supabase、Excel 导出及中英文界面不变。

**GitHub Pages 更新：** 上传 ZIP 所有文件至原 Repository 根目录覆盖同名文件，包含 `vendor/` 子目录；无需运行 SQL。更新后应显示 V1.3.18。请先备份 JSON/Excel；不要清理浏览器网站数据。

**注意：** 若你的蓝牙/USB 2D 扫描枪连接后没有把文字输入到扫描框，请先点击扫描框使之获得焦点。第一次打开扫码页也会尝试自动聚焦。存在多笔 ERP 候选时仍需人工选择，防止误计。

---

# V1.3.14 — 隐藏截图红框中的说明文字 / Hide Informational Help Blocks

基于 V1.3.13 原有程序，仅隐藏截图红框的 8 个说明性区块（使用 CSS，不删除数据或业务代码）。

- ERP 导入：QR / ERP 核对说明。
- 实际位置：多储位输入说明、Racking / Row 备注说明、确认位置下方的绿色提示文字区块和 ERP 位置说明。
- 扫码页面：快速切换 Racking / Row 下方的说明、QR 盘点规则说明、底部示例 QR / HTTPS 说明。
- **保留**实际位置输入与确认按钮、扫码结果及错误警告、快速切换当前状态、扫描记录、ERP 严格单笔核对、Supabase 云端同步、Excel 导出、中英文切换及声音设置。
- `positionNotice` 元素仍存在，供旧程序更新文字，只是在界面隐藏；如要重新显示，移除 `.v1314-hide-help` 类即可。

## GitHub Pages 更新

1. 建议先导出 Excel/JSON 作为备份；不要清除浏览器网站数据或 Supabase 表。
2. 将本 ZIP 全部内容（包括 `vendor/`）上传至现有 Repository 根目录，覆盖同名文件。
3. 本次实际改动的文件：`index.html`、`app.js`（仅版本注释）、`i18n.js`（版本字符串）、`manifest.webmanifest`（版本名称）、`sw.js`（缓存版本）、本 README。其余文件原样保留。
4. 提交后网页版本应显示 V1.3.14；如手机仍显示旧版，重新加载页面，勿清除网站数据。

## 测试范围
静态源代码检查、JS 语法校验和元素核对可在本地完成；真实 Supabase 连接、手机相机权限及扫描操作需要在部署环境验证。

---

# V1.3.13 — Current Location 英文提示修正 / English Status Message Fix

本次以 **V1.3.12** 为基础，仅修正「Actual Stock Location」已确认位置的**动态提示语**在 English 模式下仍有中文的问题；不改变任何盘点算法或数据结构。

- 中文模式：`✓ 当前盘点位置：A001 / 2A1。Racking / Row 仅记录，不参与盘点核对或计重。`
- English mode: `✓ Current location: A001 / 2A1. Racking / Row are for record-keeping purposes only and are not included in stock take verification or weight calculations.`
- Warehouse / Location 和 Racking / Row 依据当前已确认位置动态显示；即使更换位置，句子也会正确切换中英文。
- 更新了网页显示版本、PWA 清单及 Service Worker 缓存键（V1.3.13），避免继续显示旧提示。
- **无需修改 Supabase SQL**；保留先前的 ERP 严格单张标签核对、Racking / Row 切换、Excel 导出、扫码音效、云端同步等功能。

**更新 GitHub Pages：** 先备份 JSON/Excel；解压 ZIP，将全部文件与 `vendor/` 文件夹上传到已有的 `tmc-stock-take.github.io` Repository 根目录并覆盖，提交后确认页面显示 V1.3.13；手机如有旧缓存，可重新载入或关闭再打开，不要清除网站数据。

---

# V1.3.12 提示文字修正 / Prompt Translation Update

本版本在 V1.3.11 基础上修正两段界面文案，盘点规则、ERP 比对、Racking / Row、Excel、云端同步不变。

### 中文模式
- **实际盘点位置：** 请先填写实际仓库（Actual Warehouse）及实际储位（Actual Location）；Racking / Row 为选填。完成后点击「确认当前盘点位置」。
- **Supabase 首次连接：** 首次连接：请先建立 Supabase 项目，在 SQL Editor 执行随附的 SQL，然后填写 Project URL 和 Publishable Key。请勿使用 secret 或 service_role key。

### English mode
- **Actual Stock Location:** Enter the Actual Warehouse and Actual Location. Racking and Row are optional. Click Confirm Current Location.
- **Supabase first-time setup:** First-time setup: Create a Supabase project, run the included SQL in the SQL Editor, then enter your Project URL and publishable key. Do not use a secret or service_role key.

这两段均使用完整句子的中英文映射，避免混合文本或「items目」等不正确显示。云端公开配置仅限可公开使用的 publishable/anon key，绝不填写 service_role/secret key。

部署：先做 JSON/Excel 备份，再把 ZIP 解压后的全部网站文件（含 `app.js`、`i18n.js`、`index.html`、`sw.js`）上传覆盖 GitHub Repository 根目录；等待 GitHub Pages 部署后检查页首 `V1.3.12`。不需要更改 Supabase 数据库。

---

# V1.3.12 中英文界面翻译修正 / English UI Localization Fix

本版从 V1.3.10 升级，盘点计算规则和 Racking / Row 快速切换功能不变。

- 修正英文模式下云端同步的设置说明、按钮、状态与页脚说明。
- 修正扫描页面的严格单笔 ERP 匹配说明、比对表提示、扫描历史空白提示以及手动备注标题。
- 修正程序动态生成的空白状态，英文模式下显示 `Please import an ERP report first` 或 `No scan records yet`。
- 保留中文模式；ERP 导入的品名、料号、批号及扫描记录数据不会被翻译改写。
- 中文 / English 语言切换会保留在当前浏览器，不清除盘点记录。

## GitHub Pages 更新

先备份数据，解压 ZIP，将网站文件（含 `app.js`、`i18n.js`、`index.html`、`sw.js` 及 `vendor` 文件夹）上传至当前 GitHub Pages 仓库根目录，覆盖旧文件。确保页面版本为 V1.3.12。手机如缓存旧版可刷新或关闭重新打开，**不要清除网站数据**。云端 SQL 无需修改，但如使用 Supabase，仍请依原流程验证同步。

---

# V1.3.10 更新：扫码页快速切换 Racking / Row

原有 ERP 导入及完整盘点规则保持 V1.3.9 不变；**新增扫码页快速切换手动 Racking 和 Row**，不用返回 ERP 导入页面操作。

## 操作

1. 首先到「ERP 导入」上传 ERP 报表，并在「Actual Stock Location」确认 Warehouse (如 A001)、Location (如 2A1-01)、Racking (如 R01)、Row (如 01)。
2. 进入「扫码盘点」，五项统计卡下面新增「快速切换 Racking / Row」卡片。扫描首批标签。
3. 同一 Warehouse / Location 换到 R02 / 02 时，在扫码页直接将 Racking 改为 `R02`、Row 改为 `02`，点击「确认切换 / Confirm Switch」后继续扫码。
4. 确认后「ERP 导入」页面的手动栏位同步更新，扫描记录和 Excel 每笔都保留扫描当时的 Racking / Row；**过去记录不改变**。

## 防错机制

- 快速切换**只能更改 Racking 和 Row**，不能改变已确认的 Warehouse / Location 或自动确认 ERP 位置。
- 修改快速切换输入框后、按下「确认切换」前，系统会阻止新的扫描（包含相机和云端扫描）；如相机正在扫描，则停止相机以避免误入旧 Racking。
- 如果 ERP 导入页面 Warehouse / Location 有尚未确认的修改，则必须先返回该页面确认，不能通过快速切换绕过。
- 若有待人工选择的 ERP 库存项目，请先确认或取消，然后切换 Racking / Row。
- 新 Racking / Row 仅是现场备注，**不参与 ERP 单笔数量、料号、批号及实际位置比对**，也不会改变重量或去重规则。
- 不需要更改 Supabase SQL（位置备注已包含在扫描 payload JSON）。本机模式旧数据会保留，云端模式仍需已有正确 Supabase 配置。

## 部署

解压 ZIP 并将所有网站文件（含 `app.js`, `index.html`, `i18n.js`, `sw.js`、`vendor` 文件夹）上传至 GitHub Pages Repository 根目录并覆盖旧文件。完成部署后检查页头 **V1.3.10**。更新前建议备份 Excel/JSON 和云端数据库。手机版如缓存旧版，请重新载入网站，不要清除网站数据。

---

# V1.3.9 更新：Racking / Row 手动备注（不计算）

在「ERP 导入 → ② Actual Stock Location」新增两个**可选**手动输入栏：`Manual Racking` 与 `Manual Row`。两者属于现场位置备注，而不是 ERP / QR 比对字段。

- 输入完成后按「确认当前盘点位置」，之后扫码时自动附在每笔扫描记录中。
- 更改任一手动备注后需重新确认当前盘点位置；更改不会重算旧扫描记录。
- 这两个栏位**不参与**仓库及储位对比、Part No.、Lot No.、净重判断；也不会影响扫描是否成功或数量计入。
- 在「扫描记录」显示两栏；Excel 的 `Reconciliation`、`ScanHistory`、`Exceptions`、`LocationDetails`、`LocationVariance` 和 CSV 增加参考字段；JSON 备份与 Supabase 的扫描 JSON 自动保留。
- Cloud 仍依靠原本的 Supabase `payload jsonb` 存储，无需新增数据库栏位，不需执行 SQL 升级。
- 如果旧记录没有这两个新栏位，显示空白，**不会清除旧资料**。

---

# TMC Warehouse Stock Take V1.3.9 — ERP 单张标签严格匹配

本版根据最新确认规则，**严格禁止累计多张 QR 标签净重来满足一笔 ERP 数量**。

## 本版唯一有效的盘点匹配规则

1. 必须先导入 ERP Excel (.xlsx) 或 CSV。必填 ERP 栏位：**料件编号、品名、仓库、储位、批号、库存数量**。
2. QR 码包含 `Label No. | 仓库 | 储位 | 批号 | 料号 | 净重`。由于 QR **没有品名**，系统通过料号寻找 ERP 品名，并显示在比对和待选择的 ERP 项目中。无法独立核实打印标签的文字品名。
3. 匹配必须同时满足 **ERP 料号对应的品名、批号和该行单笔数量（Net KG）**。数量允许 ±0.001 KG 的浮点表示误差。扫描不同重量的标签，**不计入完成，不能再扫其他标签补重量**。
4. 同料号、同批号和同重量出现在多个 ERP 行（不同储位）时，显示列表让操作员选择。没有确认前不保存有效盘点。
5. **每个 ERP 库存行最多一张有效标签；每个 Label No. 最多有效一次**，防止重复计数。
6. QR 上旧仓库和储位保留作为参考，不影响匹配结果。ERP 与实际仓库/储位不符，仍可在 **品名、批号、单笔数量完全匹配** 后计为完成，同时单独记录位置差异。
7. 历史记录即使过去显示成功，新版也会按照本规则重新认定；**历史标签重量不符合 ERP 单笔数量的记录不再计入有效完成数**。请预先备份，并审查旧扫描。

### 你提供的真实问题示例

- ERP 行：Part `5007803105001`，品名 `S-Silicon w/PM on Tape(Roll)`，Lot `S2618`，库存 `378.600 KG`。
- 扫描标签：Label `008856`，Part 相同，Lot 相同，但 Net `361.100 KG`。
- **正确结果：数量不符（-17.500 KG），未完成，已保存异常扫描记录；不允许追加 17.500 KG 凑成 378.600 KG。**
- 扫到一个不同的 Label，净重恰好 `378.600 KG`，该 ERP 行尚未完成且无其他匹配歧义时，才算完成。

## 页面结构（保留 V1.3.7）

- **同步**：连接 Supabase；电脑上传 ERP、手机扫描可共享数据（需自行完成 Supabase 配置）。
- **ERP 导入**：Excel/CSV 导入和栏位对应，实际仓库/储位、报表下载、JSON 备份。
- **扫码盘点**：五张统计卡、QR 扫描、ERP 盘点比对。
- **扫描记录**：有效盘点/数量异常/重复/旧记录待复核。
- **声音设置**：清脆、扫码枪、柔和提示音及音量。

Excel 直接导出为单一 `.xlsx`，仍含 7 张工作表；料号文本格式、状态颜色及实际储位匹配保留。Excel 的 ScanHistory 和 Exceptions 会说明数量比对是否匹配，供复盘。

## GitHub Pages 更新

1. 从旧版导出 JSON 和 Excel 备份。使用云端时也应备份 Supabase 数据。
2. 解压完整 ZIP，把**解压后的文件和 vendor 目录**上传到原先 `tmc-stock-take.github.io` Repository 根目录；覆盖同名文件，不要只上传 ZIP。
3. 提交后检查 GitHub Actions 的 Pages 部署为绿色成功，打开网站确认版本 **V1.3.9**。
4. 手机 PWA 旧版可能暂时被 Service Worker 缓存。关闭并重新打开或刷新页面，**不要直接清除网站数据**。
5. 此版沿用既有 Supabase 状态 `mismatch` 来记录数量不符；**已配置 V1.3.2 或以上数据库时无需新 SQL**。首次使用云端仍要按内附 `supabase_schema.sql` 建表。服务端尚未在用户自己的 Supabase 项目中做联机验收。

说明：扫码 QR 的 Net KG 为**标签登记重量**，不是现场实物重新过磅的独立证据。数量不符需要人工核查。


## V1.3.17 更新说明

- 对六段以 `|` 分隔，且最后净重符合 `190.300` 这样的三位小数格式的 QR 标签：收到完整第六段的最后一个字符时立即自动提交（0ms 计时等待）。
- 扫描枪发出 Enter 时立即确认，仍支持绿色按钮手动确认。
- 对非三位小数或其他非标准 QR 格式，不进行可能过早的自动判断，请设置扫描枪的 Enter 后缀；没有结束标记无法保证在任意内容末尾即刻判断完成。
- 没有修改 ERP 匹配规则、扫描数据结构、Supabase、Excel 导出或数据库。


## V1.3.29 — English language fixes
- English mode: localized footer, multiple warehouse placeholder, ERP verification failure detail, and dynamic scan notices.
- Chinese mode unchanged; imported ERP values are not translated.
- Stock take validation, QR recognition, sorting, Supabase and Excel data logic unchanged.
- No Supabase SQL changes required.

V1.3.29: Scan History adds No ERP Match and Quantity Mismatch filters; no changes to counting logic or stored data.


## V1.3.29 — Latest completed scan first

ERP Inventory Reconciliation now sorts the latest successfully counted Complete row first, the previous Complete row second, followed by remaining Complete rows, then not-counted items. Original ERP order is retained among not-counted items. This is a display-only sort based on recorded scan order (including Supabase synchronization); ERP matching, weights, scan history, and exports are not changed.


## V1.3.29
扫码页面默认隐藏 ERP × Actual Locations (QR for ID only) 详细比对面板；仍保留扫码状态提示、ERP 数量匹配、异常记录、扫描历史、云端同步和 Excel 导出。无需更改 Supabase 数据库。


## V1.3.29 平板扫码枪自动提交修正

- 扫码盘点增加「扫码净重位数」选项：自动识别、3 位小数、6 位小数。
- 自动识别模式：`.169456` 或 `0.169456` 等小重量格式按六位小数完整输入后立即提交，`190.300` 类标准格式按三位小数提交。
- 若标签使用 `190.300000` 等有整数部分的六位小数，请切换为「六位小数」，防止提前提交。
- 如果扫描枪设置了回车后缀，完整输入后按回车立即提交，无需延迟。
- 净重位数设置仅保存在当前设备，不影响库存、盘点记录或 Supabase。
- 不同精度不能单靠键盘输入内容安全地自动判断最后一个字符，混用扫码格式时应正确选择模式或开启扫描枪的回车后缀。


## V1.3.29 Excel 导出更新
- Excel 只保留 Summary、Reconciliation、ScanHistory 和 Exceptions 四个工作表。
- 移除 LocationVariance、ActualLocations、LocationDetails 三个工作表。
- ScanHistory 和 Exceptions 增加品名 Description、規格 Spec、批號 Lot。品名与规格从 ERP 记录核对取得，如无法唯一确认则保留空白。
- 不修改 ERP 核对、扫码结果、Supabase 云端同步或本地数据。


## V1.3.39 — ERP 无批号盘点

- 允许 ERP 批号为空的库存行导入。原始批号保持空值，系统界面使用“无批号 / No Lot”提示。
- 有批号的 ERP 行继续按料号、批号和单笔净重严格核对；无完全同批号的 ERP 行时，才允许同料号的空批号 ERP 行参与单笔重量比对。
- 多个符合的 ERP 行需操作员明确选择正确仓库和储位，净重不累加。
- 扫描记录保存 QR 原始批号和真正匹配的 ERP 批号，两者互不覆盖。
- ScanHistory 与 Exceptions 分开显示 ERP 批号和 QR 批号，空 ERP 批号标记“无批号”。
- 本次不修改云端数据库结构；上传新 ERP 报表前务必导出既有数据备份。

## V1.3.39：Excel 报表语言跟随系统设置

- 在系统选择「中文」时，导出的四个工作表名称、表头、状态与统计内容使用中文：汇总、库存核对、扫描记录、异常记录。
- 选择 English 时，导出 Summary、Reconciliation、ScanHistory、Exceptions，栏位名称、状态与系统生成的统计说明使用英文。
- CSV 核对报表也采用对应语言的表头及状态。
- 从 ERP 导入的原始品名、规格、料号、批号及原始 QR 内容不会被翻译或修改，避免影响账实追溯。
- 无 ERP 批号时，中文显示「无批号」，英文显示 No Lot No.。
- 本版本不修改 Supabase 表、扫码判定、库存计重和历史记录。


## V1.3.39 — Excel 导出格式调整
- Excel 仅导出三张工作表：汇总（Summary）、库存核对（Reconciliation）、扫描记录（ScanHistory）。不再导出异常记录（Exceptions）工作表。
- ScanHistory 移除六个字段：Actual Warehouse、Actual Locations (All)、Manual Racking (Reference Only)、Manual Row (Reference Only)、QR Location Not Compared、Additional Actual Locations。保留其余 ERP、QR、数量核对字段。
- 每张工作表最后新增空白备注栏：中文「备注」、英文「Remark」。供用户导出后手工填写，不向系统或 Supabase 回写。
- CSV 库存核对报表也追加备注栏。原始盘点记录和 ERP 扫码核对逻辑不变。

## V1.3.39 Excel 导出调整
扫描记录工作表的原始二维码栏移动至单张数量核对结果栏之后、备注栏之前；中文和英文导出均生效。其余数据和功能不变。


## V1.3.39 — Excel 导出单元格边框

Summary、Reconciliation、ScanHistory（三张中英文工作表）的所有表头及数据单元格均添加浅灰色细边框；空白单元格和 Remark 栏也保留完整边框。既有数据、状态样式、筛选和冻结首行保持不变。


## V1.3.39 — Reconciliation 新增标签编号

在导出的库存核对工作表中，料件编号后新增“标签编号 / Label No.”。仅引用已成功计入且与该 ERP 行料号、ERP 批号、仓库及储位完全一致的扫描标签；未盘点项目留空。CSV 库存核对导出同步调整。保留现有单张标签计重、Excel 边框、中英文切换和其他报表结构。


## V1.3.44 — Scan History Duplicates / English UI
- Scan History 筛选「重复扫描 / Duplicates」仅显示 `status=duplicate` 的扫描记录。
- Excel 下载提示及 ERP 核对表 Hide / Show 按当前语言显示。
- 不修改历史扫描记录、ERP 核对规则、云端同步或 Excel 报表数据。


## V1.3.44 — ERP Inventory Reconciliation 选中行高亮
点击或在平板触摸 ERP 核对表的一行时，整行显示明显浅蓝色底色和蓝色边框。选中状态在排序或扫描刷新后继续按 ERP 料号、仓库、储位、批号精确保持；本功能只改变界面，不修改盘点数据。


## V1.3.44 — 扫描记录选中行高亮

扫描记录中点击任意记录，整行显示浅蓝底色、深蓝上下边框及左侧蓝色标记。选中记录以扫描记录 ID 关联，在排序、筛选或重新渲染后维持选择（若不在当前筛选结果中则暂时不显示）。点击删除按钮仍只执行原有删除操作，不触发行选择；不会修改扫描数据、ERP 核对或云端数据。


## V1.3.44 — 按储位逐步盘点（无损交接）

扫码盘点页面增加「完成当前储位并开始下一储位」。点击后先导出整份 ERP 任务的当前累计 Excel；仅当 Excel 成功生成后才清除当前设备所选的实际仓库/储位，并进入 ERP 导入页面设置下一储位。**不会清空 ERP、已完成项目、未完成项目或任何历史扫描记录**，后续扫码继续累计。已完成的 ERP 项目不会返回未盘点。云端模式下历史扫描仍保留于 Supabase；当前实际位置属于设备设置，不会变更其他设备的选择。

注意：按钮所生成的是整个 ERP 任务的累计快照，而不是只含当前储位的独立报表。请不要再点击「清空扫描记录」或「清空盘点」来切换储位。


## V1.3.44 — 未盘点跨储位追踪

- 盘完一个储位后点击「导出并保留未盘点」：导出四个 Excel 工作表，再创建只含尚未完成 ERP 行的新阶段。原阶段不会被直接删除。
- 第四个工作表「未盘点追踪 / PendingTracking」永久列出上阶段保留的库存项目、原 ERP 位置、后来发现的实际储位、标签及扫描时间。
- 选择下一储位继续扫码，或导入该储位的新 ERP：新报表与未完成项目合并（同一 ERP 料号+仓库+储位+批号不重复，数量冲突会阻止导入）。
- 扫描匹配遵守一标签一 ERP 行、不累计重量；同料号+批号+数量多个待追踪项目不自动判定找到了哪一行。
- 多个实际储位只记录为整组位置并显示需核查，不自动确认唯一储位。
- 云端交接创建新的 Supabase 批次（旧批次保留）；追踪元数据随该批次 ERP JSON 存储以供同一账号其他设备读取，不新增数据表。
- 建议交接前另行导出 JSON 备份；保留数据和旧阶段归档在当前设备浏览器内，不要清除网站数据。


## V1.3.53 — 跨储位待盘点进度看板
在扫码页面五项统计下方新增原保留未盘点、后来已找到、仍未找到三个指标。只有建立待盘点追踪清单后出现。点击查看追踪明细，可按已找到/未找到筛选并查看原 ERP 储位、新实际储位、标签和时间。仅展示既有追踪记录，不更改核对、历史与云端同步。


## V1.3.53 — 追踪明细位置调整

将「跨储位未盘点追踪明细」从扫码区域前方移至「ERP 盘点比对 / Inventory Reconciliation」表格正下方。上方三项追踪统计与「查看追踪明细」按钮保留；点按按钮会展开并滚动到下方明细。只修改页面布局，不改动扫码、ERP 核对、追踪规则或 Excel 导出。


## V1.3.53 — 新增独立「报表与盘点管理」页面
- 从 ERP 导入页面移出 Excel、CSV、JSON 备份／恢复、清空盘点按钮。
- 从扫码盘点页面移出「完成当前储位，保留未盘点库存」功能。
- 新增第六个导航页面「报表与盘点管理」，集中上述两组操作。
- 按钮 ID 与实际处理逻辑不变；交接后仍返回 ERP 导入页面确认下一储位。


## V1.3.53 — 当前储位/阶段五项统计与跨储位追踪分离

- ERP 新报表导入时，在库存行中记录 `__currentStage` 标记；此前保留的未盘点库存仍可通过扫描匹配，但不混入顶部五张统计卡片。
- 完成一个储位并保留待查项后，待查行标为前阶段资料；上传下一份 ERP 报表后，五张统计卡片仅计入新报表库存及其计入的有效扫描。
- 下方 PendingTracking 仍展示原未盘点、后来已找到和仍未找到，不因统计分离而删除记录。
- 原有 ERP Inventory Reconciliation 清单和四份 Excel 导出依旧包含需核查的库存数据，不更改计重或 ERP 匹配规则。
- 旧数据不带 `__currentStage` 时按追踪清单推断归属。如新报表中存在与旧待查完全相同的 ERP 记录键，建议使用新版重新导入新储位报表，以明确其阶段归属。


## V1.3.53 — 2D Scanner 连续扫描输入焦点

- 在「扫码盘点」新增「连续 2D 扫描（自动锁定输入）」开关，默认开启。
- 每次进入扫码页面自动聚焦 QR 输入框；一笔扫描处理完成后自动恢复输入焦点，不必每次触摸。
- 安卓平板扫描模式使用 inputmode=none 尽量避免虚拟键盘出现；若要使用屏幕键盘手动输入，关闭开关即可。
- 原有三／六位小数自动提交、ERP 单笔核对、云端同步及 Excel 导出逻辑保持不变。
- 如果扫描枪的 HID 输入仍不能进入输入框，请检查设备的扫描枪模式／浏览器焦点行为；真实硬件需要现场验证。


## V1.3.53 — 跨储位追踪明细手动删除
- 在跨储位追踪明细最后新增「操作／删除」栏位，可逐项删除。
- 删除前确认，只影响追踪台账，不修改 ERP 库存、扫描记录或计重结果。
- 删除标记会随本机快照、JSON 备份与云端批次的 ERP 库存元数据保存，避免下一次导出或交接自动恢复。
- 云端删除需要先在 Supabase SQL Editor 执行 `supabase_upgrade_v1350_tracker_delete.sql`；数据库写入失败时保留原记录。


## V1.3.53 — 跨储位追踪明细批量删除

- 打开「扫码盘点」→「跨储位未盘点追踪明细」，逐笔勾选要移除的追踪项，或点「全选当前筛选」。
- 可分别筛选「全部追踪」「已找到」「仍未找到」后继续勾选，选择不会因切换筛选而自动消失。
- 「取消全选」会清空整批选择；「删除已选」会显示笔数并要求统一确认。
- 删除后只更新追踪台账及排除标记，不删除 ERP 库存、扫描记录或重量。
- 云端模式沿用 V1.3.50 的 `supabase_upgrade_v1350_tracker_delete.sql` 授权，不需重复增加数据库表。批量删除只提交一次云端修改；失败不更新本地显示。


## V1.3.53 — 当前储位库存与历史未盘点追踪分开

- ERP 盘点比对只显示本次新导入 ERP 报表所包含的库存项目，不再显示从旧储位带入的待查行。
- 上方五张统计卡片仍只统计当前阶段。旧储位待查行继续保留在跨储位未盘点追踪明细，成功扫描后记录实际找到的仓库和储位。
- Excel/CSV 的 Reconciliation 与当前阶段画面保持一致；PendingTracking 则独立记录之前保留的待查库存。
- ScanHistory 保留当前阶段全部实际扫描记录，包括在新储位找到的旧库存。
- ERP 匹配仍从完整内部库存集合核对，不改变单张标签严格核对、不累计重量及云端保存逻辑。
- 第一次交接之前的 PendingTracking 导出仍提供尚未完成库存的快照；完成交接后只追踪之前保留的清单。
- 新导入 ERP 与旧待查项目完全同键时，该项目属于当前报表并在 Reconciliation 出现；同料号但不同储位的旧库存只在追踪明细显示。


## V1.3.54 — 跨储位追踪栏位顺序

「跨储位未盘点追踪明细」将「原 ERP 储位」移到「批号」前面。仅调整页面表头、逐行资料及对应宽度，Excel PendingTracking 原有栏位不变；无需修改 Supabase。


## V1.3.59 — 英文页脚翻译及版本更新
- 修正英文界面底部本机与云端储存说明，显示完整英文。
- 中文界面仍保留中文说明。
- 同步更新前端资源版本和离线缓存，以避免旧翻译被缓存。


## V1.3.59 — ERP 扫描范围核对
- 有效盘点只允许匹配当前导入 ERP 或 PendingTracking 中明确保留的未盘点项目。
- 遗留在合并库存、但不属于上述两个范围的旧 ERP 项目不再自动判定为成功。
- 旧扫描记录仍保留；此类旧匹配在 Scan History 标为「旧 ERP 非追踪库存 / Previous ERP - Not Tracked」，并列入异常统计以供复核。
- 原有 ERP 单笔重量核对、手动选择、云端和 Excel 导出接口不变。


## V1.3.59 — 恢复误删的两笔跨储位追踪记录
- 在「跨储位未盘点追踪明细」点击「恢复误删的2笔」。
- 仅针对 5003252537009 / A001 / 2C2 / VEL1902-1，以及 5003492291009 / A001 / 2C2-01 / 50034-2204-01。
- 必须已有相应已删除标记；不会重复创建不存在删除标记的记录。
- 优先取本机原 ERP 或归档库存；若来源已清除，仅在删除标记匹配时参考现场截图中确认的 ERP 项目资料。
- 当前 ERP 阶段统计不变、扫描记录不变；恢复操作须在 Local 本机模式进行。
- 操作前建议先导出 JSON 备份。


## V1.3.60 — 跨储位追踪回收站 / Recycle Bin
- 跨储位追踪批量删除改为放入回收站，保留原项目的料号、品名、规格、原 ERP 储位、批号、数量、标签和找到信息。
- 回收站可全选或逐笔勾选，批量恢复；原有旧版误删两笔专项恢复仍然保留。
- 永久删除须两次确认；永久删除只清除回收站副本，不改变 ERP 库存或扫描记录。
- Local 模式存于原有本机数据快照，并包含在 JSON 备份；Cloud 模式保存于当前批次的库存 JSON 元数据，仍需执行 V1.3.50 的 Supabase SQL 授权（如未执行）。
- 不主动清理回收站。升级时请先导出 JSON 备份；不要清除浏览器站点数据。
- 此版新增的通用回收站从 V1.3.60 之后的删除开始保存完整记录。旧版已删除且无备份的记录未必可以通用恢复。


## V1.3.65 — 根据 ERP 预填仓库及储位

成功导入 ERP 后，系统按本次实际导入的库存去重，自动预填仓库及储位（不包含前阶段跨储位未盘点追踪资料）。仓库或储位数量超过 20 时不自动截断或确认，须由操作员手动输入需要盘点的实际位置。也可以按「根据 ERP 填写」重新填入。此功能只是便捷预填，操作员仍需核实实物位置并点击「确认当前盘点位置」才可扫描。不会更改 ERP、扫描记录或跨储位追踪资料。


## V1.3.65 跨储位待查交接规则

- 成功扫描的旧储位未盘点物料，在本次 Excel 导出时仍会完整写入 PendingTracking，显示找到的储位、标签及数量。
- Excel 文件发起下载后，已找到的旧记录会退出后续的待查追踪清单，并保存排除标记，防止下一次导入新的 ERP 储位报表时重新出现；仍未找到的继续保留。
- 先确认 Excel 文件确实已保存在平板的下载目录，再执行下一次 ERP 导入；浏览器无法保证设备已完成文件保存。
- 删除了早期针对两笔特定误删库存的专用恢复按钮。一般误删请使用「回收站 / Recycle Bin」批量恢复。
- 此流程不会修改旧扫描记录或已完成 ERP 库存数量，且应先导出 JSON 备份。


### V1.3.65 导出后立即退出已找到追踪
点击「导出 Excel」生成工作簿后，系统立即将导出快照中已找到的旧储位追踪项目退出待查清单。未找到的记录继续保留。无须上传另一份 ERP 或再扫码。导出的 PendingTracking 工作表仍包含这次导出时的完整已找到记录作为证明。若浏览器下载被阻止，需先确认文件已保存；本机资料请定期备份 JSON。

## V1.3.65：导出 Excel 后结束当前 ERP 阶段
- 「导出 Excel」与「导出并保留未盘点」现在都在导出启动及资料归档成功后，清除 ERP 导入页面中当前报表的名称与导入时间。
- 仅新上传并确认导入的 ERP 报表会重新显示为当前报表；旧版内部生成的「Pending from ...」不再显示成当前上传报表。
- 完成及异常扫描记录保存在本机阶段归档（可通过 JSON 备份保存）；未找到的物料继续保留在跨储位未盘点追踪；已找到的旧物料不会重新带入。
- 导出 Excel 前会显示确认提示，因为这项操作不再只是下载，而是结束当前阶段。请在导出前做 JSON 备份，并核实 Excel 已下载到平板。
- 导出 CSV 仅用于查看，不会结束当前阶段。Local 及云端使用原有的数据储存模式。


## V1.3.65 成功提示音选项

声音设置新增「成功提示音 / Success sound」，默认柔和双音，可选择双声叮、短提示音或原有声音。选择后即时试听，设置只保存在本机设备，不影响盘点资料。


## V1.3.70 成功提示音增加选择
声音设置增加轻铃声、低音提示、三音上升、轻扫描声共四种成功提示音，连同原有四种共有八种。选择即时试听、仅影响本机声音；ERP/QR/报表/云端逻辑不修改。


## V1.3.70 Success 清脆叮声

此版从 V1.3.66 基础开发；声音设置新增「清脆叮声 / Crisp Ding」并作为新默认值。以 880 Hz 基音及轻微泛音合成约 0.21 秒的清晰铃音，保留原有八款音效和重复、警告、错误提示。其他盘点功能均沿用 V1.3.66。

## V1.3.73 Success 音效仅保留 Crisp Ding

- 「成功提示音 / Success sound」固定为「清脆叮声 / Crisp Ding」，不再提供其他成功音色的下拉选项。
- 旧版本曾保存的成功声音偏好不会再影响此音效。
- 音量、总声音开关、声音试听，以及警告、重复、错误的不同提示保留。
- 不修改 ERP、扫描、跨储位追踪、导出与本机/云端数据逻辑。


## V1.3.73 声音设置布局
成功提示音 Crisp Ding 与音量排在第一行；音效风格、试听结果、试听按钮在第二行。小屏幕自动换行，原有功能不变。


## V1.3.73
成功提示音、清脆叮声与音量文字/滑杆/百分比，在桌面及宽屏平板中排成同一行；窄屏时为保证可用性自动换行。其他音效设置和盘点功能不变。


## V1.3.74 嘈杂仓库清晰成功提示音
- 将固定的 Crisp Ding 强化为高辨识度短促叮声（约 0.25 秒）。
- 起音和中高频泛音更明显；加入动态压缩限制，降低高音量时失真可能。
- 保留声音开关、音量滑杆、试听、警告/重复/错误提示及全部 ERP/扫码/导出功能。
- App 音量不能突破设备扬声器和系统媒体音量上限；请同时将设备媒体音量调高。


## V1.3.77 清晰双声 / Clear Pulse

- 在 V1.3.74 基础上，将成功音效由金属清脆叮声改成双段圆润电子确认音（两次短音，共约 0.22 秒）。
- 一声较低、一声稍高，区别于原来的铃声，保留高辨识度与适当响度；不改变音量滑杆和试听操作。
- 重复、位置差异、错误提示与其他扫码、ERP、导出、跨储位、云端数据功能保持不变。
- 平板物理音量上限不受网页控制，应在实际仓库试听。


## V1.3.77 English UI translations
- Fixed untranslated English-mode text in Reports & Stock Take Management, including export notes, stage handoff notes, and footer.
- Chinese mode and all scan, ERP, tracking, and export logic remain unchanged.


## V1.3.77 Sound Settings English translation

Fixes the fixed Success sound name in English mode: “清晰双声 / Clear Pulse” now displays “Clear Pulse”. Chinese mode preserves its original label. Existing success audio, volume, scanner, ERP, reporting, and data persistence are unchanged.


## V1.3.79 English mode Clear Pulse fix
English mode now translates the fixed Success sound name '清晰双声 / Clear Pulse' to 'Clear Pulse'. Chinese mode keeps the bilingual label. This changes only the text translation, not the sound, inventory or reports.


## V1.3.79 成功提示音名称语言显示

- 中文模式的成功提示音名称仅显示「清晰双声」。
- English 模式的成功提示音名称显示「Clear Pulse」。
- 仅调整显示文字，音效及其他盘点功能保持不变。


## V1.3.80 三语界面（全系统）
- 简体中文：界面中英双语标签改为只显示中文，保留 ERP、QR、Excel、CSV 等技术名称。
- 繁體中文：新增语言选择，使用离线内置字词转换表，保持平板离线可用。
- English：维持独立英语映射。
- 涵盖所有页面、动态提示、弹窗及界面字段；ERP 与 QR 原始输入值不翻译。
- 语言切换及选择储存在当前浏览器，不影响盘点资料。


## V1.3.81 扫码页与全站静态英文注释三语言补全
- 中文模式：修复五个统计卡片下方的英文备注，改为中文。
- 中文模式：实际仓库、实际储位、快速切换货架与排位等字段改为中文。
- 繁体中文：自动对本次补充的简体显示进行繁体转换。
- English：保留原英文界面。ERP 导入数据、料号、批号、二维码以及盘点历史不参与 UI 文本转换。


## V1.3.82 页脚英文语言修正

- English 模式下页脚两行说明均显示完整英文。
- 页脚第一行采用不依赖版本号的翻译规则，避免未来升级后重新显示中文。
- 简体中文和繁體中文仍保留对应的页脚内容；不更改 ERP 或用户盘点数据。
