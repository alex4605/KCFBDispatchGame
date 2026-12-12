// 核心資料結構型別宣告（零建置，供編輯器補全與 tsc --noEmit / 檔案頂部 // @ts-check 漸進檢查使用）

/** 方向代號（北、東、南、西） */
type TacSide = 'n' | 'e' | 's' | 'w';

/** 車輛狀態 */
type UnitStatus =
  | 'idle'
  | 'go'
  | 'work'
  | 'back'
  | 'fill'
  | 'filling'
  | 'hosp'
  | 'tx'
  | 'give'
  | 'clean'
  | 'dgo'
  | 'duty'
  | 'oos'
  | 'away';

/** 戰術小組類型 */
type SquadType =
  | 'pump'
  | 'ladder'
  | 'resc'
  | 'vent'
  | 'hazmat'
  | 'med'
  | 'crew'
  | 'epa'
  | 'robot'
  | 'boat'
  | 'ems';

/** 空間類型 */
type CellType = 'stair' | 'hall' | 'room';

/** 車輛改裝後能力統計 */
interface VehicleStats {
  speedMult?: number;
  handoverMult?: number;
  ticLv?: number;
  ladMaxF?: number;
  scbaTele?: boolean;
  /** 中繼天線等級（0 無、1 中繼、2 雙頻高功率） */
  repeater?: number;
  [key: string]: any;
}

/** 單一消防／救護／特種車輛（S.units 元素） */
interface Unit {
  /** 醫院拒收後改送的醫院索引 */
  hTo?: number;
  /** 後送個案須專科處置 */
  hcrit?: number;
  id: number;
  /** 所屬分隊索引（對應 SPOT[si]） */
  si: number;
  /** 車種代碼（'11','16','21','31','41','43','51','57','61','71','75','91','95','99','機','指','警','艇','搜','履'） */
  code: string;
  /** 呼號（如「苓和11」、「機消1」） */
  cs: string;
  usar: number;
  lim: 'usar' | 'arff' | 'port' | null;
  x: number;
  y: number;
  path: Array<[number, number] | [number, number, number]>;
  st: UnitStatus;
  inc: number | null;
  duty: number | null;
  off: number;
  wait: number;
  turn: number;
  turnTier?: number;
  oosT: number;
  oosReason?: string;
  oosAfter?: number;
  mode: string | null;
  tp: boolean;
  crew: number;
  res: boolean;
  slot: any;
  arm: any;
  parked: number;
  ox: number;
  oy: number;
  hd: number;
  tank: number;
  back: number | null;
  cafs?: number;
  hq?: number;
  brig?: number;
  stn?: string;
  ma?: string | null;
  trainee?: number;
  trInc?: number;
  /** 戰術畫面指定：醫院交接清消完成後返回的案件 id */
  retInc?: number;
  gone?: boolean | number;
  clean?: number;
  txT?: number;
  awayT?: number;
  awayTo?: string | null;
  load?: number;
  /** 鳳凰救護義消第三人隨車協勤（升級 3 人 ALS 編組與 Scoop & Run） */
  volEms?: number;
  vstats?: VehicleStats | null;
}

/** 分隊資料（SPOT 元素） */
interface Station {
  n: string;
  p: [number, number];
  /** 接線點（道路格；地圖生成後才設定） */
  x?: [number, number];
  tp: number;
  [key: string]: any;
}

/** 指揮中心人力編制（S.cc） */
interface CommandCenterStaff {
  disp: number;
  nurse: number;
  dispOn: number;
  nurseOn: number;
  t: number;
}

/** 案件／車輛每幀索引快取（S.ix） */
interface UnitIndex {
  m: Map<number, Unit[]>;
  bySt: Unit[][];
  idle: number[];
}

/** 公務勤務（S.duties 元素） */
interface Duty {
  id: number;
  n: string;
  addr: string;
  code: string;
  dur: number;
  run: number;
  left: number;
  rep?: number;
  sc?: number;
  /** 駐點期間低機率轉成的案件：[案類, 機率] */
  ev?: [string, number, string?] | null;
  unit: number | null;
  x: number;
  y: number;
}

/** 無線電／報案通聯紀錄 */
interface RadioEntry {
  w: string;
  s: string;
  t: number;
}

/** 案件車輛／器材需求項 */
interface NeedGroup {
  c?: string[];
  n: number;
  l?: string;
  als?: boolean | number;
  k?: string;
  item?: string;
  items?: string[];
  [key: string]: any;
}

/** 案件參數（inc.pm） */
/** 救護主訴（MED） */
interface MedCase {
  lv: number;
  n: string;
  a: string;
  q: string;
  b: string;
  f: string;
  imp: string;
  bt: number;
  hr: number;
  bp: string;
  sp: number;
  av: string;
  dead?: number;
  /** 分流檢傷：5 極度不緊急、4 稍不緊急 */
  nu?: number;
  /** 勸導自行就醫時其實是危急的額外機率 */
  hid?: number;
  /** 藏著的危急病況（印象診斷） */
  hidTo?: string;
  /** 差分代碼（STEMI 導程、中風腦區、主動脈剝離） */
  dx?: string;
  /** 一般救護進線抽中權重 */
  w?: number;
  /** 重量級病患：1 加派搬運人力、2 加派雲梯車 */
  crew?: number;
}

interface IncidentParams {
  lvl?: number;
  area?: number;
  load?: string;
  stab?: string;
  trap?: number;
  cc?: number;
  als?: boolean;
  ohca?: boolean;
  dead?: number;
  fake?: number;
  mal?: boolean;
  special?: boolean;
  sc?: any;
  [key: string]: any;
}

/** 單一進線案件（inc，S.inc 元素） */
interface Incident {
  id: number;
  /** 案類代號（對應 KIND[k]） */
  k: string;
  nm?: string;
  x: number;
  y: number;
  /** 臨路進場格 X */
  ax: number;
  /** 臨路進場格 Y */
  ay: number;
  z: string;
  bigOK: boolean;
  F: any;
  left: number;
  max: number;
  work: number;
  dur: number;
  pay: number;
  pen: number;
  pm: IncidentParams;
  need: NeedGroup[];
  hy: [number, number] | null;
  hd: number;
  hp: Array<[number, number]> | null;
  relay: number;
  tender: number;
  shuttle?: number;
  draft?: number;
  drN?: string;
  hin?: number;
  addr: string;
  addrHint?: string;
  addrKind?: string;
  addrCue?: string;
  addrAt?: number;
  rev: number;
  note: string;
  t0: number;
  fl: Record<string, any>;
  phs: string[];
  ph: number;
  req: any;
  reqT: number;
  pol: number;
  polT: number;
  polAt?: number;
  pow: number;
  powT: number;
  pio: number;
  pioT: number;
  pioAed: number;
  dai: string;
  defl: number;
  clr: number;
  lines: number;
  dry: number;
  hook: number;
  hooked: number;
  burst: number;
  burstT: number;
  calls?: number;
  log: RadioEntry[];
  al?: number;
  train?: number;
  wrap?: number;
  tfl?: [number, number];
  /** 戰術指揮現場狀態（進入戰術模式後建立） */
  tac?: TacticalState;
  /** 歷史性案件總指揮狀態（空間總覽、周邊空間、手拉路線、集中醫療站、站點 2D 視圖、集結區、分區指揮權與輜重） */
  hist?: HistState;
  /** 山火作戰圖狀態 */
  wf?: any;
  ma?: Record<string, any>;
  /** 救護案件五等品質評價（優秀／良好／普通／缺失／國賠） */
  emsRating?: any;
  epa?: number;
  epaT?: number;
  tcert?: number;
  tcertN?: string;
  tcertR?: number;
  nurseTriage?: {
    nonUrgent: number;
    flaggedCrit: number;
    ttas: number;
    reason: string;
    hiddenCrit: number;
    action: string | null;
  } | null;
}

