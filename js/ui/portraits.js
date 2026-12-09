// 案件與戰術面板立繪卡：DOA、T-CERT、防爆小組（EOD）、毒化災應變隊（EPA）、急救先鋒、
// CIT 警消衛協同、破門警方會同、OHCA 心電監測、急產分娩、RTF 警政特勤分層
// 以輕量內嵌 SVG 繪製，不依賴外部圖片資源，並即時連動案件／戰術狀態
'use strict';

function _portraitWrap(svg, title, titleCol, badgeHtml, desc, borderCol, bgCol) {
  return (
    '<div style="display:flex;gap:8px;align-items:center;padding:6px 8px;margin:4px 0;border-radius:6px;background:' +
    bgCol +
    ';border:1px solid ' +
    borderCol +
    '">' +
    svg +
    '<div style="min-width:0;flex:1;line-height:1.45">' +
    '<div style="font-size:12px;font-weight:700;color:' +
    titleCol +
    '">' +
    title +
    '</div>' +
    '<div style="font-size:11px;margin:2px 0">' +
    badgeHtml +
    '</div>' +
    '<div class="sub" style="font-size:10.5px">' +
    desc +
    '</div>' +
    '</div></div>'
  );
}

function portraitDoaHTML(inc, opt) {
  opt = opt || {};
  const pol = inc ? inc.pol | 0 : 0;
  const isCrime = !!(inc && inc.k === 'doacrime');
  const polBadge =
    pol >= 2
      ? '<span style="color:#4ade80;font-weight:600">🚓 警方已到場保全現場</span>'
      : pol === 1
        ? '<span style="color:#fbbf24;font-weight:600">🚓 警方趕赴保全中（' +
          Math.ceil((inc && inc.polT) || 0) +
          's）</span>'
        : '<span style="color:#f87171;font-weight:600">⚠ 尚待警方到場保全現場</span>';
  const sz = opt.compact ? 64 : 84;
  const svg =
    '<svg viewBox="0 0 96 96" width="' +
    sz +
    '" height="' +
    sz +
    '" style="flex:0 0 auto;border-radius:6px;background:#10141c;border:1px solid ' +
    (isCrime ? '#ef4444' : '#475569') +
    '" aria-label="明顯死亡現場立繪">' +
    '<defs>' +
    '<linearGradient id="doaBg" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="#171e2b"/><stop offset="100%" stop-color="#0d1118"/>' +
    '</linearGradient>' +
    '<linearGradient id="doaSheet" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0%" stop-color="#f8fafc"/><stop offset="65%" stop-color="#e2e8f0"/><stop offset="100%" stop-color="#cbd5e1"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect width="96" height="96" fill="url(#doaBg)"/>' +
    '<path d="M6 16 L36 16 L40 16 L90 16" stroke="#ef4444" stroke-width="1.3" fill="none" opacity="0.7"/>' +
    '<circle cx="90" cy="16" r="2" fill="#ef4444"/>' +
    '<text x="8" y="12" fill="#94a3b8" font-size="7" font-family="monospace">ECG 0 BPM</text>' +
    '<ellipse cx="48" cy="60" rx="34" ry="12" fill="rgba(0,0,0,0.45)"/>' +
    '<path d="M16 58 Q18 46 28 45 Q36 44 41 42 Q52 38 66 43 Q77 47 80 57 Q78 64 68 65 L24 65 Q16 64 16 58 Z" fill="url(#doaSheet)" stroke="#94a3b8" stroke-width="1"/>' +
    '<path d="M29 46 Q33 54 27 63 M48 41 Q51 53 46 64 M64 44 Q67 54 63 64" stroke="#cbd5e1" stroke-width="1.1" fill="none"/>' +
    '<ellipse cx="26" cy="52" rx="6.5" ry="5" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="0.7"/>' +
    '<polygon points="73,37 83,37 85,48 71,48" fill="#facc15" stroke="#854d0e" stroke-width="0.9"/>' +
    '<text x="78" y="45" text-anchor="middle" fill="#111827" font-size="7" font-weight="700">01</text>' +
    '<g transform="rotate(-6 48 78)">' +
    '<rect x="-4" y="73" width="104" height="9" fill="#facc15"/>' +
    '<path d="M0 73 L8 82 M16 73 L24 82 M32 73 L40 82 M48 73 L56 82 M64 73 L72 82 M80 73 L88 82" stroke="#111827" stroke-width="3.2"/>' +
    '<rect x="20" y="73.5" width="56" height="8" fill="#facc15"/>' +
    '<text x="48" y="79.8" text-anchor="middle" fill="#111827" font-size="6.4" font-weight="700">' +
    (isCrime ? '刑案封鎖線' : '警察封鎖線') +
    '</text></g>' +
    '</svg>';
  return _portraitWrap(
    svg,
    isCrime ? '明顯死亡（疑似刑案）' : '明顯死亡（DOA）',
    '#f1f5f9',
    polBadge,
    '確認死亡徵象後不予急救，維持現場原狀交由警方封鎖保全與相驗。',
    isCrime ? 'rgba(239,68,68,.45)' : 'rgba(148,163,184,.3)',
    'rgba(15,23,42,.72)',
  );
}

function portraitTcertHTML(inc, opt) {
  opt = opt || {};
  const vil = (inc && inc.tcertN) || '社區';
  const stTxt = opt.st || (inc && inc.rev ? '正在現場進行初期輕搜救與疏導' : '已先行於現場展開輕搜救');
  const sz = opt.compact ? 64 : 84;
  const svg =
    '<svg viewBox="0 0 96 96" width="' +
    sz +
    '" height="' +
    sz +
    '" style="flex:0 0 auto;border-radius:6px;background:#161b24;border:1px solid rgba(249,115,22,.6)" aria-label="T-CERT 防災士立繪">' +
    '<defs>' +
    '<linearGradient id="tcBg" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="#1f2937"/><stop offset="100%" stop-color="#111827"/>' +
    '</linearGradient>' +
    '<linearGradient id="tcVest" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="#fb923c"/><stop offset="100%" stop-color="#ea580c"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect width="96" height="96" fill="url(#tcBg)"/>' +
    '<circle cx="48" cy="40" r="34" fill="rgba(251,146,60,0.1)"/>' +
    '<path d="M18 96 L23 64 Q27 56 37 54 L59 54 Q69 56 73 64 L78 96 Z" fill="#334155"/>' +
    '<path d="M29 55 L41 55 L48 66 L55 55 L67 55 L70 96 L26 96 Z" fill="url(#tcVest)" stroke="#c2410c" stroke-width="0.9"/>' +
    '<rect x="31" y="55" width="5" height="41" fill="#fef08a" opacity="0.9"/>' +
    '<rect x="60" y="55" width="5" height="41" fill="#fef08a" opacity="0.9"/>' +
    '<rect x="27" y="78" width="42" height="5" fill="#fef08a" opacity="0.92"/>' +
    '<rect x="40" y="67" width="16" height="7" rx="1.5" fill="#1e293b"/>' +
    '<text x="48" y="72.4" text-anchor="middle" fill="#fde047" font-size="4.8" font-weight="700">T-CERT</text>' +
    '<path d="M43 56 L48 64 L53 56" stroke="#38bdf8" stroke-width="1" fill="none"/>' +
    '<circle cx="48" cy="64.5" r="1.6" fill="#e2e8f0"/>' +
    '<rect x="70" y="73" width="6" height="14" rx="2" fill="#0f172a" stroke="#64748b" stroke-width="0.8"/>' +
    '<polygon points="73,73 66,58 80,58" fill="rgba(254,240,138,0.22)"/>' +
    '<rect x="69.5" y="71.5" width="7" height="2.4" rx="0.8" fill="#fef08a"/>' +
    '<rect x="43" y="47" width="10" height="9" rx="3" fill="#e6bfa3"/>' +
    '<ellipse cx="35.9" cy="40" rx="2.5" ry="3.5" fill="#ecc7ad" stroke="rgba(0,0,0,.18)" stroke-width="0.6"/><ellipse cx="60.1" cy="40" rx="2.5" ry="3.5" fill="#ecc7ad" stroke="rgba(0,0,0,.18)" stroke-width="0.6"/><ellipse cx="48" cy="39" rx="12.5" ry="13.5" fill="#ecc7ad"/><path d="M38.625 43.725 Q48 52.77 57.375 43.725" stroke="rgba(120,60,40,.08)" stroke-width="2.8" fill="none" stroke-linecap="round"/>' +
    '<path d="M35.5 36 Q36 27 48 27 Q60 27 60.5 36 L58 34 Q48 31 38 34 Z" fill="#1f2937"/>' +
    '<circle cx="43.5" cy="39" r="1.35" fill="#111827"/><circle cx="43.95" cy="38.55" r="0.45" fill="#fff"/>' +
    '<circle cx="52.5" cy="39" r="1.35" fill="#111827"/><circle cx="52.95" cy="38.55" r="0.45" fill="#fff"/>' +
    '<path d="M44.5 45 Q48 47.4 51.5 45" stroke="#7c4a36" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
    '<path d="M33 34 Q34 15 48 15 Q62 15 63 34 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1"/>' +
    '<path d="M31 34 Q48 31 65 34 L64 36.5 Q48 34 32 36.5 Z" fill="#e2e8f0"/>' +
    '<rect x="34.5" y="27" width="27" height="3.8" rx="1.2" fill="#f97316"/>' +
    '<rect x="44" y="23.5" width="8" height="4.5" rx="1.4" fill="#1e293b"/>' +
    '<circle cx="48" cy="25.8" r="1.6" fill="#fef08a"/>' +
    '<path d="M36 37 L42 50 M60 37 L54 50" stroke="#475569" stroke-width="0.9" fill="none"/>' +
    '<rect x="4" y="84" width="88" height="10" rx="2" fill="rgba(15,23,42,0.85)"/>' +
    '<text x="48" y="91.2" text-anchor="middle" fill="#fb923c" font-size="6.4" font-weight="700">臺灣防災士 · 輕搜救</text>' +
    '</svg>';
  return _portraitWrap(
    svg,
    esc(vil) + ' T-CERT 防災士',
    '#fdba74',
    '<span style="color:#fef3c7">' + esc(stTxt) + '</span>',
    '僅受過輕搜救與疏導訓練，無呼吸器與重型機具；作業能力弱於消防菜鳥與義消。',
    'rgba(249,115,22,.45)',
    'rgba(30,24,18,.78)',
  );
}

