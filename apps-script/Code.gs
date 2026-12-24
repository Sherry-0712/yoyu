/**
 * 日日有餘 Yoyu — Google 端程式
 *
 * 第一次使用：在上方選單選 setup，按「執行」。
 * 完成後「執行記錄」會顯示密鑰，貼到 Vercel 的 YOYU_SHEET_SECRET。
 *
 * 這支程式只會寫入「收入、可動用、支出」三個資料區的 A–F 欄，
 * 寫入前會確認目標不是公式，寫入後會核對統計，對不上就復原。
 *
 * 月曆的備註、貼紙和願望存在另一份「日日有餘_手帳資料」，不會寫進記帳試算表。
 */

var TEST_FOLDER = '日日有餘_測試';
var LIVE_FOLDER = '日日有餘';
var DATA_FILE = '日日有餘_手帳資料';
var BACKUP_FOLDER = '備份';
var BACKUP_DAYS = 30;

var SRC_OPENING = '上月餘額';
var SRC_OTHER = '他人轉帳/給予';

/* ───────────── 給你手動執行的功能 ───────────── */

/** 第一次設定（使用測試資料夾）。可以重複執行，不會重複建立東西。 */
function setup() {
  useFolder_(TEST_FOLDER);
}

/** 測試都通過後才執行：改用正式資料夾。 */
function switchToLive() {
  useFolder_(LIVE_FOLDER);
}

/** 列出每個月的收入與支出，用來和試算表核對。不會寫入。 */
function checkAll() {
  listYearFiles_(true).forEach(function (f) {
    var y = readYear_(f);
    Logger.log('—— ' + f.year + ' ——');
    y.months.forEach(function (m) {
      Logger.log(m.month + ' 月　收入 ' + m.income + '　其他入帳 ' + m.other + '　支出 ' + m.expense +
        (m.sheetExpense === m.expense ? '　與試算表一致' : '　⚠ 試算表顯示 ' + m.sheetExpense));
      m.warnings.forEach(function (w) { Logger.log('　　提醒：' + w); });
    });
  });
}

/** 立刻備份一次（每天凌晨也會自動執行）。備份之後會順便寫入到期的自動扣款。 */
function dailyBackup() {
  try { backup_(); } finally { runAuto_(); }
}

function backup_() {
  var folder = folder_();
  var it = folder.getFoldersByName(BACKUP_FOLDER);
  var target = it.hasNext() ? it.next() : folder.createFolder(BACKUP_FOLDER);
  var stamp = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd');
  listYearFiles_(true).forEach(function (f) {
    DriveApp.getFileById(f.id).makeCopy(stamp + ' ' + f.name, target);
  });
  DriveApp.getFileById(dataBook_().getId()).makeCopy(stamp + ' ' + DATA_FILE, target);
  var limit = Date.now() - BACKUP_DAYS * 86400000;
  var files = target.getFiles();
  while (files.hasNext()) {
    var file = files.next();
    // 只清理自己建立的備份（檔名以日期開頭）
    if (/^\d{4}-\d{2}-\d{2} /.test(file.getName()) && file.getDateCreated().getTime() < limit) file.setTrashed(true);
  }
}

function useFolder_(name) {
  var found = [];
  var it = DriveApp.getFoldersByName(name);
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) found.push(f); }
  if (found.length === 0) throw new Error('找不到資料夾「' + name + '」。請先在雲端硬碟建立，並放入「2026支出」「2027支出」。');
  if (found.length > 1) throw new Error('有 ' + found.length + ' 個叫「' + name + '」的資料夾，請只留一個。');
  var props = PropertiesService.getScriptProperties();
  props.setProperty('FOLDER_ID', found[0].getId());
  props.deleteProperty('DATA_ID');
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  var years = listYearFiles_(true);
  if (!years.length) throw new Error('資料夾「' + name + '」裡沒有檔名像「2026支出」的試算表。');
  dataBook_();
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'dailyBackup'; });
  if (!has) ScriptApp.newTrigger('dailyBackup').timeBased().everyDays(1).atHour(3).create();
  Logger.log('設定完成，使用資料夾：' + name);
  Logger.log('找到的年度：' + years.map(function (f) { return f.year; }).join('、'));
  Logger.log('密鑰（貼到 Vercel 的 YOYU_SHEET_SECRET）：' + props.getProperty('SECRET'));
}

/* ───────────── 網頁入口 ───────────── */

function doGet() { return json_({ ok: true, name: 'yoyu' }); }

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || req.secret !== secret) return json_({ ok: false, code: 'UNAUTHORIZED', message: '密鑰不正確' });
    return json_({ ok: true, data: dispatch_(req) });
  } catch (err) {
    if (err && err.code) return json_({ ok: false, code: err.code, message: err.message, data: err.data || null });
    return json_({ ok: false, code: 'SERVER', message: String(err && err.message || err) });
  }
}

