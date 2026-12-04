// 戰術指揮：精神急症情境庫（不同病況的臨床輪廓、患者／家屬／員警／公衛對話與外觀差異）
'use strict';

// prof：三種臨床輪廓的權重（vol 自願配合型／legal 認知受損＋強制就醫要件型／org 器質性急症鑑別型）
// hi／mid／lo：患者在情緒溫度 ≥75／≥45／<45 時的對話；fam：敵意與安撫家屬的專屬台詞（與通用台詞混用）
// emo／cog／viol：在臨床輪廓基準上的修正；look：患者外觀（hair 髮色、coat 衣服、old 長者、prop 手持物）
const TAC_PSYCH_SCN={
 psychosis:{wpn:['knife','fists','fists'],bad:'both',nm:'思覺失調急性發作',tag:'被害妄想・幻聽',prof:{vol:.35,legal:.5,org:.15},
  look:{coat:'#7c3aed'},
  hi:['牆壁裡有人在講話，你們聽不到嗎？！','你們是他們派來監視我的對不對！','不要碰我！藥裡面有毒！','電視一直在講我的事，你們關掉它！'],
  mid:['那個聲音一直叫我不要相信你們…','你們真的不是來抓我的？','我好幾天不敢睡，怕他們進來…'],
  lo:['聲音好像比較小聲了…','我…可以先坐一下嗎？','如果去醫院，你們會陪我嗎？'],
  fam:{hostile:['又來了！就叫你藥要按時吃！','每次停藥就這樣，全家都被你拖累！'],soothe:['醫生說吃藥就會好，我陪你去回診好不好？','那個聲音不是真的，我在這裡陪你。']},
  nurse:'個案有思覺失調病史，三週前自行停藥，已通知社區關懷訪視員。'},
 mania:{wpn:['fists','bat','bottle'],bad:'attack',nm:'雙相情緒障礙躁期',tag:'躁期・亢奮多話',prof:{vol:.45,legal:.4,org:.15},viol:4,
  look:{coat:'#db2777'},
  hi:['我現在超有精神！三天沒睡也沒差！','我要把房子賣掉去投資，誰都不准擋我！','你們講話太慢了，跟不上我的速度！','我是被選中的人，你們不懂啦！'],
  mid:['好啦好啦…可是我真的有很多計畫要做…','你們聽我講完嘛，我很快講完！'],
  lo:['好像…真的有點累了…','我是不是很久沒睡覺了？'],
  fam:{hostile:['卡刷爆了你知不知道！整天亂花錢！','你再這樣我真的要跟你斷絕關係！'],soothe:['先休息一下，計畫明天再說好嗎？','你三天沒睡了，身體會受不了的。']},
  nurse:'個案為雙相情緒障礙，近一週睡眠極少、消費失控，屬躁期發作。'},
 dementia:{wpn:['cane','fists'],bad:'attack',nm:'失智症長者夜間躁動',tag:'失智・日落症候群',prof:{vol:.15,legal:.7,org:.15},cog:-10,viol:-12,emo:-4,
  look:{coat:'#a16207',hair:'#d1d5db',old:1},
  hi:['這不是我家！我要回家！','你們是誰？把我的錢包還來！','我要去學校接小孩，放開我！'],
  mid:['我女兒呢？她說要來接我…','現在幾點了？天黑了嗎？','我的鞋子呢？我要出門…'],
  lo:['喔…你是護士小姐喔…','好，我坐一下就好…','你們人真好…'],
  fam:{hostile:['爸！我講幾百遍了這就是你家！','你半夜一直吵，我明天還要上班！'],soothe:['爸，我是阿珍，我在這裡喔。','我們先喝杯溫水，等等一起去醫院。']},
  nurse:'長者有中度失智症，傍晚後易混亂躁動，需排除感染或脫水引發的譫妄。'},
 ptsd:{wpn:['fists','chair','bat'],bad:'attack',nm:'創傷後壓力症急性發作',tag:'PTSD・驚嚇閃回',prof:{vol:.55,legal:.3,org:.15},emo:4,
  look:{coat:'#4d7c0f'},
  hi:['趴下！他們又開始了！','不要靠近我！我看得到你們！','警報…警報又響了…','不要從背後過來！'],
  mid:['這裡…這裡是家裡？','我知道你們不是他們…可是我停不下來…'],
  lo:['對不起…我又失控了…','呼吸…好，我在呼吸…'],
  fam:{hostile:['都退伍幾年了還在演什麼！','你嚇到小孩了你知道嗎！'],soothe:['你現在在家裡，很安全，看著我。','跟著我數，一、二、三，慢慢吐氣。']},
  nurse:'個案曾參與重大災害救援，有創傷後壓力症病史，突發聲響易誘發閃回。'},
 selfharm:{wpn:['glass'],bad:'impulse',nm:'自傷危機（手持碎玻璃）',tag:'自傷之虞',prof:{vol:.25,legal:.75,org:0},viol:-6,selfHarm:1,
  look:{coat:'#475569',prop:'glass'},
  hi:['不要過來！我真的會劃下去！','反正沒有人在乎我，讓我走！','你們再靠近一步我就…'],
  mid:['我只是…真的很累了…','你們真的願意聽我說嗎？','我不知道還能找誰…'],
  lo:['玻璃…我放下來了…','我可以…去醫院看醫生嗎？'],
  fam:{hostile:['你就是想用這招威脅我們對不對！','要死就去死啊，鬧什麼鬧！'],soothe:['我們都很愛你，先把玻璃放下好不好？','不管發生什麼事，我都會陪你。']},
  nurse:'個案近期失業、曾有自殺企圖紀錄，已通報自殺防治關懷系統。'},
 youth:{wpn:['chair','fists','bat'],bad:'attack',nm:'青少年家庭衝突暴怒',tag:'拒學・家庭衝突',prof:{vol:.6,legal:.25,org:.15},viol:6,
  look:{coat:'#0f766e',hair:'#1f2937'},
  hi:['你們根本不懂我！全部滾出去！','又是我的錯？永遠都是我的錯！','手機還我！不然我把東西全砸了！'],
  mid:['我只是想要有人聽我講話…','學校的事你們根本不知道…'],
  lo:['…好啦，我講。','我不想再吵了…'],
  fam:{hostile:['你看看你這什麼態度！','整天打電動不讀書，養你有什麼用！'],soothe:['媽媽在這裡，你想說什麼我都聽。','手機的事等一下再說，你先冷靜。']},
  nurse:'個案為國中生，近月拒學並有霸凌疑慮，學校輔導室已介入。'},
 postpartum:{wpn:['fists'],bad:'impulse',nm:'產後憂鬱合併精神病症狀',tag:'產後・情緒崩潰',prof:{vol:.4,legal:.5,org:.1},viol:-8,
  look:{coat:'#f9a8d4',prop:'baby'},
  hi:['寶寶一直哭，我什麼都做不好！','不要把寶寶帶走！你們是要搶走他！','我好累…我不想活了…'],
  mid:['我是不是很差勁的媽媽…','我已經好幾天沒辦法睡了…'],
  lo:['寶寶…先讓阿嬤抱一下好了…','謝謝你們…我可以哭一下嗎…'],
  fam:{hostile:['當媽媽的哪個不累，就你最會哭！','顧個小孩也顧不好！'],soothe:['你已經做得很好了，寶寶我先幫你抱。','我們一起去看醫生，不是你的錯。']},
  nurse:'個案產後六週，有產後憂鬱症狀並出現被害想法，需注意嬰兒安全。'},
 drunk:{wpn:['bottle','fists'],bad:'attack',nm:'酒精戒斷譫妄',tag:'酒癮・戒斷顫抖',prof:{vol:.1,legal:.3,org:.6},orgId:'delirium',
  look:{coat:'#78716c'},
  hi:['牆上有蟲在爬！快幫我抓掉！','給我酒！一杯就好！','手停不下來…你們對我做了什麼！'],
  mid:['我三天沒喝了…全身都在抖…','這裡…是哪裡？'],
  lo:['好…我跟你們去醫院…','頭好暈…'],
  fam:{hostile:['戒個酒也戒不好，丟人現眼！','叫你不要喝你偏要喝！'],soothe:['我們去醫院，醫生可以幫你度過戒斷。','手在抖沒關係，我扶著你。']},
  nurse:'個案長期酗酒，三天前突然停酒，出現震顫與幻視，疑似戒斷譫妄。'},
 selfcall:{wpn:['blade'],bad:'impulse',famMax:1,nm:'本人來電自殺危機',tag:'自行報案・頂樓邊緣',prof:{vol:.55,legal:.45,org:0},cog:12,viol:-22,emo:6,selfHarm:1,
  look:{coat:'#334155'},
  hi:['不要再過來了！我真的會跳下去！','我打電話只是想有人知道…不是要你們來抓我！','反正明天也不會更好了…'],
  mid:['你…你真的願意聽我講？','我已經好幾個月睡不著了…','我不知道打給你們對不對…'],
  lo:['好…我先從欄杆旁邊退開…','我可以…跟你們去醫院嗎？','謝謝你願意一直跟我講話…'],
  fam:{hostile:['你又在鬧什麼，快下來！'],soothe:['我是你室友，我陪你，先從欄杆旁邊退開好嗎？','你願意打電話就是很勇敢的一步。']},
  nurse:'個案曾於自殺防治關懷系統列管，本人主動來電求助，請以傾聽優先、避免圍逼。'},
 diabetic:{wpn:['fists'],bad:'attack',nm:'糖尿病低血糖躁動',tag:'疑似精神症狀・實為低血糖',prof:{vol:0,legal:0,org:1},orgId:'hypoglycemia',
  look:{coat:'#0369a1'},
  hi:['走開！你們都是騙子！','我…我好熱…頭好暈…不要碰我！','誰把燈關掉了？'],
  mid:['我是不是…中午沒吃飯…','手好抖…冒好多汗…'],
  lo:['好…我配合…','剛剛發生什麼事了？'],
  fam:{hostile:['他就是在發酒瘋，你們把他帶走！','又在鬧了，每次都這樣！'],soothe:['他有糖尿病，今天打完胰島素好像沒吃東西。','我去拿糖果，你先撐著。']},
  nurse:'家屬表示個案有第一型糖尿病，請務必先量血糖，勿誤判為精神疾病。'}
};
// 攻擊器械：dmg 傷害倍率；vest 防刺背心對此器械的減傷倍率（刀刃類效果顯著、鈍器效果有限）；hit 命中倍率
const TAC_PSYCH_WPN={
 fists:{nm:'拳腳抓扯',dmg:.55,vest:.75,hit:1,ico:'✊'},
 knife:{nm:'菜刀',dmg:1.45,vest:.35,hit:.9,ico:'🔪',blade:1},
 glass:{nm:'碎玻璃',dmg:1.05,vest:.4,hit:.85,ico:'🔷',blade:1},
 blade:{nm:'美工刀片',dmg:.95,vest:.35,hit:.85,ico:'🔪',blade:1},
 chair:{nm:'折疊椅',dmg:1.0,vest:.85,hit:.8,ico:'🪑'},
 bat:{nm:'球棒',dmg:1.25,vest:.9,hit:.85,ico:'🏏'},
 bottle:{nm:'酒瓶',dmg:.95,vest:.6,hit:.9,ico:'🍾'},
 cane:{nm:'拐杖',dmg:.6,vest:.85,hit:.9,ico:'🦯'}};