// A1. 刑事局／警方防爆小組（EOD）
function portraitEodHTML(inc, B, opt) {
  opt = opt || {};
  const E = B && B.eod ? B.eod : null;
  const pol = inc ? inc.pol | 0 : 0;
  const disarmed = !!(E && E.disarmed);
  const working = !!(E && E.found && !disarmed && E.pol >= 2);
  let badge;
  if (disarmed) badge = '<span style="color:#4ade80;font-weight:600">✓ 防爆小組已安全拆解排除</span>';
  else if (working)
    badge =
      '<span style="color:#38bdf8;font-weight:600">💣 防爆小組進場拆解中（' +
      Math.round((E.disarm || 0) * 100) +
      '%）</span>';
  else if (E && E.found)
    badge =
      pol === 1
        ? '<span style="color:#fbbf24;font-weight:600">🚓 已偵檢確認・防爆小組趕赴中（' +
          Math.ceil((inc && inc.polT) || 0) +
          's）</span>'
        : '<span style="color:#fbbf24;font-weight:600">🚓 已偵檢確認・待警方防爆小組到場</span>';
  else if (E) badge = '<span style="color:#fbbf24;font-weight:600">🤖 待機器人／化災組遠距偵檢（禁近身）</span>';
  else
    badge =
      pol >= 2
        ? '<span style="color:#38bdf8;font-weight:600">🚓 警方防爆警戒中・待遠距偵檢</span>'
        : pol === 1
          ? '<span style="color:#fbbf24;font-weight:600">🚓 警方防爆小組趕赴中（' +
            Math.ceil((inc && inc.polT) || 0) +
            's）</span>'
          : '<span style="color:#f87171;font-weight:600">⚠ 爆裂物管制・請轉報 110 防爆小組</span>';
  const sz = opt.compact ? 64 : 84;
  const ledCol = disarmed ? '#4ade80' : working ? '#38bdf8' : '#f59e0b';
  const svg =
    '<svg viewBox="0 0 96 96" width="' +
    sz +
    '" height="' +
    sz +
    '" style="flex:0 0 auto;border-radius:6px;background:#12161d;border:1px solid ' +
    (disarmed ? 'rgba(74,222,128,.6)' : 'rgba(245,158,11,.6)') +
    '" aria-label="防爆小組 EOD 立繪">' +
    '<defs>' +
    '<linearGradient id="eodBg" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="#1e242e"/><stop offset="100%" stop-color="#0f131a"/>' +
    '</linearGradient>' +
    '<linearGradient id="eodSuit" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="#526055"/><stop offset="100%" stop-color="#2f3a32"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect width="96" height="96" fill="url(#eodBg)"/>' +
    // 警戒光暈與排爆機器人剪影（右側）
    '<circle cx="38" cy="44" r="30" fill="rgba(245,158,11,0.08)"/>' +
    '<g opacity="0.9">' +
    '<rect x="65" y="65" width="22" height="10" rx="2.5" fill="#334155" stroke="#64748b" stroke-width="0.9"/>' +
    '<rect x="63" y="74" width="26" height="5" rx="2.5" fill="#0f172a" stroke="#94a3b8" stroke-width="0.8"/>' +
    '<path d="M76 65 L79 52 L88 47" stroke="#94a3b8" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
    '<circle cx="79" cy="52" r="2" fill="#f59e0b"/>' +
    '<circle cx="88" cy="47" r="2" fill="' +
    ledCol +
    '"/>' +
    '</g>' +
    // 厚重防爆衣肩甲與軀幹
    '<path d="M10 92 Q12 60 22 52 L54 52 Q64 60 66 92 Z" fill="url(#eodSuit)" stroke="#1f2922" stroke-width="1.2"/>' +
    // 防爆衣立領護頸與胸甲分塊
    '<path d="M22 53 Q38 45 54 53 L51 64 L25 64 Z" fill="#3f4d43" stroke="#64746a" stroke-width="0.9"/>' +
    '<rect x="21" y="65" width="34" height="16" rx="3" fill="#46554a" stroke="#263029" stroke-width="0.9"/>' +
    '<rect x="27" y="69" width="22" height="8" rx="1.5" fill="#111827"/>' +
    '<text x="38" y="75" text-anchor="middle" fill="#fde047" font-size="5.6" font-weight="700" font-family="monospace">EOD</text>' +
    // 厚重防爆頭盔與面罩
    '<path d="M21 43 Q20 17 38 16 Q56 17 55 43 Q53 52 38 53 Q23 52 21 43 Z" fill="#364239" stroke="#64746a" stroke-width="1.1"/>' +
    '<path d="M25 30 Q38 25 51 30 L50 43 Q38 47 26 43 Z" fill="#0f172a" stroke="#94a3b8" stroke-width="1"/>' +
    '<path d="M29 33 Q36 30 44 32" stroke="#38bdf8" stroke-width="1.4" opacity="0.55" fill="none" stroke-linecap="round"/>' +
    // 頭盔側邊警示燈
    '<circle cx="53" cy="28" r="2.3" fill="' +
    ledCol +
    '"/>' +
    // 底部標籤條
    '<rect x="4" y="84" width="88" height="10" rx="2" fill="rgba(15,23,42,0.88)"/>' +
    '<text x="48" y="91.2" text-anchor="middle" fill="' +
    (disarmed ? '#86efac' : '#fcd34d') +
    '" font-size="6.3" font-weight="700">刑事局防爆小組 · EOD</text>' +
    '</svg>';
  return _portraitWrap(
    svg,
    '防爆小組（EOD）聯防處置',
    disarmed ? '#86efac' : '#fcd34d',
    badge,
    '爆裂物須先淨空圍觀並遠距偵檢，待防爆小組進場拆解；消防幫浦車於外圍待命警戒。',
    disarmed ? 'rgba(74,222,128,.45)' : 'rgba(245,158,11,.45)',
    'rgba(24,22,16,.78)',
  );
}

// A2. 環境部毒化災應變隊（EPA Hazmat）
function portraitEpaHTML(inc, B, opt) {
  opt = opt || {};
  const st = inc ? inc.epa | 0 : 0;
  const chemKnown = !!(B && B.chemK && B.chem);
  const dwnWarn = !!(B && B.dwn && B.dwn.r > 0.05 && B.dwn.mode !== 'evac');
  let badge;
  if (st >= 3) badge = '<span style="color:#4ade80;font-weight:600">✓ 應變隊已到場（A 級偵檢／止漏／除污）</span>';
  else if (st === 2)
    badge =
      '<span style="color:#c4b5fd;font-weight:600">🚐 偵檢車與除污車趕赴中（' +
      Math.ceil((inc && inc.epaT) || 0) +
      's）</span>';
  else
    badge =
      '<span style="color:#c4b5fd;font-weight:600">⏱ 毒化災應變隊集結整備中（' +
      (typeof fmt === 'function' ? fmt((inc && inc.epaT) || 0) : Math.ceil((inc && inc.epaT) || 0) + 's') +
      '）</span>';
  const desc =
    (chemKnown ? '已辨識：' + esc(B.chem.n) + '。' : '擅長快速 FTIR 化物辨識、止漏與除污，不消耗消防防護衣套數。') +
    (dwnWarn ? ' ⚠ 下風處氣體飄散中，需 110 協助疏散。' : '');
  const sz = opt.compact ? 64 : 84;
  const svg =
    '<svg viewBox="0 0 96 96" width="' +
    sz +
    '" height="' +
    sz +
    '" style="flex:0 0 auto;border-radius:6px;background:#141222;border:1px solid rgba(167,139,250,.6)" aria-label="環境部毒化災應變隊立繪">' +
    '<defs>' +
    '<linearGradient id="epaBg" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="#231c3d"/><stop offset="100%" stop-color="#110e1f"/>' +
    '</linearGradient>' +
    '<linearGradient id="epaSuit" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#ca8a04"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect width="96" height="96" fill="url(#epaBg)"/>' +
    // 毒氣霧氣背景
    '<circle cx="20" cy="24" r="16" fill="rgba(163,230,53,0.12)"/>' +
    '<circle cx="78" cy="30" r="18" fill="rgba(167,139,250,0.14)"/>' +
    // A 級全氣密防護衣連帽輪廓
    '<path d="M16 94 Q18 56 30 48 L30 28 Q31 13 46 13 Q61 13 62 28 L62 48 Q74 56 76 94 Z" fill="url(#epaSuit)" stroke="#854d0e" stroke-width="1.1"/>' +
    // 防護衣拉鍊線與反光條
    '<line x1="46" y1="49" x2="46" y2="85" stroke="#a16207" stroke-width="1.2"/>' +
    '<rect x="25" y="64" width="42" height="4.5" fill="#fef9c3" opacity="0.85"/>' +
    // 紫色 EPA 識別臂章
    '<rect x="36" y="53" width="20" height="7.5" rx="1.5" fill="#4c1d95"/>' +
    '<text x="46" y="58.6" text-anchor="middle" fill="#f5f3ff" font-size="5" font-weight="700" font-family="monospace">EPA·A</text>' +
    // 氣密面窗
    '<rect x="33" y="24" width="26" height="16" rx="6" fill="#0f172a" stroke="#64748b" stroke-width="1.1"/>' +
    '<path d="M37 28 Q45 25 54 28" stroke="#67e8f9" stroke-width="1.5" opacity="0.7" fill="none" stroke-linecap="round"/>' +
    // 手持 FTIR 光譜偵檢儀（右側）
    '<rect x="66" y="54" width="16" height="22" rx="2.5" fill="#1e293b" stroke="#94a3b8" stroke-width="1"/>' +
    '<rect x="69" y="57" width="10" height="7" rx="1" fill="#052e16"/>' +
    '<path d="M70 62 L73 59 L75 61 L78 58" stroke="#4ade80" stroke-width="1.2" fill="none"/>' +
    '<line x1="74" y1="54" x2="78" y2="43" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round"/>' +
    '<circle cx="78" cy="43" r="2" fill="#a3e635"/>' +
    // 底部標籤
    '<rect x="4" y="84" width="88" height="10" rx="2" fill="rgba(15,23,42,0.88)"/>' +
    '<text x="48" y="91.2" text-anchor="middle" fill="#ddd6fe" font-size="6.1" font-weight="700">環境部毒化災應變隊</text>' +
    '</svg>';
  return _portraitWrap(
    svg,
    '環境部毒化災應變隊（EPA）',
    '#ddd6fe',
    badge,
    desc,
    'rgba(167,139,250,.45)',
    'rgba(24,18,38,.78)',
  );
}

