// @ts-check
// 歷史性案件空間沙盤：救護／消救單向動線 BFS 規劃評估、街道車行路徑與集中醫療後送排程
'use strict';
// ===== 分層消救／救護／雙後送動線引擎（8x8 雙環路網，自動閃避封路格與路口交管計算） =====
function tacHistAdjRoads(sp, inc) {
  if (!sp) return [];
  const res = [];
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const nx = sp.gx + dx,
      ny = sp.gy + dy;
    if (tacHistIsRoad(nx, ny, inc)) res.push([nx, ny]);
  }
  return res;
}

// 在 8x8 雙環道路網上找兩點最短可通行道路路徑
function tacHistRoadBFS(ax, ay, bx, by, avoidSet, inc) {
  if (!tacHistIsRoad(ax, ay, inc) || !tacHistIsRoad(bx, by, inc)) return [];
  const kOf = (x, y) => x + ',' + y;
  const q = [[ax, ay]];
  const prev = {};
  prev[kOf(ax, ay)] = null;
  while (q.length) {
    const head = q.shift();
    if (!head) break;
    const [cx, cy] = head;
    if (cx === bx && cy === by) {
      const path = [];
      let cur = [bx, by];
      while (cur) {
        path.push(cur);
        cur = prev[kOf(cur[0], cur[1])];
      }
      return path.reverse();
    }
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cx + dx,
        ny = cy + dy;
      const nk = kOf(nx, ny);
      if (!tacHistIsRoad(nx, ny, inc) || nk in prev) continue;
      if (avoidSet && avoidSet.has(nk) && !(nx === bx && ny === by) && !(nx === ax && ny === ay)) continue;
      prev[nk] = [cx, cy];
      q.push([nx, ny]);
    }
  }
  return [];
}

function tacHistRouteArr(R, which) {
  if (!R) return null;
  if (which === 'fireIn') return R.fireIn;
  if (which === 'out') return R.outbound;
  if (which === 'out2') return R.outbound2;
  return R.inbound;
}

function tacHistSetAmbMode(inc, mode, silent) {
  const H = tacHistEnsure(inc);
  if (!H || !H.routes) return false;
  H.routes.ambMode = mode === 'direct' ? 'direct' : 'stage';
  tacHistRouteEval(inc);
  if (!silent) {
    msg =
      H.routes.ambMode === 'stage'
        ? '🚑 救護調度改為【集結區接駁模式】：進場先進待命集結區，由集結區依序接駁醫療站載人離場'
        : '🚑 救護調度改為【直達醫療站模式】：救護車由進場道直駛醫療站，裝載速度最快（須防門口塞車）';
  }
  tSideH = tBotH = '';
  return true;
}

// 在手拉或點選接線時追加下一個可通行道路格（支援跨格自動 BFS 補齊與退格修正）
function tacHistRoutePush(inc, which, gx, gy) {
  const H = tacHistEnsure(inc);
  if (!H || !H.routes) return false;
  const blk = tacHistRoadBlockInfo(inc, gx, gy);
  if (blk) {
    H.routes.metrics.status = '🚧 路段受阻（' + blk.why + '），請改走外環替代道或分流設站';
    msg = '🚧 該路段受阻（' + blk.why + '），請改走外環替代道';
    return false;
  }
  if (!tacHistIsRoad(gx, gy, inc)) return false;
  const arr = tacHistRouteArr(H.routes, which);
  if (!arr) return false;
  if (!arr.length) {
    arr.push([gx, gy]);
    tacHistRouteEval(inc);
    return true;
  }
  const last = arr[arr.length - 1];
  if (last[0] === gx && last[1] === gy) return false;
  if (arr.length >= 2) {
    const prev = arr[arr.length - 2];
    if (prev[0] === gx && prev[1] === gy) {
      arr.pop();
      tacHistRouteEval(inc);
      return true;
    }
  }
  const existIdx = arr.findIndex((p) => p[0] === gx && p[1] === gy);
  if (existIdx >= 0) {
    arr.splice(existIdx + 1);
    tacHistRouteEval(inc);
    return true;
  }
  const dist = Math.abs(last[0] - gx) + Math.abs(last[1] - gy);
  if (dist === 1) {
    arr.push([gx, gy]);
  } else {
    const seg = tacHistRoadBFS(last[0], last[1], gx, gy, null, inc);
    if (seg.length > 1) {
      for (let i = 1; i < seg.length; i++) {
        if (!arr.some((p) => p[0] === seg[i][0] && p[1] === seg[i][1])) arr.push(seg[i]);
      }
    }
  }
  tacHistRouteEval(inc);
  return true;
}

