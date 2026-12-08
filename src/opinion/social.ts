// 輿情系統：日常輪播抽樣與市政／社群互動生成器（無關日常、換季、媒體正面、義消、家屬致謝、捐車、跨縣支援、急診、新分隊）

import { OP_CIVIC_COMMENTS, OP_MEDIA_GOOD_COMMENTS, OP_SEASON_COMMENTS, OP_VOL_COMMENTS } from './corpus-comments';
import { OP_CIVIC_NEWS, OP_MEDIA_GOOD_NEWS, OP_SEASON_NEWS, OP_VOL_NEWS } from './corpus-news';
import {
  opHash,
  opHospBusyCount,
  opPickUserForCat,
  opSeasonKey,
  opShortAddr,
  opUnitLabel,
  opVolStrength,
} from './helpers';
import {
  opRuntime,
  type OpComment,
  type OpHeadline,
  type OpHistEntry,
  type OpStateAnalysis,
  type OpTimeOfDay,
} from './types';

/** 從無關消防日常新聞池確定性抽樣（時段與季節感知、同輪不重複類別與文本，零 rng 消耗） */
export function opPickCivicNews(count: number, slot: number, tod: OpTimeOfDay): OpHeadline[] {
  const out: OpHeadline[] = [];
  if (count <= 0 || !OP_CIVIC_NEWS.length) return out;
  const day = opRuntime().S?.day || 1;
  const sk = opSeasonKey();
  const sList = OP_SEASON_NEWS[sk];
  if (count >= 2 && sList && sList.length && opHash(`szn_n|${day}|${slot}`) % 3 === 0) {
    const sItem = sList[opHash(`szn_ni|${day}|${slot}`) % sList.length];
    out.push({ tag: sItem.tag, lv: 'civic', cat: 'season', text: sItem.text, civic: 1, season: sk });
  }
  const pref = OP_CIVIC_NEWS.filter((x) => x.tod === tod || x.tod === 'all');
  const pool = pref.length >= count ? pref : OP_CIVIC_NEWS;
  const n = pool.length;
  const start = opHash(`cnews|${day}|${slot}`) % n;
  const step = 1 + (opHash(`cnews_step|${day}|${slot}`) % Math.max(1, Math.min(7, n - 1)));
  const usedCats = new Set<string>();
  const usedIdx = new Set<number>();

  // 第一輪：優先各類別輪流出現，維持戰南北／經濟／民生／交通／生活／體壇／3C 均衡
  for (let i = 0; i < n && out.length < count; i++) {
    const idx = (start + i * step) % n;
    if (usedIdx.has(idx)) continue;
    const item = pool[idx];
    if (usedCats.has(item.cat)) continue;
    usedIdx.add(idx);
    usedCats.add(item.cat);
    out.push({ tag: item.tag, lv: 'civic', cat: item.cat, text: item.text, civic: 1 });
  }
  // 第二輪補滿（若需求超過類別數）
  for (let i = 0; i < n && out.length < count; i++) {
    const idx = (start + i * step) % n;
    if (usedIdx.has(idx)) continue;
    usedIdx.add(idx);
    const item = pool[idx];
    out.push({ tag: item.tag, lv: 'civic', cat: item.cat, text: item.text, civic: 1 });
  }
  return out;
}