// A3. 急救先鋒（CPR／AED 志願者）
function portraitPioneerHTML(inc, opt) {
  opt = opt || {};
  const pio = inc ? inc.pio | 0 : 0;
  const aed = !!(inc && inc.pioAed);
  const badge =
    pio === 2
      ? '<span style="color:#4ade80;font-weight:600">⚡ 已到場持續壓胸急救中' +
        (aed ? '（攜帶 AED 電擊器）' : '（徒手 CPR）') +
        '</span>'
      : pio === 1
        ? '<span style="color:#fbbf24;font-weight:600">🏃 志願者奔赴現場中（' +
          Math.ceil((inc && inc.pioT) || 0) +
          's' +
          (aed ? ' · 攜帶 AED' : '') +
          '）</span>'
        : '<span style="color:#94a3b8">○ 尚未有周邊急救先鋒響應</span>';
  const sz = opt.compact ? 64 : 84;
  const svg =
    '<svg viewBox="0 0 96 96" width="' +
    sz +
    '" height="' +
    sz +
    '" style="flex:0 0 auto;border-radius:6px;background:#0e1c20;border:1px solid ' +
    (pio === 2 ? 'rgba(74,222,128,.65)' : 'rgba(45,212,191,.55)') +
    '" aria-label="急救先鋒志願者立繪">' +
    '<defs>' +
    '<linearGradient id="pioBg" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="#132a30"/><stop offset="100%" stop-color="#0b161a"/>' +
    '</linearGradient>' +
    '<linearGradient id="pioJkt" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="#0d9488"/><stop offset="100%" stop-color="#115e59"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect width="96" height="96" fill="url(#pioBg)"/>' +
    '<circle cx="44" cy="40" r="32" fill="rgba(45,212,191,0.11)"/>' +
    // 便服運動外套與志願者識別臂章
    '<path d="M14 94 L20 62 Q24 54 34 52 L52 52 Q62 54 66 62 L72 94 Z" fill="url(#pioJkt)" stroke="#0f766e" stroke-width="0.9"/>' +
    '<path d="M35 52 L43 66 L51 52 Z" fill="#e2e8f0"/>' +
    '<rect x="19" y="64" width="12" height="6" rx="1.5" fill="#bef264"/>' +
    '<text x="25" y="68.8" text-anchor="middle" fill="#14532d" font-size="4.4" font-weight="700">CPR</text>' +
    // 頭像（無頭盔便服市民）
    '<rect x="38" y="45" width="10" height="8" rx="3" fill="#e6bfa3"/>' +
    '<ellipse cx="31.4" cy="37" rx="2.4" ry="3.4" fill="#f0cbb0" stroke="rgba(0,0,0,.18)" stroke-width="0.6"/><ellipse cx="54.6" cy="37" rx="2.4" ry="3.4" fill="#f0cbb0" stroke="rgba(0,0,0,.18)" stroke-width="0.6"/><ellipse cx="43" cy="36" rx="12" ry="13" fill="#f0cbb0"/><path d="M34 40.55 Q43 49.26 52 40.55" stroke="rgba(120,60,40,.08)" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M31 35 Q31 20 43 20 Q55 20 55 35 Q51 27 43 27 Q35 27 31 35 Z" fill="#1e293b"/>' +
    '<circle cx="38.5" cy="36.5" r="1.35" fill="#111827"/><circle cx="38.95" cy="36.05" r="0.45" fill="#fff"/>' +
    '<circle cx="47.5" cy="36.5" r="1.35" fill="#111827"/><circle cx="47.95" cy="36.05" r="0.45" fill="#fff"/>' +
    '<path d="M40 42.5 Q43 44.8 46 42.5" stroke="#7c4a36" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
    // 醒目 AED 電擊包（右側前景）
    '<rect x="59" y="54" width="28" height="24" rx="4" fill="#facc15" stroke="#a16207" stroke-width="1.1"/>' +
    '<path d="M68 54 L68 50 Q73 48 78 50 L78 54" stroke="#854d0e" stroke-width="1.8" fill="none"/>' +
    '<path d="M73 60 C70 57 65 59 66 64 C67 68 73 72 73 72 C73 72 79 68 80 64 C81 59 76 57 73 60 Z" fill="#dc2626"/>' +
    '<polygon points="73.5,61 70.5,66 73,66 72,70.5 76,65 73.5,65" fill="#fef08a"/>' +
    // 底部標籤
    '<rect x="4" y="84" width="88" height="10" rx="2" fill="rgba(15,23,42,0.88)"/>' +
    '<text x="48" y="91.2" text-anchor="middle" fill="#5eead4" font-size="6.3" font-weight="700">急救先鋒 · CPR / AED</text>' +
    '</svg>';
  return _portraitWrap(
    svg,
    '聽見 AED · 急救先鋒志願者',
    '#5eead4',
    badge,
    '救護車抵達前由受訓市民先行實施高品質壓胸與電擊，顯著延緩腦部缺氧惡化。',
    pio === 2 ? 'rgba(74,222,128,.45)' : 'rgba(45,212,191,.4)',
    'rgba(12,28,32,.78)',
  );
}