// 單條動線一鍵自動補線（避免手拉繁瑣，並優先避開既有其他動線）
function tacHistRouteAutoOne(inc, which, silent) {
  const H = tacHistEnsure(inc);
  if (!H || !H.map || !H.routes) return false;
  const M = H.map;
  const R = H.routes;
  const stgSp = tacHistSpaceOf(inc, 'stage');
  const medSp = tacHistSpaceOf(inc, 'treat');
  const med2Sp = tacHistSpaceOf(inc, 'treat2');
  const stgRoads = tacHistAdjRoads(stgSp, inc);
  const medRoads = tacHistAdjRoads(medSp, inc);
  const med2Roads = tacHistAdjRoads(med2Sp, inc);
  const edgeRoads = [
    [2, 7],
    [5, 7],
    [0, 5],
    [0, 2],
    [2, 0],
    [5, 0],
    [7, 2],
    [7, 5],
  ].filter((p) => tacHistIsRoad(p[0], p[1], inc));

  const pickBestPath = (starts, ends, avoidSets) => {
    for (const avoid of avoidSets) {
      let best = [];
      for (const s of starts) {
        for (const e of ends) {
          if (s[0] === e[0] && s[1] === e[1]) continue;
          const p = tacHistRoadBFS(s[0], s[1], e[0], e[1], avoid, inc);
          if (p.length >= 2 && (!best.length || p.length < best.length)) best = p;
        }
      }
      if (best.length >= 2) return best;
    }
    return [];
  };

  if (which === 'fireIn') {
    if (!stgRoads.length) {
      if (!silent) msg = '請先設置【待命集結區】再規劃消救進場道';
      return false;
    }
    const avoidOut = new Set([...(R.outbound || []), ...(R.outbound2 || [])].map((p) => p[0] + ',' + p[1]));
    const hospSet = new Set(M.hospExits.map((h) => h.gx + ',' + h.gy));
    const nonHospEdges = edgeRoads.filter((p) => !hospSet.has(p[0] + ',' + p[1]));
    const p = pickBestPath(nonHospEdges.length ? nonHospEdges : edgeRoads, stgRoads, [avoidOut, null]);
    if (p.length >= 2) {
      R.fireIn = p;
      tacHistRouteEval(inc);
      if (!silent) msg = '🚒 已自動規劃消救進場道（聯外入口 → 待命集結區）';
      tSideH = tBotH = '';
      return true;
    }
    return false;
  }

  if (which === 'out' || which === 'out2') {
    const tgtRoads = which === 'out2' ? med2Roads : medRoads;
    if (!tgtRoads.length || !M.hospExits.length) {
      if (!silent) msg = which === 'out2' ? '請先於地圖設置【第二醫療站②】' : '請先於地圖設置【主醫療站①】';
      return false;
    }
    const otherOut = which === 'out2' ? R.outbound || [] : R.outbound2 || [];
    const usedHospKey =
      otherOut.length >= 2 ? otherOut[otherOut.length - 1][0] + ',' + otherOut[otherOut.length - 1][1] : '';
    const hospOrder = M.hospExits
      .slice()
      .sort((a, b) => (a.gx + ',' + a.gy === usedHospKey ? 1 : 0) - (b.gx + ',' + b.gy === usedHospKey ? 1 : 0));
    const avoidBoth = new Set([...(R.inbound || []), ...otherOut].map((p) => p[0] + ',' + p[1]));
    const avoidOther = new Set(otherOut.map((p) => p[0] + ',' + p[1]));
    const p = pickBestPath(
      tgtRoads,
      hospOrder.map((h) => [h.gx, h.gy]),
      [avoidBoth, avoidOther, null],
    );
    if (p.length >= 2) {
      if (which === 'out2') R.outbound2 = p;
      else R.outbound = p;
      tacHistRouteEval(inc);
      if (!silent)
        msg = which === 'out2' ? '🏥 已自動規劃第二醫療站②出場往醫院動線' : '🏥 已自動規劃主醫療站①出場往醫院動線';
      tSideH = tBotH = '';
      return true;
    }
    return false;
  }

  // which === 'in'：依救護模式選擇（集結接駁：集結區 → 醫療站；直達：聯外入口 → 醫療站）
  const ends = [...medRoads, ...med2Roads];
  if (!ends.length && !stgRoads.length) return false;
  const avoidOut = new Set([...(R.outbound || []), ...(R.outbound2 || [])].map((p) => p[0] + ',' + p[1]));
  const starts = R.ambMode === 'stage' && stgRoads.length ? stgRoads : [...stgRoads, ...edgeRoads];
  const targets = ends.length ? ends : stgRoads;
  const p = pickBestPath(starts, targets, [avoidOut, null]);
  if (p.length >= 2) {
    R.inbound = p;
    tacHistRouteEval(inc);
    if (!silent) msg = '🚑 已自動規劃救護進場／接駁動線';
    tSideH = tBotH = '';
    return true;
  }
  return false;
}