/** 全域遊戲狀態（S） */
interface GameState {
  day: number;
  t: number;
  money: number;
  rep: number;
  score: number;
  solved: number;
  units: Unit[];
  inc: Incident[];
  duties: Duty[];
  spawn: number;
  dspawn: number;
  nst: number;
  over: boolean;
  hyd: Array<[number, number]>;
  tp: number[];
  donations: any[];
  donDone: any[];
  opNew?: { k: string; day: number; t: number; cs: string; n: string; st: string };
  crashLog: any[];
  fleetLast?: number;
  cert?: {
    open: Record<string, number>;
    tgt: Record<string, number>;
    cnt: Record<string, number[]>;
    due?: Record<string, number>;
    lastOpen?: { id: string; n: string; day: number };
    pipe: Array<{ id: string; si: number; day: number; rec?: number }>;
    last: { day: number; grad: number; sent: number; spend: number; pay: number; lapse: number; refresh?: number } | null;
  };
  /** 民意輿情（0～100）與每日紀錄 */
  pub?: {
    v: number;
    d: number;
    why: Record<string, number>;
    hist: Array<{ day: number; v: number; d: number; why: Record<string, number> }>;
    spk?: number;
    rum?: number;
  };
  emsX?: {
    ref: number;
    refLog: Array<{ day: number; from: string; to: string; why: string }>;
    coord: number;
    offload: number;
    offN: number;
    stress: number;
    psy: string;
    tor: number;
    offDay?: number;
  };
  budgetLog: Array<{
    day: number;
    gross: number;
    capped?: number;
    upkeep: number;
    net: number;
    rep: number;
    repFac: number;
    civFac?: number;
    polFac?: number;
  }>;
  maCredit: number;
  crashCd: number;
  donT: number;
  cc: CommandCenterStaff;
  gear: Record<string, any>;
  ix: UnitIndex | null;
  tick?: number;
  mr?: any[];
  brigMap?: Record<number, number>;
  repLast?: { g: number; t: number };
  civ?: any;
  nurseSaved?: number;
}

/** 樓層平面節點（B.L.N 元素） */
interface LayoutNode {
  c: number;
  ty: CellType;
  kind: string;
  gx: number;
  gy: number;
  gw: number;
  gh: number;
  nb: number[];
  wl: number[];
  nbO?: number[];
  nb1?: number[];
  win?: TacSide;
  wins?: TacSide[];
  no?: number;
  bi?: number;
  u?: number;
  uent?: boolean;
  small?: boolean;
  court?: boolean;
  atr?: boolean;
  walled?: boolean;
  isl?: boolean;
  riv?: boolean;
  water?: boolean;
  launch?: boolean;
  drl?: number;
  [key: string]: any;
}

/** 建物樓層平面模型（B.L） */
interface TacticalLayout {
  N: LayoutNode[];
  nr: number;
  GW: number;
  GH: number;
  op?: Set<number>;
  op1?: Set<number>;
  door?: Record<string, any>;
  ent?: Record<string, number>;
  var?: string;
  [key: string]: any;
}

/** 單一樓層房間／走廊／場區格（Cell，B.cells 元素） */
interface Cell {
  /** 樓層索引（0 起算；B.bf 為 1F，小於 B.bf 為地下室，等於 B.F 為屋頂） */
  f: number;
  /** 平面節點索引（對應 B.L.N[c]） */
  c: number;
  ty: CellType;
  /** 覆寫的空間用途（對應 TAC_RK） */
  k?: string;
  /** 屋頂分區類型 */
  rfKind?: string;
  /** 搜索等級（0 未搜、1 初搜、2 複搜） */
  sl: number;
  s2: number;
  srch: number;
  ps?: number;
  /** 初搜遺漏的隱藏受困者數 */
  hid: number;
  /** 含氧量（%），常態 20.9 */
  o2: number;
  /** 餘燼／殘火 */
  emb: number;
  /** 可燃物倍率 */
  fk: number;
  /** 火勢強度（0～1） */
  h: number;
  /** 氣層／熱氣強度 */
  gh: number;
  /** 剩餘可燃物（0～1） */
  fu: number;
  fuel?: number;
  /** 煙濃度（0～1） */
  s: number;
  /** 煙層下緣高度（0～1） */
  lay?: number;
  /** 窗戶是否已開啟／破窗排煙 */
  v: number;
  vHow?: 'open' | 'break' | string;
  wFix?: number;
  wcr?: number;
  /** 目前空間內受困者數 */
  vic: number;
  /** 受困者生命值（0～1） */
  vh: number;
  bedv?: number;
  pin?: number;
  stab?: number;
  kidc?: number;
  lbv?: number;
  rep?: number;
  rub?: number;
  /** 是否閃燃（Flashover） */
  fl: number;
  wet: number;
  char: number;
  soot: number;
  wmark: number;
  li?: number;
  dcw?: number;
  gm?: Record<string, any>;
  cz?: number;
  sub?: number;
  ledge?: number;
  crowd?: number;
  hypo?: number;
  doa?: number;
  walled?: boolean;
}

/** 戰術指揮小組（Squad，B.sq 元素） */
interface Squad {
  /** 對應車輛 ID（S.units[].id），義消／毒化災等外部組可為字串或負數 */
  u: number | string;
  cs: string;
  code: string;
  ty: SquadType;
  /** 組員人數 */
  n: number;
  sk?: 'rookie' | 'vol' | 'volp' | 'vol_ems' | 'vol_resc' | 'vol_log' | 'civv' | 'sdb' | 'tcert' | 'mil' | 'reg' | 'usar';
  rookie?: number;
  vol?: number;
  civMask?: number;
  civSec?: string;
  usar?: number;
  epa?: number;
  sdb?: number;
  tcert?: number;
  mil?: number;
  milTier?: string;
  cafs?: number;
  foam?: number;
  ma?: string | null;
  vcfg?: VehicleStats | null;
  /** 目前所在樓層（-1 為屋外） */
  f: number;
  /** 目前所在節點 */
  c: number;
  nf: number;
  nc: number;
  mt: number;
  /** 目標樓層 */
  tf: number;
  /** 目標節點 */
  tc: number;
  lf?: number;
  lc?: number;
  /** 現行任務代號（對應 TAC_TASK） */
  task: string;
  prev: any;
  /** 氣瓶殘量（0～1） */
  air: number;
  airK?: number;
  cyl: number;
  refill?: boolean | 'none' | number;
  /** 隊員體力／生命值（0～1） */
  hp: number;
  /** 疲勞度（0～1） */
  fat: number;
  /** 是否倒地 MAYDAY */
  down: number;
  carry: number;
  carryGas?: number;
  escort?: number;
  escWait?: number;
  buddyMask?: number;
  /** 是否分到水線 */
  line: number;
  lt: number;
  lu?: number | string;
  lent?: any;
  inEnt?: any;
  /** 水壓係數（0～1） */
  pf: number;
  pfR?: Array<[string, number]>;
  fs?: number;
  len: number;
  src: string | null;
  burst: number;
  resc: any;
  low: number;
  ext: number;
  wk: number;
  frc?: number;
  knk?: number;
  mk?: number;
  mkT?: number;
  inT?: number;
  sayT?: number;
  say?: { s: string; t: number };
  tside: TacSide;
  side: TacSide;
  tgt?: TacSide;
  tmv: number;
  dside?: TacSide;
  cside?: TacSide;
  ws: TacSide | null;
  ent: any;
  stn?: string;
  /** 是否由玩家手動接管（true＝手動，false＝SOP 自動） */
  pc?: number | boolean;
  seen?: number;
  off?: number;
  ppe?: string;
  cont?: number;
  ladCut?: number;
  dcd?: number;
  dpK?: any;
  dpN?: number;
  cSwpK?: any;
  tHold?: number;
  tWhy?: string;
  bCarry?: any[];
  rtfLock?: number | boolean;
  rtfPh?: string;
  hotLagT?: number;
  rT?: any;
  als?: number;
  psychTgt?: any;
  psychNeed?: number;
  psychAct?: string;
  _wasDress?: number;
  passSfx?: number;
  rdyDur?: number;
}