// A4. CIT 警消衛協同對象（衛生局公衛護理師／自殺防治訪視員／校護／家暴 113 協同）
function portraitCitHTML(inc, B, opt) {
  opt = opt || {};
  const P = B && B.psych ? B.psych : null;
  const pol = inc ? inc.pol | 0 : 0;
  const hObj = P && (P.health || P.healthPlan);
  const role = P && P.dvMode && !hObj ? 'dv' : (hObj && hObj.role) || (inc && inc.k === 'dv' ? 'dv' : 'nurse');
  const palette =
    role === 'school'
      ? { bg1: '#1c2b22', bg2: '#0f1813', vest: '#10b981', acc: '#6ee7b7', tag: '校護', lbl: '校園護理師 · 輔導協同' }
      : role === 'suicide'
        ? { bg1: '#14263a', bg2: '#0c1622', vest: '#0284c7', acc: '#7dd3fc', tag: '關懷', lbl: '自殺防治關懷訪視員' }
        : role === 'dv'
          ? {
              bg1: '#2b1b2e',
              bg2: '#160f1a',
              vest: '#7c3aed',
              acc: '#d8b4fe',
              tag: '113',
              lbl: '家暴防治 · 警消衛協同',
            }
          : { bg1: '#122c2c', bg2: '#0b191a', vest: '#0d9488', acc: '#5eead4', tag: '衛生局', lbl: '衛生局公衛護理師' };

  let title = (hObj && hObj.nm) || (role === 'dv' ? '家暴防治警消協同（113）' : '衛生局公衛護理師（CIT）');
  let badge;
  let desc;
  if (P) {
    if (P.dvMode && !hObj) {
      badge = P.perpCuffed
        ? '<span style="color:#4ade80;font-weight:600">✓ 警方已隔離上銬施暴方</span>'
        : P.polArrived
          ? '<span style="color:#c4b5fd;font-weight:600">👮 警方戒護牽制施暴方中</span>'
          : pol === 1
            ? '<span style="color:#fbbf24;font-weight:600">🚓 警方趕赴隔離中（' +
              Math.ceil((inc && inc.polT) || 0) +
              's）</span>'
            : '<span style="color:#f87171;font-weight:600">⚠ 施暴方未隔離・請儘速轉報 110</span>';
      desc = P.reported113
        ? '已完成 113 家暴責任通報，優先確保被害人安全評估與送醫。'
        : '警方到場隔離施暴方後，由救護組完成身體評估並同步辦理 113 責任通報。';
    } else if (P.health) {
      badge = P.health.coAssess
        ? '<span style="color:#4ade80;font-weight:600">✚ 已入室會同救護組聯合評估中</span>'
        : P.health.coDone
          ? '<span style="color:#5eead4;font-weight:600">✓ 已完成會同評估與醫療轉銜</span>'
          : '<span style="color:#7dd3fc;font-weight:600">✚ 現場門外待命（啟動評估時同步入室）</span>';
      desc = '協助核對病史、就醫與用藥紀錄，共同判定是否符合強制就醫要件或社區轉銜。';
    } else {
      badge =
        pol === 1
          ? '<span style="color:#fbbf24;font-weight:600">🚓 隨警方同步趕赴中（' +
            Math.ceil((inc && inc.polT) || 0) +
            's）</span>'
          : '<span style="color:#f87171;font-weight:600">⚠ 尚未通報 110（警方與衛生局未出動）</span>';
      desc = '轉報 110 後警方與衛生局協同人員將同步到場，提供安全戒護與聯合醫療判定。';
    }
  } else {
    badge =
      pol >= 2
        ? '<span style="color:#4ade80;font-weight:600">✓ 警方與協同單位已到場支援</span>'
        : pol === 1
          ? '<span style="color:#fbbf24;font-weight:600">🚓 警方與衛生局趕赴中（' +
            Math.ceil((inc && inc.polT) || 0) +
            's）</span>'
          : '<span style="color:#fbbf24;font-weight:600">⚠ 建議轉報 110 啟動警消衛聯合處置</span>';
    desc =
      role === 'dv'
        ? '家暴現場須先由警力隔離施暴方，再由救護評估傷勢並執行 113 責任通報。'
        : '精神急症／危機處置採 CIT 警消衛聯防，先言語降階再由公衛端會同評估。';
  }
  const sz = opt.compact ? 64 : 84;
  const svg =
    '<svg viewBox="0 0 96 96" width="' +
    sz +
    '" height="' +
    sz +
    '" style="flex:0 0 auto;border-radius:6px;background:' +
    palette.bg2 +
    ';border:1px solid ' +
    palette.vest +
    '" aria-label="CIT 協同人員立繪">' +
    '<defs>' +
    '<linearGradient id="citBg_' +
    role +
    '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="' +
    palette.bg1 +
    '"/><stop offset="100%" stop-color="' +
    palette.bg2 +
    '"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect width="96" height="96" fill="url(#citBg_' +
    role +
    ')"/>' +
    '<circle cx="48" cy="38" r="32" fill="rgba(255,255,255,0.05)"/>' +
    // 白襯衫＋醫療／社工背心
    '<path d="M18 94 L23 62 Q27 54 37 52 L59 52 Q69 54 73 62 L78 94 Z" fill="#e2e8f0"/>' +
    '<path d="M27 53 L40 53 L48 66 L56 53 L69 53 L72 94 L24 94 Z" fill="' +
    palette.vest +
    '"/>' +
    // 識別證掛繩與職稱章
    '<path d="M41 53 L48 64 L55 53" stroke="#94a3b8" stroke-width="1" fill="none"/>' +
    '<rect x="38" y="66" width="20" height="8" rx="1.5" fill="#0f172a"/>' +
    '<text x="48" y="72" text-anchor="middle" fill="' +
    palette.acc +
    '" font-size="5" font-weight="700">' +
    palette.tag +
    '</text>' +
    // 手持評估板／醫療十字訪視包
    '<rect x="65" y="61" width="19" height="20" rx="2.5" fill="#f8fafc" stroke="#64748b" stroke-width="1"/>' +
    '<rect x="70" y="59" width="9" height="3.5" rx="1" fill="#475569"/>' +
    '<path d="M74.5 66 V76 M69.5 71 H79.5" stroke="' +
    palette.vest +
    '" stroke-width="2.6" stroke-linecap="round"/>' +
    // 頭像（溫和專業神情）
    '<rect x="43" y="45" width="10" height="8" rx="3" fill="#e8c2a6"/>' +
    '<ellipse cx="36.4" cy="37" rx="2.4" ry="3.4" fill="#f2ceb3" stroke="rgba(0,0,0,.18)" stroke-width="0.6"/><ellipse cx="59.6" cy="37" rx="2.4" ry="3.4" fill="#f2ceb3" stroke="rgba(0,0,0,.18)" stroke-width="0.6"/><ellipse cx="48" cy="36" rx="12" ry="13" fill="#f2ceb3"/><path d="M39 40.55 Q48 49.26 57 40.55" stroke="rgba(120,60,40,.08)" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M35 39 Q34 19 48 19 Q62 19 61 39 Q59 27 48 26 Q37 27 35 39 Z" fill="#27272a"/>' +
    '<path d="M34 36 Q33 46 37 49 M62 36 Q63 46 59 49" stroke="#27272a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<circle cx="43.5" cy="36.5" r="1.3" fill="#111827"/><circle cx="43.95" cy="36.05" r="0.45" fill="#fff"/>' +
    '<circle cx="52.5" cy="36.5" r="1.3" fill="#111827"/><circle cx="52.95" cy="36.05" r="0.45" fill="#fff"/>' +
    '<path d="M44.5 42.5 Q48 45 51.5 42.5" stroke="#8a5240" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
    // 底部標籤
    '<rect x="4" y="84" width="88" height="10" rx="2" fill="rgba(15,23,42,0.88)"/>' +
    '<text x="48" y="91.2" text-anchor="middle" fill="' +
    palette.acc +
    '" font-size="6.1" font-weight="700">' +
    palette.lbl +
    '</text>' +
    '</svg>';
  return _portraitWrap(svg, esc(title), palette.acc, badge, desc, palette.vest, 'rgba(15,23,32,.78)');
}

// A5. 破門救援／異味破門：警方會同見證卡
function portraitForcedWitnessHTML(inc, B, opt) {
  opt = opt || {};
  const pol = inc ? inc.pol | 0 : 0;
  const witOK = !!(B && B.witOK);
  const noWit = !!(B && B.noWit);
  const isOdor = !!(inc && inc.k === 'odor') || !!(B && B.sc && B.sc.k === 'odor');
  let badge;
  if (witOK && !noWit) badge = '<span style="color:#4ade80;font-weight:600">✓ 警方已到場會同見證・可破門進入</span>';
  else if (noWit) badge = '<span style="color:#fbbf24;font-weight:600">⚠ 緊急避難／逾時先行破門（事後補警紀錄）</span>';
  else if (pol >= 2) badge = '<span style="color:#4ade80;font-weight:600">✓ 警方已到場會同・可進行破壞開門</span>';
  else if (pol === 1)
    badge =
      '<span style="color:#fbbf24;font-weight:600">🚓 門外待命・警方趕赴會同中（' +
      Math.ceil((inc && inc.polT) || 0) +
      's）</span>';
  else badge = '<span style="color:#f87171;font-weight:600">🔒 住宅反鎖・依規定須轉報 110 會同破門</span>';
  const sz = opt.compact ? 64 : 84;
  const stCol = witOK && !noWit ? '#4ade80' : pol >= 2 ? '#4ade80' : '#fbbf24';
  const svg =
    '<svg viewBox="0 0 96 96" width="' +
    sz +
    '" height="' +
    sz +
    '" style="flex:0 0 auto;border-radius:6px;background:#141820;border:1px solid ' +
    (pol >= 2 || (witOK && !noWit) ? 'rgba(74,222,128,.55)' : 'rgba(251,191,36,.55)') +
    '" aria-label="破門警方會同見證立繪">' +
    '<defs>' +
    '<linearGradient id="witBg" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect width="96" height="96" fill="url(#witBg)"/>' +
    // 右側深鎖防盜鐵門
    '<rect x="52" y="12" width="34" height="70" rx="2" fill="#334155" stroke="#64748b" stroke-width="1.2"/>' +
    '<rect x="56" y="18" width="26" height="24" rx="1.5" fill="#1e293b" stroke="#475569" stroke-width="0.9"/>' +
    '<rect x="56" y="48" width="26" height="26" rx="1.5" fill="#1e293b" stroke="#475569" stroke-width="0.9"/>' +
    // 門鎖與狀態燈
    '<circle cx="57" cy="45" r="2.6" fill="#e2e8f0"/>' +
    '<rect x="64" y="25" width="10" height="9" rx="1.5" fill="' +
    stCol +
    '"/>' +
    '<path d="M66.5 25 V22 A2.5 2.5 0 0 1 71.5 22 V25" stroke="' +
    stCol +
    '" stroke-width="1.6" fill="none"/>' +
    // 左側會同員警剪影＋警徽
    '<path d="M8 86 L12 58 Q16 51 26 50 L36 50 Q44 52 46 60 L49 86 Z" fill="#1e3a5f" stroke="#3b82f6" stroke-width="0.8"/>' +
    '<ellipse cx="20.8" cy="37" rx="1.9" ry="2.7" fill="#ecc7ad" stroke="rgba(0,0,0,.18)" stroke-width="0.6"/><ellipse cx="39.2" cy="37" rx="1.9" ry="2.7" fill="#ecc7ad" stroke="rgba(0,0,0,.18)" stroke-width="0.6"/><ellipse cx="30" cy="36" rx="9.5" ry="10.5" fill="#ecc7ad"/><path d="M22.875 39.675 Q30 46.71 37.125 39.675" stroke="rgba(120,60,40,.08)" stroke-width="2.1" fill="none" stroke-linecap="round"/>' +
    '<path d="M19 31 Q30 22 41 31 L39 34 Q30 31 21 34 Z" fill="#1e3a8a"/>' +
    '<circle cx="30" cy="27.5" r="2.2" fill="#facc15"/>' +
    '<path d="M24.5 35.2 L28 34.6 M32 34.6 L35.5 35.2" stroke="#3b2a1e" stroke-width="0.9" stroke-linecap="round"/>' +
    '<circle cx="26.5" cy="37.5" r="1.1" fill="#111827"/><circle cx="26.85" cy="37.15" r="0.38" fill="#fff"/>' +
    '<circle cx="33.5" cy="37.5" r="1.1" fill="#111827"/><circle cx="33.85" cy="37.15" r="0.38" fill="#fff"/>' +
    '<path d="M27.5 42.4 L32.5 42.4" stroke="#7c4a36" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M24 50 L30 56 L36 50" fill="#cbd5e1" stroke="#1e3a5f" stroke-width="0.6"/>' +
    '<rect x="37" y="56" width="7" height="2.2" rx="0.5" fill="#e5e7eb"/>' +
    '<polygon points="22,60 27,58 32,60 31,66 27,69 23,66" fill="#facc15"/>' +
    // 底部標籤
    '<rect x="4" y="84" width="88" height="10" rx="2" fill="rgba(15,23,42,0.9)"/>' +
    '<text x="48" y="91.2" text-anchor="middle" fill="#fde68a" font-size="6.1" font-weight="700">' +
    (isOdor ? '異味破門 · 警方會同' : '破門救援 · 警方見證') +
    '</text>' +
    '</svg>';
  return _portraitWrap(
    svg,
    isOdor ? '疑似異味反鎖・警方會同破門' : '住宅破門救援・警方會同見證',
    '#fde68a',
    badge,
    '非立即燃燒之住宅反鎖破門須會同警方見證；唯屋內受困者生命危急時可依緊急避難先行進入。',
    pol >= 2 || (witOK && !noWit) ? 'rgba(74,222,128,.4)' : 'rgba(251,191,36,.42)',
    'rgba(18,24,36,.78)',
  );
}