// 評估消救進場道、救護進場道與主／副雙出場往醫院道的連通性、交錯衝突、路口交警／義交疏導與速度倍率
function tacHistRouteEval(inc) {
  if (!inc || !inc.hist || !inc.hist.map || !inc.hist.routes) return null;
  const H = inc.hist;
  const R = H.routes;
  const M = H.map;
  const medSp = tacHistSpaceOf(inc, 'treat');
  const med2Sp = tacHistSpaceOf(inc, 'treat2');
  const stgSp = tacHistSpaceOf(inc, 'stage');
  const medAdj = new Set(tacHistAdjRoads(medSp, inc).map((p) => p[0] + ',' + p[1]));
  const med2Adj = new Set(tacHistAdjRoads(med2Sp, inc).map((p) => p[0] + ',' + p[1]));
  const anyMedAdj = new Set([...medAdj, ...med2Adj]);
  const stgAdj = new Set(tacHistAdjRoads(stgSp, inc).map((p) => p[0] + ',' + p[1]));
  const hospMap = {};
  for (const he of M.hospExits) hospMap[he.gx + ',' + he.gy] = he;

  const fireArr = R.fireIn || [];
  const inArr = R.inbound || [];
  const outArr = R.outbound || [];
  const out2Arr = R.outbound2 || [];
  const posts = R.posts || {};

  const fireBlocked = fireArr.some((p) => tacHistIsRoadBlocked(inc, p[0], p[1]));
  const inBlocked = inArr.some((p) => tacHistIsRoadBlocked(inc, p[0], p[1]));
  const outBlocked = outArr.some((p) => tacHistIsRoadBlocked(inc, p[0], p[1]));
  const out2Blocked = out2Arr.some((p) => tacHistIsRoadBlocked(inc, p[0], p[1]));

  const validFireIn =
    !fireBlocked &&
    fireArr.length >= 2 &&
    tacHistIsEdgeRoad(fireArr[0][0], fireArr[0][1]) &&
    (!stgSp || stgAdj.has(fireArr[fireArr.length - 1][0] + ',' + fireArr[fireArr.length - 1][1]));

  const inStartOk =
    !inBlocked &&
    inArr.length >= 2 &&
    (tacHistIsEdgeRoad(inArr[0][0], inArr[0][1]) || stgAdj.has(inArr[0][0] + ',' + inArr[0][1]));
  const inEndKey = inArr.length >= 2 ? inArr[inArr.length - 1][0] + ',' + inArr[inArr.length - 1][1] : '';
  const inEndOk =
    !inBlocked &&
    inArr.length >= 2 &&
    ((!medSp && !med2Sp) || anyMedAdj.has(inEndKey) || (R.ambMode === 'stage' && stgAdj.has(inEndKey)));
  const validIn = inStartOk && inEndOk;

  const evalOut = (arr, adjSet, sp, blocked) => {
    const directHosp =
      !blocked &&
      arr.length === 1 &&
      (!sp || adjSet.has(arr[0][0] + ',' + arr[0][1])) &&
      !!hospMap[arr[0][0] + ',' + arr[0][1]];
    const startOk = !blocked && ((arr.length >= 2 && (!sp || adjSet.has(arr[0][0] + ',' + arr[0][1]))) || directHosp);
    const endKey = arr.length >= 1 ? arr[arr.length - 1][0] + ',' + arr[arr.length - 1][1] : '';
    const hospExit = arr.length >= 2 || directHosp ? hospMap[endKey] || null : null;
    const endEdge = arr.length >= 2 && tacHistIsEdgeRoad(arr[arr.length - 1][0], arr[arr.length - 1][1]);
    return { valid: startOk && (!!hospExit || endEdge), hospExit };
  };

  const o1 = evalOut(outArr, medAdj, medSp, outBlocked);
  const o2 = med2Sp ? evalOut(out2Arr, med2Adj, med2Sp, out2Blocked) : { valid: false, hospExit: null };

  // 計算各動線間交錯點（進場與出場交錯、消救與出場交錯、兩條出場道重疊）
  const inSet = new Set(inArr.map((p) => p[0] + ',' + p[1]));
  const fireSet = new Set(fireArr.map((p) => p[0] + ',' + p[1]));
  const outSet = new Set(outArr.map((p) => p[0] + ',' + p[1]));
  const rawOverlaps = new Map();
  const markOv = (p) => {
    const k = p[0] + ',' + p[1];
    if (!rawOverlaps.has(k)) rawOverlaps.set(k, p);
  };
  for (let i = 0; i < outArr.length; i++) {
    const k = outArr[i][0] + ',' + outArr[i][1];
    if (inSet.has(k)) {
      if (i === 0 && medAdj.has(k) && inEndKey === k) continue;
      markOv(outArr[i]);
    } else if (fireSet.has(k)) {
      markOv(outArr[i]);
    }
  }
  for (let i = 0; i < out2Arr.length; i++) {
    const k = out2Arr[i][0] + ',' + out2Arr[i][1];
    if (inSet.has(k) || outSet.has(k) || fireSet.has(k)) {
      if (i === 0 && med2Adj.has(k) && inEndKey === k) continue;
      markOv(out2Arr[i]);
    }
  }

  // 若交錯路口有派駐【交通隊警員】或【義交】指揮交通，則大幅或完全化解塞車！
  const overlaps = [];
  const mitigatedOverlaps = [];
  let effectiveConflict = 0;
  for (const [k, pt] of rawOverlaps.entries()) {
    const post = posts[k];
    if (post === 'traffic') {
      mitigatedOverlaps.push(pt);
    } else if (post === 'yijiao') {
      mitigatedOverlaps.push(pt);
      effectiveConflict += 0.3;
    } else {
      overlaps.push(pt);
      effectiveConflict += 1;
    }
  }

  // 統計在任一動線上站崗的交警與義交總數（額外給予民車淨空疏導加成）
  const activeRouteKeys = new Set([...fireArr, ...inArr, ...outArr, ...out2Arr].map((p) => p[0] + ',' + p[1]));
  let activeTrafficPosts = 0;
  let activeYijiaoPosts = 0;
  for (const k in posts) {
    if (!activeRouteKeys.has(k)) continue;
    if (posts[k] === 'traffic') activeTrafficPosts++;
    else if (posts[k] === 'yijiao') activeYijiaoPosts++;
  }
  const ctrlSpeedBoost = Math.max(0.84, 1 - activeTrafficPosts * 0.055 - activeYijiaoPosts * 0.03);
  const dualBonus = o1.valid && o2.valid ? 0.88 : 1;
  const ambModeFactor = R.ambMode === 'stage' ? (validFireIn || stgSp ? 0.94 : 1) : 1;

  let flowMult = 1;
  let status = '尚未規劃消救／救護動線';
  if (inBlocked || outBlocked || out2Blocked || fireBlocked) {
    flowMult = 1.3;
    status = '🚧 動線經過封路阻斷處，請改走外環替代道';
  } else if (o1.valid && o2.valid && validIn) {
    if (overlaps.length === 0) {
      flowMult = 0.64 * ctrlSpeedBoost;
      status =
        '雙醫療分流暢通 → ' +
        (o1.hospExit ? o1.hospExit.name : '出口①') +
        '／' +
        (o2.hospExit ? o2.hospExit.name : '出口②');
    } else {
      flowMult = Math.min(1.25, (0.86 + effectiveConflict * 0.1) * ctrlSpeedBoost);
      status = '雙後送運行中（⚠ ' + overlaps.length + ' 處無交管交錯）';
    }
  } else if (validIn && (o1.valid || o2.valid)) {
    const hx = o1.hospExit || o2.hospExit;
    if (overlaps.length === 0 && hx) {
      flowMult = 0.68 * dualBonus * ambModeFactor * ctrlSpeedBoost;
      status =
        '單向循環暢通 → ' +
        hx.name +
        (mitigatedOverlaps.length ? '（交管疏導 ' + mitigatedOverlaps.length + ' 處）' : '');
    } else if (overlaps.length === 0) {
      flowMult = 0.82 * ctrlSpeedBoost;
      status = '單向分離（未對準醫院出口）';
    } else {
      flowMult = Math.min(1.38, (1.02 + effectiveConflict * 0.12) * ctrlSpeedBoost);
      status = '⚠ 動線交錯塞車（' + overlaps.length + ' 處待派交警／義交）';
    }
  } else if ((o1.valid && o1.hospExit) || (o2.valid && o2.hospExit)) {
    const hx = o1.hospExit || o2.hospExit;
    flowMult = 0.86 * ctrlSpeedBoost;
    status = '已劃出場往' + hx.name + '（尚缺救護進場道）';
  } else if (validIn) {
    flowMult = 0.94 * ctrlSpeedBoost;
    status = '已劃救護進場道（尚缺出場往醫院道）';
  } else if (validFireIn) {
    flowMult = 0.96 * ctrlSpeedBoost;
    status = '已劃消救進場道（尚待規劃醫療後送道）';
  } else if (inArr.length || outArr.length || out2Arr.length || fireArr.length) {
    flowMult = 1.05;
    status = '動線未完整銜接站點／道路出入口';
  }

  flowMult = Math.max(0.54, Math.min(1.4, flowMult));
  const fireMult = validFireIn ? Math.max(0.75, 0.88 * ctrlSpeedBoost) : 1.0;

  if (o1.valid && outArr.length >= 1) {
    const last = outArr[outArr.length - 1];
    H.evacSide = tacHistCellSide(last[0], last[1]);
  } else if (o2.valid && out2Arr.length >= 1) {
    const last = out2Arr[out2Arr.length - 1];
    H.evacSide = tacHistCellSide(last[0], last[1]);
  }

  R.metrics = {
    validFireIn,
    validIn,
    validOut: o1.valid,
    validOut2: o2.valid,
    overlaps,
    mitigatedOverlaps,
    trafficPosts: activeTrafficPosts + activeYijiaoPosts,
    hospExit: o1.hospExit,
    hospExit2: o2.hospExit,
    flowMult,
    fireMult,
    status,
  };
  return R.metrics;
}