function dispatch_(req) {
  switch (req.action) {
    case 'bootstrap': return bootstrap_(req);
    case 'getMonth': return withDiary_(req, getMonth_(req));
    case 'getYear': return getYear_(req);
    case 'addRecord': return write_(req, addRecord_);
    case 'updateRecord': return write_(req, updateRecord_);
    case 'deleteRecord': return write_(req, deleteRecord_);
    case 'undo': return write_(req, undo_);
    case 'setExcluded': return write_(req, setExcluded_);
    case 'setOpening': return write_(req, setOpening_);
    case 'createMonth': return write_(req, createMonth_);
    case 'saveDiary': return saveDiary_(req);
    case 'runAuto': return runAuto_();
  }
  fail_('BAD_REQUEST', '不支援的動作');
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function fail_(code, message, data) {
  var e = new Error(message); e.code = code; e.data = data; throw e;
}

/* ───────────── 找檔案 ───────────── */

function folder_() {
  var id = PropertiesService.getScriptProperties().getProperty('FOLDER_ID');
  if (!id) fail_('NOT_SETUP', '還沒有執行 setup');
  return DriveApp.getFolderById(id);
}

/** 依檔名找年度：「2026支出」。未來新增「2028支出」會自動出現。 */
function listYearFiles_(fresh) {
  var cache = CacheService.getScriptCache();
  var key = 'years:' + PropertiesService.getScriptProperties().getProperty('FOLDER_ID');
  var hit = fresh ? null : cache.get(key);
  if (hit) return JSON.parse(hit);
  var byYear = {};
  var it = folder_().getFilesByType('application/vnd.google-apps.spreadsheet');
  while (it.hasNext()) {
    var f = it.next();
    if (f.isTrashed()) continue;
    var m = /(20\d{2})\s*支出/.exec(f.getName());
    if (!m) continue;
    (byYear[m[1]] = byYear[m[1]] || []).push({ id: f.getId(), name: f.getName(), year: +m[1] });
  }
  var out = Object.keys(byYear).sort().map(function (y) {
    var list = byYear[y];
    if (list.length > 1) {
      var exact = list.filter(function (x) { return x.name === y + '支出' || x.name === '測試_' + y + '支出'; });
      if (exact.length !== 1) fail_('DUPLICATE_YEAR', y + ' 年有 ' + list.length + ' 份試算表，請在資料夾中只留一份。');
      return exact[0];
    }
    return list[0];
  });
  cache.put(key, JSON.stringify(out), 300);
  return out;
}

function yearFile_(year) {
  var f = listYearFiles_(false).filter(function (x) { return x.year === year; })[0] ||
    listYearFiles_(true).filter(function (x) { return x.year === year; })[0];
  if (!f) fail_('NO_YEAR', '找不到 ' + year + ' 年的試算表');
  return f;
}

function monthOf_(name) {
  var m = /^\s*(1[0-2]|[1-9])\s*月\s*$/.exec(name);
  return m ? +m[1] : 0;
}

function openMonth_(year, month) {
  var ss = SpreadsheetApp.openById(yearFile_(year).id);
  var sheet = ss.getSheets().filter(function (s) { return monthOf_(s.getName()) === month; })[0];
  if (!sheet) fail_('NO_MONTH', year + ' 年還沒有「' + month + '月」分頁');
  return { ss: ss, sheet: sheet, year: year, month: month };
}

/* ───────────── 讀取一個月 ───────────── */

/** 用標題文字找出各區塊，不依賴固定列號。 */
function parse_(ctx) {
  var sheet = ctx.sheet, tz = ctx.ss.getSpreadsheetTimeZone();
  var n = Math.max(sheet.getLastRow(), 1);
  var range = sheet.getRange(1, 1, n, 7);
  var val = range.getValues(), text = range.getDisplayValues(), fx = range.getFormulas();
  var T = function (r, c) { return String(text[r - 1][c - 1]).trim(); };
  var find = function (from, test) { for (var r = from; r <= n; r++) if (test(r)) return r; return 0; };
  var isHeader = function (r) { return T(r, 1) === '日期' && T(r, 2) === '品項' && T(r, 5) === '金額'; };

  var incHead = find(1, isHeader);
  var avail = incHead && find(incHead + 1, function (r) { return T(r, 1) === '可動用' || T(r, 2) === '可動用'; });
  var availTotal = avail && find(avail + 1, function (r) { return T(r, 4) === '可動用現金總額'; });
  var expTitle = availTotal && find(availTotal + 1, function (r) { return /月支出$/.test(T(r, 1)); });
  var expHead = expTitle && find(expTitle, isHeader);
  var stat = expHead && find(expHead + 1, function (r) { return T(r, 2) === '餘額' && T(r, 4) === '現金'; });
  var lost = !incHead ? '收入標題列' : !avail ? '「可動用」' : !availTotal ? '「可動用現金總額」' :
    !expTitle ? '「○月支出」' : !expHead ? '支出標題列' : !stat ? '「餘額」' : '';
  if (lost) fail_('LAYOUT', ctx.month + ' 月分頁找不到' + lost + '，為了安全先停止讀寫。');

  // 支出的範圍：以「總額」公式算到的列為準。其他公式如果比較短，下面會提醒
  var start = expHead + 1, end = stat - 1, group = '', spans = [];
  for (var r = stat; r <= n; r++) {
    if (T(r, 2)) group = T(r, 2);
    var re = /\b[A-Z]+(\d+):[A-Z]+(\d+)/g, m;
    while ((m = re.exec(fx[r - 1][4].replace(/\$/g, '')))) {
      if (+m[1] < expHead) continue;
      spans.push({ label: T(r, 4), first: +m[1], last: +m[2] });
      if (group === '總額') { start = Math.max(start, +m[1]); end = Math.min(end, +m[2]); }
    }
  }

  var p = {
    tz: tz, n: n, val: val, text: text, fx: fx, warnings: [],
    income: { first: incHead + 1, last: avail - 1 },
    available: { first: avail + 1, last: availTotal - 1 },
    expense: { first: start, last: end },
    stat: stat, records: []
  };
  // line pay 餘額公式若是 SUM(E9:E13)，記下它的範圍，其他帳戶不能寫進去
  for (r = stat; r <= n; r++) {
    if (/line pay money餘額/i.test(T(r, 4))) {
      var s = /SUM\(E(\d+):E(\d+)\)/.exec(fx[r - 1][4]);
      if (s) p.linePay = { first: +s[1], last: +s[2] };
    }
  }

  var seen = {};
  ['income', 'available', 'expense'].forEach(function (sec) {
    var date = null;
    for (var r = p[sec].first; r <= p[sec].last; r++) {
      var own = toDate_(val[r - 1][0], T(r, 1), tz);
      if (own) date = own;
      var item = T(r, 2), cat = T(r, 3), acct = T(r, 4), note = T(r, 6), amount = toAmount_(val[r - 1][4]);
      if (!item && amount === null && !note) continue;
      var rec = {
        section: sec, row: r, date: date, item: item, category: cat, account: acct, amount: amount, note: note,
        kind: sec === 'expense' ? 'expense' : cat === SRC_OPENING ? 'opening' : cat === SRC_OTHER ? 'other' : 'income',
        ownDate: !!own, formula: !!fx[r - 1][4],
        dateMismatch: !!date && (date.slice(0, 7) !== ctx.year + '-' + pad_(ctx.month))
      };
      var h = hash_([sec, date, item, cat, acct, amount, note].join('\u0001'));
      seen[h] = (seen[h] || 0) + 1;
      rec.id = h + '#' + seen[h];
      p.records.push(rec);
    }
  });
  // 支出安全範圍以外還有資料，代表試算表自己的統計也漏算了
  for (r = p.expense.last + 1; r < stat; r++) if (T(r, 2) || toAmount_(val[r - 1][4]) !== null) {
    p.warnings.push('第 ' + r + ' 列在統計公式的範圍外，試算表和 App 都沒有算到');
  }
  // 分類等公式的範圍比總額短：App 照總額讀，但提醒試算表那幾格會少算
  var short = {};
  spans.forEach(function (s) {
    if (p.records.some(function (x) { return x.section === 'expense' && x.amount !== null && (x.row < s.first || x.row > s.last); })) short[s.label] = 1;
  });
  if (Object.keys(short).length) p.warnings.push('試算表的「' + Object.keys(short).join('、') + '」公式沒有涵蓋全部支出，那幾格的數字會偏少。App 的數字是完整的');
  if (monthOf_(T(1, 1).replace('收入', '')) && monthOf_(T(1, 1).replace('收入', '')) !== ctx.month) {
    p.warnings.push('分頁名稱是 ' + ctx.month + ' 月，但表內標題寫「' + T(1, 1) + '」');
  }
  return p;
}

function stats_(p) {
  var out = { balances: {}, categories: {}, cash: 0, card: 0, budgets: [], errors: 0 };
  var group = '';
  for (var r = p.stat; r <= p.n; r++) {
    var b = String(p.text[r - 1][1]).trim(), label = String(p.text[r - 1][3]).trim(), v = p.val[r - 1][4];
    if (b) group = b;
    if (!label) continue;
    if (typeof v !== 'number') { if (/^#/.test(String(p.text[r - 1][4]))) out.errors++; v = 0; }
    if (group === '餘額') out.balances[label.replace('餘額', '')] = v;
    else if (group === '總額') out[label === '現金' ? 'cash' : 'card'] = v;
    else if (group === '分類支出') {
      out.categories[label] = v;
      var m = /^=(\d+)((?:-E\d+)+)$/.exec(String(p.fx[r - 1][5]).replace(/\s/g, ''));
      if (m) out.budgets.push({
        limit: +m[1],
        categories: m[2].match(/\d+/g).map(function (x) { return String(p.text[+x - 1][3]).trim(); })
      });
    }
  }
  return out;
}

function options_(ctx, p) {
  var pick = function (sec, col) {
    var list = [];
    var rule = ctx.sheet.getRange(p[sec].first, col).getDataValidation();
    if (rule) {
      var type = String(rule.getCriteriaType()), args = rule.getCriteriaValues();
      if (type === 'VALUE_IN_LIST') list = args[0].slice();
      else if (type === 'VALUE_IN_RANGE') args[0].getDisplayValues().forEach(function (r) { r.forEach(function (x) { if (x) list.push(x); }); });
    }
    p.records.forEach(function (r) {
      var v = col === 3 ? r.category : r.account;
      if (r.section === sec && v && list.indexOf(v) < 0) list.push(v);
    });
    return list;
  };
  return {
    expenseCategories: pick('expense', 3), expenseAccounts: pick('expense', 4),
    incomeSources: pick('income', 3), incomeAccounts: pick('income', 4)
  };
}

function monthView_(ctx, p) {
  var ex = exclusions_(ctx.year, ctx.month);
  var st = stats_(p);
  var view = {
    year: ctx.year, month: ctx.month,
    records: p.records.map(function (r) {
      return { id: r.id, row: r.row, section: r.section, kind: r.kind, date: r.date, item: r.item, category: r.category,
        account: r.account, amount: r.amount, note: r.note, dateMismatch: r.dateMismatch, formula: r.formula, excluded: !!ex[r.id] };
    }),
    auto: true, balances: st.balances, opening: openings_(p, st), budgets: st.budgets, sheetExpense: st.cash + st.card,
    options: options_(ctx, p), warnings: p.warnings
  };
  view.rev = hash_(JSON.stringify(view));
  return view;
}

function sums_(records) {
  var o = { income: 0, other: 0, expense: 0, categories: {} };
  records.forEach(function (r) {
    if (r.amount === null) return;
    if (r.kind === 'income') o.income += r.amount;
    else if (r.kind === 'other') o.other += r.amount;
    else if (r.kind === 'expense') {
      o.expense += r.amount;
      o.categories[r.category || '未分類'] = (o.categories[r.category || '未分類'] || 0) + r.amount;
    }
  });
  return o;
}

/** 有記帳的天數（不含月初餘額）。 */
function days_(records) {
  var seen = {};
  records.forEach(function (r) { if (r.kind !== 'opening' && r.amount !== null && r.date && !r.dateMismatch) seen[r.date] = 1; });
  return Object.keys(seen).length;
}

function periods_(fresh) {
  return listYearFiles_(fresh).map(function (f) {
    // gids：每個月分頁的編號，App 用來直接打開試算表的那一頁
    var gids = {};
    SpreadsheetApp.openById(f.id).getSheets().forEach(function (s) { var m = monthOf_(s.getName()); if (m && gids[m] === undefined) gids[m] = s.getSheetId(); });
    return { year: f.year, months: Object.keys(gids).map(Number).sort(function (a, b) { return a - b; }), id: f.id, gids: gids };
  });
}

function bootstrap_(req) {
  var periods = periods_(!!req.fresh);
  var has = function (y, m) { return periods.some(function (p) { return p.year === y && p.months.indexOf(m) >= 0; }); };
  return withDiary_(req, { periods: periods, month: has(req.year, req.month) ? getMonth_(req) : null });
}

function getMonth_(req) {
  var ctx = openMonth_(req.year, req.month);
  var view = monthView_(ctx, parse_(ctx));
  return req.rev && req.rev === view.rev ? { unchanged: true, rev: view.rev } : view;
}

function readYear_(f) {
  var ss = SpreadsheetApp.openById(f.id);
  var months = [];
  ss.getSheets().forEach(function (sheet) {
    var m = monthOf_(sheet.getName());
    if (!m) return;
    try {
      var p = parse_({ ss: ss, sheet: sheet, year: f.year, month: m });
      var s = sums_(p.records), st = stats_(p);
      months.push({ month: m, income: s.income, other: s.other, expense: s.expense, categories: s.categories, days: days_(p.records),
        sheetExpense: st.cash + st.card, warnings: p.warnings });
    } catch (err) {
      if (err.code !== 'LAYOUT') throw err;
      months.push({ month: m, income: 0, other: 0, expense: 0, categories: {}, days: 0, sheetExpense: 0, warnings: [err.message] });
    }
  });
  months.sort(function (a, b) { return a.month - b.month; });
  return { year: f.year, months: months };
}

function getYear_(req) { return readYear_(yearFile_(req.year)); }

/* ───────────── 寫入 ───────────── */

/** 所有寫入都經過這裡：一次一筆、同一個 opId 只做一次、留下紀錄。 */
function write_(req, fn) {
  if (!/^[\w-]{8,64}$/.test(String(req.opId || ''))) fail_('BAD_REQUEST', '缺少操作編號');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) fail_('BUSY', '試算表正在處理另一筆，請稍候');
  try {
    var log = dataBook_().getSheetByName('log');
    var done = findOp_(log, req.opId);
    if (done && done.state === 'done') return freshResult_(done.result);
    if (done && done.state === 'started') {
      // 上次寫到一半就中斷：用紀錄判斷到底有沒有寫進去，避免重複
      var settled = settle_(req, done);
      if (settled) { finishOp_(log, done.row, settled); return freshResult_(settled); }
    }
    var row = done ? done.row : startOp_(log, req);
    var result;
    try { result = fn(req); } catch (err) {
      // 有明確原因的失敗（例如衝突）：標記後可以安全重試
      if (err && err.code) log.getRange(row, 4, 1, 1).setValues([['failed']]);
      throw err;
    }
    finishOp_(log, row, result);
    return freshResult_(result);
  } finally {
    lock.releaseLock();
  }
}

/** 上次寫到一半中斷（逾時或斷線）：檢查實際結果，已經寫進去就不重寫。 */
function settle_(req, done) {
  if (['addRecord', 'updateRecord', 'deleteRecord'].indexOf(req.action) < 0) return null;
  var p = parse_(openMonth_(req.year, req.month));
  if (req.action === 'addRecord') {
    var r = clean_(req.record), same = p.records.filter(function (x) { return sameContent_(x, r); });
    if (!done.before || same.length <= done.before.count) return null;
    return { type: 'add', year: req.year, month: req.month, after: strip_(r), id: same[same.length - 1].id };
  }
  var h = String(req.id).split('#')[0];
  if (p.records.filter(function (x) { return x.id.split('#')[0] === h; }).length >= (done.before ? done.before.count : 1)) return null;
  if (req.action === 'deleteRecord') return { type: 'settled', year: req.year, month: req.month };
  var toYear = req.toYear || req.year, toMonth = req.toMonth || req.month;
  var id = idAt_(parse_(openMonth_(toYear, toMonth)), clean_(req.record));
  return id ? { type: 'settled', year: req.year, month: req.month, toYear: toYear, toMonth: toMonth, id: id } : null;
}

/** 回應永遠附上目前最新的月份內容。 */
function freshResult_(res) {
  SpreadsheetApp.flush();
  var views = [], seen = {};
  [[res.year, res.month], [res.toYear, res.toMonth]].forEach(function (k) {
    if (!k[0] || seen[k.join('-')]) return;
    seen[k.join('-')] = 1;
    var ctx = openMonth_(k[0], k[1]);
    views.push(monthView_(ctx, parse_(ctx)));
  });
  var out = { id: res.id || null, warning: res.warning || null, months: views };
  if (res.type === 'create') out.periods = periods_(false);
  return out;
}

function addRecord_(req) {
  var rec = clean_(req.record);
  var ctx = openMonth_(req.year, req.month);
  var out = insert_(ctx, rec);
  return { type: 'add', year: ctx.year, month: ctx.month, id: out.id, after: strip_(rec), warning: out.warning };
}

function updateRecord_(req) {
  var ctx = openMonth_(req.year, req.month), p = parse_(ctx);
  var old = locate_(p, req), next = clean_(req.record);
  var toYear = req.toYear || req.year, toMonth = req.toMonth || req.month;
  var before = strip_(old);
  if (old.formula && old.amount !== next.amount) fail_('FORMULA', '這筆金額在試算表是計算式，請直接在試算表修改。');
  if (old.kind === 'opening') fail_('PROTECTED', '月初餘額請在試算表修改。');
  var ex = !!exclusions_(ctx.year, ctx.month)[old.id];
  var move = next.section !== old.section || next.date !== old.date || toYear !== ctx.year || toMonth !== ctx.month ||
    (old.section === 'available' && next.account !== old.account);
  var id, warning = null;
  if (move) {
    if (old.formula) fail_('FORMULA', '這筆金額在試算表是計算式，請直接在試算表修改。');
    canRemove_(p, old);
    var target = toYear === ctx.year && toMonth === ctx.month ? ctx : openMonth_(toYear, toMonth);
    var put = insert_(target, next);
    id = put.id; warning = put.warning;
    // 新的寫好之後才移除舊的
    var p2 = parse_(ctx);
    var again = p2.records.filter(function (r) { return sameContent_(r, old) && !(target === ctx && r.row === put.row); });
    if (!again.length) fail_('SERVER', '移動後找不到原本的紀錄，請重新整理確認。');
    remove_(ctx, p2, again[0]);
    if (target === ctx) id = idAt_(parse_(ctx), next);
  } else {
    var total = totals_(p), cols = [['item', 2], ['category', 3], ['account', 4], ['amount', 5], ['note', 6]];
    cols.forEach(function (c) {
      if (next[c[0]] === old[c[0]]) return;
      writeCell_(ctx.sheet, old.row, c[1], next[c[0]]);
    });
    var after = parseAfter_(ctx);
    if (old.section === 'expense' && !close_(totals_(after) - total, (next.amount || 0) - (old.amount || 0))) {
      cols.forEach(function (c) { if (next[c[0]] !== old[c[0]]) writeCell_(ctx.sheet, old.row, c[1], old[c[0]]); });
      SpreadsheetApp.flush();
      fail_('VERIFY', '寫入後統計對不上，已經復原。');
    }
    id = after.records.filter(function (r) { return r.row === old.row; })[0].id;
  }
  if (ex) { putExclusion_(ctx.year, ctx.month, old.id, false); putExclusion_(toYear, toMonth, id, true); }
  return { type: 'update', year: ctx.year, month: ctx.month, toYear: toYear, toMonth: toMonth, id: id, before: before, after: strip_(next), warning: warning };
}

function deleteRecord_(req) {
  var ctx = openMonth_(req.year, req.month), p = parse_(ctx), old = locate_(p, req);
  if (old.kind === 'opening') fail_('PROTECTED', '月初餘額請在試算表修改。');
  if (old.formula) fail_('FORMULA', '這筆金額在試算表是計算式，請直接在試算表刪除。');
  canRemove_(p, old);
  remove_(ctx, p, old);
  putExclusion_(ctx.year, ctx.month, old.id, false);
  return { type: 'delete', year: ctx.year, month: ctx.month, before: strip_(old) };
}

/** 復原一次操作。 */
function undo_(req) {
  var log = dataBook_().getSheetByName('log');
  var op = findOp_(log, req.targetOpId);
  if (!op || op.state !== 'done') fail_('NOT_FOUND', '找不到可以復原的操作');
  var r = op.result, key = { year: r.toYear || r.year, month: r.toMonth || r.month };
  if (r.type === 'delete') return addRecord_({ year: r.year, month: r.month, record: r.before });
  if (r.type === 'opening') return setOpening_({ year: r.year, month: r.month, opening: r.changes.map(function (c) { return { account: c.account, amount: c.was, was: c.amount }; }) });
  if (r.type === 'add') return deleteRecord_({ year: key.year, month: key.month, id: r.id });
  if (r.type === 'update') return updateRecord_({ year: key.year, month: key.month, id: r.id, record: r.before, toYear: r.year, toMonth: r.month });
  fail_('NOT_FOUND', '這個操作不能復原');
}

/** 這個月每個餘額帳戶的「上月餘額」。amount 是 null 代表還沒填；rows 是試算表裡有幾列。 */
function openings_(p, st) {
  return Object.keys(st.balances).map(function (name) {
    var rows = openingRows_(p, name);
    return { account: name, rows: rows.length, formula: rows.some(function (r) { return r.formula; }),
      amount: rows.reduce(function (sum, r) { return r.amount === null ? sum : (sum || 0) + r.amount; }, null) };
  });
}
function openingRows_(p, account) {
  return p.records.filter(function (r) { return r.kind === 'opening' && r.account.toLowerCase() === String(account).toLowerCase(); });
}

/**
 * 填入或修改「上月餘額」：只寫那幾列的金額格，不碰公式和其他列。
 * was 是 App 當時看到的數字，和試算表現在的不同就不寫。先全部檢查完才開始寫。
 */
function setOpening_(req) {
  var ctx = openMonth_(req.year, req.month), p = parse_(ctx), st = stats_(p), warning = null;
  var list = Array.isArray(req.opening) ? req.opening.slice(0, 10) : [];
  if (!list.length) fail_('BAD_REQUEST', '沒有要填的餘額');
  var plan = [];
  list.forEach(function (x) {
    var name = Object.keys(st.balances).filter(function (k) { return k === x.account; })[0];
    if (!name) fail_('BAD_REQUEST', '這個月沒有「' + String(x.account).slice(0, 40) + '」餘額');
    var blank = x.amount === null, amount = blank ? null : Number(x.amount);
    if (!blank && (typeof x.amount !== 'number' || !isFinite(amount) || Math.abs(amount) > 99999999)) fail_('BAD_REQUEST', '金額不正確');
    var rows = openingRows_(p, name), now = rows.length ? rows[0].amount : null;
    if (rows.length > 1) fail_('OPENING', '「' + name + '」有 ' + rows.length + ' 列上月餘額，請直接在試算表修改。');
    if (now === amount) return;
    if (rows.length && rows[0].formula) fail_('FORMULA', '「' + name + '」的上月餘額在試算表是計算式，請直接在試算表修改。');
    if (now !== (x.was === undefined ? null : x.was)) fail_('OPENING', '「' + name + '」的上月餘額在試算表已經改過，請重新打開再填。');
    plan.push({ account: name, amount: amount, was: now, row: rows.length ? rows[0].row : 0 });
  });
  // 先改已經有的列，最後才新增，列號才不會跑掉
  plan.filter(function (c) { return c.row; }).forEach(function (c) { writeCell_(ctx.sheet, c.row, 5, c.amount); });
  var now = stats_(parseAfter_(ctx));
  if (now.errors > st.errors || !close_(now.cash + now.card, st.cash + st.card)) {
    plan.forEach(function (c) { if (c.row) writeCell_(ctx.sheet, c.row, 5, c.was); });
    SpreadsheetApp.flush();
    fail_('VERIFY', '寫入後統計對不上，已經復原。');
  }
  plan.forEach(function (c) {
    if (c.row && !close_(now.balances[c.account] - st.balances[c.account], (c.amount || 0) - (c.was || 0))) warning = '已寫入，但「' + c.account + '餘額」公式沒有包含上月餘額那一列，請在試算表確認。';
  });
  plan.filter(function (c) { return !c.row && c.amount !== null; }).forEach(function (c) {
    var out = insert_(ctx, { section: 'available', date: ctx.year + '-' + pad_(ctx.month) + '-01', item: (c.account === '現金' ? '錢包' : c.account) + '餘額', category: SRC_OPENING, account: c.account, amount: c.amount, note: '' });
    warning = out.warning || warning;
  });
  return { type: 'opening', year: ctx.year, month: ctx.month, warning: warning,
    changes: plan.map(function (c) { return { account: c.account, amount: c.amount, was: c.was }; }) };
}

/**
 * 建立新月份：複製同一年裡最近的一個月，清掉紀錄，留下公式、下拉選單和版面。
 * 先用暫時的名稱做，全部檢查過才改成「2月」；中途出錯就刪掉，不會留下半成品，也不會動到原本的月份。
 */
var MAKING = '建立中（可刪除）';
function createMonth_(req) {
  var year = req.year, month = req.month;
  if (!(month >= 1 && month <= 12 && month % 1 === 0)) fail_('BAD_REQUEST', '月份不正確');
  var ss = SpreadsheetApp.openById(yearFile_(year).id), done = { type: 'create', year: year, month: month };
  var tabs = ss.getSheets().map(function (s) { return { sheet: s, m: monthOf_(s.getName()) }; });
  if (tabs.some(function (t) { return t.m === month; })) return done;
  var from = tabs.filter(function (t) { return t.m && t.m < month; }).sort(function (a, b) { return b.m - a.m; })[0];
  if (!from) fail_('NO_SOURCE', year + ' 年沒有更早的月份可以複製，請在試算表建立。');
  var old = ss.getSheetByName(MAKING);
  if (old) ss.deleteSheet(old);

  var src = { ss: ss, sheet: from.sheet, year: year, month: from.m }, a = parse_(src), aStat = stats_(a);
  var sheet = ss.insertSheet(MAKING, from.sheet.getIndex(), { template: from.sheet });
  try {
    sheet.showSheet();
    var ctx = { ss: ss, sheet: sheet, year: year, month: month };
    // 保留的列：每個帳戶一列「上月餘額」、一列「薪資收入」，都只留名稱不留金額
    var keep = {}, seen = {};
    a.records.forEach(function (r) {
      var k = r.kind === 'opening' ? 'o' + r.account.toLowerCase() : r.section === 'income' && r.category === '薪資收入' ? 'salary' : '';
      if (k && !seen[k]) seen[k] = keep[r.row] = r;
    });
    ['income', 'available', 'expense'].forEach(function (sec) {
      // 支出一直清到統計區前面，範圍外的殘留也一起清
      var z = sec === 'expense' ? { first: a.expense.first, last: a.stat - 1 } : a[sec];
      sheet.getRange(z.first, 1, z.last - z.first + 1, 6).clearNote();
      for (var r = z.first; r <= z.last; r++) if (!keep[r] && !blankRow_(a, r)) sheet.getRange(r, 1, 1, 6).clearContent();
    });
    var first = true;
    Object.keys(keep).map(Number).sort(function (x, y) { return x - y; }).forEach(function (row) {
      var r = keep[row];
      sheet.getRange(row, 1).clearContent(); sheet.getRange(row, 5, 1, 2).clearContent();
      if (r.kind !== 'opening') {
        var last = new Date(Date.UTC(year, month, 0)).getUTCDate();
        var day = r.date && !r.dateMismatch ? Math.min(+r.date.slice(8), last) : 1;
        writeDate_(ctx, row, year + '-' + pad_(month) + '-' + pad_(day));
      } else if (first) { first = false; writeDate_(ctx, row, year + '-' + pad_(month) + '-01'); }
    });
    for (var r = 1; r <= a.n; r++) for (var c = 1; c <= 7; c++) {
      var input = ['income', 'available', 'expense'].some(function (s) { return r >= a[s].first && r <= a[s].last; });
      if (input) continue;
      var f = a.fx[r - 1][c - 1], t = String(a.val[r - 1][c - 1]);
      if (f) {
        // 直接扣掉某一筆支出的寫法（例如 -E30）只屬於舊的月份，新月份要拿掉
        var g = f.replace(/([+-])\$?[A-G]\$?(\d+)(?![\d:(])/g, function (x, sign, n) { return +n >= a.expense.first && +n <= a.expense.last ? '' : x; });
        if (g !== f) { sheet.getRange(r, c).setFormula(g); sheet.getRange(r, c).clearNote(); }
      } else if (new RegExp('^\\s*' + from.m + '\\s*月').test(t)) sheet.getRange(r, c).setValue(t.replace(/^\s*\d+\s*月/, month + '月'));
    }

    var b = parseAfter_(ctx), bStat = stats_(b), names = Object.keys(aStat.balances);
    var ok = bStat.errors === 0 && close_(bStat.cash + bStat.card, 0) && b.records.every(function (x) { return x.amount === null; }) &&
      names.join() === Object.keys(bStat.balances).join() && names.every(function (k) { return close_(bStat.balances[k], 0); }) &&
      Object.keys(bStat.categories).every(function (k) { return close_(bStat.categories[k], 0); }) &&
      a.expense.first === b.expense.first && a.expense.last === b.expense.last;
    if (!ok) fail_('VERIFY', '用 ' + from.m + ' 月複製出來的數字沒有歸零，已經取消，原本的月份沒有變。請在試算表手動建立。');
    sheet.setName(month + '月');
    SpreadsheetApp.flush();
  } catch (err) {
    try { ss.deleteSheet(sheet); SpreadsheetApp.flush(); } catch (e) { /* 刪不掉也不影響其他月份，下次建立時會再清 */ }
    throw err;
  }
  return done;
}
function blankRow_(p, r) { return !p.text[r - 1].slice(0, 6).join('').trim() && !p.fx[r - 1].slice(0, 6).join(''); }

function setExcluded_(req) {
  var ctx = openMonth_(req.year, req.month), r = locate_(parse_(ctx), req);
  putExclusion_(ctx.year, ctx.month, r.id, !!req.excluded);
  return { type: 'exclude', year: ctx.year, month: ctx.month, id: r.id };
}

/** 用內容指紋找紀錄；找不到代表試算表那邊改過或刪除了。 */
function locate_(p, req) {
  var id = String(req.id || ''), h = id.split('#')[0];
  var same = p.records.filter(function (r) { return r.id.split('#')[0] === h; });
  if (same.length) return same.filter(function (r) { return r.id === id; })[0] || same[same.length - 1];
  var now = p.records.filter(function (r) { return r.row === req.row; })[0];
  fail_('CONFLICT', '這筆紀錄在試算表已經改過或刪除了。', { current: now ? strip_(now) : null, currentId: now ? now.id : null });
}

function insert_(ctx, rec) {
  var p = parse_(ctx), sheet = ctx.sheet, sec = rec.section, zone = p[sec];
  var total = totals_(p), bal = stats_(p), warning = null;
  var list = p.records.filter(function (r) { return r.section === sec; });
  var row, moved = false, lastRec = list[list.length - 1];
  var rules = sheet.getRange(zone.first, 3, zone.last - zone.first + 1, 1).getDataValidations();
  var anyRule = rules.some(function (x) { return x[0]; });
  var usable = function (r) { return !anyRule || !!(rules[r - zone.first] && rules[r - zone.first][0]); };
  var lastUsable = zone.last;
  while (sec !== 'expense' && lastUsable > zone.first && !usable(lastUsable)) lastUsable--;

  if (sec === 'expense') {
    var prev = null;
    list.forEach(function (r) { if (r.date && r.date <= rec.date) prev = r; });
    if (!list.length) row = zone.first;
    else if (prev === lastRec) {
      if (lastRec.row + 1 < zone.last) row = lastRec.row + 1;
      else if (lastRec.row + 1 === zone.last) {
        // 用到最後一個空白列之前，先在範圍內補一列，公式範圍會一起延伸
        row = zone.last; sheet.insertRowBefore(row); styleRow_(sheet, row + 1, row);
      } else {
        // 範圍已經填滿：在最後一筆前插入，把最後一筆往上移
        sheet.insertRowBefore(lastRec.row);
        copyRow_(sheet, lastRec.row + 1, lastRec.row); row = lastRec.row + 1; moved = true;
      }
    } else if (prev) { sheet.insertRowAfter(prev.row); row = prev.row + 1; styleRow_(sheet, prev.row, row); }
    else {
      // 比第一筆還早：在第一筆後面插入，把第一筆往下移，公式範圍不變
      row = list[0].row; sheet.insertRowAfter(row);
      copyRow_(sheet, row, row + 1); moved = true;
    }
  } else {
    var isPay = sec === 'available' && /line pay money/i.test(rec.account);
    var lo = zone.first, hi = lastUsable;
    if (sec === 'available' && p.linePay) {
      if (isPay) { lo = p.linePay.first; hi = p.linePay.last; } else hi = p.linePay.first - 1;
    }
    row = firstBlank_(p, usable, lo, hi);
    if (!row && isPay && p.linePay) {
      sheet.insertRowBefore(hi); copyRow_(sheet, hi + 1, hi); row = hi + 1; moved = true;
    } else if (!row) { sheet.insertRowAfter(hi); row = hi + 1; styleRow_(sheet, hi, row); }
  }
  // 原內容已經移到旁邊的新列，這一列清空再寫
  if (moved) sheet.getRange(row, 1, 1, 6).clearContent();

  // 日期：和上一筆同一天就留空，沿用你原本的記法
  var q = parseAfter_(ctx);
  var above = q.records.filter(function (r) { return r.section === sec && r.row < row; }).pop();
  var below = q.records.filter(function (r) { return r.section === sec && r.row > row; })[0];
  // 原本靠上方日期的下一筆，要先補上自己的日期
  if (below && !below.ownDate && below.date && below.date !== rec.date) writeDate_(ctx, below.row, below.date);
  if (!(above && above.date === rec.date)) writeDate_(ctx, row, rec.date);
  [['item', 2], ['category', 3], ['account', 4], ['amount', 5], ['note', 6]].forEach(function (x) { writeCell_(sheet, row, x[1], rec[x[0]]); });

  var after = parseAfter_(ctx), now = stats_(after);
  var ok = sec === 'expense' ? close_(totals_(after) - total, rec.amount) : close_(totals_(after), total);
  if (!ok || now.errors > bal.errors) {
    var bad = after.records.filter(function (r) { return r.section === sec && r.row === row; })[0];
    if (bad) remove_(ctx, after, bad, true);
    fail_('VERIFY', '寫入後統計對不上，已經復原。');
  }
  if (sec === 'available') {
    var key = Object.keys(bal.balances).filter(function (k) { return k.toLowerCase() === rec.account.toLowerCase(); })[0];
    if (key && !close_(now.balances[key] - bal.balances[key], rec.amount)) warning = '已寫入，但這個月的「' + key + '餘額」公式沒有包含這一列，請在試算表確認。';
  }
  var made = after.records.filter(function (r) { return r.section === sec && r.row === row; })[0];
  if (!made) fail_('SERVER', '寫入後讀不到新紀錄，請重新整理確認。');
  return { row: row, id: made.id, warning: warning };
}

/** 有公式直接指向這一列（例如 -E28）就不能刪，否則會變成 #REF!。 */
function canRemove_(p, rec) {
  if (rec.section !== 'expense') return;
  for (var r = 0; r < p.fx.length; r++) for (var c = 0; c < 7; c++) {
    var f = p.fx[r][c];
    if (!f || r + 1 === rec.row) continue;
    var plain = f.replace(/"[^"]*"/g, '').replace(/\$/g, '').replace(/[A-Z]+\d+:[A-Z]+\d+/g, '');
    if (new RegExp('\\b[A-Z]+' + rec.row + '\\b').test(plain)) {
      fail_('REFERENCED', '試算表第 ' + (r + 1) + ' 列的公式直接用到這一筆，刪除會讓公式出錯。請先在試算表調整公式。');
    }
  }
}

function remove_(ctx, p, rec, quiet) {
  var total = totals_(p), sheet = ctx.sheet;
  var next = p.records.filter(function (r) { return r.section === rec.section && r.row > rec.row; })[0];
  if (rec.ownDate && next && !next.ownDate) writeDate_(ctx, next.row, rec.date);
  if (rec.section === 'expense' && p.expense.last - p.expense.first > 5) sheet.deleteRow(rec.row);
  else sheet.getRange(rec.row, 1, 1, 6).clearContent();
  if (quiet) { SpreadsheetApp.flush(); return; }
  var after = parseAfter_(ctx);
  var want = rec.section === 'expense' ? -(rec.amount || 0) : 0;
  if (!close_(totals_(after) - total, want)) {
    insert_(ctx, strip_(rec));
    fail_('VERIFY', '刪除後統計對不上，已經復原。');
  }
}

/* ───────────── 小工具 ───────────── */

function parseAfter_(ctx) { SpreadsheetApp.flush(); return parse_(ctx); }
function totals_(p) { var s = stats_(p); return s.cash + s.card; }
function close_(a, b) { return Math.abs(a - b) < 0.01; }
function pad_(n) { return (n < 10 ? '0' : '') + n; }

/** 找第一個空白資料列。有下拉選單的才是資料列，區塊之間的分隔空行不使用。 */
function firstBlank_(p, usable, lo, hi) {
  for (var r = lo; r <= hi; r++) {
    if (usable(r) && !p.text[r - 1].slice(0, 6).join('').trim() && !p.fx[r - 1].slice(0, 6).join('')) return r;
  }
  return 0;
}

function copyRow_(sheet, from, to) { sheet.getRange(from, 1, 1, 6).copyTo(sheet.getRange(to, 1, 1, 6)); }

function styleRow_(sheet, from, to) {
  if (from === to) return;
  var a = sheet.getRange(from, 1, 1, 7), b = sheet.getRange(to, 1, 1, 7);
  a.copyTo(b, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  a.copyTo(b, SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
}

function writeCell_(sheet, row, col, v) {
  var cell = sheet.getRange(row, col);
  if (cell.getFormula()) fail_('FORMULA', '第 ' + row + ' 列是公式，已停止寫入。');
  if (v === '' || v === null || v === undefined) { cell.clearContent(); return; }
  // 「7-11」會被試算表當成日期、「=」開頭會變公式，所以這類文字前面加 '（不會顯示）
  if (typeof v === 'string' && /^[\d=+\-@']/.test(v)) v = "'" + v;
  cell.setValue(v);
}

function writeDate_(ctx, row, ymd) {
  var cell = ctx.sheet.getRange(row, 1);
  cell.setValue(Utilities.parseDate(ymd, ctx.ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd'));
  cell.setNumberFormat('yyyy/m/d');
}

function toDate_(v, text, tz) {
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v)) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  var m = /^(20\d{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/.exec(text);
  return m ? m[1] + '-' + pad_(+m[2]) + '-' + pad_(+m[3]) : null;
}

function toAmount_(v) {
  if (typeof v === 'number') return v;
  var s = String(v).replace(/[^\d.\-]/g, '');
  return s && !isNaN(+s) ? +s : null;
}

function hash_(s) {
  var a = 0xdeadbeef, b = 0x41c6ce57;
  for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(36) + (a >>> 0).toString(36);
}

function clean_(r) {
  r = r || {};
  var s = function (v, n) { return String(v === undefined || v === null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n); };
  var out = { section: r.section, date: s(r.date, 10), item: s(r.item, 80), category: s(r.category, 40),
    account: s(r.account, 40), amount: Number(r.amount), note: s(r.note, 200) };
  if (['income', 'available', 'expense'].indexOf(out.section) < 0) fail_('BAD_REQUEST', '紀錄類型不正確');
  if (!/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(out.date)) fail_('BAD_REQUEST', '日期不正確');
  if (r.amount === null || r.amount === '' || !isFinite(out.amount) || Math.abs(out.amount) > 99999999) fail_('BAD_REQUEST', '金額不正確');
  if (!out.item) out.item = out.category;
  if (!out.category || !out.account) fail_('BAD_REQUEST', '請選擇分類和帳戶');
  return out;
}

function strip_(r) {
  return { section: r.section, date: r.date, item: r.item, category: r.category, account: r.account, amount: r.amount, note: r.note };
}
function sameContent_(a, b) { return JSON.stringify(strip_(a)) === JSON.stringify(strip_(b)); }
function idAt_(p, rec) { var s = p.records.filter(function (r) { return sameContent_(r, rec); }); return s.length ? s[s.length - 1].id : null; }

/* ───────────── 手帳資料檔（和財務試算表分開） ───────────── */

function dataBook_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('DATA_ID');
  if (id) return SpreadsheetApp.openById(id);
  var folder = folder_(), it = folder.getFilesByName(DATA_FILE), ss;
  if (it.hasNext()) ss = SpreadsheetApp.openById(it.next().getId());
  else {
    ss = SpreadsheetApp.create(DATA_FILE);
    DriveApp.getFileById(ss.getId()).moveTo(folder);
  }
  var need = { log: ['opId', 'time', 'action', 'state', 'before', 'result'], exclusions: ['period', 'id'], settings: ['key', 'value'] };
  Object.keys(need).forEach(function (name) {
    if (ss.getSheetByName(name)) return;
    var sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, need[name].length).setValues([need[name]]);
    sh.getRange(1, 1, sh.getMaxRows(), need[name].length).setNumberFormat('@');
  });
  props.setProperty('DATA_ID', ss.getId());
  return ss;
}

function findOp_(log, opId) {
  var n = log.getLastRow();
  if (n < 2) return null;
  var ids = log.getRange(2, 1, n - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) if (ids[i][0] === opId) {
    var v = log.getRange(i + 2, 1, 1, 6).getValues()[0];
    return { row: i + 2, state: v[3], before: v[4] ? JSON.parse(v[4]) : null, result: v[5] ? JSON.parse(v[5]) : null };
  }
  return null;
}

function startOp_(log, req) {
  var before = '';
  if (req.action === 'addRecord' || req.action === 'updateRecord' || req.action === 'deleteRecord') {
    var p = parse_(openMonth_(req.year, req.month)), r = req.action === 'addRecord' ? clean_(req.record) : null;
    var h = String(req.id || '').split('#')[0];
    before = JSON.stringify({ count: p.records.filter(function (x) { return r ? sameContent_(x, r) : x.id.split('#')[0] === h; }).length });
  }
  var row = log.getLastRow() + 1;
  var time = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd HH:mm:ss');
  log.getRange(row, 1, 1, 6).setValues([[req.opId, time, req.action, 'started', before, '']]);
  SpreadsheetApp.flush();
  return row;
}

function finishOp_(log, row, result) {
  log.getRange(row, 4, 1, 1).setValues([['done']]);
  log.getRange(row, 6, 1, 1).setValues([[JSON.stringify(result)]]);
}

function exclusions_(year, month) {
  var sh = dataBook_().getSheetByName('exclusions'), n = sh.getLastRow(), out = {};
  if (n < 2) return out;
  var key = year + '-' + pad_(month);
  sh.getRange(2, 1, n - 1, 2).getValues().forEach(function (v) { if (v[0] === key) out[v[1]] = true; });
  return out;
}

function putExclusion_(year, month, id, on) {
  var sh = dataBook_().getSheetByName('exclusions'), n = sh.getLastRow(), key = year + '-' + pad_(month);
  var rows = n < 2 ? [] : sh.getRange(2, 1, n - 1, 2).getValues();
  for (var i = 0; i < rows.length; i++) if (rows[i][0] === key && rows[i][1] === id) {
    if (!on) sh.deleteRow(i + 2);
    return;
  }
  if (on) sh.getRange(n + 1, 1, 1, 2).setValues([[key, id]]);
}

/* ───────────── 手帳：備註、貼紙、回顧、願望 ─────────────
 * 分頁「diary」一列一個項目：key、內容（JSON）、更新時間。
 *   day:2026-12-22   某一天的心情、事件、備註、貼紙
 *   month:2026-12    月回顧的一句話      year:2026  年回顧的一句話
 *   wish:編號        一個願望和存入紀錄   meta:stickers  已收集的貼紙
 *   meta:game        柚柚的經驗值、衣服、成就   meta:room   房間佈置
 *   meta:auto        自動扣款的設定             meta:autolog  每個設定寫到哪一天
 */

var DIARY_KEY = /^(day:20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])|month:20\d{2}-(0[1-9]|1[0-2])|year:20\d{2}|wish:[\w-]{8,64}|meta:(stickers|game|room|opening|auto|autolog))$/;

function diarySheet_() {
  var ss = dataBook_(), sh = ss.getSheetByName('diary');
  if (sh) return sh;
  try { sh = ss.insertSheet('diary'); } catch (e) { return ss.getSheetByName('diary'); } // 兩台裝置同時第一次開啟
  sh.getRange(1, 1, 1, 3).setValues([['key', 'data', 'updated']]);
  sh.getRange(1, 1, sh.getMaxRows(), 3).setNumberFormat('@');
  return sh;
}

function diaryRows_(sh) {
  var n = sh.getLastRow();
  return n < 2 ? [] : sh.getRange(2, 1, n - 1, 2).getValues();
}

/** 新版 App 會帶 diaryRev；內容沒變就只回版本。 */
function withDiary_(req, out) {
  if (req.diaryRev === undefined) return out;
  var rows = diaryRows_(diarySheet_()), rev = hash_(JSON.stringify(rows)), items = {};
  if (req.diaryRev === rev) { out.diary = { rev: rev }; return out; }
  rows.forEach(function (v) { if (v[0]) try { items[v[0]] = JSON.parse(v[1]); } catch (e) { /* 被手動改壞的列略過，不影響其他天 */ } });
  out.diary = { rev: rev, items: items };
  return out;
}

/* ───────────── 自動扣款 ─────────────
 * 設定存在手帳資料，寫入走和 App 一樣的「新增紀錄」，所以同樣會核對統計。
 * 操作編號固定是「設定＋日期」，每天排程和 App 同時執行也只會寫一筆。
 */

function readItem_(key) {
  var hit = diaryRows_(diarySheet_()).filter(function (v) { return v[0] === key; })[0];
  try { return hit ? JSON.parse(hit[1]) : {}; } catch (e) { return {}; }
}
function daysOf_(ymd) { return Math.round(Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8)) / 86400000); }

/** 從第一次扣款日開始，每 1／3／12 個月一次；沒有 31 號的月份用最後一天。 */
function dues_(rule, after, until) {
  var y = +rule.start.slice(0, 4), m = +rule.start.slice(5, 7) - 1, d = +rule.start.slice(8), out = [];
  for (var i = 0; i < 1200; i += rule.every) {
    var last = new Date(Date.UTC(y, m + i + 1, 0));
    var day = last.getUTCFullYear() + '-' + pad_(last.getUTCMonth() + 1) + '-' + pad_(Math.min(d, last.getUTCDate()));
    if (day > until) break;
    if (day > after) out.push(day);
  }
  return out;
}

function runAuto_() {
  var today = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd');
  var rules = readItem_('meta:auto'), log = readItem_('meta:autolog'), patch = {}, months = {}, ok = /^20\d{2}-\d{2}-\d{2}$/;
  Object.keys(rules).forEach(function (id) {
    var r = rules[id], seen = log[id] || {};
    if (!r || r.off || !/^[\w-]{4,24}$/.test(id) || !ok.test(r.start) || !ok.test(r.since) || [1, 3, 12].indexOf(r.every) < 0) return;
    // since：設定（或重新開啟）的那天。更早的日期不補，避免和自己記過的重複
    var before = Utilities.formatDate(new Date((daysOf_(r.since) - 1) * 86400000), 'UTC', 'yyyy-MM-dd');
    var after = seen.last && seen.last > before ? seen.last : before;
    var note = function (o) { patch[id] = Object.assign(patch[id] || {}, o); };
    dues_(r, after, today).slice(0, 24).every(function (day) {
      var y = +day.slice(0, 4), m = +day.slice(5, 7);
      var rec = { section: 'expense', date: day, item: r.item, category: r.cat, account: r.acct, amount: r.amount, note: r.note || '' };
      try {
        rec = clean_(rec);
        var opId = 'auto-' + id + '-' + day;
        // 前後 3 天已經有同品項、同付款、同金額的紀錄，就當作自己記過了
        var mine = !findOp_(dataBook_().getSheetByName('log'), opId) && parse_(openMonth_(y, m)).records.some(function (x) {
          return x.kind === 'expense' && x.date && x.item === rec.item && x.account === rec.account && x.amount === rec.amount && Math.abs(daysOf_(x.date) - daysOf_(day)) <= 3;
        });
        if (!mine) write_({ action: 'addRecord', opId: opId, year: y, month: m, record: rec }, addRecord_).months.forEach(function (v) { months[v.year + '-' + v.month] = v; });
        note({ last: day, mine: mine ? true : null, err: null });
        return true;
      } catch (e) {
        // 還沒有分頁、試算表忙碌等等：記下原因，下次再試
        note({ err: String(e && e.message || e).slice(0, 120) });
        return false;
      }
    });
  });
  Object.keys(patch).forEach(function (id) { var a = log[id] || {}, b = patch[id]; if ((a.err || null) === (b.err || null) && b.last === undefined) delete patch[id]; });
  // 設定已經刪除的，紀錄也一起清掉
  Object.keys(log).forEach(function (id) { if (!rules[id]) patch[id] = null; });
  if (Object.keys(patch).length) log = saveDiary_({ key: 'meta:autolog', patch: patch }).item || {};
  return { id: null, warning: null, months: Object.keys(months).map(function (k) { return months[k]; }), key: 'meta:autolog', item: Object.keys(log).length ? log : null };
}

/** 只改有送來的欄位，所以手機和電腦分別改不同欄位時不會互相蓋掉。重送同一次結果相同。 */
function saveDiary_(req) {
  var key = String(req.key || ''), patch = req.patch;
  if (!DIARY_KEY.test(key)) fail_('BAD_REQUEST', '手帳項目不正確');
  if (patch !== null && !isMap_(patch)) fail_('BAD_REQUEST', '手帳內容不正確');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) fail_('BUSY', '試算表正在處理另一筆，請稍候');
  try {
    var sh = diarySheet_(), rows = diaryRows_(sh), at = -1;
    for (var i = 0; i < rows.length; i++) if (rows[i][0] === key) { at = i + 2; break; }
    var old = {};
    if (at > 0) try { old = JSON.parse(rows[at - 2][1]); } catch (e) { fail_('DIARY', '手帳資料這一格的格式不正確：' + key); }
    var next = patch === null ? null : merge_(old, patch);
    if (!next || !Object.keys(next).length) { if (at > 0) sh.deleteRow(at); return { id: null, warning: null, months: [], key: key, item: null }; }
    var text = JSON.stringify(next);
    if (text.length > 45000) fail_('TOO_LONG', '這個項目的內容太多，存不下了');
    var time = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd HH:mm:ss');
    var cell = sh.getRange(at > 0 ? at : rows.length + 2, 1, 1, 3);
    cell.setNumberFormat('@'); cell.setValues([[key, text, time]]);
    SpreadsheetApp.flush();
    return { id: null, warning: null, months: [], key: key, item: next };
  } finally {
    lock.releaseLock();
  }
}

function isMap_(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

/** 值是 null 就刪掉該欄；值是物件就往下一層合併；其他直接取代。 */
function merge_(old, patch) {
  var out = {};
  Object.keys(old).forEach(function (k) { out[k] = old[k]; });
  Object.keys(patch).forEach(function (k) {
    var v = patch[k];
    if (isMap_(v)) { v = merge_(isMap_(out[k]) ? out[k] : {}, v); if (!Object.keys(v).length) v = null; }
    if (v === null) delete out[k]; else out[k] = v;
  });
  return out;
}