// B1. OHCA 五態專屬心電監測立繪卡（1.待救 / 2.急救先鋒到場 / 3.可電擊急救 / 4.不可電擊急救 / 5.ROSC 回傳 VS）
function portraitOhcaHTML(inc, opt) {
  opt = opt || {};
  const fr = inc && inc.dur ? Math.min(1, (inc.work || 0) / inc.dur) : 0;
  const stage = typeof ohcaStageOf === 'function' ? ohcaStageOf(inc) : 'arrest';
  const pm = (inc && inc.pm) || {};
  const hasDa = !!(inc && inc.dai === 'cpr');
  const hasPio = !!(inc && inc.pio === 2);
  const hasLucas = !!(inc && typeof onScene === 'function' && onScene(inc).some((u) => u.vstats && u.vstats.lucasOn));
  const shocks = pm.ohcaShocks || 0;
  const rhy = pm.ohcaRhythm || (pm.ohcaShockable === 0 ? 'pea' : 'vf');
  const rvs = pm.roscVs || pm.vs2 || null;

  const cfg = {
    arrest: {
      col: '#ef4444',
      titleCol: '#fca5a5',
      brd: 'rgba(239,68,68,.58)',
      bg: '#13080b',
      top: 'OHCA · 0 BPM',
      sub: hasDa ? 'DA-CPR 引導' : 'NO PULSE',
      foot: 'OHCA 待救・無呼吸脈搏',
      wave: 'M6 48 L22 48 L26 45 L30 50 L35 48 L56 48 L60 46 L63 49 L67 48 L90 48',
      badge: '<span style="color:#f87171;font-weight:600">🚨 OHCA 無呼吸脈搏！立即啟動 DA-CPR 與急救先鋒</span>',
      title: 'OHCA 到院前心跳停止（待救）',
      art:
        '<circle cx="48" cy="36" r="11" fill="rgba(239,68,68,.16)" stroke="#ef4444" stroke-width="1.2" stroke-dasharray="3 2"/>' +
        '<path d="M48 31 C45.5 28 41 29.5 41.5 33.5 C42 37 48 41 48 41 C48 41 54 37 54.5 33.5 C55 29.5 50.5 28 48 31 Z" fill="none" stroke="#f87171" stroke-width="1.5"/>' +
        '<path d="M42 40 L54 29" stroke="#fca5a5" stroke-width="1.5" stroke-linecap="round"/>',
    },
    pioneer: {
      col: '#34d399',
      titleCol: '#6ee7b7',
      brd: 'rgba(52,211,153,.55)',
      bg: '#081714',
      top: inc && inc.pioAed ? 'PIONEER · AED' : 'PIONEER · CPR',
      sub: inc && inc.pioAed ? (shocks ? 'AED 電擊×' + shocks : 'AED 分析中') : '先鋒壓胸中',
      foot: '急救先鋒到場・黃金壓胸',
      wave: 'M6 48 L14 48 L18 34 L22 54 L26 48 L36 48 L40 34 L44 54 L48 48 L58 48 L62 34 L66 54 L70 48 L80 48 L84 34 L88 54',
      badge:
        '<span style="color:#34d399;font-weight:600">🏃 急救先鋒到場接手壓胸' +
        (inc && inc.pioAed ? '＋AED 貼片分析' : '') +
        '</span>',
      title: 'OHCA・急救先鋒到場搶救',
      art:
        // AED 機盒＋電極貼片與按壓雙手示意
        '<rect x="64" y="21" width="22" height="17" rx="3" fill="#0f2f25" stroke="#34d399" stroke-width="1.2"/>' +
        '<path d="M76 24 L72 30 H75.5 L73.5 35 L79.5 28.5 H75.8 Z" fill="#fbbf24"/>' +
        '<rect x="10" y="22" width="18" height="14" rx="2.5" fill="rgba(52,211,153,.18)" stroke="#6ee7b7" stroke-width="1"/>' +
        '<text x="19" y="31.5" text-anchor="middle" fill="#a7f3d0" font-size="6.4" font-weight="700" font-family="monospace">CPR</text>',
    },
    cpr_shock: {
      col: '#fbbf24',
      titleCol: '#fde68a',
      brd: 'rgba(251,191,36,.62)',
      bg: '#161106',
      top: (rhy === 'pvt' ? 'pVT' : 'VF') + ' · 可電擊',
      sub: 'SHOCK ×' + shocks + (hasLucas ? ' · LUCAS' : ''),
      foot: '可電擊心律・去顫急救中',
      wave:
        rhy === 'pvt'
          ? 'M6 48 L12 31 L18 57 L24 31 L30 57 L36 31 L42 57 L48 31 L54 57 L60 31 L66 57 L72 31 L78 57 L84 31 L90 48'
          : 'M6 48 Q10 34 14 55 Q18 61 22 36 Q26 29 30 57 Q34 39 38 52 Q42 62 46 33 Q50 58 54 41 Q58 31 62 56 Q66 37 70 53 Q74 61 78 35 Q82 55 86 44 L90 48',
      badge:
        '<span style="color:#fbbf24;font-weight:600">⚡ OHCA 急救中（可電擊 ' +
        (rhy === 'pvt' ? 'pVT' : 'VF') +
        ' · 已電擊 ' +
        shocks +
        ' 次）' +
        (hasLucas ? '（LUCAS）' : '') +
        '</span>',
      title: 'OHCA 急救中・可電擊心律',
      art:
        '<path d="M77 20 L69 32 H74.5 L71 42 L84 28.5 H78 Z" fill="#fbbf24" stroke="#fef3c7" stroke-width="0.7"/>' +
        '<rect x="9" y="21" width="32" height="12" rx="2" fill="rgba(251,191,36,.18)" stroke="rgba(251,191,36,.5)" stroke-width="0.8"/>' +
        '<text x="25" y="29.5" text-anchor="middle" fill="#fde68a" font-size="6.4" font-weight="700" font-family="monospace">200J SYNC</text>',
    },
    cpr_nonshock: {
      col: '#38bdf8',
      titleCol: '#7dd3fc',
      brd: 'rgba(56,189,248,.58)',
      bg: '#07111a',
      top: (rhy === 'asystole' ? 'ASYSTOLE' : 'PEA') + ' · 不可電擊',
      sub: hasLucas ? 'LUCAS + EPI' : 'CPR 110 + EPI',
      foot: '不可電擊心律・壓胸給藥中',
      wave:
        rhy === 'asystole'
          ? 'M6 48 L30 48 Q34 47.2 38 48 L66 48 Q70 48.6 74 48 L90 48'
          : 'M6 48 L22 48 L26 42 L30 53 L34 48 L62 48 L66 42 L70 53 L74 48 L90 48',
      badge:
        '<span style="color:#38bdf8;font-weight:600">🩺 OHCA 急救中（不可電擊 ' +
        (rhy === 'asystole' ? 'Asystole' : 'PEA') +
        ' · 高品質壓胸＋腎上腺素）</span>',
      title: 'OHCA 急救中・不可電擊心律',
      art:
        '<rect x="9" y="21" width="34" height="12" rx="2" fill="rgba(56,189,248,.16)" stroke="rgba(56,189,248,.48)" stroke-width="0.8"/>' +
        '<text x="26" y="29.5" text-anchor="middle" fill="#bae6fd" font-size="6.2" font-weight="700" font-family="monospace">NO SHOCK</text>' +
        // 針筒／腎上腺素給藥圖示
        '<path d="M68 33 L80 23 M78 21 L82 25 M66 35 L69 32" stroke="#7dd3fc" stroke-width="1.6" stroke-linecap="round"/>' +
        '<text x="74" y="38.5" text-anchor="middle" fill="#7dd3fc" font-size="5.6" font-family="monospace">EPI 1mg</text>',
    },
    rosc: {
      col: '#4ade80',
      titleCol: '#86efac',
      brd: 'rgba(74,222,128,.65)',
      bg: '#07170f',
      top: 'ROSC · HR ' + (rvs && rvs.hr ? rvs.hr : 86),
      sub: 'SpO₂ ' + (rvs && rvs.sp ? rvs.sp : 95) + '% · ET ' + (rvs && rvs.etco2 ? rvs.etco2 : 38),
      foot: 'ROSC 恢復自發性循環',
      wave: 'M6 48 L16 48 L20 44 L23 48 L27 48 L30 25 L33 58 L36 48 L42 48 L46 43 L50 48 L60 48 L64 44 L67 48 L71 48 L74 25 L77 58 L80 48 L90 48',
      badge:
        '<span style="color:#4ade80;font-weight:600">💚 ROSC 恢復自發性循環！' +
        (rvs
          ? ' HR ' + rvs.hr + ' · BP ' + rvs.bp + ' · SpO₂ ' + rvs.sp + '%' + (rvs.etco2 ? ' · ETCO₂ ' + rvs.etco2 : '')
          : ' 持續監測後送') +
        '</span>',
      title: 'OHCA・ROSC 恢復自發性循環',
      art:
        '<path d="M77 24 C75 21.5 71 23 71.5 26.5 C72 29.5 77 33 77 33 C77 33 82 29.5 82.5 26.5 C83 23 79 21.5 77 24 Z" fill="#4ade80"/>' +
        '<rect x="9" y="21" width="46" height="12" rx="2" fill="rgba(74,222,128,.16)" stroke="rgba(74,222,128,.5)" stroke-width="0.8"/>' +
        '<text x="32" y="29.5" text-anchor="middle" fill="#bbf7d0" font-size="6.1" font-weight="700" font-family="monospace">BP ' +
        (rvs && rvs.bp ? rvs.bp : '108/68') +
        '</text>',
    },
  }[stage];

  const bits = [];
  bits.push('DA-CPR：' + (hasDa ? '已指導' : '未實施'));
  if (hasPio) bits.push('急救先鋒：壓胸中' + (inc.pioAed ? '（AED）' : ''));
  if (shocks > 0) bits.push('累計電擊 ' + shocks + ' 次');
  if (hasLucas) bits.push('LUCAS 自動壓胸中');
  if (stage === 'rosc' && rvs) bits.push('意識 ' + rvs.av + ' · 準備 12 導程與目標體溫管理後送');
  const sz = opt.compact ? 64 : 84;
  const svg =
    '<svg viewBox="0 0 96 96" width="' +
    sz +
    '" height="' +
    sz +
    '" style="flex:0 0 auto;border-radius:6px;background:' +
    cfg.bg +
    ';border:1px solid ' +
    cfg.brd +
    '" aria-label="OHCA ' +
    stage +
    ' 心電監測立繪">' +
    '<rect width="96" height="96" fill="' +
    cfg.bg +
    '"/>' +
    '<path d="M0 24 H96 M0 48 H96 M0 72 H96 M24 0 V96 M48 0 V96 M72 0 V96" stroke="rgba(148,163,184,0.11)" stroke-width="0.7"/>' +
    '<rect x="4" y="4" width="88" height="14" rx="2" fill="rgba(15,23,42,0.92)"/>' +
    '<text x="8" y="13.5" fill="' +
    cfg.col +
    '" font-size="7.1" font-weight="700" font-family="monospace">' +
    cfg.top +
    '</text>' +
    '<circle cx="85" cy="11" r="2.5" fill="' +
    cfg.col +
    '"/>' +
    cfg.art +
    '<path d="' +
    cfg.wave +
    '" stroke="' +
    cfg.col +
    '" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"/>' +
    '<rect x="6" y="64" width="84" height="14" rx="2.5" fill="rgba(15,23,42,0.88)" stroke="rgba(148,163,184,0.22)" stroke-width="0.7"/>' +
    '<text x="10" y="73.5" fill="#cbd5e1" font-size="6.2" font-family="monospace">' +
    cfg.sub +
    '</text>' +
    '<text x="86" y="73.5" text-anchor="end" fill="' +
    cfg.col +
    '" font-size="6.4" font-weight="700" font-family="monospace">' +
    Math.round(fr * 100) +
    '%</text>' +
    '<rect x="4" y="83" width="88" height="10" rx="2" fill="rgba(15,23,42,0.94)"/>' +
    '<text x="48" y="90.3" text-anchor="middle" fill="' +
    cfg.col +
    '" font-size="5.9" font-weight="700">' +
    cfg.foot +
    '</text>' +
    '</svg>';
  return _portraitWrap(
    svg,
    cfg.title,
    cfg.titleCol,
    cfg.badge,
    bits.join(' · ') + (stage === 'rosc' ? '。' : '。配置 ALS（EMT-P）與早鳥壓胸可大幅提高 ROSC 率。'),
    cfg.brd,
    'rgba(10,18,26,.85)',
  );
}