// 一鍵智慧配置周邊空間（雙封路案自動啟用雙醫療分流＋消救進場道＋救護接駁＋雙後送出場道＋自動交管佈署）
function tacHistAutoPlanMap(inc, silent) {
  const H = tacHistEnsure(inc);
  if (!H) return false;
  tacHistMapEnsure(inc);
  const M = H.map;
  for (const sp of M.spaces) {
    sp.stations = [];
    sp.police = 0;
  }

  const scoreSpace = (sp, stnKey) => {
    if (!sp.accepts.includes(stnKey) || sp.stations.length >= sp.size) return -999;
    if (stnKey === 'treat2' && sp.stations.includes('treat')) return -999;
    const ws = tacHistWindStatus(inc, sp.side);
    let sc = 0;
    if (stnKey === 'icp' || stnKey === 'treat' || stnKey === 'treat2' || stnKey === 'rehab') {
      sc += ws === 'up' ? 35 : ws === 'cross' ? 12 : sp.indoor ? 4 : -40;
      if ((stnKey === 'treat' || stnKey === 'treat2') && (sp.ty === 'clinic' || sp.ty === 'stationhall')) sc += 24;
      if (stnKey === 'rehab' && sp.ty === 'shop') sc += 14;
      if (sp.indoor) sc += 8;
    }
    if (stnKey === 'treat2') {
      // 第二醫療站優先落在主醫療站對側，利於雙封路分流兩條獨立後送路線
      const med1 = M.spaces.find((s) => s.stations.includes('treat'));
      if (med1) {
        const d = tacHistGridDist(sp, med1);
        sc += d >= 4 ? 26 : d >= 2 ? 10 : -20;
        if (sp.side !== med1.side) sc += 16;
      }
    }
    if (stnKey === 'media') {
      sc += sp.exposure === 'high' ? 32 : sp.exposure === 'mid' ? 12 : -5;
      if (ws === 'down') sc -= 12;
      if (sp.stations.includes('morgue')) sc -= 80;
    }
    if (stnKey === 'morgue') {
      sc += sp.exposure === 'low' ? 38 : sp.exposure === 'mid' ? 5 : -50;
      if (sp.stations.includes('media') || sp.stations.includes('family')) sc -= 90;
    }
    if (stnKey === 'family') {
      sc += sp.indoor ? 26 : 0;
      sc += sp.exposure === 'low' ? 24 : sp.exposure === 'mid' ? 6 : -20;
      if (sp.ty === 'hall' || sp.ty === 'terminal' || sp.ty === 'stationhall') sc += 14;
      if (sp.stations.includes('morgue')) sc -= 90;
    }
    if (stnKey === 'lz') {
      sc += sp.ty === 'pier' || sp.ty === 'stadium' || sp.ty === 'containeryard' ? 34 : 18;
      sc += sp.size >= 3 ? 12 : 0;
      sc -= sp.exits * 2;
    }
    if (stnKey === 'stage') {
      sc += sp.ty === 'parking' ? 28 : sp.ty === 'school' || sp.ty === 'stadium' ? 22 : 8;
      sc += ws === 'down' ? -10 : 8;
    }
    if (stnKey === 'air') {
      sc += ws === 'up' ? 14 : 4;
      const medSp = M.spaces.find((s) => s.stations.includes('treat'));
      const rehSp = M.spaces.find((s) => s.stations.includes('rehab'));
      if (medSp) sc -= tacHistGridDist(sp, medSp) * 7;
      if (rehSp) sc -= tacHistGridDist(sp, rehSp) * 5;
      sc -= tacHistGridDist(sp, null) * 4;
    }
    sc += (sp.size - sp.stations.length) * 3;
    return sc;
  };

  const dualBlock = (M.blockedRoads && M.blockedRoads.length >= 2) || tacHistBoards(inc).length >= 3;
  const order = ['icp', 'treat'];
  if (dualBlock) order.push('treat2');
  order.push('rehab', 'stage', 'air', 'family', 'media', 'lz');
  if (H.morgue.open || H.morgue.exposed > 0 || H.morgue.bodies > 0) order.push('morgue');
  for (const k of order) {
    const best = M.spaces.slice().sort((a, b) => scoreSpace(b, k) - scoreSpace(a, k))[0];
    if (best && scoreSpace(best, k) > -500) {
      best.stations.push(k);
    }
  }

  let polLeft = tacHistPoliceCap(inc);
  const occupied = M.spaces
    .filter((s) => s.stations.length > 0)
    .sort(
      (a, b) =>
        (b.stations.includes('treat') || b.stations.includes('lz') ? 2 : 0) -
          (a.stations.includes('treat') || a.stations.includes('lz') ? 2 : 0) ||
        tacHistSpacePolNeed(b) - tacHistSpacePolNeed(a),
    );
  for (const sp of occupied) {
    if (polLeft <= 0) break;
    const take = Math.min(polLeft, tacHistSpacePolNeed(sp));
    sp.police = take;
    polLeft -= take;
  }

  tacHistSyncStations(inc);

  // 依序自動規劃：主出場① -> 副出場②（若有第二醫療站）-> 救護進場／接駁 -> 消救進場（絕不留空路徑）
  H.routes.fireIn = [];
  H.routes.inbound = [];
  H.routes.outbound = [];
  H.routes.outbound2 = [];
  tacHistRouteAutoOne(inc, 'out', true);
  if (tacHistSpaceOf(inc, 'treat2')) tacHistRouteAutoOne(inc, 'out2', true);
  tacHistRouteAutoOne(inc, 'in', true);
  tacHistRouteAutoOne(inc, 'fireIn', true);
  tacHistAutoPostTraffic(inc, true);
  tacHistRouteEval(inc);

  if (!silent) {
    msg = dualBlock
      ? '已針對雙封路／大型戰區完成雙醫療站分流、消救／救護四層動線與路口交管配置'
      : '已依風向、雙環封路地形與交管人力完成全戰區站點與分層動線配置';
  }
  tTopH = tSideH = tBotH = '';
  return true;
}

// 取得實際可用的進場、出場或消救道路折線（支援 'fireIn' | 'in' | 'out' | 'out2'，玩家手拉優先，否則 BFS 補算）
function tacHistGetStreetPath(inc, dir, hospIdx, bayIdx) {
  const H = inc && inc.hist;
  if (!H || !H.map) return [];
  const R = H.routes;
  const cleanPath = (arr) =>
    arr && arr.length >= 2 && !arr.some((p) => tacHistIsRoadBlocked(inc, p[0], p[1])) ? arr : null;

  if (dir === 'fireIn') {
    const p = cleanPath(R && R.fireIn);
    if (p) return p;
    const stgSp = tacHistSpaceOf(inc, 'stage');
    const stgR = tacHistAdjRoads(stgSp, inc)[0] || [2, 6];
    const p2 = tacHistRoadBFS(2, 7, stgR[0], stgR[1], null, inc);
    return p2.length >= 2
      ? p2
      : [
          [2, 7],
          [2, 6],
          [2, 5],
        ];
  }
  if (dir === 'out2') {
    const p = cleanPath(R && R.outbound2);
    if (p) return p;
  }
  if (dir === 'out') {
    if (bayIdx === 2) {
      const p2 = cleanPath(R && R.outbound2);
      if (p2) return p2;
    }
    const p = cleanPath(R && R.outbound);
    if (p) return p;
  }
  if (dir === 'in') {
    const p = cleanPath(R && R.inbound);
    if (p) {
      // 若走集結區模式且進場道只畫到集結區，或去第二醫療站，視情況銜接至目標醫療站
      const tgtSp = bayIdx === 2 ? tacHistSpaceOf(inc, 'treat2') : tacHistSpaceOf(inc, 'treat');
      const tgtR = tacHistAdjRoads(tgtSp, inc);
      const end = p[p.length - 1];
      if (tgtR.length && !tgtR.some((r) => r[0] === end[0] && r[1] === end[1])) {
        const ext = tacHistRoadBFS(end[0], end[1], tgtR[0][0], tgtR[0][1], null, inc);
        if (ext.length >= 2) return [...p, ...ext.slice(1)];
      }
      return p;
    }
  }

  const medSp = (bayIdx === 2 && tacHistSpaceOf(inc, 'treat2')) || tacHistSpaceOf(inc, 'treat');
  const medRoads = medSp
    ? tacHistAdjRoads(medSp, inc)
    : [
        [2, 2],
        [5, 2],
        [2, 5],
        [5, 5],
      ];
  if (!medRoads.length) return [];
  const mRoad = medRoads[0];
  if (dir === 'in') {
    const stgSp = tacHistSpaceOf(inc, 'stage');
    const stgRoads = stgSp
      ? tacHistAdjRoads(stgSp, inc)
      : [
          [2, 7],
          [5, 7],
        ];
    const start = stgRoads[0] || [2, 7];
    const p = tacHistRoadBFS(start[0], start[1], mRoad[0], mRoad[1], null, inc);
    return p.length >= 2 ? p : [[2, 7], [2, 6], [2, 5], mRoad];
  }
  const he = H.map.hospExits.find((x) => x.hospIdx === hospIdx) ||
    H.map.hospExits[bayIdx === 2 && H.map.hospExits.length > 1 ? 1 : 0] ||
    H.map.hospExits[0] || { gx: 5, gy: 0 };
  const p = tacHistRoadBFS(mRoad[0], mRoad[1], he.gx, he.gy, null, inc);
  return p.length >= 2 ? p : [mRoad, [5, 1], [5, 0]];
}