/** 從無關消防社群吐槽池確定性抽樣（同槽 4 卡話題類別與帳號皆不重複，含換季彩蛋，零 rng 消耗） */
export function opPickCivicComments(
  count: number,
  slot: number,
  tod: OpTimeOfDay,
  usedUsers?: Set<string>,
): OpComment[] {
  const out: OpComment[] = [];
  if (count <= 0 || !OP_CIVIC_COMMENTS.length) return out;
  const day = opRuntime().S?.day || 1;
  const sk = opSeasonKey();
  const sList = OP_SEASON_COMMENTS[sk];
  if (count >= 2 && sList && sList.length && opHash(`szn_c|${day}|${slot}`) % 3 === 0) {
    const sItem = sList[opHash(`szn_ci|${day}|${slot}`) % sList.length];
    const [src, user] = opPickUserForCat('life', `szn_u|${day}|${slot}`, usedUsers);
    out.push({ src, user, mood: sItem.mood || 'neu', text: sItem.text, incId: 0, civic: 1, cat: 'season', season: sk });
  }
  const pref = OP_CIVIC_COMMENTS.filter((x) => x.tod === tod || x.tod === 'all');
  const pool = pref.length >= count ? pref : OP_CIVIC_COMMENTS;
  const n = pool.length;
  const start = opHash(`ccmt|${day}|${slot}`) % n;
  const step = 1 + (opHash(`ccmt_step|${day}|${slot}`) % Math.max(1, Math.min(11, n - 1)));
  const usedCats = new Set<string>();
  const usedIdx = new Set<number>();

  for (let i = 0; i < n && out.length < count; i++) {
    const idx = (start + i * step) % n;
    if (usedIdx.has(idx)) continue;
    const item = pool[idx];
    if (usedCats.has(item.cat)) continue;
    usedIdx.add(idx);
    usedCats.add(item.cat);
    const [src, user] = opPickUserForCat(item.cat, `cu|${day}|${slot}|${idx}`, usedUsers);
    out.push({ src, user, mood: item.mood || 'neu', text: item.text, incId: 0, civic: 1, cat: item.cat });
  }
  for (let i = 0; i < n && out.length < count; i++) {
    const idx = (start + i * step) % n;
    if (usedIdx.has(idx)) continue;
    usedIdx.add(idx);
    const item = pool[idx];
    const [src, user] = opPickUserForCat(item.cat, `cu2|${day}|${slot}|${idx}`, usedUsers);
    out.push({ src, user, mood: item.mood || 'neu', text: item.text, incId: 0, civic: 1, cat: item.cat });
  }
  return out;
}

/** 依媒體關係決定消防局正面報導偶發門檻（關係佳偶爾刊登、關係差則不出現） */
export function opPickMediaGoodNews(st: OpStateAnalysis, newsSlot: number): OpHeadline | null {
  if (!st.goodMed || st.mode === 'crisis' || !OP_MEDIA_GOOD_NEWS.length) return null;
  const mod = st.medVal >= 82 ? 2 : 4;
  const day = opRuntime().S?.day || 1;
  if (opHash(`mg_news|${day}|${newsSlot}`) % mod !== 0) return null;
  const item = OP_MEDIA_GOOD_NEWS[opHash(`mg_nidx|${day}|${newsSlot}`) % OP_MEDIA_GOOD_NEWS.length];
  return { tag: item.tag, lv: item.lv || 'good', text: item.text, mediaGood: 1 };
}

/** 依媒體關係決定網友正面口碑留言（關係佳偶爾出現、關係差則不出現） */
export function opPickMediaGoodComment(st: OpStateAnalysis, slot: number, usedUsers?: Set<string>): OpComment | null {
  if (!st.goodMed || st.mode === 'crisis' || !OP_MEDIA_GOOD_COMMENTS.length) return null;
  const mod = st.medVal >= 82 ? 3 : 5;
  const day = opRuntime().S?.day || 1;
  if (opHash(`mg_cmt|${day}|${slot}`) % mod !== 0) return null;
  const text = OP_MEDIA_GOOD_COMMENTS[opHash(`mg_cidx|${day}|${slot}`) % OP_MEDIA_GOOD_COMMENTS.length];
  const [src, user] = opPickUserForCat('fire', `mg_u|${day}|${slot}`, usedUsers);
  return { src, user, mood: 'pos', text, incId: 0, mediaGood: 1 };
}

/** 義消規模提升後，偶爾出現媒體介紹港都知名義消的新聞專題 */
export function opPickVolNews(st: OpStateAnalysis, newsSlot: number): OpHeadline | null {
  const vol = opVolStrength();
  if (vol.tier <= 0 || st.mode === 'crisis' || st.lowRep || !OP_VOL_NEWS.length) return null;
  const mod = vol.tier >= 2 ? 2 : 4;
  const day = opRuntime().S?.day || 1;
  if (opHash(`vol_news|${day}|${newsSlot}`) % mod !== 0) return null;
  const item = OP_VOL_NEWS[opHash(`vol_nidx|${day}|${newsSlot}`) % OP_VOL_NEWS.length];
  return { tag: item.tag, lv: item.lv || 'good', text: item.text, volPost: 1 };
}

