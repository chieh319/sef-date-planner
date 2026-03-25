import { useState, useEffect } from "react";

// ── Constants ─────────────────────────────────────────────────────────────────

const APP_NAME    = "與自己約會";
const APP_SUBNAME = "Self Date Planner";
const LS_KEY      = "selfdateplanner_v1";

const HIGH_FREQ_DAYS = 28; // ≤ 28天 = 固定習慣，不出現在月曆

const DEFAULT_CATEGORIES = [
  {
    id: "beauty", label: "美麗保養", icon: "✦", color: "#C9A96E",
    items: [
      { id: "hair",  label: "剪髮／染髮",   freq: "every6weeks" },
      { id: "nails", label: "美甲保養",     freq: "every6weeks" },
      { id: "skin",  label: "皮膚醫美保養", freq: "quarterly"   },
    ],
  },
  {
    id: "health", label: "身心健康", icon: "♡", color: "#7EB5A6",
    items: [
      { id: "dental",   label: "牙醫洗牙",     freq: "biannual" },
      { id: "checkup",  label: "年度健康檢查", freq: "annual"   },
      { id: "exercise", label: "固定運動日",   freq: "weekly"   },
    ],
  },
  {
    id: "self", label: "自我充電", icon: "◈", color: "#A07BB5",
    items: [
      { id: "solo_trip", label: "獨旅／獨處旅行", freq: "biannual"  },
      { id: "learning",  label: "自我成長課程",   freq: "quarterly" },
      { id: "reading",   label: "獨處閱讀時光",   freq: "monthly"   },
    ],
  },
  {
    id: "relationship", label: "關係經營", icon: "◇", color: "#D4847A",
    items: [
      { id: "couple",  label: "夫妻約會／二人時光", freq: "monthly"   },
      { id: "bday",    label: "重要家人生日安排",   freq: "asneeded"  },
      { id: "friends", label: "朋友聚會",           freq: "quarterly" },
    ],
  },
  {
    id: "home", label: "季節家務", icon: "❋", color: "#8BA888",
    items: [
      { id: "seasonal",   label: "換季整理與衣物汰換", freq: "quarterly" },
      { id: "deep_clean", label: "家電深度清潔",       freq: "biannual"  },
    ],
  },
];

const FREQ_OPTIONS = [
  { value: "weekly",       label: "每週",     days: 7    },
  { value: "biweekly",     label: "每兩週",   days: 14   },
  { value: "every6weeks",  label: "每6週",    days: 42   },
  { value: "monthly",      label: "每月",     days: 30   },
  { value: "bimonthly",    label: "每兩個月", days: 60   },
  { value: "quarterly",    label: "每季",     days: 90   },
  { value: "biannual",     label: "每半年",   days: 180  },
  { value: "annual",       label: "每年",     days: 365  },
  { value: "asneeded",     label: "視需要",   days: null },
];

const MONTHS = ["1月","2月","3月","4月","5月","6月","7月","8月","9月","10月","11月","12月"];

// ── localStorage helpers ───────────────────────────────────────────────────────

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveState(state) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch {}
}

// ── Date helpers ──────────────────────────────────────────────────────────────