/** 特殊戰術場景元資料（B.sc） */
interface ScenarioMeta {
  k: string;
  brief?: string;
  done?: string;
  [key: string]: any;
}

/** 戰術指揮現場狀態（B，inc.tac） */
interface TacticalState {
  /** 總樓層數（含地下室） */
  F: number;
  /** 地下室層數（也是 1F 的索引） */
  bf: number;
  /** 每層房間數 */
  R: number;
  /** 每層節點總數（L.N.length） */
  W: number;
  L: TacticalLayout;
  cells: Cell[];
  rfCells?: Cell[];
  /** 關閉中的門鍵集合（tacDK） */
  cd: Set<number>;
  /** 上鎖的門鍵集合（tacDK） */
  lk: Set<number>;
  eo: Record<string, any>;
  fd?: Map<number, { t: string; f: number; s: number; o: number }>;
  fdO?: Map<number, any>;
  fdK?: Set<number>;
  roofV: number;
  roofS: number;
  roofH: number;
  roof: number;
  /** 已開設站點（icp, stage, air, decon, rehab, triage, med 等） */
  st: Record<string, any>;
  /** 已指派幕僚職務 */
  role: Record<string, any>;
  /** 等待後送的傷患陣列 */
  pts: TacticalPatient[];
  tx: number;
  noTx?: number;
  exp: Record<string, number>;
  expW: Record<string, any>;
  expL: Record<string, any>;
  ppv: number;
  ppvW: number;
  /** 現場所有戰術小組 */
  sq: Squad[];
  resc: number;
  lost: number;
  burnt?: number;
  vtot: number;
  peak: number;
  p: number;
  done: number;
  doneT: number;
  paid: number;
  hOK?: boolean;
  mayday: number;
  lodd: number;
  hint: number;
  aiT: number;
  fk: number;
  /** 起火樓層索引 */
  of: number;
  /** 起火節點索引 */
  oc: number;
  noRit: number;
  hoax?: boolean;
  T?: Record<string, any>;
  k?: string;
  out?: boolean | number;
  wild?: boolean | number;
  wui?: number;
  wk?: any;
  wh?: number;
  fside?: TacSide;
  homeLost?: number;
  chem?: any;
  chemK?: number;
  leak?: { f: number; c: number; on: number; pw?: number; np?: number } | null;
  zone?: any;
  wind?: { nm: string; [key: string]: any };
  rub?: number[];
  gasL?: { c: number; t: number };
  gas?: number;
  gasF?: number;
  gasK?: number;
  gasX?: number;
  gasOut?: number;
  ext?: { f: number; c: number; h: number; side: TacSide };
  rf?: { h: number; fu?: number };
  chk?: { f: number; c: number; pol?: number };
  tcert?: any;
  rfW?: number;
  thin?: boolean;
  poor?: boolean;
  spk?: { ok: boolean; fl: Record<string, any> };
  staff?: { n: number; t: number };
  civ?: any;
  civs?: any[];
  ladders?: any[];
  t0?: number;
  ti?: number;
  ev?: any[];
  viol?: Record<string, any>;
  stab?: number;
  dmg?: number;
  cz?: Set<number>;
  elev?: boolean;
  elOn?: number | boolean;
  elT?: number;
  fwdF?: number;
  fwd?: { f: number; stock: number; [key: string]: any };
  roe?: string;
  roeCfg?: Record<string, any>;
  sop?: number;
  sd?: Record<TacSide, { road: number; big: boolean; nm: string }>;
  hyd?: { side: TacSide; d: number; draft?: boolean; [key: string]: any } | null;
  sp?: { side: TacSide; on?: boolean; [key: string]: any } | null;
  arr?: TacSide;
  ents?: any[];
  sc?: ScenarioMeta;
  water?: any;
  rtf?: any;
  psych?: any;
  eod?: any;
  sar?: any;
  bess?: number;
  lift?: number;
  bv?: { n: string; p: number; boom?: boolean; rel?: boolean; cool?: number };
  mach?: number;
  pwScn?: number;
  pwOn?: boolean;
  wire?: any;
  bdN?: number;
  mil?: any;
  dq?: number | string | null;
  dqs?: Array<number | string>;
  sec?: { i: number; n: string; sh: string; cmd?: 'ai' | 'player' };
}

/** 戰術畫面 UI 狀態（TAC） */
interface TacticalUIState {
  open: boolean;
  id: number | null;
  sq: number | string | null;
  ord: string | null;
  hord?: string | null;
  hits: any[];
  spd: number;
  autoPause: boolean;
  ms: Array<number | string>;
  vf?: number;
  tab?: string;
  bmin?: boolean;
  allCmd?: boolean;
  mAll?: boolean;
  off?: Array<{ u: Unit; [key: string]: any }>;
  wc?: Record<string, { t: number; w: string }>;
  cwhy?: Record<string, string>;
  guideTgt?: { kind: string; id: string | number; label: string; holdFam?: string | number } | null;
}

/** 戰術場景模組註冊介面（sc1～sc7 透過 registerTacScenario 註冊） */
interface TacScenarioModule {
  id: string;
  /** 優先順序（數值越大越先攔截 first-match hook；post／step／overlay／rows 依升冪執行） */
  priority: number;
  lay?: (T: any, K: number, L: TacticalLayout, add: Function, room: Function, cuts: Function, R: () => number) => boolean | void;
  init?: (inc: Incident, B: TacticalState, T: any, put: Function, seed: Function) => boolean | void;
  post?: (inc: Incident, B: TacticalState, T: any, seed: Function) => number | void;
  step?: (inc: Incident, B: TacticalState, dt: number) => void;
  can?: (B: TacticalState, q: Squad, k: string, f?: number, c?: number) => string | null | undefined;
  canFallback?: (B: TacticalState, q: Squad, k: string, f?: number, c?: number) => string;
  refuse?: (B: TacticalState, q: Squad, k: string, f: number, c: number, rt: Array<[number, number]>) => string;
  preOrder?: (inc: Incident, B: TacticalState, q: Squad, k: string, f: number, c: number, quiet?: boolean | number) => boolean | null | undefined;
  order?: (inc: Incident, B: TacticalState, q: Squad, k: string, f: number, c: number, quiet?: boolean | number) => boolean | null | undefined;
  outTask?: (inc: Incident, B: TacticalState, q: Squad, k: string, dt: number) => boolean | void;
  task?: (inc: Incident, B: TacticalState, q: Squad, k: string, cl: Cell, dt: number) => boolean | void;
  outside?: (inc: Incident, B: TacticalState, q: Squad) => void;
  next?: (B: TacticalState, q: Squad) => any;
  safetyAI?: (inc: Incident, B: TacticalState, free: Squad[], take: Function, M: any) => void;
  ai?: (inc: Incident, B: TacticalState, free: Squad[], take: Function, M: any) => void;
  readyDone?: (B: TacticalState) => boolean;
  prog?: (B: TacticalState) => number | null | undefined;
  done?: (B: TacticalState) => string | undefined;
  hints?: (inc: Incident, B: TacticalState, add: Function) => void;
  civ?: (inc: Incident, B: TacticalState, k: string) => any;
  sideHTML?: (inc: Incident, B: TacticalState) => string;
  structHTML?: (inc: Incident, B: TacticalState) => string;
  rows?: (B: TacticalState, x: Cell) => Array<[string, string]>;
  draw?: (g: CanvasRenderingContext2D, G: any, B: TacticalState, n: LayoutNode, x: Cell, r: number[], k: string | undefined, dark: boolean, rnd: () => number) => boolean | void;
  postDraw?: (g: CanvasRenderingContext2D, B: TacticalState, x: Cell, r: number[]) => void;
  overlay?: (g: CanvasRenderingContext2D, G: any, B: TacticalState, vf: number, T: number) => void;
}
declare function tacLvAvail(inc: Incident, to: number): [number, number];
declare function tacUpgradeLv(inc: Incident, B: TacticalState, to: number): boolean;
declare function sdayUnitSlow(u: Unit, tk: number): number;
declare function sdayCrashFactor(u: Unit): number;
declare function tacHelmetDmgMult(q: Squad, isBlade?: boolean): number;
declare function tacHelmetHitMult(q: Squad, isBlade?: boolean): number;