/** 義消規模提升後，社群偶爾出現義消分享日常的貼文 */
export function opPickVolComment(st: OpStateAnalysis, slot: number, usedUsers?: Set<string>): OpComment | null {
  const vol = opVolStrength();
  if (vol.tier <= 0 || st.mode === 'crisis' || st.lowRep || !OP_VOL_COMMENTS.length) return null;
  const mod = vol.tier >= 2 ? 3 : 5;
  const day = opRuntime().S?.day || 1;
  if (opHash(`vol_cmt|${day}|${slot}`) % mod !== 0) return null;
  const text = OP_VOL_COMMENTS[opHash(`vol_cidx|${day}|${slot}`) % OP_VOL_COMMENTS.length];
  const [src, user] = opPickUserForCat('vol', `vol_u|${day}|${slot}`, usedUsers);
  return { src, user, mood: 'pos', text, incId: 0, volPost: 1 };
}

/** 案件妥善結案後，偶發當事人或家屬上網致謝的暖心貼文 */
export function opFamilyThanksComment(h0: OpHistEntry | null, slot: number, usedUsers?: Set<string>): OpComment | null {
  if (!h0) return null;
  const ad = opShortAddr(h0.addr, true);
  let pool: string[];
  if (h0.ohca) {
    pool = [
      `我是剛剛${ad}倒地長輩的家屬，謝謝 119 電話一步步指導壓胸、還有救護員飛速趕到把家人從鬼門關拉回來，全家感激不盡 T_T`,
      `代家人向剛才出勤${ad}的救護弟兄姊妹致謝！一路專業急救送到醫院已經恢復心跳了，真的謝謝你們救了我們一家 QQ`,
    ];
  } else if (h0.kind === 'fire' || h0.trap > 0) {
    pool = [
      `我們是剛剛${ad}那戶住戶家屬，非常謝謝消防員這麼快趕到滅火還把家人都平安帶出來，你們真的辛苦了 T_T`,
      `剛才${ad}家裡出狀況嚇到腿軟，幸好消防隊迅速控制現場全家平安無事，在此深深感謝所有出勤人員 (´▽｀)`,
    ];
  } else {
    pool = [
      `謝謝剛剛幫忙處理${ad}那起「${h0.name}」的救護與消防人員，家屬非常感謝你們迅速又溫柔的協助，好人一生平安 (´▽｀)`,
      `剛剛家人突發狀況在${ad}叫了 119，出勤人員態度超專業還一直安撫我們別緊張，現在已經平安了，真心感謝！`,
    ];
  }
  const h = opHash(`fthx|${h0.t}|${slot}`);
  const [src, user] = opPickUserForCat('fire', `fthxu|${h0.t}|${slot}`, usedUsers);
  return { src, user, mood: 'pos', text: pool[h % pool.length], incId: 0, familyThanks: 1 };
}

/** 近期完成民間捐贈交車時，產出捐車表揚新聞（近 2 日內且非危機模式） */
export function opDonationNews(st: OpStateAnalysis, newsSlot: number): OpHeadline | null {
  const rt = opRuntime();
  const S = rt.S;
  if (st.mode === 'crisis' || st.lowRep || !S || !Array.isArray(S.donDone) || !S.donDone.length) return null;
  const d = S.donDone[0];
  if (!d || (S.day || 1) - (d.day || 1) > 2) return null;
  const vName = rt.CODE && rt.CODE[d.code] ? rt.CODE[d.code].n : opUnitLabel({ code: d.code }).name;
  const pool = [
    `「${d.donor}」熱心捐贈${vName}（${d.cs}）撥交${d.st}正式執勤，為港都再添救災戰力`,
    `地方善舉再添一樁！${d.donor}捐贈全新${vName}入列${d.st}，市民讚嘆取之社會用之社會`,
  ];
  const text = pool[opHash(`don_n|${d.cs}|${newsSlot}`) % pool.length];
  return { tag: '暖心捐贈', lv: 'good', text, donPost: 1 };
}

