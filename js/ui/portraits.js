// 案件與戰術面板立繪卡：明顯死亡（DOA）現場保全立繪、T-CERT 臺灣防災士立繪
// 以輕量內嵌 SVG 繪製，不依賴外部圖片資源
'use strict';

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
    // 心電圖平直線（無生命徵象）
    '<path d="M6 16 L36 16 L40 16 L90 16" stroke="#ef4444" stroke-width="1.3" fill="none" opacity="0.7"/>' +
    '<circle cx="90" cy="16" r="2" fill="#ef4444"/>' +
    '<text x="8" y="12" fill="#94a3b8" font-size="7" font-family="monospace">ECG 0 BPM</text>' +
    // 地面陰影
    '<ellipse cx="48" cy="60" rx="34" ry="12" fill="rgba(0,0,0,0.45)"/>' +
    // 白布覆蓋人形輪廓（頭部隆起、軀幹、腳部折線）
    '<path d="M16 58 Q18 46 28 45 Q36 44 41 42 Q52 38 66 43 Q77 47 80 57 Q78 64 68 65 L24 65 Q16 64 16 58 Z" fill="url(#doaSheet)" stroke="#94a3b8" stroke-width="1"/>' +
    '<path d="M29 46 Q33 54 27 63 M48 41 Q51 53 46 64 M64 44 Q67 54 63 64" stroke="#cbd5e1" stroke-width="1.1" fill="none"/>' +
    '<ellipse cx="26" cy="52" rx="6.5" ry="5" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="0.7"/>' +
    // 鑑識標示牌（01）
    '<polygon points="73,37 83,37 85,48 71,48" fill="#facc15" stroke="#854d0e" stroke-width="0.9"/>' +
    '<text x="78" y="45" text-anchor="middle" fill="#111827" font-size="7" font-weight="700">01</text>' +
    // 前景黃黑警察封鎖線
    '<g transform="rotate(-6 48 78)">' +
    '<rect x="-4" y="73" width="104" height="9" fill="#facc15"/>' +
    '<path d="M0 73 L8 82 M16 73 L24 82 M32 73 L40 82 M48 73 L56 82 M64 73 L72 82 M80 73 L88 82" stroke="#111827" stroke-width="3.2"/>' +
    '<rect x="20" y="73.5" width="56" height="8" fill="#facc15"/>' +
    '<text x="48" y="79.8" text-anchor="middle" fill="#111827" font-size="6.4" font-weight="700">' +
    (isCrime ? '刑案封鎖線' : '警察封鎖線') +
    '</text></g>' +
    '</svg>';
  return (
    '<div style="display:flex;gap:8px;align-items:center;padding:6px 8px;margin:4px 0;border-radius:6px;background:rgba(15,23,42,.72);border:1px solid ' +
    (isCrime ? 'rgba(239,68,68,.45)' : 'rgba(148,163,184,.3)') +
    '">' +
    svg +
    '<div style="min-width:0;flex:1;line-height:1.45">' +
    '<div style="font-size:12px;font-weight:700;color:#f1f5f9">' +
    (isCrime ? '明顯死亡（疑似刑案）' : '明顯死亡（DOA）') +
    '</div>' +
    '<div style="font-size:11px;margin:2px 0">' +
    polBadge +
    '</div>' +
    '<div class="sub" style="font-size:10.5px">確認死亡徵象後不予急救，維持現場原狀交由警方封鎖保全與相驗。</div>' +
    '</div></div>'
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
    // 背景微光暈（手電筒／搜救氛圍）
    '<circle cx="48" cy="40" r="34" fill="rgba(251,146,60,0.1)"/>' +
    // 便服長袖深藍灰上衣與雙臂
    '<path d="M18 96 L23 64 Q27 56 37 54 L59 54 Q69 56 73 64 L78 96 Z" fill="#334155"/>' +
    // 防災士高視度橘色反光背心
    '<path d="M29 55 L41 55 L48 66 L55 55 L67 55 L70 96 L26 96 Z" fill="url(#tcVest)" stroke="#c2410c" stroke-width="0.9"/>' +
    // 銀黃反光條（肩帶＋腰帶）
    '<rect x="31" y="55" width="5" height="41" fill="#fef08a" opacity="0.9"/>' +
    '<rect x="60" y="55" width="5" height="41" fill="#fef08a" opacity="0.9"/>' +
    '<rect x="27" y="78" width="42" height="5" fill="#fef08a" opacity="0.92"/>' +
    // 胸前 T-CERT 識別名牌與哨子掛繩
    '<rect x="40" y="67" width="16" height="7" rx="1.5" fill="#1e293b"/>' +
    '<text x="48" y="72.4" text-anchor="middle" fill="#fde047" font-size="4.8" font-weight="700">T-CERT</text>' +
    '<path d="M43 56 L48 64 L53 56" stroke="#38bdf8" stroke-width="1" fill="none"/>' +
    '<circle cx="48" cy="64.5" r="1.6" fill="#e2e8f0"/>' +
    // 手持輕型搜救手電筒（右側）
    '<rect x="70" y="73" width="6" height="14" rx="2" fill="#0f172a" stroke="#64748b" stroke-width="0.8"/>' +
    '<polygon points="73,73 66,58 80,58" fill="rgba(254,240,138,0.22)"/>' +
    '<rect x="69.5" y="71.5" width="7" height="2.4" rx="0.8" fill="#fef08a"/>' +
    // 頸部與臉龐
    '<rect x="43" y="47" width="10" height="9" rx="3" fill="#e6bfa3"/>' +
    '<ellipse cx="48" cy="39" rx="12.5" ry="13.5" fill="#ecc7ad"/>' +
    // 頭髮側影與眉眼
    '<path d="M35.5 36 Q36 27 48 27 Q60 27 60.5 36 L58 34 Q48 31 38 34 Z" fill="#1f2937"/>' +
    '<circle cx="43.5" cy="39" r="1.35" fill="#111827"/>' +
    '<circle cx="52.5" cy="39" r="1.35" fill="#111827"/>' +
    '<path d="M44.5 45 Q48 47.4 51.5 45" stroke="#7c4a36" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
    // 白色輕搜救安全頭盔＋橘色識別帶＋頭燈＋頤帶
    '<path d="M33 34 Q34 15 48 15 Q62 15 63 34 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1"/>' +
    '<path d="M31 34 Q48 31 65 34 L64 36.5 Q48 34 32 36.5 Z" fill="#e2e8f0"/>' +
    '<rect x="34.5" y="27" width="27" height="3.8" rx="1.2" fill="#f97316"/>' +
    '<rect x="44" y="23.5" width="8" height="4.5" rx="1.4" fill="#1e293b"/>' +
    '<circle cx="48" cy="25.8" r="1.6" fill="#fef08a"/>' +
    '<path d="M36 37 L42 50 M60 37 L54 50" stroke="#475569" stroke-width="0.9" fill="none"/>' +
    // 底部標籤
    '<rect x="4" y="84" width="88" height="10" rx="2" fill="rgba(15,23,42,0.85)"/>' +
    '<text x="48" y="91.2" text-anchor="middle" fill="#fb923c" font-size="6.4" font-weight="700">臺灣防災士 · 輕搜救</text>' +
    '</svg>';
  return (
    '<div style="display:flex;gap:8px;align-items:center;padding:6px 8px;margin:4px 0;border-radius:6px;background:rgba(30,24,18,.78);border:1px solid rgba(249,115,22,.45)">' +
    svg +
    '<div style="min-width:0;flex:1;line-height:1.45">' +
    '<div style="font-size:12px;font-weight:700;color:#fdba74">' +
    esc(vil) +
    ' T-CERT 防災士</div>' +
    '<div style="font-size:11px;color:#fef3c7;margin:2px 0">' +
    esc(stTxt) +
    '</div>' +
    '<div class="sub" style="font-size:10.5px">僅受過輕搜救與疏導訓練，無呼吸器與重型機具；作業能力弱於消防菜鳥與義消。</div>' +
    '</div></div>'
  );
}