// B2. 急產分娩／母嬰平安卡
function portraitBirthHTML(inc, opt) {
  opt = opt || {};
  const hasGuide = !!(inc && inc.dai === 'birth');
  const fr = inc && inc.dur ? Math.min(1, (inc.work || 0) / inc.dur) : 0;
  const stage =
    fr >= 0.65 ? '新生兒保暖清口鼻・母嬰平安待後送' : fr > 0.15 ? '現場接生與生命徵象評估中' : '陣痛急產待接生';
  const badge = hasGuide
    ? '<span style="color:#4ade80;font-weight:600">✓ 線上生產指導中 · ' + stage + '</span>'
    : '<span style="color:#fbbf24;font-weight:600">📞 建議啟動「線上生產指導」 · ' + stage + '</span>';
  const sz = opt.compact ? 64 : 84;
  const svg =
    '<svg viewBox="0 0 96 96" width="' +
    sz +
    '" height="' +
    sz +
    '" style="flex:0 0 auto;border-radius:6px;background:#261620;border:1px solid rgba(244,114,182,.55)" aria-label="急產分娩母嬰平安立繪">' +
    '<defs>' +
    '<linearGradient id="brtBg" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="#3b1d2e"/><stop offset="100%" stop-color="#1d111a"/>' +
    '</linearGradient>' +
    '<linearGradient id="brtWrap" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0%" stop-color="#fef3c7"/><stop offset="100%" stop-color="#fbcfe8"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect width="96" height="96" fill="url(#brtBg)"/>' +
    '<circle cx="48" cy="46" r="34" fill="rgba(251,207,232,0.12)"/>' +
    // 溫暖星芒與愛心
    '<path d="M48 15 C45 11 39 13 40 18 C41 22 48 26 48 26 C48 26 55 22 56 18 C57 13 51 11 48 15 Z" fill="#f472b6"/>' +
    '<circle cx="22" cy="22" r="1.4" fill="#fde68a"/><circle cx="75" cy="20" r="1.6" fill="#fde68a"/><circle cx="79" cy="36" r="1.1" fill="#fbcfe8"/>' +
    // 繈褓中的新生兒剪影
    '<ellipse cx="48" cy="60" rx="27" ry="18" fill="url(#brtWrap)" stroke="#f9a8d4" stroke-width="1.2"/>' +
    '<path d="M27 56 Q48 68 69 54" stroke="#f472b6" stroke-width="1.2" fill="none" opacity="0.65"/>' +
    '<circle cx="36" cy="51" r="11" fill="#f5d0b5" stroke="#e9b999" stroke-width="0.8"/>' +
    // 嬰兒小毛帽與熟睡眉眼
    '<path d="M25 49 Q27 37 37 38 Q46 39 46 49 Q37 44 25 49 Z" fill="#fda4af"/>' +
    '<path d="M32 51 Q34 52.5 36 51 M39 51 Q41 52.5 43 51" stroke="#7c4a36" stroke-width="1.1" fill="none" stroke-linecap="round"/>' +
    '<path d="M36 56 Q38 57.5 40 56" stroke="#be185d" stroke-width="1" fill="none" stroke-linecap="round"/>' +
    // 底部標籤
    '<rect x="4" y="84" width="88" height="10" rx="2" fill="rgba(29,17,26,0.9)"/>' +
    '<text x="48" y="91.2" text-anchor="middle" fill="#fbcfe8" font-size="6.3" font-weight="700">急產接生 · 母嬰平安</text>' +
    '</svg>';
  return _portraitWrap(
    svg,
    '急產分娩・新生兒處置',
    '#fbcfe8',
    badge,
    '保持產婦側躺與新生兒擦乾保暖、清除口鼻分泌物，監測母嬰生命徵象後送產科。',
    'rgba(244,114,182,.45)',
    'rgba(38,20,32,.78)',
  );
}