// ===== 集中醫療站：門口二次檢傷、紅／黃／綠區醫療官、後送官順位與併車配對、實際街道救護車 =====
function tacHistMedPush(inc, B, p) {
  const H = tacHistEnsure(inc);
  if (!H) return false;
  tacHistMapEnsure(inc);
  const secIdx = tacHistIdxOf(inc, B);
  const M = H.med;
  const he = H.map.hospExits[0];
  let bestHosp = he ? he.hospIdx : 0;
  if (H.map.hospExits.length > 1) {
    const sorted = H.map.hospExits
      .slice()
      .sort((a, b) => (M.hospLoad[a.hospIdx] || 0) - (M.hospLoad[b.hospIdx] || 0) || a.etaMin - b.etaMin);
    bestHosp = sorted[0].hospIdx;
  }
  const sev = p.sev || 'yellow';
  // 先送至醫療站門口二次檢傷區（H.med.intake）
  M.intake.push({
    id: M.nextPid++,
    secIdx,
    sev,
    initSev: sev,
    hp: p.hp !== undefined ? p.hp : 0.75,
    cont: p.cont || 0,
    t: S.t,
    triProg: 0,
    reTriNote: '',
    treatProg: 0,
    stabilized: 0,
    reg: false,
    regProg: 0,
    pri: 0,
    order: M.nextOrder++,
    pairId: 0,
    hospIdx: bestHosp,
    fromNm: tacHistSecShort(inc, B, secIdx),
  });
  return true;
}

// 區域醫療官主動處置（穩定生命徵象＋加速止血輸液）
function tacHistMedBoostTreat(inc, pid, silent) {
  const H = tacHistEnsure(inc);
  if (!H || !H.med) return false;
  const p = H.med.queue.find((x) => x.id === pid);
  if (!p) return false;
  if (p.stabilized) {
    if (!silent) msg = '傷患 #' + p.id + ' 已由該區醫療官完成重點穩傷';
    return false;
  }
  p.stabilized = 1;
  p.treatProg = 1;
  p.hp = Math.min(1, p.hp + 0.14);
  if (H.logi) H.logi.med = Math.max(0, H.logi.med - 1.5);
  if (!silent) msg = TAC_SEVN[p.sev] + '區醫療官已完成傷患 #' + p.id + ' 靜脈輸液與重點穩傷';
  tSideH = '';
  return true;
}

// 後送官調整後送先後順位（dir: -1 提前，+1 延後）
function tacHistMedMoveOrder(inc, pid, dir, silent) {
  const H = tacHistEnsure(inc);
  if (!H || !H.med) return false;
  const list = H.med.queue.slice().sort((a, b) => (b.pri || 0) - (a.pri || 0) || (a.order || a.id) - (b.order || b.id));
  const idx = list.findIndex((x) => x.id === pid);
  const tgtIdx = idx + (dir < 0 ? -1 : 1);
  if (idx < 0 || tgtIdx < 0 || tgtIdx >= list.length) return false;
  const a = list[idx],
    b = list[tgtIdx];
  const tmpO = a.order || a.id;
  a.order = b.order || b.id;
  b.order = tmpO;
  if (a.order === b.order) {
    if (dir < 0) a.order--;
    else a.order++;
  }
  // 若跨越優先權分組則同步調整 pri
  if ((a.pri || 0) !== (b.pri || 0)) {
    const tp = a.pri || 0;
    a.pri = b.pri || 0;
    b.pri = tp;
  }
  if (!silent) msg = '後送官已調整傷患 #' + pid + (dir < 0 ? ' 提前後送順位' : ' 延後後送順位');
  tSideH = '';
  return true;
}

// 後送官勾選「同車併載配對」（允許 1 重+1 輕 或 2 輕傷併一輛 91；禁止 2 名紅區危急硬塞同車）
function tacHistMedTogglePair(inc, pid, silent) {
  const H = tacHistEnsure(inc);
  if (!H || !H.med) return false;
  const M = H.med;
  const p = M.queue.find((x) => x.id === pid);
  if (!p) return false;

  // 若已在配對中 -> 解除配對
  if (p.pairId) {
    const oldId = p.pairId;
    for (const x of M.queue) if (x.pairId === oldId) x.pairId = 0;
    if (M.pairSel === pid) M.pairSel = null;
    if (!silent) msg = '已解除併車組 #P' + oldId;
    tSideH = '';
    return true;
  }

  // 第一步：選取第一位併車對象
  if (!M.pairSel) {
    M.pairSel = pid;
    if (!silent) msg = '已選取傷患 #' + pid + '，請再勾選另一名傷患完成同車併載配對';
    tSideH = '';
    return true;
  }

  // 再點自己 -> 取消選取
  if (M.pairSel === pid) {
    M.pairSel = null;
    if (!silent) msg = '已取消併車選取';
    tSideH = '';
    return true;
  }

  const p1 = M.queue.find((x) => x.id === M.pairSel);
  M.pairSel = null;
  if (!p1) return false;
  if (p1.sev === 'red' && p.sev === 'red') {
    if (!silent) msg = '⚠ 兩名紅色危急傷患不可併載同一輛 91 救護車（需獨立高階監測）';
    tSideH = '';
    return false;
  }
  const pairId = M.nextPairId++;
  p1.pairId = pairId;
  p.pairId = pairId;
  p.hospIdx = p1.hospIdx;
  p.order = (p1.order || p1.id) + 0.01;
  if (!p1.reg && !(p1.cont > 0)) {
    p1.reg = true;
    p1.regProg = 1;
    M.regTotal++;
  }
  if (!p.reg && !(p.cont > 0)) {
    p.reg = true;
    p.regProg = 1;
    M.regTotal++;
  }
  if (!silent) {
    msg = '後送官已配對併車 #P' + pairId + '（#' + p1.id + ' ＋ #' + p.id + ' 同乘一車後送）';
  }
  tSideH = '';
  return true;
}