/** 近期完成民間捐贈交車時，產出民眾經過分隊開箱打卡貼文 */
export function opDonationComment(st: OpStateAnalysis, slot: number, usedUsers?: Set<string>): OpComment | null {
  const rt = opRuntime();
  const S = rt.S;
  if (st.mode === 'crisis' || st.lowRep || !S || !Array.isArray(S.donDone) || !S.donDone.length) return null;
  const d = S.donDone[0];
  if (!d || (S.day || 1) - (d.day || 1) > 2) return null;
  const vName = rt.CODE && rt.CODE[d.code] ? rt.CODE[d.code].n : opUnitLabel({ code: d.code }).name;
  const pool = [
    `剛經過${d.st}門口看到一台亮晶晶的新${vName}，聽說是${d.donor}捐的！善心人一生平安 (´▽｀)`,
    `哇！${d.st}剛配發了一台${d.donor}捐贈的新${vName}，裝備越換越新住附近超安心 ヽ(✿ﾟ▽ﾟ)ノ`,
  ];
  const [src, user] = opPickUserForCat('fire', `don_u|${d.cs}|${slot}`, usedUsers);
  return {
    src,
    user,
    mood: 'pos',
    text: pool[opHash(`don_c|${d.cs}|${slot}`) % pool.length],
    incId: 0,
    donPost: 1,
  };
}

/** 判斷跨縣市支援中是否涉及特種搜救隊（USAR／消防署特搜／輪值 Strike Force） */
function opDetectCrossCountyUsar(): {
  outUsar: boolean;
  inUsar: boolean;
  inUsarSrc: string;
  sentMr: NonNullable<ReturnType<typeof opRuntime>['S']>['mr'] extends Array<infer T> | undefined ? T | null : null;
  awayU: NonNullable<ReturnType<typeof opRuntime>['S']>['units'] extends Array<infer U> | undefined ? U | null : null;
  maUnits: NonNullable<NonNullable<ReturnType<typeof opRuntime>['S']>['units']>;
} {
  const S = opRuntime().S;
  const sentMr = S && Array.isArray(S.mr) ? S.mr.find((r) => r && r.sent) || null : null;
  const awayUnits = S && Array.isArray(S.units) ? S.units.filter((u) => u && u.st === 'away') : [];
  const awayU = awayUnits.find((u) => u.usar || u.code === '搜') || awayUnits[0] || null;
  const outUsar = Boolean(
    (sentMr && Array.isArray(sentMr.need) && sentMr.need.some((x) => x && x.c === 'usar')) ||
    awayUnits.some((u) => Boolean(u.usar) || u.code === '搜'),
  );
  const maUnits = S && Array.isArray(S.units) ? S.units.filter((u) => u && u.ma && !u.gone) : [];
  const inUsarUnits = maUnits.filter(
    (u) => u.code === '搜' || u.ma === 'nfa' || u.ma === 'sf' || /特搜|搜救/.test(String(u.stn || '')),
  );
  const inUsar = inUsarUnits.length > 0;
  let inUsarSrc = '外縣市特種搜救隊';
  if (inUsarUnits.some((u) => u.ma === 'nfa')) inUsarSrc = '消防署特種搜救隊';
  else if (inUsarUnits.some((u) => u.ma === 'sf')) inUsarSrc = '國家輪值特搜隊（Strike Force）';
  else if (inUsarUnits[0]?.stn) {
    const stnStr = String(inUsarUnits[0].stn);
    const m = stnStr.match(/（([^）]+)）/);
    if (m && m[1]) inUsarSrc = `${m[1]}特種搜救隊`;
  }
  return { outUsar, inUsar, inUsarSrc, sentMr, awayU, maUnits };
}