function freqDays(freq) { return FREQ_OPTIONS.find(o => o.value === freq)?.days ?? null; }
function isHighFreq(freq) { const d = freqDays(freq); return d !== null && d <= HIGH_FREQ_DAYS; }
function todayStr() { return new Date().toISOString().slice(0, 10); }
function addDays(dateStr, n) {
  const d = new Date(dateStr); d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function daysBetween(a, b) { return Math.round((new Date(b) - new Date(a)) / 86400000); }
function fmtDate(s) {
  if (!s) return "—";
  const d = new Date(s);
  return `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日`;
}

// ── Status Chip ───────────────────────────────────────────────────────────────

function Chip({ lastDate, freq }) {
  const days = freqDays(freq);
  if (!days || !lastDate) return null;
  const next = addDays(lastDate, days);
  const diff = daysBetween(todayStr(), next);
  let bg, fg, text;
  if      (diff < 0)   { bg="#FDECEA"; fg="#B71C1C"; text=`已過期 ${Math.abs(diff)} 天`; }
  else if (diff <= 7)  { bg="#FFF8E1"; fg="#B7770D"; text=`還有 ${diff} 天`; }
  else                 { bg="#E8F5E9"; fg="#2E7D32"; text=fmtDate(next); }
  return <span style={{ background:bg, color:fg, borderRadius:20, padding:"2px 10px", fontSize:11, whiteSpace:"nowrap" }}>{text}</span>;
}

// ── Period Tracker ────────────────────────────────────────────────────────────

function PeriodTracker({ cycles, setCycles }) {
  const [adding, setAdding] = useState(false);
  const [form, setForm]     = useState({ start:"", cycleLen:"28", periodLen:"5" });
  const [open, setOpen]     = useState(true);

  const sorted = [...cycles].sort((a,b) => b.start.localeCompare(a.start));
  const last   = sorted[0];

  let nextStart=null, ovulation=null, fertileStart=null;
  if (last) {
    nextStart    = addDays(last.start, parseInt(last.cycleLen)||28);
    ovulation    = addDays(nextStart, -14);
    fertileStart = addDays(ovulation, -5);
  }
  const diffToNext = nextStart ? daysBetween(todayStr(), nextStart) : null;
  const isClose    = diffToNext !== null && diffToNext <= 3;
  const nextColor  = isClose ? "#B71C1C" : "#7B4F35";
  const nextBg     = isClose ? "#FDECEA" : "#FEF5EC";

  const save = () => {
    if (!form.start) return;
    setCycles(c => [...c, {...form}]);
    setForm({ start:"", cycleLen:"28", periodLen:"5" });
    setAdding(false);
  };

  const iStyle = { border:"1px solid #D5C9BB", borderRadius:2, padding:"5px 8px", fontSize:12, fontFamily:"inherit", background:"#FAF7F2", color:"#2D2A26" };

  return (
    <div style={{ border:"1px solid #F0D6DC", borderRadius:4, overflow:"hidden", marginBottom:20 }}>
      {/* Header — clickable to collapse */}
      <div onClick={() => setOpen(o => !o)}
        style={{ background:"#F9EEF1", borderBottom: open ? "1px solid #F0D6DC" : "none", padding:"11px 16px", display:"flex", alignItems:"center", gap:10, cursor:"pointer", userSelect:"none" }}>
        <span style={{ color:"#D4648A" }}>◎</span>
        <span style={{ fontWeight:600, fontSize:14, letterSpacing:1, flex:1 }}>月經紀錄</span>
        {nextStart && !open && (
          <span style={{ fontSize:12, color:nextColor, marginRight:8 }}>
            {diffToNext < 0 ? "預計已到" : diffToNext === 0 ? "預計今天" : `${diffToNext} 天後來潮`}
          </span>
        )}
        <span style={{ color:"#C4A89A", fontSize:12 }}>{open ? "▲" : "▼"}</span>
      </div>

      {open && (
        <>
          {nextStart && (
            <div style={{ padding:"12px 16px", background:nextBg, borderBottom:"1px solid #F0D6DC", display:"flex", flexWrap:"wrap", gap:20 }}>
              <div>
                <div style={{ fontSize:10, color:"#B5A898", letterSpacing:3, marginBottom:2 }}>下次預測來潮</div>
                <div style={{ fontSize:15, fontWeight:500, color:nextColor }}>{fmtDate(nextStart)}</div>
                <div style={{ fontSize:11, color:nextColor, marginTop:1 }}>
                  {diffToNext < 0 ? `預計已到（${Math.abs(diffToNext)} 天前）`
                   : diffToNext === 0 ? "預計今天來潮"
                   : `距今還有 ${diffToNext} 天`}
                </div>
              </div>
              <div>
                <div style={{ fontSize:10, color:"#B5A898", letterSpacing:3, marginBottom:2 }}>預測排卵日</div>
                <div style={{ fontSize:14, color:"#7B4F35" }}>{fmtDate(ovulation)}</div>
              </div>
              <div>
                <div style={{ fontSize:10, color:"#B5A898", letterSpacing:3, marginBottom:2 }}>易孕期（約）</div>
                <div style={{ fontSize:14, color:"#7B4F35" }}>{fmtDate(fertileStart)} 起 5 天</div>
              </div>
            </div>
          )}

          <div style={{ padding:"11px 16px" }}>
            {sorted.length === 0 && <div style={{ color:"#C4B8AB", fontSize:12, marginBottom:8 }}>尚未記錄，新增後即可預測下次來潮與排卵期</div>}
            {sorted.map(c => (
              <div key={c.start} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6, fontSize:13 }}>
                <span style={{ color:"#D4648A", fontSize:11 }}>◎</span>
                <span style={{ minWidth:106, color:"#3D3A36" }}>{fmtDate(c.start)}</span>
                <span style={{ color:"#B5A898", fontSize:12 }}>週期 {c.cycleLen} 天・經期 {c.periodLen} 天</span>
                <button onClick={() => setCycles(cx => cx.filter(x => x.start !== c.start))}
                  style={{ marginLeft:"auto", background:"none", border:"none", color:"#C4A89A", cursor:"pointer", fontSize:15 }}>×</button>
              </div>
            ))}

            {adding ? (
              <div style={{ background:"#F9EEF1", borderRadius:3, padding:"11px 12px", display:"flex", flexWrap:"wrap", gap:9, alignItems:"flex-end", marginTop:8 }}>
                {[
                  { key:"start",     label:"開始日期", type:"date",   width:"auto" },
                  { key:"cycleLen",  label:"週期天數", type:"number", width:58 },
                  { key:"periodLen", label:"經期天數", type:"number", width:58 },
                ].map(f => (
                  <div key={f.key} style={{ display:"flex", flexDirection:"column", gap:3 }}>
                    <label style={{ fontSize:10, color:"#B5A898" }}>{f.label}</label>
                    <input type={f.type} value={form[f.key]} onChange={e => setForm(x=>({...x,[f.key]:e.target.value}))}
                      style={{ ...iStyle, width:f.width }} />
                  </div>
                ))}
                <div style={{ display:"flex", gap:7 }}>
                  <button onClick={save} style={{ background:"#D4648A", color:"#fff", border:"none", borderRadius:2, padding:"6px 13px", cursor:"pointer", fontSize:12, fontFamily:"inherit" }}>記錄</button>
                  <button onClick={() => setAdding(false)} style={{ background:"none", border:"1px solid #D5C9BB", borderRadius:2, padding:"6px 9px", cursor:"pointer", fontSize:12, color:"#8A7E72", fontFamily:"inherit" }}>取消</button>
                </div>
              </div>
            ) : (
              <button onClick={() => setAdding(true)} style={{ marginTop:4, background:"none", border:"none", cursor:"pointer", fontSize:12, color:"#D4648A", fontFamily:"inherit", padding:"5px 0" }}>
                + 新增一筆記錄
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ── Routine Block（高頻固定習慣）────────────────────────────────────────────────

function RoutineBlock({ items, lastDone, setLast, freqs }) {
  const [open, setOpen] = useState(true);
  if (!items.length) return null;

  return (
    <div style={{ border:"1px solid #D6E8E4", borderRadius:4, overflow:"hidden", marginBottom:20 }}>
      <div onClick={() => setOpen(o=>!o)}
        style={{ background:"#EEF6F4", borderBottom: open ? "1px solid #D6E8E4":"none", padding:"11px 16px", display:"flex", alignItems:"center", gap:10, cursor:"pointer", userSelect:"none" }}>
        <span style={{ color:"#5A9E8F" }}>↻</span>
        <span style={{ fontWeight:600, fontSize:14, letterSpacing:1, flex:1 }}>固定習慣</span>
        <span style={{ fontSize:11, color:"#8ABDB4" }}>每週或每兩週，不需預約</span>
        <span style={{ color:"#A0C8C0", fontSize:12, marginLeft:8 }}>{open?"▲":"▼"}</span>
      </div>

      {open && (
        <div style={{ padding:"8px 16px 4px" }}>
          {items.map(item => {
            const ld   = lastDone[item.id];
            const days = freqDays(freqs[item.id]);
            const next = ld && days ? addDays(ld, days) : null;
            const diff = next ? daysBetween(todayStr(), next) : null;
            return (
              <div key={item.id} style={{ display:"flex", alignItems:"center", gap:12, flexWrap:"wrap", padding:"9px 0", borderBottom:"1px solid #F0EDE8" }}>
                <span style={{ color:item.color }}>{item.icon}</span>
                <span style={{ flex:1, fontSize:13, minWidth:80 }}>{item.label}</span>
                <span style={{ fontSize:11, color:"#B5A898" }}>{freqs[item.id]==="weekly"?"每週":"每兩週"}</span>
                <div style={{ display:"flex", flexDirection:"column", gap:1 }}>
                  <label style={{ fontSize:10, color:"#B5A898" }}>上次</label>
                  <input type="date" value={ld||""} onChange={e => setLast(item.id, e.target.value)}
                    style={{ border:"1px solid #D5C9BB", borderRadius:2, padding:"4px 7px", fontSize:12, fontFamily:"inherit", background:"#FAF7F2", color:"#2D2A26" }} />
                </div>
                {next && (
                  <div style={{ display:"flex", flexDirection:"column", gap:1 }}>
                    <label style={{ fontSize:10, color:"#B5A898" }}>下次建議</label>
                    <span style={{ fontSize:12, fontWeight:500, padding:"4px 0",
                      color: diff<0?"#B71C1C": diff<=2?"#B7770D":"#2E7D32" }}>
                      {fmtDate(next)}
                      {diff !== null && diff <= 2 && (
                        <span style={{ marginLeft:5, fontSize:11, opacity:.8 }}>
                          {diff<0?`（過了${Math.abs(diff)}天）`: diff===0?"（今天！）":`（${diff}天後）`}
                        </span>
                      )}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Location pill ─────────────────────────────────────────────────────────────

function LocationPill({ location }) {
  if (!location) return null;
  return (
    <span style={{ fontSize:11, color:"#8A7E72", background:"#F0EDE8", borderRadius:20, padding:"2px 9px", whiteSpace:"nowrap" }}>
      📍 {location}
    </span>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────

function initFromStorage() {
  const saved = loadState();
  const defaultEnabled = {};
  const defaultFreqs   = {};
  DEFAULT_CATEGORIES.forEach(c => c.items.forEach(i => {
    defaultEnabled[i.id] = true;
    defaultFreqs[i.id]   = i.freq;
  }));
  return {
    categories: saved?.categories || DEFAULT_CATEGORIES,
    enabled:    saved?.enabled    || defaultEnabled,
    freqs:      saved?.freqs      || defaultFreqs,
    lastDone:   saved?.lastDone   || {},
    locations:  saved?.locations  || {},
    cycles:     saved?.cycles     || [],
  };
}

export default function SelfDatePlanner() {
  const init = initFromStorage();

  const [categories, setCategories] = useState(init.categories);
  const [enabled,    setEnabled]    = useState(init.enabled);
  const [freqs,      setFreqsState] = useState(init.freqs);
  const [lastDone,   setLastDoneS]  = useState(init.lastDone);
  const [locations,  setLocations]  = useState(init.locations);   // { itemId: "地點文字" }
  const [cycles,     setCyclesS]    = useState(init.cycles);
  const [view,       setView]       = useState("today");
  const [addingTo,   setAddingTo]   = useState(null);
  const [newLabel,   setNewLabel]   = useState("");
  const [newFreq,    setNewFreq]    = useState("monthly");
  const [locOpen,    setLocOpen]    = useState({});
  const [saved,      setSaved]      = useState(false); // save feedback

  // ── Persist to localStorage on every change ──
  useEffect(() => {
    saveState({ categories, enabled, freqs, lastDone, locations, cycles });
  }, [categories, enabled, freqs, lastDone, locations, cycles]);

  // ── Mutations ──
  const toggleItem  = id       => setEnabled(e  => ({...e,  [id]: !e[id]}));
  const setFreq     = (id, f)  => setFreqsState(q => ({...q, [id]: f}));
  const setLast     = (id, d)  => setLastDoneS(ld => ({...ld, [id]: d}));
  const setLocation = (id, v)  => setLocations(l  => ({...l,  [id]: v}));
  const setCycles   = fn       => setCyclesS(fn);
  const toggleLoc   = id       => setLocOpen(o => ({...o, [id]: !o[id]}));

  const addCustom = catId => {
    if (!newLabel.trim()) return;
    const nid = `c_${Date.now()}`;
    setCategories(cats => cats.map(c => c.id !== catId ? c : {
      ...c, items:[...c.items, { id:nid, label:newLabel.trim(), freq:newFreq, custom:true }]
    }));
    setEnabled(e => ({...e, [nid]:true}));
    setFreqsState(q => ({...q, [nid]:newFreq}));
    setNewLabel(""); setNewFreq("monthly"); setAddingTo(null);
  };

  const removeCustom = (catId, itemId) =>
    setCategories(cats => cats.map(c => c.id !== catId ? c : { ...c, items:c.items.filter(i => i.id !== itemId) }));

  const handleClearAll = () => {
    if (window.confirm("確定要清除所有資料重新開始嗎？")) {
      localStorage.removeItem(LS_KEY);
      window.location.reload();
    }
  };

  // ── Derived ──
  const allEnabled = categories.flatMap(cat =>
    cat.items.filter(i => enabled[i.id]).map(i => ({ ...i, color:cat.color, icon:cat.icon, catLabel:cat.label }))
  );
  const routineItems = allEnabled.filter(i => isHighFreq(freqs[i.id]));
  const planItems    = allEnabled.filter(i => !isHighFreq(freqs[i.id]));

  const urgent = planItems.filter(item => {
    const days = freqDays(freqs[item.id]);
    if (!days || !lastDone[item.id]) return false;
    return daysBetween(todayStr(), addDays(lastDone[item.id], days)) <= 7;
  }).sort((a,b) =>
    daysBetween(todayStr(), addDays(lastDone[a.id], freqDays(freqs[a.id]))) -
    daysBetween(todayStr(), addDays(lastDone[b.id], freqDays(freqs[b.id])))
  );

  const noRecord = planItems.filter(i => !lastDone[i.id] && freqs[i.id] !== "asneeded");
  const upToDate = planItems.filter(i =>
    lastDone[i.id] && freqDays(freqs[i.id]) && !urgent.find(u => u.id === i.id)
  );

  // ── Shared styles ──
  const iStyle  = { border:"1px solid #D5C9BB", borderRadius:2, padding:"4px 7px", fontSize:12, fontFamily:"inherit", background:"#FAF7F2", color:"#2D2A26" };
  const btnNav  = active => ({ padding:"7px 14px", border: active?"1.5px solid #2D2A26":"1.5px solid #D5C9BB", background:active?"#2D2A26":"transparent", color:active?"#FAF7F2":"#8A7E72", borderRadius:2, cursor:"pointer", fontSize:12, fontFamily:"inherit" });
  const secLbl  = { fontSize:10, letterSpacing:4, color:"#B5A898", marginBottom:12 };
  const cardRow = accent => ({ border:`1px solid ${accent?"#F5C6CB":"#E2D9CC"}`, borderRadius:4, padding:"11px 14px", marginBottom:8, background:accent?"#FEF8F8":"#FEFCF9", display:"flex", alignItems:"flex-start", gap:12, flexWrap:"wrap" });

  return (
    <div style={{ minHeight:"100vh", background:"#FAF7F2", fontFamily:"'Georgia','Noto Serif TC',serif", color:"#2D2A26" }}>

      {/* ── Header ── */}
      <div style={{ borderBottom:"1.5px solid #E2D9CC", padding:"20px 22px 14px" }}>
        <div style={{ fontSize:10, letterSpacing:5, color:"#B5A898", marginBottom:3 }}>Self Date Planner</div>
        <h1 style={{ margin:"0 0 14px", fontSize:22, fontWeight:400, letterSpacing:2 }}>與自己約會 ✦</h1>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
          {[["today","今日提醒"],["setup","設定項目"],["calendar","月曆視圖"]].map(([id,label]) => (
            <button key={id} onClick={() => setView(id)} style={btnNav(view===id)}>{label}</button>
          ))}
        </div>
      </div>

      <div style={{ maxWidth:860, margin:"0 auto", padding:"22px 16px" }}>

        {/* ══ TODAY ═══════════════════════════════════════════════════ */}
        {view === "today" && (
          <div>
            <PeriodTracker cycles={cycles} setCycles={setCycles} />
            <RoutineBlock items={routineItems} lastDone={lastDone} setLast={setLast} freqs={freqs} />

            {urgent.length > 0 && (
              <div style={{ marginBottom:22 }}>
                <div style={secLbl}>⚠ 即將到期 / 已過期</div>
                {urgent.map(item => {
                  const overdue = daysBetween(todayStr(), addDays(lastDone[item.id], freqDays(freqs[item.id]))) < 0;
                  return (
                    <div key={item.id} style={cardRow(overdue)}>
                      <span style={{ color:item.color, paddingTop:2 }}>{item.icon}</span>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:14, fontWeight:500 }}>{item.label}</div>
                        <div style={{ fontSize:11, color:"#B5A898", marginTop:1 }}>{item.catLabel}</div>
                        <LocationPill location={locations[item.id]} />
                      </div>
                      <Chip lastDate={lastDone[item.id]} freq={freqs[item.id]} />
                      <div style={{ display:"flex", flexDirection:"column", gap:1 }}>
                        <label style={{ fontSize:10, color:"#B5A898" }}>更新上次時間</label>
                        <input type="date" value={lastDone[item.id]||""} onChange={e => setLast(item.id, e.target.value)} style={iStyle} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {noRecord.length > 0 && (
              <div style={{ marginBottom:22 }}>
                <div style={secLbl}>尚未填入上次時間</div>
                {noRecord.map(item => (
                  <div key={item.id} style={cardRow(false)}>
                    <span style={{ color:item.color }}>{item.icon}</span>
                    <span style={{ flex:1, fontSize:13 }}>{item.label}</span>
                    <LocationPill location={locations[item.id]} />
                    <span style={{ fontSize:12, color:"#C4B8AB" }}>上次是哪天？</span>
                    <input type="date" value={lastDone[item.id]||""} onChange={e => setLast(item.id, e.target.value)} style={iStyle} />
                  </div>
                ))}
              </div>
            )}

            {upToDate.length > 0 && (
              <div>
                <div style={secLbl}>所有預約類項目</div>
                {categories.map(cat => {
                  const items = cat.items.filter(i =>
                    enabled[i.id] && !isHighFreq(freqs[i.id]) &&
                    lastDone[i.id] && freqDays(freqs[i.id]) && !urgent.find(u => u.id === i.id)
                  );
                  if (!items.length) return null;
                  return (
                    <div key={cat.id} style={{ marginBottom:16 }}>
                      <div style={{ fontSize:11, color:cat.color, letterSpacing:2, marginBottom:7 }}>{cat.icon} {cat.label}</div>
                      {items.map(item => (
                        <div key={item.id} style={{ ...cardRow(false), padding:"8px 12px", marginBottom:6 }}>
                          <span style={{ flex:1, fontSize:13 }}>{item.label}</span>
                          <LocationPill location={locations[item.id]} />
                          <span style={{ fontSize:11, color:"#C4B8AB" }}>上次：{fmtDate(lastDone[item.id])}</span>
                          <Chip lastDate={lastDone[item.id]} freq={freqs[item.id]} />
                          <input type="date" value={lastDone[item.id]} onChange={e => setLast(item.id, e.target.value)} style={iStyle} />
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}

            {routineItems.length===0 && urgent.length===0 && noRecord.length===0 && upToDate.length===0 && (
              <p style={{ color:"#B5A898", fontSize:13, lineHeight:2 }}>
                請先到「設定項目」勾選並填入上次時間，這裡就會自動追蹤下次建議日期。
              </p>
            )}
          </div>
        )}

        {/* ══ SETUP ════════════════════════════════════════════════════ */}
        {view === "setup" && (
          <div>
            <p style={{ color:"#8A7E72", fontSize:13, marginBottom:22, lineHeight:1.9 }}>
              勾選項目、設定頻率、填入上次時間。可加地點方便安排同天行程。
            </p>

            {categories.map(cat => (
              <div key={cat.id} style={{ marginBottom:18, border:"1px solid #E2D9CC", borderRadius:4, overflow:"hidden" }}>
                <div style={{ background:cat.color+"1A", borderBottom:"1px solid #E2D9CC", padding:"10px 15px", display:"flex", alignItems:"center", gap:9 }}>
                  <span style={{ color:cat.color }}>{cat.icon}</span>
                  <span style={{ fontWeight:600, fontSize:13, letterSpacing:1 }}>{cat.label}</span>
                </div>

                {cat.items.map(item => (
                  <div key={item.id} style={{ borderBottom:"1px solid #F0E9DF", background:enabled[item.id]?"#FEFCF9":"#F6F3EF", opacity:enabled[item.id]?1:0.5, transition:"opacity .2s" }}>
                    <div style={{ padding:"9px 15px", display:"flex", alignItems:"center", gap:9, flexWrap:"wrap" }}>
                      {/* Checkbox */}
                      <div onClick={() => toggleItem(item.id)} style={{
                        width:18, height:18, borderRadius:2, cursor:"pointer", flexShrink:0,
                        border:enabled[item.id]?`2px solid ${cat.color}`:"2px solid #D5C9BB",
                        background:enabled[item.id]?cat.color:"transparent",
                        display:"flex", alignItems:"center", justifyContent:"center",
                      }}>
                        {enabled[item.id] && <span style={{ color:"#fff", fontSize:11 }}>✓</span>}
                      </div>

                      <span style={{ flex:1, fontSize:13, minWidth:80 }}>{item.label}</span>

                      <select value={freqs[item.id]} onChange={e => setFreq(item.id, e.target.value)} disabled={!enabled[item.id]}
                        style={{ ...iStyle, cursor:"pointer" }}>
                        {FREQ_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>

                      <div style={{ display:"flex", flexDirection:"column", gap:1 }}>
                        <label style={{ fontSize:10, color:"#B5A898" }}>上次時間</label>
                        <input type="date" value={lastDone[item.id]||""} onChange={e => setLast(item.id, e.target.value)}
                          disabled={!enabled[item.id]} style={iStyle} />
                      </div>

                      {lastDone[item.id] && <Chip lastDate={lastDone[item.id]} freq={freqs[item.id]} />}

                      {/* 地點按鈕：只有非高頻才有地點（不需預約的不用填） */}
                      {!isHighFreq(freqs[item.id]) && enabled[item.id] && (
                        <button onClick={() => toggleLoc(item.id)} style={{
                          background:locOpen[item.id]?"#F0EDE8":"none",
                          border:"1px solid #D5C9BB", borderRadius:2, padding:"3px 9px",
                          cursor:"pointer", fontSize:11, color:"#8A7E72", fontFamily:"inherit", whiteSpace:"nowrap",
                        }}>
                          {locations[item.id] ? "📍 已填" : "＋ 地點"}
                        </button>
                      )}

                      {item.custom && (
                        <button onClick={() => removeCustom(cat.id, item.id)}
                          style={{ background:"none", border:"none", color:"#C4A89A", cursor:"pointer", fontSize:16 }}>×</button>
                      )}
                    </div>

                    {/* 地點輸入欄（展開） */}
                    {locOpen[item.id] && !isHighFreq(freqs[item.id]) && (
                      <div style={{ padding:"0 15px 11px 42px", display:"flex", gap:8, alignItems:"flex-end" }}>
                        <div style={{ display:"flex", flexDirection:"column", gap:3, flex:1, maxWidth:280 }}>
                          <label style={{ fontSize:10, color:"#B5A898" }}>地點／區域</label>
                          <input value={locations[item.id]||""} onChange={e => setLocation(item.id, e.target.value)}
                            placeholder="例：汐止、南京東路"
                            style={{ ...iStyle, fontSize:12 }} />
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {addingTo === cat.id ? (
                  <div style={{ padding:"10px 15px", background:"#F5F0EA", display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                    <input autoFocus value={newLabel} onChange={e => setNewLabel(e.target.value)}
                      onKeyDown={e => e.key==="Enter" && addCustom(cat.id)}
                      placeholder="輸入項目名稱..."
                      style={{ ...iStyle, flex:1, minWidth:110 }} />
                    <select value={newFreq} onChange={e => setNewFreq(e.target.value)} style={{ ...iStyle, cursor:"pointer" }}>
                      {FREQ_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    <button onClick={() => addCustom(cat.id)}
                      style={{ background:cat.color, color:"#fff", border:"none", borderRadius:2, padding:"5px 11px", cursor:"pointer", fontSize:12, fontFamily:"inherit" }}>新增</button>
                    <button onClick={() => { setAddingTo(null); setNewLabel(""); }}
                      style={{ background:"none", border:"1px solid #D5C9BB", borderRadius:2, padding:"5px 9px", cursor:"pointer", fontSize:12, color:"#8A7E72", fontFamily:"inherit" }}>取消</button>
                  </div>
                ) : (
                  <button onClick={() => setAddingTo(cat.id)}
                    style={{ display:"block", width:"100%", padding:"8px 15px", textAlign:"left", background:"none", border:"none", cursor:"pointer", fontSize:12, color:cat.color, fontFamily:"inherit" }}>
                    + 新增自訂項目
                  </button>
                )}
              </div>
            ))}

            <div style={{ padding:"12px 15px", background:"#F0E9DF", borderRadius:4, display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:10 }}>
              <span style={{ fontSize:13, color:"#5A5248" }}>已啟用 <strong>{Object.values(enabled).filter(Boolean).length}</strong> 個項目・資料自動儲存 ✓</span>
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={handleClearAll}
                  style={{ background:"none", border:"1px solid #D5C9BB", borderRadius:2, padding:"7px 12px", cursor:"pointer", fontSize:12, color:"#C4A89A", fontFamily:"inherit" }}>
                  清除資料
                </button>
                <button onClick={() => setView("today")}
                  style={{ background:"#2D2A26", color:"#FAF7F2", border:"none", borderRadius:2, padding:"8px 17px", cursor:"pointer", fontSize:13, fontFamily:"inherit" }}>
                  查看提醒 →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ══ CALENDAR ═════════════════════════════════════════════════ */}
        {view === "calendar" && (
          <div>
            <p style={{ color:"#8A7E72", fontSize:13, marginBottom:20, lineHeight:1.9 }}>
              根據上次時間與頻率，推算今年各月份建議安排。每週固定習慣不在此顯示。
            </p>

            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(238px, 1fr))", gap:11 }}>
              {MONTHS.map((month, mi) => {
                const thisYear   = new Date().getFullYear();
                const monthStart = new Date(thisYear, mi, 1);
                const monthEnd   = new Date(thisYear, mi+1, 0);
                const entries    = [];

                categories.forEach(cat => {
                  cat.items.forEach(item => {
                    if (!enabled[item.id]) return;
                    if (isHighFreq(freqs[item.id])) return; // ② 高頻不出現在月曆
                    const days = freqDays(freqs[item.id]);
                    if (!days || !lastDone[item.id]) return;
                    let check  = new Date(addDays(lastDone[item.id], days));
                    let safety = 0;
                    while (check <= monthEnd && safety++ < 60) {
                      if (check >= monthStart) {
                        entries.push({ label:item.label, color:cat.color, icon:cat.icon, day:check.getDate(), location:locations[item.id] });
                      }
                      if (days >= 90) break;
                      check = new Date(addDays(check.toISOString().slice(0,10), days));
                    }
                  });
                });

                entries.sort((a,b) => a.day - b.day);

                return (
                  <div key={mi} style={{ border:"1px solid #E2D9CC", borderRadius:4, overflow:"hidden" }}>
                    <div style={{ background:"#2D2A26", color:"#FAF7F2", padding:"8px 13px", fontSize:13, letterSpacing:2 }}>{month}</div>
                    <div style={{ padding:"9px 11px", minHeight:50, background:"#FEFCF9" }}>
                      {entries.length === 0 ? (
                        <span style={{ color:"#D5C9BB", fontSize:12 }}>暫無排程</span>
                      ) : entries.map((e,i) => (
                        <div key={i} style={{ marginBottom:6 }}>
                          <div style={{ display:"flex", alignItems:"center", gap:5, fontSize:12 }}>
                            <span style={{ color:e.color, fontSize:10 }}>{e.icon}</span>
                            <span style={{ flex:1, color:"#3D3A36" }}>{e.label}</span>
                            <span style={{ color:"#C4B8AB" }}>{mi+1}/{e.day}</span>
                          </div>
                          {e.location && (
                            <div style={{ fontSize:10, color:"#B5A898", paddingLeft:15, marginTop:1 }}>📍 {e.location}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {noRecord.length > 0 && (
              <div style={{ marginTop:16, padding:"11px 14px", background:"#F9F5EF", border:"1px solid #E2D9CC", borderRadius:4, fontSize:12, color:"#8A7E72" }}>
                💡 還有 {noRecord.length} 個項目未填上次時間，請到「設定項目」補齊，月曆才能完整推算。
              </div>
            )}
          </div>
        )}

      </div>

      {/* ── Footer ── */}
      <div style={{ textAlign:"center", padding:"24px 0 32px", fontSize:11, color:"#C4B8AB", letterSpacing:2 }}>
        與自己約會 · 資料儲存在你的裝置上
      </div>
    </div>
  );
}