// ===== 補充欄位（介面合併）：散落在各模組、動態掛上的狀態欄位 =====
interface GameState {
  /** 會計室帳務（js/sim/acct.js） */
  acct?: { days: { day: number; c: Record<string, number> }[]; tot: Record<string, number> };
  /** 執勤戰情統計（js/sim/stats.js） */
  stats?: {
    tot: Record<string, number>;
    days: Array<{
      day: number;
      ok: number;
      fail: number;
      fire: number;
      ems: number;
      resc: number;
      other: number;
      arrSum: number;
      arrN: number;
      rep: number;
    }>;
    st: Record<number, { disp: number; arr: number; ok: number }>;
    heat: Array<{ x: number; y: number; cls: string; fail: number; day: number }>;
    hist: Array<{
      id: number;
      day: number;
      t: number;
      nm: string;
      k: string;
      cls: string;
      ck: string;
      addr: string;
      x: number;
      y: number;
      ok: number;
      arr: number;
      dur: number;
      repD: number;
      grade: string;
      avg: number;
      emsGrade?: string;
      emsGradeLabel?: string;
      emsScore?: number;
      repObj: any;
    }>;
    nextId: number;
  };
  /** 地圖版本（存檔相容） */
  mapV?: number;
  /** 下一次跨縣市互助請求時間 */
  mrT?: number;
  /** 特殊日狀態（js/sim/sday.js） */
  sday?: any;
  /** 地圖種子 */
  seed?: number;
  /** 危險物品管理科：列管場所、檢查紀錄、罰鍰累計 */
  hr?: {
    rot: string; rest: number; ot: string; morale: number;
    st: Array<{ auth: number; staff: number }>;
    pipe: Array<{ si: number; n: number; day: number }>;
    attrAcc: number; recallH: number; short: number;
    log: Array<{ day: number; ot: number; burden?: number; short: number; morale: number; quit: number; arrived: number; hired: number; tpGrad?: number; tpSent?: number; napSent?: number; napGrad?: number; stop?: number }>;
    req: string;
    cLog: Array<{ day: number; req: string; asked: number; approved: number; cut: number; pol: number; gap: number }>;
    emtp: string;
    tpPipe: Array<{ si: number; day: number }>;
    stop: number;
    stopFor: number;
    usarX: number;
    napPipe: Array<{ from: number; to: number; day: number }>;
    usarN: number;
    ev: number;
    evLog: { day: number; why: string; d: number }[];
    base: number;
  };
  hz?: { sites: HazSite[]; log: { day: number; t: number; n: string; s: string }[]; fineTot: number;
    /** 待裁示兩難事項（lobby 關說、grace 寬限） */
    dlg?: { id: number; t: string; site: number; fine: number; txt: string; day: number; who?: string }[];
    /** 今日已自動排定件數 */
    q?: { day: number; n: number };
    /** 下次排程檢查時間；民代刪減預算（萬，次日扣） */
    nextT?: number; budCut?: number; dlgDay?: number;
    /** 長期關係（0～100）：議會關係、媒體信任 */
    rel?: { pol: number; med: number };
    /** 可能被翻出的舊案（關說免罰、收禮、隱匿名單） */
    old?: { t: string; site: number; n: string; day: number; who: string }[] };
  /** 火災調查科（js/sim/prev-fi.js）：調查案件、宣導活動效果 */
  fi?: { cases: FiCase[]; fx: { a: string; x: number; y: number; until: number; src: string; m?: number }[]; log: { day: number; s: string }[]; nDone: number; nFail: number;
    nSave?: number; per?: { done: number; fail: number; save: number }; awards?: { day: number; tier: string; pts: number }[];
    /** 社區事件（FI_EVT）：待回覆事件與各事件最近出現日 */
    evt?: { k: string; day: number } | null; evtH?: Record<string, number> };
}
/** 火災調查案件 */
interface FiCase {
  id: number; n: string; k: string; addr: string; x: number; y: number; ax: number; ay: number;
  day: number; due: number; why: string[];
  /** 社會矚目（逾期扣分較重） */
  hi: number;
  /** open 待勘查、lab 鑑定報告、act 待選宣導、done 結案、fail 逾期 */
  st: string;
  rdy: number; act: string; actDue?: number;
  /** 調查發現（FI_CAUSE 鍵：起火原因在前，延伸發現在後） */
  find?: string[];
}
interface Incident {
  /** 院際轉送：起點與目的醫院索引 */
  /** 案名（覆寫 KIND[k].n） */
  n?: string;
  /** 所屬特殊日 ID */
  sd?: number;
  /** 多分區戰術板與目前檢視分區索引（tac-sec.js） */
  tacS?: TacticalState[];
  tacA?: number;
  /** 遺體暫置處結案加分已核發（多分區每案一次） */
  morgueRep?: number;
  /** 地標名稱 */
  lm?: string;
  /** 安全維護案件涵蓋範圍 */
  foot?: any;
  /** 火災調查科：逃生宣導範圍內，受困者自行避難機率 */
  fiEsc?: number;
  /** 本案受惠的宣導活動、示範場所 */
  fiFx?: string[]; hzDemo?: number;
  /** 民眾通報細節 */
  dk?: any;
  /** 山林火災：已脫離戰術範圍；特殊日山火主火場與整備旗標 */
  wfAbs?: number;
  sdWf?: number;
  wfLv?: number;
  wfHeliFast?: boolean | number;
  wfCrewFast?: boolean | number;
  wfWater?: boolean | number;
  wfWarn?: boolean | number;
  /** 交給轄區分隊善後旗標與手動撤回後 AI 補派冷卻時刻 */
  handed?: number;
  rcHold?: number;
  /** 城鎮韌性演習旗標（可中途終止演習、反特攻紅軍假想敵、憲警加速） */
  drill?: number;
  drillOpfor?: number;
  drillKind?: string;
  drillPolFast?: number;
  /** 發生在列管場所（危險物品管理科）；hzInfo：近期檢查合格、已掌握化學品資料 */
  hzSite?: number;
  hzInfo?: number;
  hzLob?: number;
  hzHide?: number;
  hzGrace?: number;
  hzTip?: number;
  /** 首車到場時間（遊戲秒）與單區戰術結案報告快取 */
  tArr?: number;
  _tacRep?: any;
  /** 消防學校：毒化災應變隊訓練旗標 */
  epaTr?: number;
  /** 毒化災應變隊出發據點座標 */
  epaB?: [number, number];
}
interface Duty {
  wf?: any;
  ax?: number;
  ay?: number;
  /** 危險物品檢查：列管場所 ID（js/sim/prev-haz.js） */
  haz?: number;
  /** 火災調查案件 ID */
  fi?: number;
}
interface Unit {
  /** 高級救護（ALS）能力 */
  als?: number;
  /** 搬運中的病患 */
  carryP?: any;
  /** 歷史性案件雙醫療站裝載車道編號（1 或 2） */
  _histBay?: number;
  /** 改裝設定 */
  cfg?: any;
  /** 卸水倍率／卸水量（水庫車） */
  dmpM?: number;
  dump?: number;
  /** 指定為先行車 */
  lead?: boolean;
  /** 戰術畫面所在側與移車時間 */
  tsec?: number;
  tsecT?: number;
  /** 義消編組 */
  vol?: any;
  volG?: any;
  volOn?: number;
  /** 臨時編組結束時間 */
  tempEnd?: number;
  /** 臨時編組車輛（特殊日增援） */
  temp?: number;
  /** 受贈車：捐贈者與受贈日 */
  donor?: string;
  donDay?: number;
  /** 警備車外型（van 廂型、sedan 轎車、suv 休旅）；_dp 公務派車暫存路徑 */
  pv?: string; _dp?: any;
}
interface Squad {
  cwS?: number;
  /** 已離場（解散／撤離的小組） */
  gone?: boolean | number;
  pcI?: number;
  /** 中繼送水對象（車輛 ID 或 'sp' 送水口） */
  rel?: number | string;
  /** 鳳凰救護義消第三人協勤標記 */
  volEms?: number;
}
interface Cell {
  bd?: number; brk?: number; cSwp?: number; cSwpT?: number; co2T?: number; cover?: number; deep?: number; dike?: number;
  drift?: number; dust?: number; dw?: number;
  /** 邊坡、崩塌邊緣格（土石流、坍方） */
  edge?: number;
  exP?: number; foam?: number; gr?: number; holdT?: number;
  /** 化學危害等級（0~3） */
  hz?: number;
  inCar?: number;
  /** 煙層高度變化率（每秒，負值為下降） */
  layD?: number;
  /** 已完成生命探測 */
  loc?: number;
  neu?: number; polCritRep?: number; polInj?: number; polRep?: number; pool?: number; pre?: number;
  pwOn?: boolean | number; rfPre?: number; rfWarn?: number; rope?: number; shore?: number; spkOn?: boolean | number;
  triT?: number; triX?: number; vcz?: any; vv?: number;
}
interface TacticalState {
  airOff?: number; dec?: any; icpOff?: number; played?: number; roeSet?: any; triCall?: number;
  /** 大型案件分區（js/tac/tac-sec.js）：i 分區索引、sh 簡稱 */
  sec?: { i: number; sh: string; [k: string]: any };
  /** 指揮站關閉的幕僚角色／站點 */
  staffOff?: Record<string, number>;
  /** 消防學校訓練目標旗標 */
  /** 預防宣導在戰術畫面的效果：fiEsc 自行避難人數、fiAlarm 住警器提早發現；strat 戰略因素快取 */
  fiEsc?: number; fiAlarm?: number; strat?: any; stratK?: string;
  trCap?: number; trCare?: number; trRit?: number; trRtf?: number; trStab?: number; trStab0?: Set<string>; trSwr?: number;
  pitGm?: number; rtcPow?: number; trHiStand?: number; trHiTac?: number; trPitPpv?: number; trBrk?: number; trWuiDef?: number; wuiPass?: number;
  /** 火災預防科安檢結果對本戰術現場造成的實體影響清單 */
  hzFx?: Array<{ n: string; fx: string; bad?: number }>;
  /** 連棟多區火警：已發出跨區延燒警示 */
  secExpW?: number;
  /** 資通／後勤義消進駐指揮幕僚組數與呼號清單（不產單位卡，直接提供 +1 ICS 幕僚、復原加速與中繼） */
  volLog?: number;
  volLogNames?: string[];
}
interface TacticalUIState {
  /** 戰略因素面板展開 */
  stratOp?: boolean;
  /** 手機版戰術畫面目前展開之抽屜（'' | 'cmd' | 'board' | 'side' | 'tools'） */
  mPane?: string;
  B?: any; drag?: any; hov?: any; lastClk?: any; pin?: any; pmsg?: any; sqp?: any; tgC?: any; tp?: any; vis?: any; vs?: any; vt?: any;
  /** 戰術畫面車輛位置與朝向（js/tac/tac-draw-ops.js） */
  tv?: Record<number, { x: number; y: number; vert: boolean; s: string; len: number; wid: number }>;
}

