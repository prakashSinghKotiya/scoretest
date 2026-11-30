const DATA_URL = "stats.json";
const STORE_KEY = "streetCricketProfile";

//helper 
function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;   // textContent = safe
  if (cls) e.className = cls;
  return e;
}


function isScore(v) {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

//local storage 
function loadProfile() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)); }
  catch (e) { return null; }
}
function saveProfile(p) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(p)); } catch (e) {}
}
function clearProfile() {
  try { localStorage.removeItem(STORE_KEY); } catch (e) {}
}

//table calculation
function computeTable(teams, matches) {
  const stats = {};
  teams.forEach(name => {
    stats[name] = { name, p: 0, w: 0, l: 0, t: 0, pts: 0, scored: 0, conceded: 0 };
  });

  matches.forEach(m => {
    const a = stats[m.teamA], b = stats[m.teamB];
    if (!a || !b || a === b) return;                      // unknown team: skip
    if (!isScore(m.scoreA) || !isScore(m.scoreB)) return; // no data: skip

    a.p++; b.p++;
    a.scored += m.scoreA; a.conceded += m.scoreB;
    b.scored += m.scoreB; b.conceded += m.scoreA;

    if (m.scoreA > m.scoreB)      { a.w++; a.pts += 2; b.l++; }
    else if (m.scoreA < m.scoreB) { b.w++; b.pts += 2; a.l++; }
    else                          { a.t++; b.t++; a.pts++; b.pts++; }
  });

  const rows = Object.values(stats);
  rows.forEach(r => { r.rd = r.scored - r.conceded; });

  rows.sort((x, y) =>
    (y.p > 0) - (x.p > 0) ||          // teams with no data go last
    y.pts - x.pts ||                  // 1. points
    y.rd - x.rd ||                    // 2. run difference
    x.name.localeCompare(y.name)      // 3. name A-Z
  );
  return rows;
}


function renderTable(rows, favourite) {
  const body = document.getElementById("table-body");
  body.replaceChildren();
  rows.forEach((r, i) => {
    const tr = el("tr");
    if (r.name === favourite) tr.className = "fav";

    if (r.p === 0) {
      tr.append(el("td", "-"), el("td", r.name, "left"));
      const td = el("td", "no data", "nodata");
      td.colSpan = 6;
      tr.append(td);
    } else {
      const rd = (r.rd > 0 ? "+" : "") + r.rd;
      tr.append(el("td", String(i + 1)), el("td", r.name, "left"),
        el("td", r.p), el("td", r.w), el("td", r.l),
        el("td", r.t), el("td", r.pts), el("td", rd));
    }
    body.append(tr);
  });
}

function renderMatches(matches) {
  const ul = document.getElementById("matches");
  ul.replaceChildren();
  matches.forEach(m => {
    const li = el("li");
    li.append(el("div", m.date || "", "date"));

    [[m.teamA, m.scoreA], [m.teamB, m.scoreB]].forEach(([team, score]) => {
      const line = el("div", undefined, "line");
      line.append(el("span", team),
        el("strong", isScore(score) ? String(score) : "-"));
      li.append(line);
    });

    if (!isScore(m.scoreA) || !isScore(m.scoreB)) {
      li.append(el("span", "no data (not counted)", "badge"));
    }
    ul.append(li);
  });
}

/* ---------- popup (2 steps) ---------- */
function askProfile(teams) {
  return new Promise(resolve => {
    const dlg = document.getElementById("welcome");
    const f1 = document.getElementById("step1");
    const f2 = document.getElementById("step2");
    const nick = document.getElementById("nick");
    const fav = document.getElementById("fav");

    fav.replaceChildren();
    teams.forEach(t => fav.append(new Option(t, t)));

    f1.hidden = false; f2.hidden = true; nick.value = "";
    dlg.addEventListener("cancel", e => e.preventDefault()); // Esc can't skip

    f1.onsubmit = e => {
      e.preventDefault();
      if (!nick.value.trim()) return;
      f1.hidden = true; f2.hidden = false; fav.focus();
    };
    f2.onsubmit = e => {
      e.preventDefault();
      dlg.close();
      resolve({ nickname: nick.value.trim(), team: fav.value });
    };
    dlg.showModal();
    nick.focus();
  });
}

//start

async function start(){


    const error = document.getElementById("error");
    let data 
    try{
      const res  = await fetch(DATA_URL, { cache: "no-store"})

      if(!res.ok) throw new Error("HTTP " + res.status)

    data = await res.json()
    if(!Array.isArray(data.teams) || !Array.isArray(data.matches)){
      throw new Error("JSON needs 'teams' and 'matches' arrays")
    } } catch(e){
     error.textContent = " Value not found :" + e.message 
    error.hidden = false
      return
    }

    if(data.tournament){
      document.getElementById("title").textContent = data.tournament
      document.title = data.tournament
    }

    renderMatches(data.matches)

    let  profile = loadProfile()
    if(!profile || !data.teams.includes(profile.team)){
      profile =   await askProfile(data.teams)
      saveProfile(profile)
    }

    
    document.getElementById("greeting").textContent =  `WECOME :${profile.nickname}  YOUR-FAV-TEAM :${profile.team}`
    renderTable(computeTable(data.teams , data.matches) , profile.team)

  


    }

document.getElementById("reset").addEventListener("click", () => {
  clearProfile();
  location.reload();
});

start();