// 玩家完成後送登記／設優先
function tacHistMedRegister(inc, pid, silent) {
  const H = tacHistEnsure(inc);
  if (!H || !H.med) return false;
  const p = H.med.queue.find((x) => x.id === pid);
  if (!p) return false;
  if (!p.reg) {
    p.reg = true;
    p.regProg = 1;
    H.med.regTotal++;
    if (!silent) msg = '已完成傷患 #' + p.id + ' 後送登記（排入救護車裝載）';
  } else {
    p.pri = p.pri ? 0 : 1;
    if (!silent) msg = p.pri ? '傷患 #' + p.id + ' 已設為最優先後送' : '已取消傷患 #' + p.id + ' 插隊優先';
  }
  tSideH = '';
  return true;
}

function tacHistMedRegAll(inc, silent) {
  const H = tacHistEnsure(inc);
  if (!H || !H.med) return 0;
  let n = 0;
  for (const p of H.med.queue) {
    if (!p.reg && !(p.cont > 0)) {
      p.reg = true;
      p.regProg = 1;
      H.med.regTotal++;
      n++;
    }
  }
  if (!silent) msg = n ? '已完成 ' + n + ' 名傷患後送登記' : '目前沒有待登記傷患';
  tSideH = '';
  return n;
}

function tacHistMedSetHosp(inc, pid, hospIdx, silent) {
  const H = tacHistEnsure(inc);
  if (!H || !H.med) return false;
  const p = H.med.queue.find((x) => x.id === pid);
  if (!p) return false;
  p.hospIdx = hospIdx;
  if (p.pairId) {
    for (const x of H.med.queue) if (x.pairId === p.pairId) x.hospIdx = hospIdx;
  }
  const hObj = typeof HOSP !== 'undefined' && HOSP[hospIdx] ? HOSP[hospIdx] : null;
  if (!silent) msg = '傷患 #' + p.id + ' 指定後送至 ' + (hObj ? hObj.n : '鄰近醫院');
  tSideH = '';
  return true;
}

function tacHistMedSetPolicy(inc, pol) {
  const H = tacHistEnsure(inc);
  if (!H || !H.med) return false;
  H.med.policy = pol;
  msg =
    pol === 'red_first'
      ? '後送官策略：紅色危急即時快送'
      : pol === 'bus_batch'
        ? '後送官策略：大傷巴士批次集中後送'
        : '後送官策略：依排程順位與併車自動裝載';
  tSideH = '';
  return true;
}

// 取得戰區可用運輸型救護車（含待命集結區與已到場 91/95，不含當檢傷官或正在載人的車）
function tacHistTransportAmbs(inc) {
  const Bs = tacHistBoards(inc);
  const isBusy = (uid) =>
    Bs.some(
      (B) => (B.tri && B.tri.u === uid) || (B.st && Object.values(B.st).some((s) => s && !s.histOv && s.u === uid)),
    );
  return tacSecRaw(inc).filter((u) => u.st === 'work' && (u.code === '91' || u.code === '95') && !isBusy(u.id));
}