/** 危險物品列管場所（js/sim/prev-haz.js） */
interface HazSite {
  id: number;
  /** 類型（HAZ_T 的鍵：gas、lpg、chem、cold、dust、bess） */
  t: string;
  n: string;
  addr: string;
  x: number; y: number; ax: number; ay: number;
  /** 合規率 0.15～0.97 */
  comp: number;
  /** 上次檢查日（0 為未檢查） */
  last: number;
  /** 限期改善的複查期限日（0 為無） */
  re: number;
  nInsp: number;
  nViol: number;
  /** 停工改善至該日；寬限至該日；寬限究責扣分；曾遭關說免罰 */
  shut?: number; grace?: number; gracePen?: number; lob?: number;
  /** 連續合格次數、自主管理示範場所 */
  good?: number; demo?: number;
  /** 收受禮品（至該日）；檢舉未處理（至該日）；檢舉未現場查核究責扣分；不公布違規名單 */
  gift?: number; tipIgn?: number; tipPen?: number; hide?: number;
}

interface GameState {
  /** 督察室因公受傷／因公殉職賠償與職安事故調查狀態（js/sim/lod.js） */
  lod?: LodState;
  /** 歷史性案件結案戰史紀錄（js/tac/tac-hist-ops.js） */
  histLog?: HistLogEntry[];
  /** 緊急救護科預立醫囑科技樹解鎖狀態（js/sim/ems-proto.js） */
  emsProto?: {
    unlocked: Record<string, number>;
    /** 已遷移為兩階段（1＝線上醫療指導、2＝預立醫囑）的存檔標記 */
    lv2?: number;
    skill?: number;
    train?: number;
    err?: { minor: number; mod: number; sev: number; paid: number };
  };
  /** 救護案件五等品質評價紀錄（js/sim/ems-proto.js） */
  emsEval?: { counts: Record<string, number>; log: any[] };
}
interface Squad {
  /** 倒地或重傷致因（供督察室職安調查報告引用） */
  downWhy?: string;
}

// ===== 歷史性案件（js/tac/tac-hist*.js）具體型別定義 =====

/** 歷史性案件戰區站點鍵值 */
type HistStationKey = 'icp' | 'stage' | 'treat' | 'treat2' | 'rehab' | 'air' | 'family' | 'media' | 'morgue' | 'lz';

/** 歷史性案件總覽分頁 */
type HistOvTab = 'cmd' | 'site' | 'med' | 'rd';

/** 歷史性案件手拉動線種類 */
type HistRouteKind = 'fireIn' | 'in' | 'out' | 'out2';

/** 救護車進場銜接模式 */
type HistAmbMode = 'stage' | 'direct';