// B3. RTF 警政特勤分層立繪（員警／霹靂小組 SWAT／維安特勤 NPASOG／陸戰隊特勤隊 ROCMCSSC）
function portraitRtfHTML(inc, B, opt) {
  opt = opt || {};
  const R = B && B.rtf ? B.rtf : null;
  let tier = 'patrol';
  if (R && R.pol && R.pol.length) {
    if (R.pol.some((p) => p.tier === 'marine')) tier = 'marine';
    else if (R.pol.some((p) => p.tier === 'npasog')) tier = 'npasog';
    else if (R.pol.some((p) => p.tier === 'swat')) tier = 'swat';
  } else if (inc && inc.k === 'terror') {
    tier = 'npasog';
  }
  const meta = {
    marine: {
      nm: '海軍陸戰隊特勤隊（ROCMCSSC）',
      lbl: '海陸特勤 · ROCMCSSC',
      col: '#86efac',
      brd: 'rgba(74,222,128,.55)',
      bg1: '#16241b',
      bg2: '#0c1410',
      armor: '#2f4534',
      helm: '#364d3b',
      tag: 'MARINES',
    },
    npasog: {
      nm: '警政署維安特勤隊（NPASOG）',
      lbl: '維安特勤 · NPASOG',
      col: '#c4b5fd',
      brd: 'rgba(139,92,246,.6)',
      bg1: '#1e1836',
      bg2: '#0f0d1c',
      armor: '#26233d',
      helm: '#1e1b2e',
      tag: 'NPASOG',
    },
    swat: {
      nm: '保大霹靂小組（SWAT）',
      lbl: '霹靂小組 · SWAT',
      col: '#93c5fd',
      brd: 'rgba(59,130,246,.6)',
      bg1: '#15223b',
      bg2: '#0b1220',
      armor: '#1e3a5f',
      helm: '#172554',
      tag: 'SWAT',
    },
    patrol: {
      nm: '轄區快打警力 · RTF 戒護',
      lbl: '快打警力 · 110 RTF',
      col: '#7dd3fc',
      brd: 'rgba(56,189,248,.55)',
      bg1: '#142438',
      bg2: '#0b1420',
      armor: '#1e3a6e',
      helm: '#1d4ed8',
      tag: 'POLICE',
    },
  }[tier];

  let badge;
  if (R) {
    const act = R.threats.filter((t) => t.state !== 'down').length;
    if (R.cleared && R.sweepDone)
      badge =
        '<span style="color:#4ade80;font-weight:600">' +
        (R.mode === 'fist' ? '✓ 現場衝突已控制・警力協助急救' : '✓ 威脅全數排除・全棟清場淨空') +
        '</span>';
    else if (R.cleared) badge = '<span style="color:#93c5fd;font-weight:600">🔍 威脅已排除・特勤逐室清場中</span>';
    else
      badge =
        R.mode === 'fist'
          ? '<span style="color:#fbbf24;font-weight:600">🚓 ' +
            act +
            ' 名徒手鬥毆滋事中 · 快打警力 ' +
            R.pol.length +
            '/' +
            R.maxPol +
            ' 組</span>'
          : '<span style="color:#fb7185;font-weight:600">🔫 ' +
            act +
            ' 名威脅活動中 · 現場警力 ' +
            R.pol.length +
            '/' +
            R.maxPol +
            ' 組</span>';
  } else {
    const pol = inc ? inc.pol | 0 : 0;
    badge =
      pol >= 2
        ? '<span style="color:#7dd3fc;font-weight:600">🛡 警方已在場戒護・可進戰術編組 RTF</span>'
        : pol === 1
          ? '<span style="color:#fbbf24;font-weight:600">🚓 警方快打部隊趕赴中（' +
            Math.ceil((inc && inc.polT) || 0) +
            's）</span>'
          : '<span style="color:#f87171;font-weight:600">⚠ 高危暴力現場・務必待警力戒護</span>';
  }
  const sz = opt.compact ? 64 : 84;
  // 不同階級的專屬裝備配件（夜視鏡／重裝盾／警燈）
  const gearSvg =
    tier === 'marine'
      ? // 四眼夜視鏡（GPNVG-18）
        '<rect x="33" y="21" width="6" height="5" rx="1.5" fill="#0f172a" stroke="#4ade80" stroke-width="0.9"/>' +
        '<rect x="40" y="20" width="6" height="5.5" rx="1.5" fill="#0f172a" stroke="#4ade80" stroke-width="0.9"/>' +
        '<rect x="47" y="20" width="6" height="5.5" rx="1.5" fill="#0f172a" stroke="#4ade80" stroke-width="0.9"/>' +
        '<rect x="54" y="21" width="6" height="5" rx="1.5" fill="#0f172a" stroke="#4ade80" stroke-width="0.9"/>' +
        '<circle cx="36" cy="23.5" r="1.1" fill="#4ade80"/><circle cx="43" cy="22.8" r="1.1" fill="#4ade80"/>' +
        '<circle cx="50" cy="22.8" r="1.1" fill="#4ade80"/><circle cx="57" cy="23.5" r="1.1" fill="#4ade80"/>'
      : tier === 'npasog'
        ? // 戰術護目鏡＋側掛燈
          '<rect x="35" y="29" width="24" height="7" rx="2.5" fill="#0f172a" stroke="#a78bfa" stroke-width="1"/>' +
          '<path d="M38 31 H45 M49 31 H56" stroke="#c4b5fd" stroke-width="1.2" opacity="0.8"/>'
        : tier === 'swat'
          ? // 護目鏡與通訊耳機
            '<rect x="36" y="30" width="22" height="6.5" rx="2" fill="#0f172a" stroke="#60a5fa" stroke-width="0.9"/>' +
            '<rect x="31" y="30" width="3.5" height="9" rx="1.5" fill="#1e293b"/>' +
            '<rect x="59.5" y="30" width="3.5" height="9" rx="1.5" fill="#1e293b"/>'
          : // 警帽徽章
            '<circle cx="47" cy="24" r="3" fill="#facc15" stroke="#854d0e" stroke-width="0.7"/>';

  const shieldSvg =
    tier === 'patrol'
      ? // 紅藍警燈光暈
        '<circle cx="16" cy="18" r="10" fill="rgba(239,68,68,0.22)"/>' +
        '<circle cx="80" cy="18" r="10" fill="rgba(59,130,246,0.24)"/>'
      : // 右側防彈盾牌
        '<rect x="65" y="36" width="23" height="46" rx="4" fill="#111827" stroke="' +
        meta.col +
        '" stroke-width="1.1"/>' +
        '<rect x="69" y="42" width="15" height="7" rx="1.5" fill="#1e293b" stroke="#94a3b8" stroke-width="0.8"/>' +
        '<text x="76.5" y="62" text-anchor="middle" fill="' +
        meta.col +
        '" font-size="' +
        (meta.tag.length >= 6 ? '3.9' : '4.8') +
        '" font-weight="700" font-family="monospace">' +
        meta.tag +
        '</text>';

  const svg =
    '<svg viewBox="0 0 96 96" width="' +
    sz +
    '" height="' +
    sz +
    '" style="flex:0 0 auto;border-radius:6px;background:' +
    meta.bg2 +
    ';border:1px solid ' +
    meta.brd +
    '" aria-label="RTF 警政特勤立繪">' +
    '<defs>' +
    '<linearGradient id="rtfBg_' +
    tier +
    '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="' +
    meta.bg1 +
    '"/><stop offset="100%" stop-color="' +
    meta.bg2 +
    '"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect width="96" height="96" fill="url(#rtfBg_' +
    tier +
    ')"/>' +
    // 防彈背心與肩甲
    '<path d="M14 92 L20 58 Q25 50 36 49 L58 49 Q67 50 72 58 L76 92 Z" fill="' +
    meta.armor +
    '" stroke="#0f172a" stroke-width="1"/>' +
    '<rect x="29" y="56" width="36" height="24" rx="3" fill="#0f172a" opacity="0.55"/>' +
    '<rect x="33" y="60" width="28" height="8" rx="1.5" fill="#0f172a" stroke="' +
    meta.col +
    '" stroke-width="0.7"/>' +
    '<text x="47" y="66" text-anchor="middle" fill="' +
    meta.col +
    '" font-size="5.2" font-weight="700" font-family="monospace">' +
    meta.tag +
    '</text>' +
    // 頭像與頭盔
    '<ellipse cx="47" cy="36" rx="11.5" ry="12.5" fill="#d9b499"/>' +
    (tier !== 'patrol'
      ? '<path d="M35 37 Q47 35 59 37 L58 46 Q47 49 36 46 Z" fill="#18181b"/>'
      : '<circle cx="43" cy="36" r="1.3" fill="#111827"/><circle cx="43.45" cy="35.55" r="0.45" fill="#fff"/><circle cx="51" cy="36" r="1.3" fill="#111827"/><circle cx="51.45" cy="35.55" r="0.45" fill="#fff"/>') +
    '<path d="M33 32 Q34 14 47 14 Q60 14 61 32 Q47 28 33 32 Z" fill="' +
    meta.helm +
    '" stroke="#475569" stroke-width="0.9"/>' +
    gearSvg +
    shieldSvg +
    // 底部標籤
    '<rect x="4" y="84" width="88" height="10" rx="2" fill="rgba(15,23,42,0.9)"/>' +
    '<text x="48" y="91.2" text-anchor="middle" fill="' +
    meta.col +
    '" font-size="6.1" font-weight="700">' +
    meta.lbl +
    '</text>' +
    '</svg>';
  return _portraitWrap(
    svg,
    meta.nm,
    meta.col,
    badge,
    R && R.mode === 'fist'
      ? '衝突熱區交由快打警力隔開壓制；消防與救護可由警方編組 RTF 戒護進入暖區搶救傷患，或待控場後全面接手。'
      : '熱區交由警方攻堅壓制；消防與救護僅能由警力編組 RTF 戒護進入暖區搶救傷患。',
    meta.brd,
    'rgba(14,20,34,.8)',
  );
}