/** 跨縣市支援（我方特搜／車隊馳援外縣市，或外縣市／消防署特搜隊支援港都）新聞跑馬燈 */
export function opMutualAidNews(newsSlot: number): OpHeadline | null {
  const S = opRuntime().S;
  if (!S) return null;
  const { outUsar, inUsar, inUsarSrc, sentMr, awayU, maUnits } = opDetectCrossCountyUsar();

  if (sentMr || awayU) {
    const from = (sentMr && sentMr.from) || (awayU && awayU.awayTo) || '友縣市';
    const evtNm = (sentMr && sentMr.n) || '重大災害';
    if (outUsar) {
      const pool = [
        `港都特搜隊出動！鄰近${from}發生${evtNm}，我市特種搜救隊攜帶重型破拆器材與搜救犬跨縣市馳援`,
        `跨縣市聯防啟動！因應${from}「${evtNm}」災情，港都特種搜救隊火速集結開拔馳援搶救`,
      ];
      return {
        tag: '特搜馳援',
        lv: 'good',
        mutualPost: 1,
        usarPost: 1,
        text: pool[opHash(`usar_out_n|${from}|${newsSlot}`) % pool.length],
      };
    }
    return {
      tag: '跨縣馳援',
      lv: 'good',
      mutualPost: 1,
      text: `鄰近${from}發生${evtNm}，港都消防局已派出支援車隊跨縣市馳援，展現區域聯防默契`,
    };
  }
  if (maUnits.length) {
    if (inUsar) {
      const pool = [
        `跨縣市特搜隊馳援港都！${inUsarSrc}攜帶生命探測與重型搜救裝備進駐災區，與港都弟兄併肩搜救`,
        `國家級救援戰力集結！${inUsarSrc}已火速抵港支援大型災害現場，全力搶救受困民眾`,
      ];
      return {
        tag: '特搜支援',
        lv: 'good',
        mutualPost: 1,
        usarPost: 1,
        text: pool[opHash(`usar_in_n|${maUnits.length}|${newsSlot}`) % pool.length],
      };
    }
    const pool = [
      '港都大型災害持續搶救中，跨縣市友軍支援車隊已抵達投入協勤，感謝全台弟兄力挺',
      '跨縣市聯防啟動！外縣市支援車隊進駐港都救災現場，與在地消防人員併肩作戰',
    ];
    return {
      tag: '友軍馳援',
      lv: 'good',
      mutualPost: 1,
      text: pool[opHash(`ma_n|${maUnits.length}|${newsSlot}`) % pool.length],
    };
  }
  return null;
}

/** 跨縣市支援社群加油貼文（特別強調我方特搜出征馳援與他轄特搜隊支援港都） */
export function opMutualAidComment(slot: number, usedUsers?: Set<string>): OpComment | null {
  const S = opRuntime().S;
  if (!S) return null;
  const { outUsar, inUsar, inUsarSrc, sentMr, awayU, maUnits } = opDetectCrossCountyUsar();

  if (sentMr || awayU) {
    const from = (sentMr && sentMr.from) || (awayU && awayU.awayTo) || '友縣市';
    const evtNm = (sentMr && sentMr.n) || '災害';
    if (outUsar) {
      const pool = [
        `剛在國道看到港都特搜隊整列車隊滿載重裝備往${from}方向飛奔，新聞說是去支援${evtNm}，特搜英雄跟搜救犬都要平安歸來 (ง •̀_•́)ง`,
        `看到新聞我們港都特種搜救隊已經火速出發馳援${from}了！紅衣特搜加搜救犬這陣仗讓人眼眶紅紅的，全員平安 T_T`,
        `港都特搜隊跨縣市出征幫${from}搶救${evtNm}，全台搜救隊互相照應的精神看了真的超暖 QQ`,
      ];
      const [src, user] = opPickUserForCat('fire', `usar_out_u|${from}|${slot}`, usedUsers);
      return {
        src,
        user,
        mood: 'pos',
        text: pool[opHash(`usar_out|${from}|${slot}`) % pool.length],
        incId: 0,
        mutualPost: 1,
        usarPost: 1,
      };
    }
    const pool = [
      `剛在國道看到整排港都消防車往${from}方向飛奔，看新聞是去支援${evtNm}，港都英雄加油平安歸來 (ง •̀_•́)ง`,
      `聽說我們港都派隊跨縣市去幫${from}處理${evtNm}了，全台互相照應的精神看了真的好暖 QQ`,
    ];
    const [src, user] = opPickUserForCat('fire', `ma_out_u|${from}|${slot}`, usedUsers);
    return {
      src,
      user,
      mood: 'pos',
      text: pool[opHash(`ma_out|${from}|${slot}`) % pool.length],
      incId: 0,
      mutualPost: 1,
    };
  }
  if (maUnits.length) {
    if (inUsar) {
      const pool = [
        `剛在交流道看到${inUsarSrc}整排特搜救援車開進港都，車上還有搜救犬跟重型破壞器材，瞬間安心感爆棚 T_T`,
        `看到新聞${inUsarSrc}火速趕來支援港都了！感謝跨縣市搜救隊弟兄跟汪汪隊力挺，大家都一定要平安 ><`,
        `在市區看到外縣市特種搜救隊跟我們港都特搜併肩集結，那一幕真的超催淚，台灣救災團結力滿分 QQ`,
      ];
      const [src, user] = opPickUserForCat('fire', `usar_in_u|${slot}`, usedUsers);
      return {
        src,
        user,
        mood: 'pos',
        text: pool[opHash(`usar_in|${slot}`) % pool.length],
        incId: 0,
        mutualPost: 1,
        usarPost: 1,
      };
    }
    const pool = [
      '剛在市區看到外縣市支援車隊趕來港都幫忙，瞬間眼眶有點熱，謝謝全台友軍相挺 T_T',
      '看到外縣市支援車隊陸續進駐港都了！感謝各地救災弟兄力挺，大家都一定要平安 ><',
    ];
    const [src, user] = opPickUserForCat('fire', `ma_in_u|${slot}`, usedUsers);
    return {
      src,
      user,
      mood: 'pos',
      text: pool[opHash(`ma_in|${slot}`) % pool.length],
      incId: 0,
      mutualPost: 1,
    };
  }
  return null;
}