// 街頭（路口／車道）案件與一般住家「情緒激動、摔東西」的情境候選
const TAC_PSYCH_SCN_HOME=['psychosis','mania','ptsd','youth','psychosis'];
const TAC_PSYCH_SCN_STREET=['psychosis','drunk','mania','diabetic'];
// 依報案內容挑選情境
/** @param {string} txt @param {()=>number} R */
function tacPsychPickScn(txt,R){
 const pick=a=>a[Math.floor(R()*a.length)];
 if(/本人來電|頂樓|欄杆|跳下去/.test(txt))return'selfcall';
 if(/失智|阿公|阿嬤|老人家/.test(txt))return'dementia';
 if(/玻璃|割|自殘|不想活/.test(txt))return'selfharm';
 if(/產後|坐月子|寶寶|嬰兒/.test(txt))return'postpartum';
 if(/喝酒|酒癮|戒酒|發抖/.test(txt))return'drunk';
 if(/糖尿病|胰島素|冒冷汗/.test(txt))return'diabetic';
 if(/退伍|當兵|閃回|鞭炮/.test(txt))return'ptsd';
 if(/國中|高中|兒子|女兒|手機|拒學/.test(txt))return'youth';
 if(/停藥|聲音|監視/.test(txt))return'psychosis';
 if(/路口|車道|街頭/.test(txt))return pick(TAC_PSYCH_SCN_STREET);
 return pick(TAC_PSYCH_SCN_HOME)}