// 國軍救災支援立繪：陸軍步兵救災班（數位迷彩、凱夫拉頭盔、救災臂章、圓鍬）／後備動員救災班（舊式林地迷彩、小帽、後備臂章）／
// 韌性演習警戒哨（步兵持槍、反光背心，替代部分警力執行外圍警戒）
function portraitMilHTML(inc, B, opt) {
  opt = opt || {};
  const M = B && B.mil ? B.mil : null;
  const mode = opt.mode || (M ? M.tier : 'infantry');
  const sz = opt.compact ? 64 : 84;
  const res = mode === 'reserve',
    guard = mode === 'guard';
  // 迷彩：數位（小方塊）／林地（大色塊）
  const camo = res
    ? '<pattern id="pmCamoR" width="16" height="16" patternUnits="userSpaceOnUse">' +
      '<rect width="16" height="16" fill="#5b6b3a"/>' +
      '<path d="M0 3 Q5 0 9 4 Q6 8 1 7 Z" fill="#3b2f20"/>' +
      '<path d="M8 9 Q13 7 16 11 Q12 15 7 13 Z" fill="#2b3a1f"/>' +
      '<path d="M2 11 Q4 9 6 12 Q4 14 2 13 Z" fill="#1c1a14"/>' +
      '<path d="M11 1 Q15 2 14 5 Q11 5 10 3 Z" fill="#8a7a4c"/>' +
      '</pattern>'
    : '<pattern id="pmCamoI" width="8" height="8" patternUnits="userSpaceOnUse">' +
      '<rect width="8" height="8" fill="#56663f"/>' +
      '<rect x="0" y="0" width="2" height="2" fill="#2f3a22"/><rect x="2" y="0" width="2" height="2" fill="#2f3a22"/>' +
      '<rect x="4" y="2" width="2" height="2" fill="#7a6a45"/><rect x="6" y="4" width="2" height="2" fill="#1f261a"/>' +
      '<rect x="2" y="4" width="2" height="2" fill="#7a6a45"/><rect x="0" y="6" width="2" height="2" fill="#3c4a2b"/>' +
      '<rect x="4" y="6" width="2" height="2" fill="#2f3a22"/>' +
      '</pattern>';
  const fill = res ? 'url(#pmCamoR)' : 'url(#pmCamoI)';
  const head = res
    ? // 後備：迷彩小帽（帽簷朝前）
      '<path d="M35 33 Q36 21 48 21 Q60 21 61 33 Z" fill="' +
      fill +
      '" stroke="#2b3a1f" stroke-width="0.8"/>' +
      '<path d="M34 33 Q48 30 62 33 L63 35.5 Q48 33 33 35.5 Z" fill="#3b4a2a"/>' +
      '<circle cx="48" cy="26" r="2" fill="#d4af37"/>'
    : // 步兵：凱夫拉頭盔（迷彩盔布＋偽裝網條）
      '<path d="M32 36 Q32 15 48 15 Q64 15 64 36 Q48 32 32 36 Z" fill="' +
      fill +
      '" stroke="#1f261a" stroke-width="1"/>' +
      '<path d="M33 30 Q48 26 63 30" stroke="#1f261a" stroke-width="1.6" fill="none"/>' +
      '<path d="M38 36 L42 49 M58 36 L54 49" stroke="#1f261a" stroke-width="1" fill="none"/>';
  const arm = res
    ? '<rect x="22" y="66" width="9" height="6" rx="1" fill="#b91c1c"/><text x="26.5" y="70.6" text-anchor="middle" fill="#fff" font-size="3.6" font-weight="700">後備</text>'
    : '<rect x="22" y="66" width="9" height="6" rx="1" fill="#facc15"/><text x="26.5" y="70.6" text-anchor="middle" fill="#1e293b" font-size="3.6" font-weight="700">救災</text>';
  const gear = guard
    ? // 步槍斜背（T91）＋反光背心
      '<path d="M30 56 L40 56 L48 66 L56 56 L66 56 L68 90 L28 90 Z" fill="rgba(250,204,21,.85)" stroke="#a16207" stroke-width="0.8"/>' +
      '<rect x="28" y="74" width="40" height="3" fill="#e5e7eb"/>' +
      '<path d="M24 92 L72 58" stroke="#111827" stroke-width="4.2" stroke-linecap="round"/>' +
      '<path d="M60 66 L66 62" stroke="#111827" stroke-width="2" />' +
      '<rect x="44" y="78" width="6" height="9" rx="1" fill="#111827" transform="rotate(-35 47 82)"/>'
    : // 圓鍬（救災工具）＋水壺
      '<path d="M74 54 L78 92" stroke="#7c5a35" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M71 50 L81 50 L80 58 Q76 61 72 58 Z" fill="#6b7280" stroke="#374151" stroke-width="0.8"/>' +
      '<rect x="62" y="74" width="7" height="10" rx="2" fill="#3f4a2a" stroke="#1f261a" stroke-width="0.6"/>';
  // 制式 CBRN：左腰防護面具袋（隨身）；進入化學污染區時戴上面具＋防護衣兜帽
  const mask = !guard && !!opt.mask;
  const mbag = guard
    ? ''
    : '<rect x="25" y="72.5" width="10" height="11" rx="2.5" fill="#3b4a24" stroke="#1f261a" stroke-width="0.7"/>' +
      '<circle cx="30" cy="78.5" r="2.7" fill="#1b1f17"/><circle cx="30" cy="78.5" r="1.3" fill="#4b5a2e"/>' +
      '<rect x="26" y="73.5" width="8" height="1.5" fill="#b91c1c"/>';
  const face = mask
    ? // 防護衣兜帽＋全面式防護面具（雙眼窗、左右濾毒罐、中央發聲器）
      '<path d="M33 52 Q31 26 48 24 Q65 26 63 52 Z" fill="#55603c" stroke="#1f261a" stroke-width="0.8"/>' +
      '<ellipse cx="48" cy="40" rx="12.5" ry="13.5" fill="#1d2118" stroke="#0b0d09" stroke-width="0.8"/>' +
      '<ellipse cx="43" cy="37" rx="4" ry="3.4" fill="#7dd3fc" fill-opacity="0.55" stroke="#0b0d09" stroke-width="0.9"/>' +
      '<ellipse cx="53" cy="37" rx="4" ry="3.4" fill="#7dd3fc" fill-opacity="0.55" stroke="#0b0d09" stroke-width="0.9"/>' +
      '<path d="M41.5 36 L43 35" stroke="#e0f2fe" stroke-width="0.7"/><path d="M51.5 36 L53 35" stroke="#e0f2fe" stroke-width="0.7"/>' +
      '<circle cx="48" cy="46" r="3.2" fill="#2b2f2a" stroke="#0b0d09" stroke-width="0.6"/>' +
      '<circle cx="48" cy="46" r="1.4" fill="#55604a"/>' +
      '<ellipse cx="37.5" cy="46.5" rx="3.6" ry="4.4" fill="#2b2f2a" stroke="#0b0d09" stroke-width="0.6" transform="rotate(25 37.5 46.5)"/>' +
      '<ellipse cx="58.5" cy="46.5" rx="3.6" ry="4.4" fill="#2b2f2a" stroke="#0b0d09" stroke-width="0.6" transform="rotate(-25 58.5 46.5)"/>'
    : '<ellipse cx="36.4" cy="40" rx="2.4" ry="3.4" fill="#e2b896" stroke="rgba(0,0,0,.18)" stroke-width="0.6"/><ellipse cx="59.6" cy="40" rx="2.4" ry="3.4" fill="#e2b896" stroke="rgba(0,0,0,.18)" stroke-width="0.6"/><ellipse cx="48" cy="39" rx="12" ry="13" fill="#e2b896"/><path d="M39 43.55 Q48 52.26 57 43.55" stroke="rgba(120,60,40,.08)" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<circle cx="43.5" cy="39.5" r="1.35" fill="#111827"/><circle cx="43.95" cy="39.05" r="0.45" fill="#fff"/>' +
      '<circle cx="52.5" cy="39.5" r="1.35" fill="#111827"/><circle cx="52.95" cy="39.05" r="0.45" fill="#fff"/>' +
      '<path d="M41 35.5 L46 35 M50 35 L55 35.5" stroke="#3b2a1e" stroke-width="1.1"/>' +
      '<path d="M44.5 45.5 L51.5 45.5" stroke="#7c4a36" stroke-width="1.2" stroke-linecap="round"/>';
  const lbl = guard
    ? '韌性演習 · 外圍警戒'
    : mask
      ? 'C 級防護 · 污染區作業'
      : res
        ? '後備動員 · 救災班'
        : '陸軍步兵 · 救災班';
  const col = guard ? '#fde047' : res ? '#d9c38b' : '#a3e635';
  const svg =
    '<svg viewBox="0 0 96 96" width="' +
    sz +
    '" height="' +
    sz +
    '" style="flex:0 0 auto;border-radius:6px;background:#141a12;border:1px solid rgba(163,230,53,.5)" aria-label="國軍立繪">' +
    '<defs>' +
    camo +
    '<linearGradient id="pmBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1c2417"/><stop offset="100%" stop-color="#0d120b"/></linearGradient>' +
    '</defs>' +
    '<rect width="96" height="96" fill="url(#pmBg)"/>' +
    '<circle cx="48" cy="40" r="34" fill="rgba(163,230,53,0.08)"/>' +
    // 迷彩服軀幹
    '<path d="M18 96 L23 64 Q27 56 37 54 L59 54 Q69 56 73 64 L78 96 Z" fill="' +
    fill +
    '" stroke="#1f261a" stroke-width="0.8"/>' +
    '<path d="M43 54 L48 62 L53 54" fill="#2b3a1f"/>' +
    '<rect x="38" y="60" width="8" height="2.4" fill="#e5e7eb"/>' +
    '<text x="42" y="61.9" text-anchor="middle" fill="#111827" font-size="2.2" font-weight="700">陸軍</text>' +
    arm +
    gear +
    mbag +
    // 頸、臉
    '<rect x="43" y="47" width="10" height="9" rx="3" fill="' +
    (mask ? '#3b4a2a' : '#d6a987') +
    '"/>' +
    face +
    head +
    '<rect x="4" y="84" width="88" height="10" rx="2" fill="rgba(15,23,42,0.85)"/>' +
    '<text x="48" y="91.2" text-anchor="middle" fill="' +
    col +
    '" font-size="6.4" font-weight="700">' +
    lbl +
    '</text>' +
    '</svg>';
  const st =
    opt.st ||
    (guard
      ? '韌性演習期間替代部分警力，於外圍執行警戒與交通管制'
      : M
        ? M.gone
          ? '已撤至外圍休整'
          : M.on
            ? '到場支援救災（' + M.n + ' 人）' + (M.veh ? '・搭乘悍馬車' : '・徒步')
            : '抵達中'
        : '到場支援救災');
  return _portraitWrap(
    svg,
    guard ? '國軍警戒哨' : M ? esc(M.nm) : res ? '後備動員救災班' : '陸軍步兵救災班',
    col,
    '<span style="color:#ecfccb">' + esc(st) + '</span>',
    guard
      ? '持槍執行外圍警戒，不進入火場；火場作業仍由消防主導。'
      : '配國軍制式 C 級 CBRN 裝備（防護面具＋濾毒罐、防護衣），可進入含氧正常的低濃度化學污染區搬運、疏導；無空氣呼吸器與重機具，不進濃煙高熱、缺氧或高濃度危害區。',
    'rgba(163,230,53,.4)',
    'rgba(20,28,16,.8)',
  );
}