/** 檢傷分級 */
type TriageSeverity = 'red' | 'yellow' | 'green';

/** 戰術現場傷患資料 */
interface TacticalPatient {
  sev: TriageSeverity;
  hp?: number;
  cont?: number;
  t?: number;
  st?: string;
  hosp?: number;
  id?: number;
  [key: string]: any;
}

/** 歷史總覽中央作業區格 */
interface HistCoreCell {
  gx: number;
  gy: number;
  w: number;
  h: number;
  secIdx: number;
  link?: number;
}

/** 歷史總覽周邊可運用空間 */
interface HistSpace {
  id: string;
  gx: number;
  gy: number;
  side: TacSide | string;
  ty: string;
  name: string;
  ic: string;
  size: number;
  exposure: number;
  exits: number;
  indoor: number;
  special?: number;
  accepts: string[];
  perk: string;
  col: string;
  police: number;
  stations: string[];
}

/** 歷史總覽聯外醫院出口 */
interface HistHospExit {
  gx: number;
  gy: number;
  side: TacSide | string;
  hospIdx: number;
  name: string;
  lvl: number;
  dist?: number;
  [key: string]: any;
}

/** 歷史總覽封路格 */
interface HistBlockedRoad {
  gx: number;
  gy: number;
  why: string;
}

/** 歷史總覽 8×8 沙盤狀態 */
interface HistMap {
  cols: number;
  rows: number;
  core: HistCoreCell[];
  spaces: HistSpace[];
  hospExits: HistHospExit[];
  blockedRoads: HistBlockedRoad[];
  selSpace: string | null;
  selStn: string | null;
  inited?: number;
}

/** 警力／交管增援在途批次 */
interface HistPolicePending {
  kind: 'traffic' | 'bao' | 'yijiao' | string;
  eta: number;
  qty: number;
  lbl: string;
}

/** 警力與路口交通指揮人力狀態 */
interface HistPoliceSup {
  autoT: number;
  autoWaves: number;
  baseBonus: number;
  trafficCap: number;
  baoCap: number;
  yijiaoCap: number;
  reqTrafficN: number;
  reqBaoN: number;
  reqYijiaoN: number;
  reqTrafficCd: number;
  reqBaoCd: number;
  reqYijiaoCd: number;
  pending: HistPolicePending[];
}

/** 動線評量指標 */
interface HistRouteMetrics {
  validFireIn: boolean;
  validIn: boolean;
  validOut: boolean;
  validOut2: boolean;
  overlaps: string[];
  mitigatedOverlaps: string[];
  trafficPosts: number;
  hospExit: HistHospExit | null;
  hospExit2: HistHospExit | null;
  flowMult: number;
  fireMult: number;
  status: string;
}

/** 總覽道路動態車輛／市民載體 */
interface HistRouteActor {
  uid?: number;
  cs?: string;
  code?: string;
  kind?: string;
  dir?: string;
  bay?: number;
  p: number;
  spd: number;
  path?: Array<[number, number]>;
  pts?: Array<[number, number]>;
  hospIdx?: number;
  sev?: TriageSeverity;
  col?: string;
  [key: string]: any;
}

/** 歷史總覽動線與交管狀態 */
interface HistRoutes {
  mode: HistRouteKind | null;
  ambMode: HistAmbMode;
  fireIn: Array<[number, number]>;
  inbound: Array<[number, number]>;
  outbound: Array<[number, number]>;
  outbound2: Array<[number, number]>;
  posts: Record<string, 'traffic' | 'yijiao' | ''>;
  ambAnim: HistRouteActor[];
  ambActors: HistRouteActor[];
  fireActors: HistRouteActor[];
  civActors: HistRouteActor[];
  metrics: HistRouteMetrics;
  _drawing?: boolean;
  _anchorMode?: string | null;
  _civCd?: number;
  _fireSpawnCd?: number;
}

/** 集中醫療站傷患記錄 */
interface HistMedPatient {
  id: number;
  secIdx: number;
  sev: TriageSeverity;
  initSev: TriageSeverity;
  hp: number;
  cont: number;
  ct?: number;
  t: number;
  triProg: number;
  reTriNote: string;
  treatProg: number;
  stabilized: number;
  reg: boolean;
  regProg: number;
  pri: number;
  order: number;
  pairId: number;
  hospIdx: number;
  fromNm: string;
}

/** 醫療站二次檢傷官狀態 */
interface HistMedTriOfficer {
  active: number;
  done: number;
  upgraded: number;
  downgraded: number;
}

/** 集中醫療站與後送官狀態 */
interface HistMedState {
  intake: HistMedPatient[];
  queue: HistMedPatient[];
  policy: 'auto' | 'red_first' | 'bus_batch' | string;
  medTab: 'red' | 'yellow' | 'green' | 'evac' | string;
  hospLoad: Record<number, number>;
  selPid: number | null;
  pairSel: number | null;
  nextPairId: number;
  nextOrder: number;
  regTotal: number;
  txTotal: number;
  nextPid: number;
  triOfficer: HistMedTriOfficer;
}

/** 輜重搬運志工批次 */
interface HistHaul {
  kind: 'med' | 'rehab' | 'core' | string;
  lbl: string;
  col: string;
  path: Array<[number, number]>;
  p: number;
  spd: number;
  ret: boolean;
}

/** 氣瓶／醫材／後勤照護補給狀態 */
interface HistLogiState {
  air: number;
  med: number;
  rehab: number;
  reqT: number;
  calls: number;
  warnA: number;
  warnM: number;
  warnR: number;
  hauls?: HistHaul[];
  _haulCd?: number;
}

/** 遺體暫置處狀態 */
interface HistMorgueState {
  open: number;
  bodies: number;
  exposed: number;
  warned: number;
}

/** 家屬等候區狀態 */
interface HistFamilyState {
  waiting: number;
  reunited: number;
  intrusionRisk: number;
  calmed: number;
  cd: number;
}

/** 直升機臨時降落場狀態 */
interface HistLzState {
  heli: {
    st: 'idle' | 'in' | 'landed' | 'out' | string;
    p: number;
    mode: '' | 'airlift' | 'supply' | string;
    cd: number;
    pid: number | null;
    airliftN: number;
    supplyN: number;
  };
}

/** 集結區志工調度狀態 */
interface HistVolState {
  total: number;
  pool: number;
  asg: { haul: number; med: number; rehab: number; family: number };
  musterT: number;
  max: number;
}

/** 總覽無線電通聯計時狀態 */
interface HistChatterState {
  nextT: number;
  idx: number;
  last: string | null;
}

/** 歷史總覽突發事件與聯訪／情資兩難狀態 */
interface HistEventState {
  windT: number;
  windDone: number;
  pressT: number;
  press: { id?: string; q?: string; opts?: Array<{ k: string; l: string; [key: string]: any }>; [key: string]: any } | null;
  pressDone: number;
  mediaIncT: number;
  mediaInc: { id: string; title: string; desc: string; opts: Array<{ k: string; l: string; [key: string]: any }>; [key: string]: any } | null;
  mediaIncUsed: string[];
  evacBoost: number;
  escSec: number;
  escWhy: string;
  dryAny: number;
  downWarnN: number;
  pressGood: number;
  scenDilT?: number;
  scenDil?: { id: string; title: string; desc: string; opts: Array<{ k: string; l: string; [key: string]: any }>; [key: string]: any } | null;
  scenDilUsed?: string[];
  [key: string]: any;
}

/** 歷史總覽站點拖曳狀態 */
interface HistDragState {
  stnKey?: string;
  fromSp?: string | null;
  mx?: number;
  my?: number;
  [key: string]: any;
}