/** 4 台以上救護車同時後送／留院時，跑馬燈提醒分級醫療與急診忙碌 */
export function opHospBusyNews(): OpHeadline | null {
  const cnt = opHospBusyCount();
  if (cnt < 4) return null;
  return {
    tag: '醫療動態',
    lv: 'warn',
    hospBusyPost: 1,
    text: `市區多間醫院急診室同時湧入 ${cnt} 輛救護車後送病患，呼籲輕症民眾善用分級醫療禮讓急重症`,
  };
}

/** 3 台以上救護車同時後送／留院時，民眾在急診室門口目擊救護車排隊貼文 */
export function opHospBusyComment(slot: number, usedUsers?: Set<string>): OpComment | null {
  const cnt = opHospBusyCount();
  if (cnt < 3) return null;
  const pool = [
    `剛陪家人去醫院急診，外面一口氣看到 ${cnt} 台救護車進進出出，今天急診室跟救護員都忙翻了 QQ`,
    '經過市區大醫院急診門口救護車一台接一台開進來，最近大家真的要注意身體別硬撐 ><',
    '醫院急診外閃著好幾排救護車紅燈，小感冒還是先去診所看，把急診留給真正危急的人吧 (´・ω・`)',
  ];
  const [src, user] = opPickUserForCat('fire', `hbu|${cnt}|${slot}`, usedUsers);
  return {
    src,
    user,
    mood: 'neu',
    text: pool[opHash(`hbt|${cnt}|${slot}`) % pool.length],
    incId: 0,
    hospBusyPost: 1,
  };
}

