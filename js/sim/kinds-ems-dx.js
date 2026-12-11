// 專屬救護案類接上主訴池：中風、癲癇、氣喘、低血糖原本只有報案對話、沒有主訴（MED），
// 嚴重度與立繪都停在預設值；這裡替既有對話補上主訴索引，並加上創傷、小兒差分的報案對話。
// 須在 kinds-extra.js（案類定義）與 med-extra.js（主訴擴充）之後載入。
'use strict';

(function () {
  /** @param {string} imp */
  const ix = (imp) => {
    const i = medIdxByImp(imp);
    if (i < 0) throw new Error('找不到主訴：' + imp);
    return i;
  };
  /** 既有沒有主訴的對話補上主訴 @param {string} k @param {string} imp */
  const fill = (k, imp) => {
    const d = KIND[k];
    if (!d || !d.dlgm) return;
    const i = ix(imp);
    for (const ln of d.dlgm) if (ln.length < 3) ln[2] = i;
  };
  /**
   * 加一段報案對話（第一句、回答、主訴、權重）；危急差分較罕見，權重低於既有對話
   * @param {string} k @param {string} a @param {string} b @param {string} imp @param {number} [w]
   */
  const add = (k, a, b, imp, w) => {
    const d = KIND[k];
    if (!d || !d.dlgm) return;
    const i = ix(imp);
    d.dlgm.push([a, b, i, undefined, w || (MED[i].lv >= 1 ? 0.25 : 0.5)]);
  };

  fill('stroke', '疑似急性腦中風');
  add(
    'stroke',
    '阿公突然整個右邊不能動，叫他也講不出話',
    '大概二十分鐘前，眼睛一直往左邊看',
    '疑似急性腦中風（大血管阻塞）',
  );
  add('stroke', '媽媽右眼皮突然垂下來，左手左腳沒力', '人一直想睡，叫得醒', '疑似腦幹（中腦）中風');

  fill('seizure', '癲癇重積待評估');
  add('seizure', '我兒子剛剛突然抽了一分鐘，以前從來沒有這樣', '現在醒了，有點累', '首次癲癇發作（已停止）');

  fill('asthma', '氣喘急性發作');
  fill('hypogly', '低血糖症');

  add('kidfever', '我兒子三歲，咳嗽聲音像狗叫', '吸氣的時候有咻咻聲，越哭越喘', '哮吼（中重度）');
  add('kidfever', '我女兒發高燒，剛剛眼睛上吊全身抖', '現在停了，會哭會看我', '熱性痙攣（單純型，已停止）');
  add('kidfever', '寶寶六個月，喘到吃不下奶', '肚子一直起伏，肋骨都凹下去', '細支氣管炎併呼吸窘迫');
  add('kidfever', '寶寶發燒又吐又拉一整天', '現在很想睡，尿布都沒有濕', '小兒脫水併休克前期');
  add('kidfever', '我女兒高燒，一直流口水吞不下去', '坐著往前趴，講話聲音悶悶的', '疑似急性會厭炎');

  add('majortrauma', '機車騎士被撞飛，現在越來越喘', '胸口一邊好像鼓起來，嘴唇有點紫', '張力性氣胸');
  add('majortrauma', '工人從鷹架摔下來，屁股先著地', '外面沒流血，可是臉越來越白', '骨盆骨折併出血性休克');
  add('majortrauma', '朋友跳水撞到池底，手腳都不能動', '我們拉他上岸了，他還會講話', '疑似頸椎脊髓損傷（神經性休克）');
  add('majortrauma', '轎車撞電線桿，駕駛胸口撞到方向盤', '他吸氣的時候胸口一邊會凹下去', '連枷胸');

  add('moto', '騎士撞到前面的車，肚子撞到龍頭', '他說左上腹很痛，肩膀也痛，臉越來越白', '疑似脾臟破裂腹內出血');
  add('moto', '機車滑倒，騎士用手撐地', '手腕腫起來，形狀怪怪的', '疑似手腕骨折');

  add('homefall', '阿嬤在客廳跌倒撞到頭，腫一個包', '她有在吃抗凝血的藥，現在講話清楚', '頭部撞擊（服用抗凝血劑）');
  add('homefall', '阿公前幾天撞到頭，今天講話怪怪的', '越來越想睡，他有吃抗凝血劑', '疑似硬腦膜下出血');
  add('bathfall', '奶奶在浴室滑倒撞到頭', '頭上一個包，她有在吃抗凝血的藥', '頭部撞擊（服用抗凝血劑）');
  add('stairfall', '阿姨在樓梯滑倒，用手撐地', '手腕腫起來，手指有點麻', '疑似手腕骨折');

  add('sport', '我同學打球撞到頭，昏了一下又醒了', '現在說頭很痛一直吐，越來越想睡', '疑似硬腦膜外血腫');
  add('sport', '打籃球肩膀好像脫臼了', '手抬不起來，有一點麻', '疑似肩關節脫臼');
})();