/** 歷史總覽畫布格線幾何快取 */
interface HistGridGeo {
  x0: number;
  y0: number;
  cw: number;
  ch: number;
  cols: number;
  rows: number;
  w?: number;
  h?: number;
  [key: string]: number | undefined;
}

/** 歷史性案件完整狀態（inc.hist） */
interface HistState {
  view: 'ov' | 'sec' | 'stn';
  ovTab?: HistOvTab;
  stnView?: string | null;
  stageHold: number;
  cmds: Record<number, 'ai' | 'player'>;
  stageSide?: TacSide;
  evacSide?: TacSide | null;
  zones?: Record<string, TacSide>;
  morgue?: HistMorgueState;
  logi?: HistLogiState;
  windWarn?: Record<string, number>;
  ev?: HistEventState;
  map?: HistMap | null;
  polSup?: HistPoliceSup;
  routes?: HistRoutes | null;
  med?: HistMedState;
  family?: HistFamilyState;
  lz?: HistLzState;
  vol?: HistVolState;
  rehabLog?: Array<{ t: number; cs: string; act: string; [key: string]: any }>;
  chatter?: HistChatterState;
  exitArmAt?: number;
  drag?: HistDragState | null;
  _gridGeo?: HistGridGeo;
  trStgSent?: number;
  trStgInit?: number;
  trTook?: number;
}

/** 歷史性案件結案戰史紀錄 */
interface HistLogEntry {
  id: number;
  day: number;
  k: string;
  nm: string;
  grade: string;
  avg: number;
  histSc: number;
  resc: number;
  tx: number;
  lost: number;
  secs: number;
}

/** 督察室因公傷亡案件 */
interface LodCase {
  id: number;
  kind: 'injury' | 'lodd' | string;
  st: 'open' | 'inv' | 'report' | 'closed' | string;
  day: number;
  due: number;
  incId: number | null;
  unitId: number | string | null;
  cs: string;
  incN: string;
  addr: string;
  cause: string;
  n: number;
  facts: {
    noRit: boolean;
    noAcc: boolean;
    noIcp: boolean;
    earlyV: boolean;
    basicGear: boolean;
    list: string[];
    faults: number;
  };
  baseComp: number;
  invMode: '' | 'int' | 'ext' | string;
  invDoneDay: number;
  decDue: number;
  report: Record<string, any> | null;
  decision: Record<string, any> | null;
  [key: string]: any;
}

/** 督察室因公傷亡調查總表 */
interface LodState {
  cases: LodCase[];
  hist: LodCase[];
  tot: { inj: number; lodd: number; paid: number };
  nextId: number;
}

declare function lodEnsure(): NonNullable<GameState['lod']>;
declare function lodPending(): number;
declare function lodRegister(
  inc: Incident,
  B: TacticalState | null,
  q: Squad | null,
  kind: 'injury' | 'lodd',
  reasonOverride?: string,
): LodCase | null;
declare function lodStartInv(id: number, mode: 'int' | 'ext'): boolean;
declare function lodBuildReport(c: LodCase): void;
declare function lodDecide(id: number, optKey: string, autoReason?: string): boolean;
declare function lodDaily(): void;
declare function hqLodHTML(): string;

// ===== 已遷移至 TypeScript ES Module（src/）並由 src/bridge.ts 橋接至全域的核心介面 =====
// core/rng.ts
declare var RNG_SEED: number;
declare var RNG_ST: number;
declare const RNG_QS: URLSearchParams;
declare function rngSeed(seed: number | string): number;
declare function rng(): number;
declare function rngFresh(): number;

// core/sfx.ts
declare const SFX_KEY: string;
declare const SFX: {
  on: boolean;
  vol: number;
  call: boolean;
  alert: boolean;
  radio: boolean;
  fx: boolean;
  chat: boolean;
  ctx: AudioContext | null;
  cd: Record<string, number>;
  unlocked: boolean;
};
declare var sfxPopOn: boolean;
declare const SFX_PASSKEY_SPEC: {
  bloop: { start: number; dur: number; f0: number; f1: number; atk: number };
  gap1: number;
  chirp1: { start: number; dur: number; f0: number; f1: number; atk: number };
  gap2: number;
  chirp2: { start: number; dur: number; f0: number; f1: number; atk: number };
  totalDur: number;
};
declare const SFX_PTT_SPEC: {
  order: {
    t1: { start: number; atk: number; decay: number; f0: number; f1: number };
    gap: number;
    t2: { start: number; atk: number; decay: number; f0: number; f1: number };
    totalDur: number;
  };
  disp: {
    t1: { start: number; atk: number; decay: number; f0: number; f1: number };
    gap: number;
    t2: { start: number; atk: number; decay: number; f0: number; f1: number };
    totalDur: number;
  };
  hpFreq: number;
  bpFreq: number;
  bpQ: number;
};
declare function sfxSave(): void;
declare function sfxCtx(): AudioContext | null;
declare function sfxUnlock(): void;
declare function sfxReady(ch?: 'call' | 'alert' | 'radio' | 'fx' | 'chat', cdMs?: number, cdKey?: string): AudioContext | null;
declare function sfxNoiseBuf(ac: AudioContext, durSec: number, seed0: number, decayPow?: number): AudioBuffer;
declare function sfxSeq(
  ac: AudioContext,
  notes: ReadonlyArray<readonly [number, number, number, number?, OscillatorType?, number?]>,
  baseGain?: number,
): void;
declare function sfxCall(lv: number, cat?: string): void;
declare function sfxAlert(kind?: string): void;
declare function sfxRadio(prio?: number | boolean): void;
declare function sfxPasskey(): void;
declare function sfxPtt(kind?: string): void;
declare function sfxLowAir(): void;
declare function sfxBreach(): void;
declare function sfxShot(heavy?: boolean): void;
declare function sfxFlashbang(): void;
declare function sfxWater(): void;
declare function sfxRescue(): void;
declare function sfxClear(): void;
declare function sfxSetMaster(on: boolean): void;
declare function sfxSetVol(v: number | string): void;
declare function sfxToggleChannel(ch: string): void;
declare function sfxSyncHeaderBtn(): void;
declare function sfxPopHTML(): string;
declare function sfxPopRender(): void;
declare function sfxPopToggle(): void;
declare function sfxPopClose(): void;

// core/chatter.ts
declare const CHAT: {
  q: Array<{ cs: string; s: string; opt?: { bg?: boolean; strat?: number; urgent?: boolean; stress?: number } | null }>;
  busy: boolean;
  nextAt: number;
  timer: ReturnType<typeof setTimeout> | null;
};
declare const CHAT_STRESS_SPEC: ReadonlyArray<{
  rateMul: number;
  pitchMul: number;
  fkMul: number;
  bedGain: number;
  tailGain: number;
  tailDur: number;
  drive: number;
  lfoHz: number;
  lfoSpan: number;
  lfoDepth: number;
  pauseMul: number;
  volBoost: number;
}>;
declare const CHAT_CRIT_RE: RegExp;
declare const CHAT_URG_RE: RegExp;
declare const CHAT_VOW: ReadonlyArray<readonly [number, number, number]>;
declare const CHAT_TONE: ReadonlyArray<readonly [number, number, number]>;
declare function chatHash(str: string): number;
declare function chatStress(
  s: string,
  opt?: { bg?: boolean; strat?: number; urgent?: boolean; stress?: number } | null,
): 0 | 1 | 2;
declare function chatVoice(cs?: string): { f0: number; rate: number; fk: number };
declare function chatSyllables(
  s: string,
  seed?: number,
): Array<{ p?: number; v?: number; tn?: number; c?: boolean; d?: number }>;
declare function chatSpeak(
  cs: string,
  s: string,
  opt?: { bg?: boolean; strat?: number; urgent?: boolean; stress?: number } | null,
): number;
declare function chatPump(): void;
declare function chatSay(
  cs?: string,
  s?: string,
  opt?: { bg?: boolean; strat?: number; urgent?: boolean; stress?: number } | null,
): void;
declare function chatFlush(): void;