// 每幀更新集中醫療站（支援雙醫療站分流、門口二次檢傷、後送官順位併車、實際馬路救護車／消救車／民車動態）
function tacHistMedStep(inc, dt, activePlayer) {
  const H = inc && inc.hist;
  if (!H || !H.med || !H.map || dt <= 0) return;
  const M = H.med;
  const Bs = tacHistBoards(inc);
  const medSp = tacHistSpaceOf(inc, 'treat');
  const med2Sp = tacHistSpaceOf(inc, 'treat2');
  const hasTreat = !!(medSp || med2Sp);
  const dualTreat = !!(medSp && med2Sp);
  const isClinicLike = (sp) => sp && (sp.ty === 'clinic' || sp.ty === 'stationhall' || sp.ty === 'terminal');
  const clinicBonus = isClinicLike(medSp) || isClinicLike(med2Sp) ? 0.8 : 1;
  const ctrlBonus = dualTreat
    ? (tacHistSpaceCtrl(medSp) + tacHistSpaceCtrl(med2Sp)) / 2
    : medSp
      ? tacHistSpaceCtrl(medSp)
      : med2Sp
        ? tacHistSpaceCtrl(med2Sp)
        : 0.9;
  const hmTreat = typeof tacHistTreatMult === 'function' ? tacHistTreatMult(inc, Bs[0]) : 1;
  const hasEmsRole = Bs.some((B) => B.role && B.role.ems);
  const hasTriage = Bs.some((B) => B.st && B.st.triage);
  const volMed = H.vol ? H.vol.asg.med || 0 : 0;
  const famPenalty = H.family && H.family.intrusionRisk > 0.45 ? 0.72 : 1;

  // 0) 門口二次檢傷官處理 H.med.intake -> 轉入紅／黃／綠區 H.med.queue（雙醫療站時檢傷速度 +45%）
  const triSpd =
    (hasTreat ? 0.42 : 0.24) *
    (dualTreat ? 1.45 : 1) *
    (1 + volMed * 0.16) *
    (hasTriage ? 1.2 : 1) *
    ctrlBonus *
    famPenalty;
  for (let i = M.intake.length - 1; i >= 0; i--) {
    const p = M.intake[i];
    p.triProg = Math.min(1, (p.triProg || 0) + dt * triSpd);
    if (p.triProg >= 1) {
      M.intake.splice(i, 1);
      // 門口二次檢傷可能發現隱性內出血升級（黃->紅）或虛驚降級（黃->綠）
      const roll = rng();
      if (p.sev === 'yellow' && p.hp < 0.65 && roll < 0.24) {
        p.sev = 'red';
        p.reTriNote = '二次檢傷升紅';
        M.triOfficer.upgraded++;
      } else if (p.sev === 'yellow' && p.hp > 0.84 && roll < 0.18) {
        p.sev = 'green';
        p.reTriNote = '二次檢傷降綠';
        M.triOfficer.downgraded++;
      } else if (p.sev === 'green' && p.hp < 0.72 && roll < 0.12) {
        p.sev = 'yellow';
        p.reTriNote = '二次檢傷升黃';
        M.triOfficer.upgraded++;
      } else {
        p.reTriNote = '覆核維持';
      }
      p.bayIdx = dualTreat ? (p.id % 2 === 0 ? 2 : 1) : medSp ? 1 : 2;
      M.triOfficer.done++;
      M.queue.push(p);
    }
  }

  // 1) 更新紅／黃／綠區傷患穩傷、去污與後送登記進度
  for (const p of M.queue.slice()) {
    if (p.cont > 0) {
      p.ct = p.ct || S.t;
      if (S.t - p.ct > (Bs.some((B) => B.st && B.st.decon) ? 10 : 45)) p.cont = 0;
    }
    if (hasTreat && (p.treatProg || 0) < 1) {
      p.treatProg = Math.min(1, (p.treatProg || 0) + dt * (0.14 + volMed * 0.04) * (dualTreat ? 1.25 : 1));
    }
    let rate = p.sev === 'red' ? 0.0052 : p.sev === 'yellow' ? 0.0015 : 0;
    if (hasTreat) rate *= (0.28 * hmTreat * clinicBonus) / ctrlBonus;
    else rate *= 1.1;
    if (p.stabilized) rate *= 0.45;
    p.hp -= dt * rate;
    if (p.sev === 'yellow' && p.hp < 0.4) {
      p.sev = 'red';
      radio(inc, '醫療站', '黃區醫療官回報：傷患 #' + p.id + ' 生命徵象惡化轉入紅區，請後送官提前順位！');
    }
    if (p.hp <= 0) {
      const ix = M.queue.indexOf(p);
      if (ix >= 0) M.queue.splice(ix, 1);
      if (p.pairId) {
        for (const x of M.queue) if (x.pairId === p.pairId) x.pairId = 0;
      }
      const oB = Bs[p.secIdx] || Bs[0];
      if (oB) {
        oB.lost = (oB.lost || 0) + 1;
        oB.dws = (oB.dws || 0) + 1;
      }
      S.rep = Math.max(0, S.rep - 3);
      radio(inc, '醫療站', '傷患 #' + p.id + ' 於醫療站待送期間不治（評鑑 -3）。');
      if (S.rep <= 0) S.over = true;
      continue;
    }
    if (!p.reg && !(p.cont > 0)) {
      const regSpd =
        (hasTreat ? 0.28 : 0.09) *
        (dualTreat ? 1.25 : 1) *
        (1 + volMed * 0.14) *
        (hasEmsRole ? 1.35 : 1) *
        (hasTriage ? 1.2 : 1) *
        ctrlBonus;
      p.regProg = Math.min(1, (p.regProg || 0) + dt * regSpd);
      if (p.regProg >= 1) {
        p.reg = true;
        M.regTotal++;
      }
    }
  }

  // 2) 運輸型救護車裝載與發車（支援雙醫療站分流、集結接駁／直達模式，並於實際街道產生動態救護車）
  const evM = typeof tacHistEvacMult === 'function' ? tacHistEvacMult(inc) : 1;
  const ambs = tacHistTransportAmbs(inc);
  const overlapKeys = new Set(
    ((H.routes && H.routes.metrics && H.routes.metrics.overlaps) || []).map((p) => p[0] + ',' + p[1]),
  );
  const loadingCount = ambs.filter((u) => (u.load || 0) > 0).length;

  for (const u of ambs) {
    if ((u.load || 0) > 0) {
      u.load = (u.load || 0) - dt;
      const act = H.routes.ambActors.find((a) => a.uid === u.id && a.st !== 'out');
      if (act && act.st === 'load') act.loadT = Math.max(0, u.load);

      if (u.load <= 0) {
        u.load = 0;
        const carry = u.carryP || [];
        const bayIdx = u._histBay || (carry[0] && carry[0].bayIdx) || 1;
        const targetHosp =
          carry[0] && typeof HOSP !== 'undefined' && HOSP[carry[0].hospIdx] ? HOSP[carry[0].hospIdx] : null;
        const th = targetHosp ? { h: targetHosp, p: chase(baseF(targetHosp, 0), u) } : toHosp(u);
        if (th && th.p) {
          const n = carry.length;
          const red = carry.some((x) => x.sev === 'red');
          const paired = n >= 2 && carry[0].pairId && carry[0].pairId === carry[1].pairId;
          u.path = th.p;
          u.st = 'tx';
          u.txT = 0;
          unpark(u);
          if (inc.train && u.trainee) u.trInc = inc.id;
          u.inc = null;
          M.txTotal += n;
          if (th.h && typeof HOSP !== 'undefined') {
            const hi = HOSP.indexOf(th.h);
            if (hi >= 0) M.hospLoad[hi] = (M.hospLoad[hi] || 0) + n;
          }
          for (const cp of carry) {
            const oB = Bs[cp.secIdx] || Bs[0];
            if (oB) oB.tx = (oB.tx || 0) + 1;
          }
          const outDir = bayIdx === 2 && med2Sp ? 'out2' : 'out';
          const outPath = tacHistGetStreetPath(inc, outDir, carry[0] ? carry[0].hospIdx : 0, bayIdx);
          if (act) {
            act.st = 'out';
            act.path = outPath;
            act.p = 0;
            act.patCount = n;
            act.hasRed = red;
            act.bayIdx = bayIdx;
            act.hospNm = th.h ? th.h.n : '醫院';
          } else if (outPath.length >= 2) {
            H.routes.ambActors.push({
              uid: u.id,
              cs: u.cs,
              code: u.code,
              st: 'out',
              bayIdx,
              path: outPath,
              p: 0,
              spd: 0.28 / Math.max(0.6, evM),
              patCount: n,
              hasRed: red,
              hospNm: th.h ? th.h.n : '醫院',
            });
          }
          radio(
            inc,
            u.cs,
            '於' +
              (bayIdx === 2 && med2Sp ? '第二醫療站②' : '主醫療站①') +
              '載運' +
              (paired ? '併車配對 ' : '') +
              n +
              ' 名傷患' +
              (red ? '（含紅區）' : '') +
              '，沿' +
              (bayIdx === 2 && med2Sp ? '副出場道②' : '出場道①') +
              '後送' +
              (th.h ? th.h.n : '鄰近醫院') +
              '。',
          );
        } else {
          for (const cp of carry) M.queue.push(cp);
        }
        u.carryP = null;
        u._histBay = 0;
      }
      continue;
    }

    const ready = M.queue
      .filter((p) => p.reg && !(p.cont > 0))
      .sort((a, b) => {
        if (M.policy === 'red_first') {
          return (
            (b.pri || 0) - (a.pri || 0) || TAC_SEVP[a.sev] - TAC_SEVP[b.sev] || (a.order || a.id) - (b.order || b.id)
          );
        }
        return (
          (b.pri || 0) - (a.pri || 0) || (a.order || a.id) - (b.order || b.id) || TAC_SEVP[a.sev] - TAC_SEVP[b.sev]
        );
      });
    if (!ready.length) continue;

    if (
      u.code === '95' &&
      M.policy === 'bus_batch' &&
      ready.length < 3 &&
      !ready.some((p) => p.sev === 'red') &&
      S.t - ready[0].t < 10
    ) {
      continue;
    }

    let take = [];
    if (u.code === '95') {
      take = ready.slice(0, 6);
    } else {
      const first = ready[0];
      take.push(first);
      if (first.pairId) {
        const mate = ready.find((x) => x !== first && x.pairId === first.pairId);
        if (mate) take.push(mate);
      } else if (first.sev !== 'red') {
        const mate = ready.find((x) => x !== first && !x.pairId && x.sev !== 'red');
        if (mate) take.push(mate);
      }
    }

    for (const p of take) {
      const ix = M.queue.indexOf(p);
      if (ix >= 0) M.queue.splice(ix, 1);
    }
    const bayIdx = dualTreat ? (take[0] && take[0].bayIdx === 2 ? 2 : 1) : medSp ? 1 : 2;
    u.carryP = take;
    u._histBay = bayIdx;
    const baseT = u.code === '95' ? 6 : 4.4;
    // 直達模式若單站同時超過 2 車搶靠門口會略受擁擠；集結區接駁模式則有序放行
    const directJam = H.routes.ambMode === 'direct' && !dualTreat && loadingCount >= 2 ? 1.18 : 1;
    u.load = (baseT * evM * directJam) / ctrlBonus;

    const inPath = tacHistGetStreetPath(inc, 'in', take[0] ? take[0].hospIdx : 0, bayIdx);
    if (inPath.length >= 2) {
      H.routes.ambActors.push({
        uid: u.id,
        cs: u.cs,
        code: u.code,
        st: 'in',
        bayIdx,
        ambMode: H.routes.ambMode || 'stage',
        path: inPath,
        p: 0,
        spd: 0.56 / Math.max(0.6, evM),
        loadT: u.load,
        loadMax: u.load,
        patCount: take.length,
        hasRed: take.some((x) => x.sev === 'red'),
        hospNm: '',
      });
    }
  }

  // 3) 更新總覽街道上的真實救護車動態（遇未交管交錯格時減速塞車）
  if (H.routes && H.routes.ambActors) {
    for (const a of H.routes.ambActors) {
      if (a.st === 'in') {
        const curCell =
          a.path && a.path.length ? a.path[Math.min(a.path.length - 1, Math.floor(a.p * (a.path.length - 1)))] : null;
        const jammed = curCell && overlapKeys.has(curCell[0] + ',' + curCell[1]);
        a.jammed = !!jammed;
        a.p = Math.min(1, a.p + dt * a.spd * (jammed ? 0.45 : 1));
        if (a.p >= 1) a.st = 'load';
      } else if (a.st === 'out') {
        const curCell =
          a.path && a.path.length ? a.path[Math.min(a.path.length - 1, Math.floor(a.p * (a.path.length - 1)))] : null;
        const jammed = curCell && overlapKeys.has(curCell[0] + ',' + curCell[1]);
        a.jammed = !!jammed;
        a.p += dt * a.spd * (jammed ? 0.45 : 1);
      }
    }
    H.routes.ambActors = H.routes.ambActors.filter((a) => !(a.st === 'out' && a.p >= 1));
  }

  // 4) 更新消救進場動線上的動態消防／特搜車輛（fireActors：依 fireIn 進出集結區與作業區）
  if (H.routes) {
    if (!Array.isArray(H.routes.fireActors)) H.routes.fireActors = [];
    H.routes._fireSpawnCd = Math.max(0, (H.routes._fireSpawnCd || 0) - dt);
    const fireUnits = tacSecRaw(inc).filter((u) => u.st === 'work' && u.code !== '91' && u.code !== '95');
    if (fireUnits.length > 0 && H.routes._fireSpawnCd <= 0 && H.routes.fireActors.length < 3) {
      const fPath = tacHistGetStreetPath(inc, 'fireIn', 0, 1);
      if (fPath.length >= 2) {
        const uPick = fireUnits[Math.floor(rng() * fireUnits.length)];
        H.routes.fireActors.push({
          cs: uPick.cs,
          code: uPick.code,
          path: fPath,
          p: 0,
          spd: 0.24 / Math.max(0.7, (H.routes.metrics && H.routes.metrics.fireMult) || 1),
        });
        H.routes._fireSpawnCd = 7.5;
      }
    }
    for (const fa of H.routes.fireActors) {
      const curCell =
        fa.path && fa.path.length
          ? fa.path[Math.min(fa.path.length - 1, Math.floor(fa.p * (fa.path.length - 1)))]
          : null;
      const jammed = curCell && overlapKeys.has(curCell[0] + ',' + curCell[1]);
      fa.jammed = !!jammed;
      fa.p += dt * fa.spd * (jammed ? 0.5 : 1);
    }
    H.routes.fireActors = H.routes.fireActors.filter((fa) => fa.p < 1);

    // 5) 外環一般民車改道車流（civActors：於外圍替代道行駛，見交警／義交哨點配合減速禮讓）
    if (!Array.isArray(H.routes.civActors)) H.routes.civActors = [];
    H.routes._civCd = Math.max(0, (H.routes._civCd || 0) - dt);
    if (H.routes._civCd <= 0 && H.routes.civActors.length < 4) {
      const outerLoops = [
        [
          [0, 2],
          [0, 3],
          [0, 4],
          [0, 5],
        ],
        [
          [7, 5],
          [7, 4],
          [7, 3],
          [7, 2],
        ],
        [
          [2, 0],
          [3, 0],
          [4, 0],
          [5, 0],
        ],
        [
          [5, 7],
          [4, 7],
          [3, 7],
          [2, 7],
        ],
      ];
      const lp = outerLoops[Math.floor(rng() * outerLoops.length)];
      if (!lp.some((p) => tacHistIsRoadBlocked(inc, p[0], p[1]))) {
        H.routes.civActors.push({
          path: lp,
          p: 0,
          spd: 0.16 + rng() * 0.08,
          seed: Math.floor(rng() * 997),
        });
      }
      H.routes._civCd = 4.2;
    }
    const postMap = H.routes.posts || {};
    for (const ca of H.routes.civActors) {
      const curCell =
        ca.path && ca.path.length
          ? ca.path[Math.min(ca.path.length - 1, Math.floor(ca.p * (ca.path.length - 1)))]
          : null;
      const atCtrl = curCell && !!postMap[curCell[0] + ',' + curCell[1]];
      ca.p += dt * ca.spd * (atCtrl ? 0.65 : 1);
    }
    H.routes.civActors = H.routes.civActors.filter((ca) => ca.p < 1);
  }

  // 6) 若無人在總覽操作（背景 AI），自動啟動建議配置避免醫療站長期空置
  if (!activePlayer && !hasTreat && (M.queue.length > 0 || M.intake.length > 0)) {
    tacHistAutoPlanMap(inc, true);
  }
}

// 取得某歷史性案件全戰區待送醫總人數（門口二次檢傷 + 紅黃綠區佇列）
function tacHistTotalMedQueue(inc) {
  if (!inc || !inc.hist || !inc.hist.med) return 0;
  return (inc.hist.med.intake ? inc.hist.med.intake.length : 0) + inc.hist.med.queue.length;
}