/** 勤務高峰多車同時出勤時，分隊鄰居心疼消防員吃飯吃到一半衝出門的貼文 */
export function opBusyCrewComment(slot: number, usedUsers?: Set<string>): OpComment | null {
  const rt = opRuntime();
  const S = rt.S;
  const SPOT = rt.SPOT;
  if (!S || !Array.isArray(S.units) || !SPOT) return null;
  const bySt = new Map<number, number>();
  let busyCnt = 0;
  let localTot = 0;
  for (const u of S.units) {
    if (!u || u.ma || u.vol || u.trainee || u.gone) continue;
    localTot++;
    if (u.st === 'go' || u.st === 'work' || u.st === 'tx' || u.st === 'hosp') {
      busyCnt++;
      if (typeof u.si === 'number' && SPOT[u.si]) {
        bySt.set(u.si, (bySt.get(u.si) || 0) + 1);
      }
    }
  }
  if (busyCnt < 8 && !(localTot > 0 && busyCnt >= 5 && busyCnt / localTot >= 0.35)) return null;
  let topSi = -1;
  let topC = 0;
  for (const [si, c] of bySt.entries()) {
    if (c > topC) {
      topC = c;
      topSi = si;
    }
  }
  const stRaw = topSi >= 0 && SPOT[topSi] ? SPOT[topSi].n : '';
  const stName = stRaw ? (rt.ST_FULL && rt.ST_FULL[stRaw]) || `${stRaw}分隊` : '附近消防分隊';
  const pool = [
    `住${stName}旁邊，剛剛看到消防員便當才扒兩口警鈴又大響，整組人筷子一放直接衝上車，辛苦了 QQ`,
    `今天${stName}的捲門開開關關沒停過，車才剛倒車入庫沒幾分鐘又鳴笛出去，弟兄姊妹保重身體 T_T`,
    `剛去${stName}對面買飲料，短短半小時聽到好幾趟出勤警鈴，今天港都也太忙了吧 ><`,
  ];
  const [src, user] = opPickUserForCat('fire', `bcu|${topSi}|${slot}`, usedUsers);
  return {
    src,
    user,
    mood: 'pos',
    text: pool[opHash(`bct|${topSi}|${slot}`) % pool.length],
    incId: 0,
    busyCrewPost: 1,
  };
}

/** 玩家解鎖成立新分隊（S.nst > 14）後，偶發市政新聞與在地里民歡迎文 */
export function opNewStationNews(st: OpStateAnalysis, newsSlot: number): OpHeadline | null {
  const rt = opRuntime();
  const S = rt.S;
  const SPOT = rt.SPOT;
  if (st.mode === 'crisis' || st.lowRep || !S || (S.nst || 14) <= 14 || !SPOT) return null;
  const opened = SPOT.slice(14, Math.min(S.nst || 14, SPOT.length));
  if (!opened.length) return null;
  const day = S.day || 1;
  if (opHash(`nst_n|${day}|${newsSlot}`) % 3 !== 0) return null;
  const sp = opened[opHash(`nst_ni|${day}|${newsSlot}`) % opened.length];
  const stName = (rt.ST_FULL && rt.ST_FULL[sp.n]) || `${sp.n}分隊`;
  return {
    tag: '市政建設',
    lv: 'good',
    newStnPost: 1,
    text: `港都消防局「${stName}」進駐啟用，有效縮短周邊救災救護反應時間，在地居民讚聲不斷`,
  };
}

export function opNewStationComment(st: OpStateAnalysis, slot: number, usedUsers?: Set<string>): OpComment | null {
  const rt = opRuntime();
  const S = rt.S;
  const SPOT = rt.SPOT;
  if (st.mode === 'crisis' || st.lowRep || !S || (S.nst || 14) <= 14 || !SPOT) return null;
  const opened = SPOT.slice(14, Math.min(S.nst || 14, SPOT.length));
  if (!opened.length) return null;
  const day = S.day || 1;
  if (opHash(`nst_c|${day}|${slot}`) % 4 !== 0) return null;
  const sp = opened[opHash(`nst_ci|${day}|${slot}`) % opened.length];
  const stName = (rt.ST_FULL && rt.ST_FULL[sp.n]) || `${sp.n}分隊`;
  const pool = [
    `家裡附近終於新開了${stName}！散步經過看到消防車排排停好超安心，安全感直接點滿 ヽ(✿ﾟ▽ﾟ)ノ`,
    `自從${stName}成立後這邊救護車跟消防車支援快超多，住這區的大家有福了 (´▽｀)`,
  ];
  const [src, user] = opPickUserForCat('fire', `nst_u|${sp.n}|${slot}`, usedUsers);
  return {
    src,
    user,
    mood: 'pos',
    text: pool[opHash(`nst_ct|${sp.n}|${slot}`) % pool.length],
    incId: 0,
    newStnPost: 1,
  };
}