// ui/dom.ts
declare function $(id: string): any;
declare function sameKey(a: HTMLElement, b: HTMLElement): boolean;
declare function patchEl(a: Element, b: Element): void;
declare function patchKids(a: Node, b: Node): void;
declare function morph(el: Element | null, html: string): void;

// ui/toast.ts & ui/density.ts & ui/host.ts
declare function uiToast(
  title: string,
  detail?: string,
  tone?: 'info' | 'ok' | 'warn' | 'err',
  durationMs?: number,
): void;
declare function uiDensityGet(): 'comfortable' | 'compact';
declare function uiDensitySet(mode: 'comfortable' | 'compact', silent?: boolean): 'comfortable' | 'compact';
declare function uiDensityToggle(): 'comfortable' | 'compact';
declare function registerUiHost(host: Record<string, any>): void;

// ui/help.ts
declare var helpOn: boolean;
declare function helpOpen(): void;
declare function helpClose(): void;
declare function helpToggle(): void;
declare function helpHTML(): string;
declare function helpRender(): void;

// ui/cmd-palette.ts
declare var cmdPaletteOn: boolean;
declare function cmdPaletteOpen(): void;
declare function cmdPaletteClose(): void;
declare function cmdPaletteToggle(): void;

// sim/traffic.ts
interface Unit {
  /** 車況（0–100） */
  cond?: number;
  /** 累計出勤次數 */
  runs?: number;
  /** 配發日（遊戲日） */
  born?: number;
  /** 大修次數 */
  ovh?: number;
  /** 備用車：1 備用、2 頂替中 */
  rsv?: number;
  /** 頂替的原車 id */
  sub?: number | null;
  /** 戰略路況壅塞等級（0 順暢、1 車多緩行、2 嚴重塞車） */
  jam?: number;
  /** 路口號誌狀態（0 順行、1 鳴笛路口減速確認／停電警示、2 車陣卡線受阻／未鳴笛停等紅燈） */
  sigWait?: number;
  /** 是否正觸發 V2X 緊急優先綠波（EVP） */
  evp?: number;
  _rerouteAt?: number;
  _jamRepAt?: number;
  _sigStopT?: number;
  _sigKey?: number;
  _sigRepAt?: number;
}
declare function roadNameAt(x: number, y: number, onHw?: boolean): string;
declare var mapTrafficOn: boolean;
declare function registerTrafficWorld(adapter: Record<string, any>): void;
declare function trafficReset(): void;
declare function trafficRebuildGrid(instant?: boolean): void;
declare function trafficStep(dt: number): void;
declare function trafficPhase(simTime?: number): {
  id: string;
  label: string;
  base: number;
  color: string;
  tide: string;
  tideLabel: string;
};
declare function trafficDensityAt(k: number): number;
declare function trafficDensityXY(x: number, y: number): number;
declare function trafficUnitSlow(u: Unit, tk: number): number;
declare function trafficSignalState(
  k: number,
  axis: 'ew' | 'ns',
  simTime?: number,
): 'green' | 'red' | 'outage' | 'none';
declare function trafficSignalLamp(
  k: number,
  axis: 'ew' | 'ns',
  simTime?: number,
): { s: 'green' | 'yellow' | 'red' | 'outage' | 'evp' | 'none'; left: number };
declare function trafficSignalNodes(): readonly number[];
declare function trafficFlashNodes(): readonly number[];
declare function trafficFlashMain(k: number): 'ew' | 'ns' | null;
declare function trafficStepSignal(u: Unit, tk: number, dt: number): number;
declare function trafficCrashFactor(u: Unit): number;
declare function trafficTryReroute(u: Unit): boolean;
declare function trafficHudSummary(): {
  label: string;
  color: string;
  jamCount: number;
  avg: number;
  tide: string;
  congestedPct: number;
  evpCount: number;
  tooltip: string;
};
declare function trafficSnapshot(): {
  phase: { id: string; label: string; base: number; color: string; tide: string; tideLabel: string };
  jams: ReadonlyArray<Record<string, any>>;
  avgDensity: number;
  congestedRatio: number;
  tideLabel: string;
  overlayOn: boolean;
  signalCount: number;
  evpCount: number;
};
declare function trafficDrawMap(
  ctx: CanvasRenderingContext2D,
  c: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
): void;
declare function toggleMapTrafficOn(): boolean;

// sim/acct.ts
declare const ACCT_CAT: Readonly<Record<string, readonly [string, '收入' | '支出' | '收支']>>;
declare const ACCT_KEEP: number;
declare function registerAcctState(getter: () => { day: number; acct?: GameState['acct'] } | null): void;
declare function acctLog(cat: string, amt: number): void;
declare function acctSum(c: Record<string, number> | null | undefined): { inc: number; out: number; net: number };

// opinion/*
declare const OPINION: {
  collapsed: boolean;
  hist: Array<Record<string, any>>;
  newsKey: string;
  feedKey: string;
  built: boolean;
};
declare const OP_USERS: ReadonlyArray<readonly [string, string]>;
declare const OP_USERS_BY_CAT: Readonly<Record<string, ReadonlyArray<readonly [string, string]>>>;
declare const OP_CIVIC_NEWS: ReadonlyArray<{ tag: string; cat: string; tod: string; text: string }>;
declare const OP_CIVIC_COMMENTS: ReadonlyArray<{
  cat: string;
  mood: string;
  tod: string;
  style?: string;
  text: string;
}>;
declare const OP_REPLY_POOLS: Record<string, readonly string[]>;
declare function opPickReply(tgt: Record<string, any>, activeIds: ReadonlySet<number>, seed: string): string;
declare const OP_MEDIA_GOOD_NEWS: ReadonlyArray<{ tag: string; lv: string; text: string }>;
declare const OP_MEDIA_GOOD_COMMENTS: readonly string[];
declare const OP_VOL_NEWS: ReadonlyArray<{ tag: string; lv: string; text: string }>;
declare const OP_VOL_COMMENTS: readonly string[];
declare const OP_SEASON_NEWS: Readonly<Record<string, ReadonlyArray<{ tag: string; text: string }>>>;
declare const OP_SEASON_COMMENTS: Readonly<Record<string, ReadonlyArray<{ mood: string; text: string }>>>;
declare function opinionReset(): void;
declare function opinionEvent(
  type: string,
  inc: Incident | Record<string, any> | null | undefined,
  extra?: { pen?: number; rg?: number; [key: string]: any } | null,
): void;
declare function opinionViral(k: string, inc?: Incident | Record<string, any> | null): void;
declare function opinionHeadlines(): Array<Record<string, any>>;
declare function opinionComments(slotOverride?: number): Array<Record<string, any>>;
declare function opinionFeedTick(): Array<Record<string, any>>;
declare function opinionStatusLevel(): 'ok' | 'warn' | 'crit';
declare function opinionNewsHTML(items: ReadonlyArray<Record<string, any>>): string;
declare function opinionFeedHTML(comments: ReadonlyArray<Record<string, any>>): string;
declare function opinionUpdate(): void;
declare function opinionToggle(): void;
declare function registerOpinionHost(host: Record<string, any>): void;
