/* Stock Take V1.3.82: three-language UI, clean labels in each language. ERP data unchanged. */
(function(){
'use strict';
const KEY='tmc_stock_take_ui_lang_v1';
let lang='zh';
try{const saved=localStorage.getItem(KEY);lang=['zh','en','zh-Hant'].includes(saved)?saved:'zh';}catch(_){}
const raw = [
// V1.3.80: management and footer English-mode completeness.
['简体中文','Simplified Chinese'],
['繁體中文','Traditional Chinese'],
['本机／云端同步','Local / Cloud Sync'],
['导出 Excel 会结束当前 ERP 阶段，归档本阶段扫描记录，并在 ERP 导入页面清除旧文件名称；请先备份 JSON 并确认 Excel 已成功保存。导出 CSV 仅供查看，不结束阶段.','Exporting Excel finishes the current ERP stage, archives its scan history, and removes the previous file name from the ERP Import page. Back up your JSON data and confirm that the Excel file was saved successfully. Exporting CSV is for reference only and does not end the stage.'],
['导出 Excel 会结束当前 ERP 阶段，归档本阶段扫描记录，并在 ERP 导入页面清除旧文件名称；请先备份 JSON 并确认 Excel 已成功保存。导出 CSV 仅供查看，不结束阶段。','Exporting Excel finishes the current ERP stage, archives its scan history, and removes the previous file name from the ERP Import page. Back up your JSON data and confirm that the Excel file was saved successfully. Exporting CSV is for reference only and does not end the stage.'],
['导出四份 Excel 后即结束当前阶段，旧 ERP 文件名称不再显示；未找到的物料继续保留在跨储位追踪中。','Exporting the Excel workbook with four worksheets ends the current stage and removes the previous ERP file name. Unfound items remain in Cross-Location Pending Tracking.'],
['TMC Stock Take V1.3.82 · 本机模式仅存设备；登录云端后 ERP 与扫描数据存入 Supabase · 请定期导出 Excel/JSON 备份','TMC Stock Take V1.3.82 · Local mode stores data only on this device; in cloud mode, ERP and scan data are stored in Supabase. Export Excel/JSON backups regularly.'],
['本机模式数据不会自动同步到云端；云端模式必须联网，扫描保存失败时请重新扫描。旧版位置异常记录不会自动转为已盘点，需重新扫描或核查。','Local mode does not automatically sync with the cloud. Cloud mode requires an internet connection; rescan if a scan fails to save. Legacy location exceptions are not automatically marked as counted; rescan or verify them.'],
['↓ 导出 CSV','↓ Export CSV'],
['↻ 根据 ERP 填写 / Fill from ERP','↻ Fill from ERP'],
['ERP 值仅供预填，请确认实际位置后再扫描。','ERP values are suggestions only. Confirm the actual physical location before scanning.'],
['ERP 中有超过 20 个不同仓库或储位。为了避免遗漏，请手动填写本次实际盘点位置；系统不会自动确认。','This ERP report contains more than 20 unique warehouses or locations. Enter the physical positions to count manually; they will not be confirmed automatically.'],
['已根据当前 ERP 报表预填仓库和储位（仓库 ','Warehouse and locations have been prefilled from the current ERP report (' ],
[' 个，储位 ',' warehouses, '],
[' 个）。请核对实物位置后点击确认当前盘点位置。',' locations). Check their physical locations, then select Confirm Current Location.'],

['恢复误删的2笔','Restore 2 Deleted Items'],
['同料号和批号的 ERP 数量已改变，请先核对原始备份；未恢复记录。','The ERP quantity for the same part and lot has changed. Verify the original backup; no items were restored.'],
['请先切换到本机模式再恢复误删追踪记录。','Switch to Local mode before restoring deleted tracking items.'],
['没有找到这两笔已删除记录的标记；数据未更改。请检查原始 JSON 备份。','No deletion markers were found for these two items. No data changed. Check the original JSON backup.'],
['确认恢复以下误删的跨储位追踪记录？','Restore these accidentally deleted cross-location tracked items?'],
['只恢复追踪资料，不改变当前 ERP 统计及扫描历史。','Only tracking entries are restored. Current ERP totals and scan history remain unchanged.'],
['已恢复 ','Restored '],
[' 笔误删追踪记录，原 ERP 和扫码资料未改变。',' deleted tracking items. Existing ERP and scan data are unchanged.'],
['找不到可恢复的 ERP 库存资料；未更改盘点数据。','ERP source data for restoration was not found; no stock take data changed.'],
['恢复失败：','Restoration failed: '],
['旧 ERP 非追踪库存','Previous ERP - Not Tracked'],
['品名','Description'],
['ERP 数量 (KG)','ERP Qty (KG)'],
['扫描数量 (KG)','Scanned Qty (KG)'],
['当前没有新导入的 ERP 库存；之前保留的未盘点项目请查看下方跨储位追踪明细。','No new ERP inventory has been imported for this stage. View previously retained items in Cross-Location Pending Tracking below.'],
['之前未盘点项目独立保留在跨储位追踪中。可以开始扫描标签。','Previously pending items remain separate in Cross-Location Pending Tracking. You may start scanning.'],
['本阶段 ','Current stage '],
// V1.3.64: batch selection and delete in the pending tracker.
['确认将选中的 ','Move the selected '],
[' 笔追踪记录移到回收站？不会删除 ERP 库存或扫描记录。',' tracking entries to Recycle Bin? ERP inventory and scan history remain unchanged.'],
['已移到回收站 ','Moved to Recycle Bin: '],
[' 笔，可随时恢复。',' items. You can restore them later.'],
['移到回收站失败：','Failed to move tracking entries to Recycle Bin: '],
['回收站 / Recycle Bin','Recycle Bin'],
['回收站：','Recycle Bin: '],
['回收站暂无已删除记录','No deleted tracking records in Recycle Bin'],
['跨储位追踪回收站 / Recycle Bin','Cross-Location Tracking Recycle Bin'],
['已移除的追踪记录保存在这里。恢复后会重新参与追踪；只有永久删除才会清除回收站副本。','Removed tracking records are stored here. Restored records rejoin tracking; only permanent deletion removes the recycle-bin copy.'],
['全选回收站','Select All Deleted'],
['恢复已选','Restore Selected'],
['永久删除已选','Permanently Delete Selected'],
['删除时间','Deleted At'],
['永久删除必须二次确认。JSON 备份包含未永久清除的回收站资料。','Permanent deletion requires two confirmations. JSON backups include recycle-bin records that have not been permanently deleted.'],
['选择恢复记录','Select item for recovery'],
['确认恢复 ','Restore '],
[' 笔追踪记录？不会改变已有扫码记录。',' tracking entries? Existing scan history will remain unchanged.'],
['恢复失败：发现 ERP 数量不同的同一库存项目，请核对资料。','Cannot restore: an ERP row with the same identity has a different quantity. Verify the data.'],
['已从回收站恢复 ','Restored from Recycle Bin: '],
[' 笔追踪记录。',' tracking entries.'],
['永久删除选中的 ','Permanently delete the selected '],
[' 笔回收站记录？此操作无法从回收站撤销。',' recycle-bin entries? This cannot be undone in Recycle Bin.'],
['再次确认：永久删除后只能尝试从旧 JSON 备份恢复。确定继续？','Confirm again: permanently deleted records can only potentially be recovered from an earlier JSON backup. Continue?'],
['已永久清除 ','Permanently deleted '],
[' 笔回收站记录。',' recycle-bin entries.'],
['永久删除失败：','Permanent deletion failed: '],
['恢复旧版误删的2笔','Restore 2 Legacy Deleted Items'],
['全选当前筛选','Select All Filtered'],
['取消全选','Clear Selection'],
['已选择 ','Selected '],
[' 笔',' items'],
['删除已选','Delete Selected'],
['选择','Select'],
['选择追踪记录','Select tracked item'],
['确定移除已选择的 ','Remove the selected '],
[' 笔跨储位追踪记录？只删除追踪资料，不影响 ERP 库存及扫描记录。',' tracked items? Only the tracking register will be changed; ERP inventory and scan history remain unchanged.'],
['已移除 ','Removed '],
[' 笔追踪记录；ERP 库存与扫描记录保持不变。',' tracking entries. ERP inventory and scan history are unchanged.'],
['批量删除追踪记录失败：','Failed to remove selected tracking entries: '],
['只从跨储位追踪明细删除此项？ERP 库存和扫码记录不会删除。','Remove this item from cross-location tracking only? ERP inventory and scan history will not be deleted.'],
['追踪记录已移除；ERP 库存与扫描记录保持不变。','Tracking entry removed. ERP inventory and scan history are unchanged.'],
['删除追踪记录失败：','Failed to remove tracking entry: '],
['删除','Delete'],
['操作','Action'],
['连续 2D 扫描（自动锁定输入）','Continuous 2D Scanning (Keep Input Focused)'],
['扫描输入已就绪','Scanner input ready'],
['手动输入模式','Manual input mode'],
['本阶段新导入的 ERP 库存统计（不包含之前保留的未盘点库存）','Current imported ERP report only (previously carried pending items excluded)'],
['本阶段完成率 ','Current stage completion '],
// V1.3.64 dedicated management page
['报表与盘点管理','Reports & Stock Take Management'],
['导出报表、备份与恢复资料，并完成当前储位交接','Export reports, back up or restore data, and finish the current location.'],
['报表导出与资料管理','Report Export & Data Management'],
['清空盘点及恢复备份会影响现有资料，请先确认已保存所需备份。','Clearing stock take data or restoring a backup can affect existing records. Save the necessary backups first.'],

['原保留未盘点','Originally Pending'],
['后来已找到','Found in Later Locations'],
['仍未找到','Still Not Found'],
['查看追踪明细','View Tracking Details'],
['收起追踪明细','Hide Tracking Details'],
['跨储位未盘点追踪明细','Cross-Location Pending Tracking'],
['跨储位未盘点追踪','Cross-Location Pending Tracking'],
['只显示从之前储位保留下来的库存，成功扫描后记录新找到的实际储位。','Shows only items carried over from previous locations. Successful scans record where they were later found.'],
['追踪状态筛选','Filter Tracking Status'],
['全部追踪','All Tracked Items'],
['已找到','Found'],
['原 ERP 储位','Original ERP Location'],
['后来找到的储位','Newly Found Location'],
['标签编号','Label No.'],
['找到时间','Found At'],
['追踪状态','Tracking Status'],
['没有符合筛选的追踪项目','No tracked items match this filter'],
['显示追踪记录：','Tracking records: '],

['完成当前储位，保留未盘点库存','Finish Location & Keep Pending Items'],
['先导出四份 Excel 报表，再只保留未盘点项目；下次扫描成功会在未盘点追踪表记录实际找到的储位。','Export four Excel worksheets, then keep only pending items. Successfully scanned items will appear in PendingTracking with their found location.'],
['↓ 导出并保留未盘点','↓ Export & Keep Pending'],
['所有 ERP 项目已盘点，没有可转到下一储位的未盘点记录。','All ERP items are counted; no pending items to carry forward.'],
['新报表与保留库存有相同料号、仓库、储位及批号，但数量不同。请核对后再导入。','New ERP report conflicts with carried inventory on the same part, warehouse, location and lot but has a different quantity. Verify before importing.'],
['交接完成：只保留未盘点库存。可设置下一储位或上传下一份 ERP 报表；未盘点追踪表会记录找到的实际位置。','Handoff complete: only pending inventory is retained. Set the next location or import its ERP report. PendingTracking will show found locations.'],
['交接失败，原数据未主动清除：','Handoff failed; existing data were not deliberately cleared: '],
['Excel 导出失败；原盘点资料未清空。','Excel export failed; existing stock take remains unchanged.'],
['将导出四份工作表的 Excel，并建立只保留未盘点库存的新盘点阶段。原阶段的已完成记录保存在本次 Excel 中，云端旧阶段也保留在历史任务里。请确保备份成功后再继续。','Export four Excel worksheets and start a new phase containing only pending ERP items. Completed scans remain in the exported workbook, and cloud batches are retained as previous tasks. Continue after confirming your backup.'],
['新储位报表将与之前保留的未盘点库存合并；当前扫描记录将存入旧阶段（本机为备份历史，云端为旧批次）。请先导出 Excel／JSON 备份。确定继续？','The new location ERP report will be merged with carried pending inventory. Current scans will be archived in the prior phase. Export an Excel/JSON backup before continuing.'],
['已下载 Excel 文件，内含四个工作表（含未盘点追踪）。请直接用表格软件打开，不要解压。','Excel (.xlsx) downloaded with four worksheets, including PendingTracking. Open in Microsoft Excel or Excel Online; do not unzip.'],
// V1.3.64 safe location handoff, current scan progress persists across locations.
['完成当前储位并开始下一储位','Finish Current Location & Start Next'],
['导出目前累计盘点结果，保留已完成的标签及未盘点项目，再设置下一储位。','Export cumulative results, retain counted labels and remaining inventory, then set the next location.'],
['↓ 导出并切换下一储位','↓ Export & Move to Next Location'],
['不会清空 ERP 或扫描历史。未盘点表示整份 ERP 报表中尚未找到对应的有效标签，并不代表当前储位缺货。','ERP and scan history are not cleared. Not Counted means no valid label has been matched in the overall ERP task; it does not mean stock is missing from the current location.'],
['本位置已计入标签：','Counted labels at this location: '],
['整体已完成：','Overall completed: '],
['请先确认实际仓库及储位。','Confirm the actual warehouse and location first.'],
['请先导入 ERP 并确认当前盘点位置','Import an ERP report and confirm the current physical location first.'],
['请先完成或取消待选择的 ERP 库存项目','Complete or cancel the pending ERP inventory selection first.'],
['将导出当前累计盘点 Excel，并切换到下一储位设置。现有 ERP 及所有扫描记录都会保留，未盘点项目也不会被删除。确定继续？','Export the cumulative stock take Excel and proceed to the next physical location. ERP inventory, all scan history and pending rows will be kept. Continue?'],
['Excel 未能导出；储位不会切换。','Excel export failed; the current location will remain selected.'],
['Excel 已导出。请设置并确认下一储位；已有盘点记录已保留。','Excel exported. Set and confirm the next location; all previous scans have been retained.'],
['规格 Specification','Specification'],
['点击按此栏排序，再点一次反向排序','Click to sort this column; click again to reverse'],

['无批号','No Lot'],['未找到有效资料：请检查品名、料号、仓库、储位和数量。批号可以留空。','No valid rows found. Check Description, Part No., Warehouse, Location and Quantity. Lot No. may be empty.'],['未辨识到 ERP 栏位。请检查报表标题是否包含料号、仓库、储位及库存数量','ERP columns were not detected. Check that the headers include Part No., Warehouse, Location and Stock Quantity.'],['批號 Lot (ERP)','Lot No. (ERP)'],['QR Lot (reference)','QR Lot (reference)'],
['扫码净重位数 / QR weight decimals','QR weight decimals'],
['自动识别 / Auto','Auto detect'],
['三位小数 / 3 decimals','3 decimal places'],
['六位小数 / 6 decimals','6 decimal places'],
['ERP 无匹配','No ERP Match'],
['数量不符','Quantity Mismatch'],
// V1.3.64: English fixes plus UI cleanup controls.
['✓ Racking / Row 切换成功','✓ Racking / Row switched successfully'],
['当前 ','Current '],
['。之后扫描使用新备注，之前记录不变。','. Future scans will use the new notes; previous records remain unchanged.'],
['请先完成或取消待选择的 ERP 库存项目，再更换 Racking / Row','Complete or cancel the pending ERP inventory selection before changing Racking / Row.'],
['实际仓库或储位尚未确认。请先到 ERP 导入页面确认位置','The actual warehouse or location has not been confirmed. Please confirm it on the ERP Import page first.'],
['请先在 ERP 导入页面确认实际仓库和储位','Please confirm the actual warehouse and location on the ERP Import page first.'],
['已切换 Racking ','Switched Racking '],
['实际记录多个仓库：','Multiple actual warehouses: '],
['；未指定唯一仓库，净重只计一次','; no single warehouse has been assigned, so the net weight is counted only once'],
['不在实际仓库清单 ',' is not in the actual warehouse list '],
['ERP 导入页面','ERP Import page'],
['实际仓库和储位','actual warehouse and location'],
['显示','Show'],
['重复记录','Duplicates'],
['重复扫描','Duplicate Scan'],
['异常 / 重复','Duplicates'],
['已直接下载一个 Excel (.xlsx) 文件，内含 4 个工作表。请用 Microsoft Excel 或 Excel Online 打开，不要解压。','Excel (.xlsx) downloaded with 4 worksheets. Open it in Microsoft Excel or Excel Online; do not unzip.'],
['已直接下载一个 Excel (.xlsx) 文件，内含 3 个工作表。请用 Microsoft Excel 或 Excel Online 打开，不要解压。','Excel (.xlsx) downloaded with 3 worksheets. Open it in Microsoft Excel or Excel Online; do not unzip.'],
['隐藏','Hide'],
["例如 A001, B002, L002","e.g. A001, B002, L002"],
["TMC Stock Take V1.3.65 · 本机模式仅存设备；登录云端后 ERP 与扫描数据存入 Supabase · 请定期导出 Excel/JSON 备份","TMC Stock Take V1.3.65 · Local mode stores data only on this device; after signing in to the cloud, ERP and scan data are stored in Supabase · Export Excel/JSON backups regularly."],
["上传的 ERP 报表找不到料号 ","Part No. not found in the imported ERP report: "],
[" / 批号 "," / Lot No. "],
["；本次未盘点。","; this scan was not counted."],
["ERP 中有此料号，但无批号 ","This Part No. exists in ERP, but the Lot No. was not found: "],
["ERP 数量不一致 / QUANTITY MISMATCH：QR ","ERP quantity mismatch: QR "],
["。ERP 对应品名、批号与单笔数量：",". ERP description, lot number and single-row quantity: "],
["。不能累计重量，也不能判定完成。",". Weights cannot be combined; this item is not complete."],
["所选 ERP 记录的品名/批号/数量不符合标签，无法计入。","The selected ERP row does not match the label description, lot number or quantity; it cannot be counted."],
["这笔 ERP 库存项目已经完成盘点，不可用另一张标签再次计入。","This ERP inventory row is already complete; another label cannot be counted against it."],
["符合品名、批号和数量的 ERP 库存项目已经完成盘点。请检查是否重复扫描。","The ERP inventory row matching this description, lot number and quantity has already been counted. Check for duplicate scans."],
[" 笔相同料号、批号与单笔数量的 ERP 记录。为避免误分配，须选择正确 ERP 仓库和储位。"," ERP rows with the same part number, lot number and individual quantity. Select the correct ERP warehouse and location to prevent misallocation."],
["品名/批号/净重符合 ERP","Description, lot number and net weight match ERP"],
["；本次未计入有效盘点。","; this scan has not been included in the valid stock take."],
["；本次未计入，请重新扫描。","; this scan was not counted. Please rescan."],
["标签 ","Label "],
[" 已盘点，重量不会重复计入"," is already counted; its weight will not be counted again"],
[" 已有盘点记录，重量不会重复计算"," is already counted; its weight will not be counted again"],
["本张标签尚未计入。","This label has not been counted."],
["无法找到对应 ERP 项目","No matching ERP inventory row found"],
["同样品名、批号、数量出现多个 ERP 项目","Multiple ERP rows have the same description, lot number and quantity"],
["⚠ 请选择准确的 ERP 项目","⚠ Select the correct ERP inventory row"],
["本次尚未计入；需要人工确认同数量不同储位的 ERP 行。","Not counted yet; manually select the ERP row for the correct location."],
["请输入实际仓库和至少一个实际储位","Enter the actual warehouse and at least one actual location"],
[" 个 ERP 比对储位）。手动 Racking / Row 不参与数量或位置核对。"," ERP comparison locations). Manual Racking / Row do not affect quantity or location matching."],

// V1.3.15: exact translation for the dynamically rendered confirmed-location line
['。Racking / Row 仅记录，不参与盘点核对或计重。','. Racking / Row are for record-keeping purposes only and are not included in stock take verification or weight calculations.'],
// V1.3.12: exact text for the position prompt; no mixed-language fragments
["请先填写实际仓库（Actual Warehouse）及实际储位（Actual Location）；Racking / Row 为选填。完成后点击「确认当前盘点位置」。","Enter the Actual Warehouse and Actual Location. Racking and Row are optional. Click Confirm Current Location."],
// V1.3.12 — complete English coverage, especially visible text and dynamic statuses
["· 云端数据可在已登录设备之间同步；网络不可用时不会保存扫描。","· Cloud data syncs across signed-in devices; scans cannot be saved while offline."],
["待盘点 / 未符合","Pending / Not Matched"],
["实盘位置","Actual Stock Location"],
["盘点总览","Stock Take Summary"],
["请先导入报表","Please import an ERP report first"],
["本机模式 · 如需手机电脑同步，请配置云端连接。","Local mode · Configure cloud sync for PC and phone."],
["ERP 匹配需复查","ERP match needs review"],
["云端已保存标签，但当前 ERP 无对应库存项目，请核查。","Scan saved in the cloud, but the current ERP report has no matching inventory row. Please verify."],
["⚠ 扫描待核对 / SCAN EXCEPTION","⚠ Scan requires review"],
["Label ","Label "],
[" 已有盘点记录，重量不会重复计算"," has already been counted; net weight will not be counted twice"],
["请先确认当前实际位置","Confirm your current actual stock location first"],
["手动 Racking / Manual Racking（可选）","Manual Racking (optional)"],
["手动 Row / Manual Row（可选）","Manual Row (optional)"],
["☁ 电脑 ↔ 手机实时同步 / PC ↔ Phone Live Sync","☁ PC ↔ Phone Live Sync"],
["⚙ 配置 / Setup","⚙ Setup"],
["↻ 刷新 / Refresh","↻ Refresh"],
["本机模式 / Local Mode","Local Mode"],
["连接云端 / Connect","Connect to Cloud"],
["首次连接：请先建立 Supabase 项目，在 SQL Editor 执行随附的 SQL，然后填写 Project URL 和 Publishable Key。请勿使用 secret 或 service_role key。","First-time setup: Create a Supabase project, run the included SQL in the SQL Editor, then enter your Project URL and publishable key. Do not use a secret or service_role key."],
["电脑和手机请使用 ","Use the "],
["同一个邮箱账号","same email account"],
[" 登录，才能看到同一份 ERP 与扫描记录。"," on PC and phone to access the same ERP report and scan history."],
["Email / 邮箱","Email"],
["Password / 密码（至少 8 位）","Password (at least 8 characters)"],
["Password / 密码","Password"],
["登录 / Sign In","Sign In"],
["注册 / Sign Up","Sign Up"],
["注册后如需邮箱验证，请先确认邮件，再登录。If confirmation email is required, verify it first.","If email verification is required, confirm your email before signing in."],
["注册后如需邮箱验证，请先确认邮件，再登录。","If email confirmation is required, verify your email before signing in."],
["退出云端 / Sign Out","Sign Out"],
["· 云端数据可在已登录设备之间同步；网络不可用时不会保存扫描。 / Data syncs across signed-in devices; scans do not save while offline.","· Cloud data syncs across signed-in devices; scans cannot be saved while offline."],
["严格对照已上传 ERP：一张 QR 标签按料号找到 ERP 品名，批号与该笔库存数量必须相符才算完成。不同标签净重","Strict ERP matching: identify the item description by QR part number. The lot number and this label’s net weight must exactly match one ERP inventory row. Net weights from different labels are "],
["不累计","not added together"],
["；旧 QR 仓库、储位仅作参考。","; old warehouse and location information on QR labels is for reference only."],
["逐笔显示 ERP 库存数量与独立标签重量；不累计","Compare each ERP inventory line with one QR label weight; no weight aggregation"],
["逐笔显示 ERP 库存数量与独立标签重量；","Compare each ERP inventory line with a single QR label weight; "],
["请先导入 ERP 报表","Please import an ERP report first"],
["请先导入 ERP 报表，并确认实际盘点位置。","Import an ERP report and confirm the actual stock location before scanning."],
["暂无扫描记录","No scan records yet"],
["TMC Stock Take V1.3.15 · 本机模式仅存设备；登录云端后 ERP 与扫描数据存入 Supabase · 请定期导出 Excel/JSON 备份","TMC Stock Take V1.3.15 · Local mode saves only to this device; in cloud mode, ERP and scan data are stored in Supabase · Export Excel/JSON backups regularly"],
["本机模式数据不会自动同步到云端；云端模式必须联网，扫描保存失败时请重新扫描。旧版位置异常记录不会自动转为已盘点，需重新扫描或核查。","Local data does not sync automatically. Cloud mode requires an internet connection; rescan failed saves. Legacy location exception records remain uncounted until rescanned or verified."],
["Racking (手动)","Racking (manual)"],
["Row (手动)","Row (manual)"],
["Racking（手动备注）","Racking (manual note)"],
["Row（手动备注）","Row (manual note)"],
[" (备注)"," (note)"],
["仅用于现场记录，不参与 ERP 仓库/储位、品名、批号和净重比对；也不影响盘点数量。","For on-site records only. Does not affect ERP matching, quantity verification or the stock take count."],
["Manual Racking（可选）","Manual Racking (optional)"],
["Manual Row（可选）","Manual Row (optional)"],
["云端尚未导入 ERP 报表","No ERP report has been imported to the cloud"],
["云端模式不直接恢复 JSON，请先退出云端并在本机模式恢复。","JSON backup cannot be restored in cloud mode. Sign out and restore it in local mode."],
["需复核","Review Required"],
["人工选择 ERP 项目；","ERP row selected manually; "],
["ERP 品名 ","ERP description "],
["、批号 ","; lot "],
["、单笔数量 ","; single-row quantity "],
[" KG 符合 QR"," KG matches QR"],
["品名：","Description: "],
["批号：","Lot: "],
["；ERP 与实际位置另行记录差异（不影响数量匹配）。","; ERP vs physical location discrepancy recorded separately (does not affect quantity matching)."],
["✓ 完成 / MATCH · ERP 单笔数量符合","✓ COMPLETED / MATCH · Exact ERP quantity match"],
["⚠ 云端扫描未保存","⚠ Cloud scan not saved"],
["。请检查网络并重新扫描，避免遗漏。"," Check your connection and rescan to avoid missing an item."],
["云端保存失败：","Cloud save failed: "],
["⚠ ERP 核对未通过","⚠ ERP verification failed"],
["；本次未计入有效盘点。","; this scan has not been counted."],
["✗ ERP 数量不符 / QUANTITY MISMATCH","✗ ERP quantity mismatch"],
["标签 ","Label "],
["差异 ","Difference "],
["已完成盘点，重量不会重复计算"," already counted; weight will not be counted twice"],
["数据资料不完整","Incomplete data"],
["云端 ERP 报表已导入","Cloud ERP report imported"],
["已同步到云端，可以从手机登录同一账号进行盘点。","Synced to the cloud. Sign in with the same account on your phone to start counting."],
["云端导入失败：","Cloud import failed: "],
["多实际储位","Multiple Actual Locations"],
["已确认实际位置","Actual location confirmed"],
["例如 Rack A / R01","e.g. Rack A / R01"],
["例如 01 / Row 3","e.g. 01 / Row 3"],
["例如 2A1, 2A1-01, 2A1-02","e.g. 2A1, 2A1-01, 2A1-02"],
["已盘点 · 位置差异","Counted · Location Variance"],
["严格单笔匹配","Exact Single-Label Match"],
["完成率 ","Completion "],
["状态筛选","Filter by status"],
["扫描记录筛选","Filter scan history"],
["语言","Language"],
// V1.3.10 scan-page quick switch, manual only
['↔ 快速切换 Racking / Row','↔ Quick Switch Racking / Row'],
['同一个 Warehouse / Location 下换货架或排位，不需要返回 ERP 导入','Change rack and row without returning to ERP Import'],
['尚未确认位置','Location not confirmed'],
['位置未确认','Location not confirmed'],
['待确认切换','Switch not confirmed'],
['当前位置已确认','Location confirmed'],
['Racking（手动备注）','Racking (manual note)'],
['Row（手动备注）','Row (manual note)'],
['✓ 确认切换 / Confirm Switch','✓ Confirm Switch'],
['请先在 ERP 导入页面确认实际仓库和储位。','Confirm warehouse and actual location in ERP Import first.'],
['⚠ 备注尚未确认，扫描已暂停。','⚠ Unconfirmed notes; scanning paused.'],
['当前已确认位置：','Currently confirmed location: '],
['✓ 当前扫描位置：','✓ Current scan location: '],
['Racking / Row 仅作为现场备注，不参与 ERP 匹配和数量计算；切换只影响后续扫描，历史记录不变。','Racking / Row are reference only; switching affects future scans, not ERP matching, quantity calculations, or previous records.'],

['手动 Racking / Manual Racking（可选）','Manual Racking (optional)'],
['手动 Row / Manual Row（可选）','Manual Row (optional)'],
['仅用于现场记录，不参与 ERP 仓库/储位、品名、批号和净重比对；也不影响盘点数量。','Reference only. Does not affect ERP matching or stock quantity calculations.'],
['手动备注（不参与核对）：','Manual notes (not compared):'],
['实际位置或 Racking / Row 备注尚未确认，请先点击确认当前盘点位置','Confirm the actual location and manual Racking / Row notes before scanning'],
['实际位置或手动 Racking / Row 已改变，请重新确认后扫描；历史记录不变。','Actual location or manual Racking / Row changed. Reconfirm before scanning; history is unchanged.'],


// V1.3.7 scan-page inventory metrics
['云端同步','Cloud Sync'],['ERP 导入','ERP Import'],['扫码盘点','Scan & Count'],['扫描记录','Scan History'],['声音设置','Sound Settings'],
['云端连接与账号','Cloud Connection & Account'],['电脑与手机共用盘点数据','Share stock take data across PC and phone'],
['ERP 导入与实际位置','ERP Import & Actual Locations'],['导入报表、设置实际储位并导出报表','Import ERP, confirm actual locations and export reports'],
['扫码与 ERP 盘点比对','Scan & ERP Reconciliation'],['扫描 QR 并实时查看盘点进度与 ERP 数量','Scan QR labels and view inventory progress in real time'],
['查看标签记录与异常，必要时删除错误扫描','Review scan history and exceptions; delete incorrect scans if needed'],
['扫码声音设置','Scan Beep Settings'],['调整扫描提示音、音效与音量','Adjust scan alert style and volume'],
['盘点资料管理 / Inventory Data','Inventory Data Management'],['导入 ERP、导出 Excel/CSV、备份与恢复盘点资料。','Import ERP, export Excel/CSV and manage JSON backups.'],
['已确认 ERP 和实际位置？下一步开始扫描标签。','ERP and actual location confirmed? Start scanning labels.'],
['开始扫码 / Start Scanning','Start Scanning'],
['声音设置只影响当前设备。手机静音或媒体音量过低时，可能听不到提示音。','Sound settings apply to this device only. Silent mode or low media volume may mute beeps.'],
['← 返回扫码 / Back to Scan','← Back to Scan'],

['⚠ 同一料号与批号对应多个 ERP 储位 / Select ERP Row','⚠ Multiple ERP racks for the same part/lot — select a row'],
['QR 标签上的旧仓库、旧储位不参与比对。请核对实物对应的 ERP 库存项目；选择后只计入一次，不用重新扫码。','Old warehouse/rack on QR are only references. Confirm which ERP row this item belongs to. It will count once; no rescan needed.'],
['选择并计入 / Count here','Select & Count'],['取消 / Cancel','Cancel'],

['ERP × 实际位置（QR 仅供识别）','ERP × Actual Locations (QR for ID only)'],

['扫码提示音 / Beep sound','Beep sound'],['♫ 试听 / Test','♫ Test Beep'],
['成功、位置差异、重复和错误分别提示','Different sounds for success, location variance, duplicate and error'],
['音效风格 / Beep style','Beep style'],['清脆 / Crisp','Crisp'],['扫描枪 / Scanner','Scanner'],['柔和 / Soft','Soft'],
['清晰双声 / Clear Pulse','Clear Pulse'],['清晰双声','Clear Pulse'],
['成功提示音 / Success sound','Success sound'],['柔和双音 / Gentle chime','Gentle chime'],['双声叮 / Double ding','Double ding'],['短提示音 / Short beep','Short beep'],['原有声音 / Original','Original'],
['音量 / Volume','Volume'],['试听结果 / Test result','Test result'],['成功 / Success','Success'],['位置差异 / Variance','Location variance'],['重复 / Duplicate','Duplicate'],['错误 / Error','Error'],
['↓ 导出 Excel (.xlsx)','↓ Export Excel (.xlsx)'],
['已盘点标签','Counted Labels'],['QR 标签（仅参考）','QR Label (reference only)'],
['QR 仓库和储位仅供记录，不参与比对','QR warehouse and rack are recorded for reference only, not compared'],
['QR 标签旧仓库/储位仅作记录','Old QR warehouse/location recorded for reference'],
['料号、批号符合 ERP，实物位置与 ERP 一致；QR 标签旧仓库/储位仅作记录','Part and lot match ERP, physical location matches. QR location is only a reference'],
['已盘点·位置差异','Counted · Location Variance'],['已盘点·多储位','Counted · Multiple Racks'],
['旧版位置差异·待复盘','Legacy Location Issue · Rescan'],
['同料号及批号在 ERP 的多个储位均出现在实际位置清单中，无法确定该标签归属：','Part / Lot match several ERP rack rows in the actual group; cannot assign this label: '],
['ERP 同料号/批号存在多个库存项目，实际位置未能唯一确定：','Multiple ERP rows have the same part and lot and cannot be uniquely identified from the physical location: '],
['。请缩小实际储位范围后重扫。','. Confirm a specific actual location and rescan.'],
['。请先核对再重扫。','. Verify then rescan.'],
['ERP 仓库 ','ERP warehouse '],[' ≠ 实际仓库 ',' ≠ actual warehouse '],
[' 与实际位置 ',' differs from actual locations '],[' 不一致',''],
['；本张标签尚未指定唯一实际储位，重量只计一次','; exact physical rack is not assigned for this label; net weight counted once'],
['✓ COUNTED · ERP 位置差异 / LOCATION VARIANCE','✓ COUNTED · ERP LOCATION VARIANCE'],
['✓ COUNTED · 多储位待确认 / MULTIPLE LOCATIONS','✓ COUNTED · MULTIPLE LOCATIONS TO REVIEW'],
['✓ COUNTED · 数量完成','✓ COUNTED · Quantity completed'],['✓ COUNTED · 已计入盘点','✓ COUNTED · Scan saved'],
['⚠ COUNTED · 数量超出','⚠ COUNTED · Quantity exceeded'],
['⚠ ERP 项目无法唯一对应','⚠ Ambiguous ERP record'],
['；已计入盘点，储位调整请另行核查。','; counted, ERP location requires follow-up.'],
['；已计入盘点，具体储位需人工核对。','; counted, exact physical rack requires verification.'],
['实际记录多个储位：','Physical locations: '],
['按 QR 的「料号 + 批号」识别 ERP 项目，重量每标签计一次；只比对 ERP 与实际位置。QR 标签的旧仓库/储位不参与匹配。实物已找到但有位置差异，仍计入已盘点并单独列出待调整。','Identify ERP by QR part and lot; count one weight per label. Compare only ERP versus actual location. QR warehouse and rack are historical references, not match criteria. Counted location differences are listed for ERP adjustment.'],
['只比对 ','Only compare '],['ERP 仓库/储位','ERP warehouse / rack'],[' 与 ',' with '],['实际仓库/储位','actual warehouse / rack'],
['。QR 标签仓库/储位可能是旧位置，仅保存作参考，不影响盘点计重。实际有多个储位时整组保存、重量只计一次，但不能自动指定到其中某一个储位。','. The QR warehouse and rack may be outdated, so they are recorded for reference and do not block counting. Multi-rack groups preserve the whole list and count weight once, without assigning it to one precise rack.'],
['导入 ERP → 确认实际位置 → 扫描 QR（识别料号/批号/重量）→ ERP 与实际位置核查','Import ERP → Confirm actual location → Scan QR part/lot/weight → Compare ERP with actual'],

['ERP 数量为完成盘点的判断标准：累计扫描重量低于 ERP 数量显示「数量不足」，相等才显示「完成」，超出则显示「超出」。旧 QR 储位仅作参考。','ERP quantity determines completion. Below ERP quantity: Short; exact match: Completed; above ERP quantity: Over. Old QR rack is for reference only.'],
// V1.3.8 exact ERP single-row matching (NO summation)
['数量不符','Quantity Mismatch'],
['旧记录需复核','Old Record: Review Required'],
['同样品名、批号、数量出现多个 ERP 项目','Multiple ERP Rows with the Same Description, Lot and Weight'],
['选择实际对应的 ERP 库存行；不同标签重量不能累计。QR 仓库/储位不参与匹配。','Select the exact ERP inventory row. Do not combine weights from separate labels. Printed QR warehouse/location are ignored.'],
['本次尚未计入；需要人工确认同数量不同储位的 ERP 行。','Not counted yet: choose the matching ERP row when locations differ.'],

// V1.3.8 ERP quantity check: do not show complete until scan total equals ERP.
['数量符合 · 完成 / MATCH','Quantity Match · Completed'],


['ERP 数量核对','ERP Quantity Verification'],


// V1.3.2 location verification + scan sound
['实际储位 / Actual Racking No. (multiple allowed) *','Actual Racking No. (multiple allowed) *'],
['可同时输入多个实际储位，以逗号、分号或换行分隔。每张标签的净重只记一次。','Enter several actual rack locations separated by commas, semicolons or line breaks. Weight counts once per label.'],
['确认实际仓库及一个或多个占用储位；连续扫描时会保留整组储位','Confirm the warehouse and all occupied rack positions; consecutive scans retain the group'],
['可同时记录多个实际储位。必须先确认整组位置再扫描；更换储位后重新确认。','Multiple actual locations are supported. Confirm the entire location group before scanning; reconfirm after changing it.'],
['只有 ERP、QR、实际仓库和单一储位完全一致才会计入有效重量。多实际储位会保留详细清单并标记异常，防止自动认定正确或多计重量。','Only one fully matching physical rack location counts as valid weight. Multiple actual racks are recorded as an exception; weights are never multiplied.'],
['只有三方一致且实际位置唯一的标签会累计重量；多实际储位会单独记录并提示核对，不会拆分或重复计算标签重量。','Only exact three-way matches with a single physical location count toward ERP weight. Multiple occupied racks are recorded for review, without splitting or repeating the label weight.'],
['ERP 储位在实际清单中','ERP location found in actual list'],['QR 储位在实际清单中','QR location found in actual list'],['额外实际储位','Other physical locations'],['是','Yes'],['否','No'],
['多位置需人工确认，不能自动视为单一位置 MATCH','Multiple physical locations need review; they cannot be treated as one MATCH'],
['请先填写实际仓库和至少一个实际储位，再点击确认位置','Enter Actual Warehouse and at least one rack location, then confirm'],
['实际位置尚未确认，请先确认当前实际储位清单','Confirm the current physical rack list before scanning'],
['请输入实际仓库和至少一个实际储位','Enter Actual Warehouse and at least one rack location'],
['实际储位最多 20 个；如需更多，请分开记录并核对','Maximum 20 actual locations per label; split and verify if there are more'],
['实际储位格式不正确，请使用编号并以逗号或换行分隔','Invalid rack location. Use location codes separated by commas or line breaks'],
['仓库编号格式不正确','Invalid warehouse code'],
['已记录多个实际储位','Multiple physical locations recorded'],
['已有盘点记录，重量不会重复计算','already scanned; weight will not be counted again'],
['仓库：ERP ','Warehouse: ERP '],['仓库：QR ','Warehouse: QR '],['储位：ERP ','Location: ERP '],[' ≠ QR ',' ≠ QR '],[' ≠ 实际 ',' ≠ Physical '],
['ERP 储位 ','ERP location '],['QR 储位 ','QR location '],[' 未在实际位置清单中找到（同仓库比对）',' not found in the physical location list (same-warehouse check)'],
['实际记录多个储位：','Multiple actual rack locations: '],['；多位置需人工确认，不能自动视为单一位置 MATCH','; multiple physical locations require manual review and cannot be treated as a single-location MATCH'],
['额外实际储位：','Additional actual locations: '],['；','; '],
['⚠ 实际位置清单已改变，请重新确认后扫描；历史记录不变。','⚠ Physical location list changed. Confirm it before scanning. Scan history is unchanged.'],
['当前盘点位置：','Current physical location: '],[' 个储位',' rack locations'],
['。每张标签只记录一次净重；换位置时请重新确认。','. Count net weight once per label. Reconfirm when changing locations.'],
['（',' ('],['个储位）。扫描时每张标签只计算一次重量。',' rack locations). Weight counted once per label.'],

['ERP 同料号/批號存在多个位置，标签与实际储位清单指向不同 ERP 项目：','ERP contains multiple locations; QR and physical list indicate different ERP entries: '],

// Top-level UI and actions
['⬇ 安装 App','⬇ Install App'],
['仓库库存盘点','Warehouse Stock Take'],
['导入 ERP 报表 → 设置实际盘点位置 → 扫描标签 QR → 三方自动比对','Import ERP report → Confirm physical location → Scan label QR → Three-way comparison'],
['↓ 导出 Excel','↓ Export Excel'],['↓ 导出 CSV','↓ Export CSV'],['↓ JSON 备份','↓ JSON Backup'],['↑ 恢复 JSON','↑ Restore JSON'],
['清空盘点','Clear Stock Take'],
['ERP 库存项目','ERP Inventory Items'],['已完成盘点','Completed Items'],['待盘点 / 数量不足','Pending / Short Quantity'],['异常 / 数量超出','Exceptions / Excess Quantity'],['三方匹配标签','Three-Way Matched Labels'],
['① 导入 ERP 库存报表','① Import ERP Inventory Report'],['载入图片示例','Load Sample Data'],
['选择 ERP Excel (.xlsx) 或 CSV 报表','Select ERP Excel (.xlsx) or CSV File'],
['支持料件編號、品名、規格、倉庫編號、儲位、批號、庫存數量、庫存單位','Supported columns: Part No., Description, Specification, Warehouse, Location, Lot No., Stock Quantity and Unit'],
['确认报表栏位对应 / Column Mapping','Confirm Column Mapping'],['自动辨识后可以自行调整','Automatically detected; you can adjust the mappings'],
['确认导入报表','Confirm Import'],['取消','Cancel'],['尚未导入报表','No ERP report imported'],
['先匹配「料号 + 批号」，再将 ERP、QR 标签和实际盘点仓库 / 储位三方核对。只有三方一致的标签会累计重量；无法唯一确认 ERP 项目时会显示异常，不会随意分配给某个储位。','First match Part No. + Lot No., then compare ERP location, QR label location and confirmed physical location. Only three-way matches count toward scanned weight. Ambiguous ERP records are flagged rather than allocated to the wrong location.'],
['确认一个或多个实际仓库及占用储位；每张标签只计重一次','Confirm one or more actual warehouses and rack positions; each label counts once'],['② 设置实际盘点位置','② Confirm Physical Stock Location'],
['先确认目前站在哪个仓库和货架，再连续扫描该位置的物料标签','Confirm the current warehouse and rack before scanning labels at this location'],
['尚未设置','Not Set'],['实际仓库 / Actual Warehouse (multiple allowed) *','Actual Warehouse (multiple allowed) *'],['实际仓库 / Actual Warehouse *','Actual Warehouse *'],['实际储位 / Actual Racking No. *','Actual Racking No. *'],
['✓ 确认当前盘点位置','✓ Confirm Current Location'],
['未确认实际位置之前，无法扫描标签。确认后会持续沿用，直到你更换储位。','You must confirm the physical location before scanning. The confirmed location stays active until you change it.'],
['比对三个来源：','Compare three sources: '],['ERP 报表位置','ERP location'],['标签 QR 位置','QR label location'],['仓库人员确认的实际位置','physical location confirmed by warehouse staff'],
['。三方全部相符才计算有效盘点重量。任何位置不一致都会存入异常记录，不会自动修改 ERP 库存。','. Only a complete three-way location match counts as valid weight. Location mismatches are recorded as exceptions; ERP stock is never changed automatically.'],
['③ 扫描实物 QR 标签','③ Scan Physical QR Label'],['开启相机扫描','Start Camera Scan'],['关闭相机','Stop Camera'],['等待扫描 QR Code','Ready to Scan QR Code'],
['手机相机、扫描枪、手动输入或上传标签照片','Phone camera, scanner, manual entry or QR label photo'],
['手动输入 / 2D Scanner Input','Manual / 2D Scanner Input'],['确认扫描','Confirm Scan'],['从照片读取 QR','Scan QR from Photo'],['试扫示例标签','Try Sample Label'],['撤销上一笔','Undo Last Scan'],
['准备就绪','Ready'],['请先导入 ERP 报表，并确认实际盘点位置。','Import an ERP report and confirm the physical stock location first.'],
['示例 QR：','Sample QR: '],['。相机需要 HTTPS（例如 GitHub Pages）或 localhost；若浏览器不支持 QR 相机识别，可以使用 2D 扫描枪或手动输入。','. Camera scanning requires HTTPS (such as GitHub Pages) or localhost. If your browser does not support QR recognition, use a 2D scanner or manual entry.'],
['④ ERP 盘点比对 / Inventory Reconciliation','④ ERP Inventory Reconciliation'],['按项目显示 ERP 数量、已扫描重量及差异','Compare ERP quantity, scanned weight and variance by stock item'],
['只看差异','Show Discrepancies'],['显示全部','Show All'],['全部状态','All Statuses'],['已完成','Completed'],['待盘点','Not Counted'],['数量不足','Short Quantity'],['数量超出','Excess Quantity'],['全部扫描','All Scans'],['有效扫描','Valid Scans'],['异常 / 重复','Duplicates'],
['状态','Status'],['料号 Part No.','Part No.'],['料号','Part No.'],['品名 Description','Description'],['规格','Specification'],['仓库','Warehouse'],['储位','Location'],['批号','Lot No.'],['ERP 数量','ERP Quantity'],['扫描重量','Scanned Weight'],['差异 (实-账)','Difference (Actual − ERP)'],['标签数','Label Count'],['请先导入报表','Please import the ERP report first'],
['⑤ 扫描记录 / Scan History','⑤ Scan History'],['保存每个标签编号、重量、时间与异常原因','Records label number, weight, scan time and any exceptions'],['清空扫描记录','Clear Scan History'],
['扫描时间','Scanned At'],['结果','Result'],['标签仓库','QR Warehouse'],['标签储位','QR Location'],['实际仓库','Actual Warehouse'],['实际储位','Actual Location'],['ERP 仓库','ERP Warehouse'],['ERP 储位','ERP Location'],['净重 KG','Net Weight KG'],['差异 / 备注','Difference / Notes'],['操作','Action'],['删除','Delete'],['暂无扫描记录','No scan history yet'],
['TMC Stock Take V1.2 · 本机浏览器储存（IndexedDB）· 不上传仓库数据到服务器 · 请定期导出 Excel 备份','TMC Stock Take V1.2 · Data stored locally in your browser (IndexedDB) · Warehouse data is not uploaded to a server · Export backups regularly'],
['若更换手机或清除浏览器网站数据，原盘点记录可能会丢失。','If you change phones or clear website data, your stock take records may be lost.'],
['搜索料号 / 批号 / 储位 / 品名','Search Part No. / Lot No. / Location / Description'],['例如 L002','e.g. L002'],['例如 3A1-113','e.g. 3A1-113'],
['— 不使用此栏 —','— Do not use this column —'],['(无标题)','(Untitled)'],
['料件編號 / Part No.','Part No.'],['品名 / Description','Description'],['規格 / Specification','Specification'],['倉庫編號 / Warehouse','Warehouse'],['儲位 / Location','Location'],['批號 / Lot No.','Lot No.'],['庫存數量 / Stock Quantity','Stock Quantity'],['庫存單位 / Unit','Unit'],
["— 不使用此栏 —","— Do not use this column —"],["(无标题)","(Untitled)"],["请使用 .xlsx 或 .csv 文件","Please use a .xlsx or .csv file"],["未辨识到 ERP 栏位。请检查报表标题是否包含料号、仓库、储位、批号及库存数量","ERP columns were not detected. Check that the report headers include Part No., Warehouse, Location, Lot No. and Stock Quantity."],["报表已读取，请确认栏位后导入","Report loaded. Confirm the column mapping before import."],["读取失败：","Read failed: "],["示例报表已读取，请确认导入","Sample report loaded. Confirm the import."],

['工作表：','Sheet: '],['表头第 ','Header row '],[' 行 · 共 ',' · Total '],[' 行资料',' data rows'],['预览：','Preview: '],
['完成率 ','Completion '],[' 项',' items'],[' 项记录',' records'],[' 笔记录',' records'],[' 个合并库存项目',' merged inventory items'],['报表已导入','Report Imported'],['目前筛选没有项目','No items match the current filter'],['（画面只显示前 1500 项，导出包含全部）',' (first 1,500 shown; export includes all)'],['（仅显示最新 500 笔，导出包含全部）',' (latest 500 shown; export includes all)'],
// Status badges
['完成','Complete'],['未盘点','Not Counted'],['数量不足','Short'],['超出','Over'],['重复','Duplicate'],['ERP无记录','No ERP Match'],['QR错误','Invalid QR'],['位置不符','Location Mismatch'],['ERP多位置','Ambiguous ERP Location'],['旧版待复盘','Legacy: Recheck'],['异常','Exception'],
// Position and comparison / results
['（',' ('],['）',')'],['、',', '],['已确认 ','Confirmed '],['位置待重新确认','Reconfirm Location'],['✓ 当前盘点位置：','✓ Current location: '],['。连续扫描将保留该位置；换货架时请重新确认。','. This location remains active for consecutive scans; reconfirm when moving to another rack.'],
['⚠ 位置输入已改变。请确认新位置后再继续扫描；旧的盘点记录不会被更改。','⚠ Location changed. Confirm the new location before scanning. Existing scan history remains unchanged.'],
['请先输入仓库编号及实际储位，再点击「确认当前盘点位置」。','Enter Warehouse and Actual Racking No., then select Confirm Current Location.'],
['✓ 实际位置已确认','✓ Physical Location Confirmed'],['。现在可以连续扫描该货架的标签。','. You can now scan labels at this rack.'],
['ERP × QR 标签 × 实际位置','ERP × QR Label × Physical Location'],['比对字段','Field'],['ERP 系统','ERP System'],['QR 标签','QR Label'],['实际位置','Physical Location'],['未确认','Unverified'],['储位 / Racking No.','Location / Racking No.'],
['仓库不符','Warehouse Mismatch'],['储位不符','Location Mismatch'],['ERP≠标签','ERP ≠ QR'],['ERP≠实际','ERP ≠ Physical'],['标签≠实际','QR ≠ Physical'],
['不符：ERP ',' mismatch: ERP '],[' / 标签 ',' / QR '],[' / 实际 ',' / Actual '],
['ERP、QR 标签和实际存放位置三方一致','ERP, QR label and physical location all match'],
['请先导入 ERP 库存报表','Please import an ERP inventory report first'],['请先导入 ERP 报表','Please import an ERP report first'],['尚未读取库存清单，无法比对扫描标签。','No ERP inventory imported; cannot compare scanned labels.'],
['请先确认实际盘点位置','Confirm Physical Location First'],['请先填写实际仓库和实际储位，再点击确认位置','Enter Actual Warehouse and Actual Racking No., then confirm the location'],
['实际位置尚未确认，点击「确认当前盘点位置」后再扫描','Physical location is not confirmed. Select Confirm Current Location before scanning'],
['请输入实际仓库和实际储位','Enter Actual Warehouse and Actual Racking No.'],['位置格式不正确，请检查仓库及储位编号','Invalid location format. Check warehouse and location values'],
['成功导入 ERP 报表','ERP Report Imported Successfully'],['共读取 ','Imported '],[' 行，合并后 ',' row(s); merged into '],[' 项库存。可以开始扫描标签。',' inventory item(s). You can now scan labels.'],
['QR 资料格式错误','Invalid QR Data Format'],['扫描内容为空','Scan input is empty'],['无法识别 QR 格式：预期为 Label|Warehouse|Location|Lot|Part|Net 六段资料','Unrecognized QR format. Expected six fields: Label|Warehouse|Location|Lot|Part|Net'],
['QR 部分资料缺失，或净重不是有效正数','QR data is incomplete, or the net weight is not a valid positive number'],
['✓ MATCH · 三方一致 / 盘点完成','✓ MATCH · Three-Way Match / Completed'],['⚠ 三方一致，但数量超出','⚠ Three-Way Match but Excess Quantity'],['✓ MATCH · 三方一致 / 重量累计中','✓ MATCH · Three-Way Match / Accumulating Weight'],
['重复标签 / DUPLICATE','Duplicate Label'],['⚠ 三方位置不一致 / LOCATION MISMATCH','⚠ Three-Way Location Mismatch'],['⚠ ERP 储位不明确','⚠ Ambiguous ERP Location'],['⚠ ERP 无匹配记录','⚠ No Matching ERP Record'],
[' / 已扫描 ',' / Scanned '],['。请核查标签与重量。','. Verify the label and weight.'],[' | 本张 ',' | This label '],[' | 已累计 ',' | Accumulated '],['。此重量暂不计入有效盘点。','. This weight is not counted as valid stock take.'],['。请人工核对，不计入有效盘点。','. Please verify manually; weight not counted.'],['。已记录实际位置，不计入有效盘点。','. Physical location recorded; weight not counted.'],
['ERP 有此料号，但找不到相同批号 ','Part number exists in ERP but lot number was not found: '],['ERP 中找不到该料号及批号','Part number and lot number not found in ERP'],
['ERP 同料号/批号存在多个位置，标签位置和实际位置对应不同 ERP 项目：','Multiple ERP locations for this part and lot; QR and physical locations refer to different ERP rows: '],
['ERP 同料号/批号有 ','ERP has '],[' 个储位，无法确认对应哪一行：',' locations for this part and lot; cannot identify a unique ERP row: '],
['Label ','Label '],[' 已有三方 MATCH 记录，重量不会重复计算',' already has a three-way MATCH record; weight will not be counted twice'],['；本次位置异常：','; current location discrepancy: '],
// Workflow & backup messages
['本机储存失败，请尽快导出 Excel / JSON 备份','Local save failed; export an Excel or JSON backup as soon as possible'],['浏览器容量不足，请导出数据备份','Browser storage is full; please back up your data'],
['缺少 Excel 读取元件','Excel reading component is unavailable'],['Excel 缺少 ','Excel file is missing '],['找不到 Excel 工作表','No Excel worksheet found'],
['请使用 .xlsx 或 .csv 文件','Please select an .xlsx or .csv file'],['未辨识到 ERP 栏位。请检查报表标题是否包含料号、仓库、储位、批号及库存数量','Cannot detect ERP columns. Verify headers for Part No., Warehouse, Location, Lot No., and Stock Quantity'],
['报表已读取，请确认栏位后导入','Report loaded; confirm the column mappings to import'],['读取失败：','Read failed: '],['请指定必要栏位：','Please map this required column: '],['未找到有效资料，请检查栏位和数量','No valid rows found. Check column mapping and quantities'],
['导入新 ERP 报表会清除目前盘点记录（','Importing a new ERP report will clear existing scan history ('],[' 笔）。建议先导出备份。是否继续？',' records). Export a backup first. Continue?'],['示例报表已读取，请确认导入','Sample report loaded; confirm import'],
['已导出 CSV，比对资料包含所有库存项目','CSV exported, including all inventory items'],['已导出 Excel：总览、库存比对、扫描记录、异常清单及实际储位汇总','Excel exported: Summary, Reconciliation, Scan History, Exceptions and Actual Locations'],['Excel 导出失败：','Excel export failed: '],['JSON 备份已下载','JSON backup downloaded'],
['备份格式不正确','Invalid backup format'],['恢复 JSON 备份会覆盖目前报表与盘点记录。确定继续？','Restoring a JSON backup will replace the current report and scan history. Continue?'],
['旧版未验证实际位置；需重新盘点','Legacy scan has no verified physical location; rescan required'],['V1.0 旧记录（没有实际位置），请到对应实际储位重新扫描；旧重量不计入 V1.1 三方已盘点数','V1.0 legacy scan (physical location not verified). Rescan at the actual location; old weight is excluded from three-way matches.'],
['成功恢复 ','Restored '],[' 项库存和 ',' inventory items and '],[' 笔扫描记录',' scan records'],['备份恢复失败：','Backup restore failed: '],
['删除这笔 ','Delete this '],[' 扫描记录？有效记录的重量会重新计算。',' scan record? Valid scanned weights will be recalculated.'],['记录已删除','Record Deleted'],['盘点重量已经重新计算。','Scanned weight recalculated.'],
['暂无扫描记录可以撤销','No scans to undo'],['撤销最后扫描记录 Label ','Undo last scan, Label '],['(无效QR)','(invalid QR)'],['？','?'],['已撤销扫描','Scan Undone'],['最近一笔扫描记录已经移除。','The latest scan has been removed.'],
['没有需要清空的扫描记录','There is no scan history to clear'],['清空 ','Clear '],[' 笔扫描记录？ERP 报表将保留，无法撤销。',' scan records? The ERP report will be kept. This cannot be undone.'],['已清空扫描','Scan History Cleared'],['ERP 库存资料保留，可以重新盘点。','ERP inventory retained. You can start a new stock take.'],
['目前没有盘点资料','No stock take data to clear'],['确定删除本机 ERP 报表以及所有扫描记录？建议先导出 Excel/JSON 备份。','Delete the local ERP report and all scan history? Please export an Excel/JSON backup first.'],['盘点资料已清空','Stock Take Data Cleared'],['请重新导入 ERP 库存报表。','Import an ERP inventory report to start.'],
['本浏览器未提供照片 QR 识别功能。请改用 Chrome Android 相机或 2D 扫描枪。','Photo QR detection is not available in this browser. Use Android Chrome camera or a 2D scanner.'],['照片内未侦测到清晰的 QR Code','No clear QR code was detected in the image'],['照片读取失败：','Photo scan failed: '],
['相机需要 HTTPS；请部署至 GitHub Pages，再用手机打开','Camera requires HTTPS. Publish on GitHub Pages and open it on your phone'],['此浏览器不支持内建 QR 识别。请使用新版 Android Chrome 或扫描枪。','This browser does not support built-in QR detection. Use an up-to-date Android Chrome or a 2D scanner.'],
['无法使用相机，请检查浏览器权限','Camera unavailable. Check browser permissions'],['相机无法启动：','Unable to start camera: '],['请允许浏览器使用相机','Allow camera access in your browser'],['请输入 QR 标签内容','Enter QR label data'],
];
// Exact phrases first; partial replacements handle generated messages with numeric values and label IDs.
const dictionary = new Map(raw);
const patterns = [...dictionary].sort((a,b)=>b[0].length-a[0].length);
const original = new WeakMap();
const uiGlossary={
 'Unique inventory lines':'独立库存项目数',
 'Single-label quantity matched':'单张标签数量匹配',
 'No exact one-label match yet':'尚无单张标签完全匹配',
 'Mismatch scans / location variances':'数量不符或储位差异',
 'Counted labels · Includes location variances':'已盘点标签数（包含储位差异）',
 'Actual Warehouse':'实际仓库',
 'Actual Location':'实际储位',
 '↔ 快速切换 Racking / Row':'↔ 快速切换货架／排位',
 '同一个 Warehouse / Location 下换货架或排位，不需要返回 ERP 导入':'同一仓库／储位内切换货架或排位，无需返回 ERP 导入',
 'Racking（手动备注）':'货架（手动备注）',
 'Row（手动备注）':'排位（手动备注）',
 '手动 Racking / Manual Racking（可选）':'手动货架（可选）',
 '手动 Row / Manual Row（可选）':'手动排位（可选）',
 '✓ 确认切换 / Confirm Switch':'✓ 确认切换',
 '↻ 根据 ERP 填写 / Fill from ERP':'↻ 根据 ERP 填写',
 '扫描净重位数 / QR weight decimals':'扫码净重小数位数',
 '手动输入 / 2D Scanner Input':'手动输入／二维扫描枪输入',
 'Scan to identify material; compare ERP × Actual location':'扫描物料并比对 ERP 和实际储位',
 'Reference only · Affects future scans, not previous records or ERP matching.':'仅供参考；仅影响后续扫描，不影响历史记录或 ERP 匹配。',
 'Reference only. Not used in matching or stock quantity calculations.':'仅供参考，不用于库存核对或数量计算。',
 'Enter several actual locations separated by commas, semicolons or new lines. A label’s weight counts once.':'多个实际储位可以用逗号、分号或换行分隔，每张标签重量只计一次。',
 'Import ERP Inventory Report':'导入 ERP 库存报表',
 'Supabase Project URL':'Supabase 项目网址',
 'Publishable / anon key (public)':'公开访问密钥',
 'Racking':'货架',
 'Row':'排位',
 'Warehouse / Location':'仓库／储位',
 'Racking / Row':'货架／排位',
 '2D Scanner Input':'二维扫描枪输入',
 'LOCAL / CLOUD SYNC':'本机／云端同步',
 'PC ↔ Phone Live Sync':'电脑 ↔ 手机实时同步',
 'Racking (手动)':'货架（手动）',
 'Row (手动)':'排位（手动）',
 'Label No.':'标签编号',
 'Success sound':'成功提示音',
 'Beep sound':'扫码提示音',
 'Beep style':'音效风格',
 'Test result':'试听结果',
 'Volume':'音量',
 'Clear Pulse':'清晰双声',
 'Crisp Ding':'清脆叮声',
 '简体中文':'简体中文',
 '繁體中文':'繁体中文'
};

// UI strings are stored as original source strings. Only display text is normalized;
// saved ERP descriptions, lot numbers, QR labels, exports and accounts are untouched.
function chineseOnly(value){
 let s=String(value??'');
 if(uiGlossary[s])return uiGlossary[s];
 if(!/[\u3400-\u9fff]/.test(s))return s;
 // ① Chinese / English (technical abbreviations such as ERP/QR/Excel remain intact).
 s=s.replace(/(\s*)\/[ \t]+[A-Za-z][A-Za-z .&()0-9\-–:，]+(?=\s*$|[，。；;]|\s*[（(]|\s*[*])/g,(whole,space)=>space);
 // The browser permits mixed labels with a right-side Chinese translation.
 s=s.replace(/\b(?:Email|Password|Success sound|Beep sound|Warehouse|Location)[ \t]*\/[ \t]*(?=[\u3400-\u9fff])/gi,'');
 s=s.replace(/品名[ \t]+Description/g,'品名').replace(/料号[ \t]+Part No\.?/g,'料号').replace(/规格[ \t]+Specification/g,'规格');
 s=s.replace(/Racking[ \t]*\(手动\)/g,'货架（手动）').replace(/Row[ \t]*\(手动\)/g,'排位（手动）');
 // Convert display-only English warehouse terminology; retain technical identifiers.
 s=s.replace(/\bActual Warehouse\b/g,'实际仓库').replace(/\bActual Location\b/g,'实际储位');
 s=s.replace(/\bRacking\s*\/\s*Row\b/g,'货架／排位');
 s=s.replace(/\bWarehouse\s*\/\s*Location\b/g,'仓库／储位');
 s=s.replace(/\bRacking\b/g,'货架').replace(/\bRow\b/g,'排位');
 // Strip parenthesized English explanations from user-facing Chinese UI labels.
 s=s.replace(/[ \t]*\((?:multiple allowed|optional|reference only|multiple|Actual [^)]*|Manual [^)]*)\)/gi,'');
 // Handle common bilingual strings whose English tail contains punctuation.
 s=s.replace(/[ \t]*\/[ \t]+(?:PC ↔ Phone Live Sync|Local Mode|Crisp Ding|Clear Pulse|Fill from ERP|Start Scanning|Actual Stock Location|Actual Racking No\.|Back to Scan)(?=\s|$)/gi,'');
 return s.replace(/[ \t]{2,}/g,' ');
}
function toTraditional(value){
 let s=chineseOnly(value);
 const data=window.TMCTraditional||{characters:{},phrases:{}};
 const phrases=Object.entries(data.phrases).sort((a,b)=>b[0].length-a[0].length);
 // Preserve phrase conversions ahead of the per-character fallback.
 const tokens=[];
 for(const [from,to] of phrases){
  if(!s.includes(from))continue;
  s=s.split(from).join('\uE000'+tokens.push(to)+'\uE001');
 }
 s=Array.from(s,c=>data.characters[c]||c).join('');
 return s.replace(/\uE000(\d+)\uE001/g,(_,n)=>tokens[Number(n)-1]||'');
}
function localize(value){return lang==='en'?translate(value):lang==='zh-Hant'?toTraditional(value):chineseOnly(value);}

function translate(value){
 const s=String(value??'');if(lang!=='en'||!/[\u3400-\u9fff]/.test(s))return s;
 const exact=dictionary.get(s);if(exact!==undefined)return exact;
 // Match the localized footer regardless of the release number.
 const footer=s.match(/^(TMC Stock Take V\d+\.\d+\.\d+) · 本机模式仅存设备；登录云端后 ERP 与扫描数据存入 Supabase · 请定期导出 Excel\/JSON 备份$/);
 if(footer)return footer[1]+' · Local mode stores data only on this device; in cloud mode, ERP and scan data are stored in Supabase. Export Excel/JSON backups regularly.';
 if(/^有 \d+ 笔相同料号、批号与单笔数量的 ERP 记录。/.test(s))return s.replace(/^有 (\d+) 笔相同料号、批号与单笔数量的 ERP 记录。为避免误分配，须选择正确 ERP 仓库和储位。$/, 'There are $1 ERP rows with the same part number, lot number and individual quantity. Select the correct ERP warehouse and location to prevent misallocation.');
 if(/^ERP 仓库 (.+) 不在实际仓库清单 (.+) 中$/.test(s))return s.replace(/^ERP 仓库 (.+) 不在实际仓库清单 (.+) 中$/, 'ERP warehouse $1 is not in the actual warehouse list $2');
 if(/^ERP 储位 (.+) 与实际位置 (.+) 不一致$/.test(s))return s.replace(/^ERP 储位 (.+) 与实际位置 (.+) 不一致$/, 'ERP location $1 differs from actual locations $2');
 return patterns.reduce((acc,[from,to])=>acc.includes(from)?acc.split(from).join(to):acc,s);
}
function apply(){
 document.documentElement.lang=lang==='en'?'en':lang==='zh-Hant'?'zh-Hant':'zh-Hans';
 const select=document.getElementById('languageSelect');if(select&&select.value!==lang)select.value=lang;
 const root=document.body;if(!root)return;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{
  acceptNode(node){if(!node.nodeValue||!node.nodeValue.trim())return NodeFilter.FILTER_REJECT;
   const el=node.parentElement;if(!el||el.closest('style,script,textarea,#mappingPreview,code'))return NodeFilter.FILTER_REJECT;
   if(el.closest('#inventoryBody,#historyBody')&&!el.closest('td.blank'))return NodeFilter.FILTER_REJECT;
   return NodeFilter.FILTER_ACCEPT;}
 });
 let node;while((node=walker.nextNode())){
  let prev=original.get(node);let source=prev&&node.nodeValue===prev.last?prev.source:node.nodeValue;
  const display=localize(source);
  if(node.nodeValue!==display)node.nodeValue=display;
  original.set(node,{source,last:display});
 }
 for(const el of root.querySelectorAll('[placeholder],[aria-label],[title]')){
  for(const attr of ['placeholder','aria-label','title']){
   if(!el.hasAttribute(attr))continue;let now=el.getAttribute(attr),id='a:'+attr,prev=el.__i18nCache?.[id],source=prev&&prev.last===now?prev.source:now,display=localize(source);
   if(now!==display)el.setAttribute(attr,display);
   if(!el.__i18nCache)el.__i18nCache={};el.__i18nCache[id]={source,last:display};
  }
 }
}
let scheduled=false;
function schedule(){if(scheduled)return;scheduled=true;Promise.resolve().then(()=>{scheduled=false;apply()})}
function setLanguage(next){lang=['en','zh','zh-Hant'].includes(next)?next:'zh';try{localStorage.setItem(KEY,lang)}catch(_){};
 apply();if(typeof window.StockTakeRender==='function')window.StockTakeRender();}
window.StockTakeI18n={translate,localize,apply,setLanguage,get language(){return lang}};
const sel=document.getElementById('languageSelect');if(sel){sel.value=lang;sel.addEventListener('change',()=>setLanguage(sel.value))}
apply();
const observer=new MutationObserver(schedule);observer.observe(document.body,{subtree:true,childList:true,characterData:true});
})();
