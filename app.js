const $ = (s) => document.querySelector(s),
  main = $("main"),
  I = (n) => icons[n] || "",
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  mix = (a) => {
    a = [...a];
    for (let i = a.length - 1; i; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },
  esc = (s) =>
    s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;"),
  pad = (n) => String(n).padStart(2, "0");
const items = raw
  .trim()
  .split("\n\n")
  .map((s, i) => {
    let [h, ...r] = s.split("\n"),
      [title, lead] = h.split("|"),
      events = r.slice(0, 4).map((x) => x.match(/^(\d+) (.*?)\|(.*)/).slice(1)),
      terms = r[4].split(";").map((x) => x.split("=")),
      [ask, answer] = r[5].split("|");
    return {
      n: i + 1,
      title,
      lead,
      events,
      terms,
      ask,
      answer,
      myth: r[6],
      example: cases[i],
      s: s + cases[i],
      icon: "scroll-text globe users ship swords church castle crown landmark castle crown swords scale crown history users swords factory landmark church globe pen-line ship compass crown scroll-text swords crown landmark scale swords users scroll-text ship globe scale compass pen-line".split(
        " ",
      )[i],
    };
  });
let db = JSON.parse(
  localStorage.getItem("letopis1") ||
    '{"done":[],"stars":[],"scores":{},"bad":[],"due":{},"draft":{}}',
);
db.visited ??= [];
db.history ??= [];
const save = () => localStorage.setItem("letopis1", JSON.stringify(db)),
  B = (label, fn, cl = "", attrs = "") =>
    `<button class="${cl}" onclick="${fn}" ${attrs}>${label}</button>`,
  go = (h) => (location.hash = h),
  link = (s, h, c = "") => `<a class="${c}" href="#${h}">${s}</a>`,
  back = (s = "Все билеты", h = "home") => link(I("arrow-left") + s, h, "back"),
  chip = (n) => "Билет " + pad(n);
let filter = "Все",
  query = "",
  t,
  view,
  tab,
  stack,
  idx,
  quiz,
  points,
  wrong,
  tick,
  secs,
  run,
  card,
  deck,
  scope = 0,
  mode;
const nav = [
  ["home", "library", "Билеты"],
  ["tests", "list-checks", "Тесты"],
  ["cards", "layers", "Карточки"],
  ["exam", "graduation-cap", "Зачёт"],
];
function topbar() {
  document.documentElement.classList.toggle("dark", !!db.dark);
  $("header").innerHTML =
    `<div class="wrap">${link("<b>" + I("feather") + "</b>Летопись", "home", "logo")}<nav>${nav.map(([h, i, s]) => link(I(i) + s, h, view == h || (h == "home" && view == "topic") || (h == "tests" && view == "quiz") ? "on" : "")).join("")}</nav>${B(I(db.dark ? "sun" : "moon"), "db.dark=!db.dark;save();topbar()", "icon", 'aria-label="Сменить тему"')}</div>`;
}
function render() {
  clearInterval(tick);
  run = false;
  let [v, n, a] = location.hash.slice(1).split("/");
  view = v || "home";
  t = items[+n - 1];
  tab = a || "short";
  topbar();
  main.className = view == "home" ? "" : "inner";
  if (view === "topic" && t) {
    if (!db.visited.includes(t.n)) db.visited.push(t.n);
    db.read = {
      n: t.n,
      tab: ["short", "simple", "long", "oral"].includes(tab) ? tab : "short",
    };
    save();
  }
  if (view == "stats") stats();
  else if (view == "topic" && t) topic();
  else if (view == "tests") tests();
  else if (view == "quiz") start(n);
  else if (view == "cards") cards(+n || 0);
  else if (view == "exam") exam();
  else if (view == "sources") sources();
  else home();
  scrollTo(0, 0);
}
function studyButton(n, compact = false) {
  const done = db.done.includes(n);
  const title = done ? "Снять отметку" : "Отметить изученным";
  return B(
    I(done ? "circle-check" : "check") +
      (done ? "Изучено" : compact ? "Изучил" : title),
    `markStudied(${n})`,
    "btn study",
    `data-ticket="${n}" title="${title}" aria-label="${title}, билет ${n}" aria-pressed="${done}"`,
  );
}
function markStudied(n) {
  toggle("done", n);
  if (
    db.done.includes(n) &&
    (view === "topic" || db.done.length === items.length)
  )
    celebrate();
  if (view === "topic") {
    document
      .querySelectorAll(".study")
      .forEach((el) => (el.outerHTML = studyButton(n)));
    $("#summary").innerHTML = summary();
  } else {
    list();
    document
      .querySelector(`.study[data-ticket="${n}"]`)
      ?.focus({ preventScroll: true });
  }
}
function summary() {
  const count = db.done.length,
    total = items.length;
  return `<div class="summary">
    <div><div class="between"><strong>Изучено ${count} из ${total}</strong><b>${Math.round((count * 100) / total)}%</b></div>
    <progress aria-label="Изучено билетов" value="${count}" max="${total}"></progress></div>
    <small>${count === total ? "Все билеты изучены!" : "Осталось изучить · " + (total - count)}</small>
    ${view === "stats" ? "" : link(I("history") + "Статистика", "stats", "statsLink")}
  </div>`;
}
function stats() {
  const scores = Object.values(db.scores);
  const average = scores.length
    ? Math.round(
        (scores.reduce((a, b) => a + b, 0) * 100) / (15 * scores.length),
      ) + "%"
    : "—";
  const recent = db.history.slice(-8).reverse();
  const next = items.find((x) => !db.done.includes(x.n));
  main.innerHTML =
    back() +
    "<h1>Статистика подготовки</h1>" +
    summary() +
    `<div class="metrics">
   <div><strong>${scores.length} из 38</strong><small>Тесты по билетам</small></div>
   <div><strong>${average}</strong><small>Средний результат</small></div>
   <div><strong>${db.bad.length}</strong><small>Вопросы с ошибками</small></div>
  </div><small>Средний результат рассчитан по последнему полному тесту каждого пройденного билета. Отметку «Изучено» ставишь ты.</small>
  <div class="actions">
  ${db.read ? link("Продолжить · " + chip(db.read.n), "topic/" + db.read.n + "/" + db.read.tab, "primary") : next ? link("Начать · " + chip(next.n), "topic/" + next.n, "primary") : ""}
  ${db.bad.length ? link("Повторить ошибки", "quiz/errors", "btn") : link("Пройти тест", "tests", "btn")}
  </div>
  <h2>Прогресс по темам</h2>
  <div class="legend"><span>Изучено</span><span>В работе</span><span>Не начато</span></div>
  ${[
    [1, 9, "Введение и Русь"],
    [10, 17, "Московское государство и Смута"],
    [18, 22, "Россия XVII века и культура"],
    [23, 29, "XVIII век"],
    [30, 38, "XIX век"],
  ]
    .map(([lo, hi, title]) => {
      const group = items.slice(lo - 1, hi),
        done = group.filter((o) => db.done.includes(o.n)).length;
      return `<section class="period"><div class="between"><b>${title}</b><small>${done} из ${group.length}</small></div>
    <div class="numbers">${group
      .map(({ n, title }) => {
        const state = db.done.includes(n)
          ? "done"
          : db.visited.includes(n) || n in db.scores
            ? "seen"
            : "new";
        const label =
          chip(n) +
          ". " +
          title +
          ". " +
          { done: "Изучено", seen: "В работе", new: "Не начато" }[state];
        return `<a href="#topic/${n}" class="${state}" title="${label}" aria-label="${label}">${pad(n)}</a>`;
      })
      .join("")}</div></section>`;
    })
    .join("")}
  <h2>Последние тесты по билетам</h2>
  ${recent.length ? recent.map(({ n, score, at }) => link(`<span>${chip(n)} · ${items[n - 1].title}<br><small>${new Date(at).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" })}</small></span><b>${score}/15</b>`, "topic/" + n, "row")).join("") : "<p>Здесь появятся новые попытки после прохождения всех 15 вопросов билета.</p>"}
  <small>Данные хранятся на этом устройстве. Очистка данных сайта удалит прогресс.</small>`;
}

function home() {
  main.innerHTML = `<section class="hero"><div><div class="meta">Подготовка к зачёту <i></i> I семестр</div><h1>История России</h1><p>38 билетов от Древней Руси до конца XIX века</p><div class="actions">${B(I("shuffle") + "Случайный билет", 'go("exam/"+pick(items).n)'.replaceAll('"', "'"), "primary")}${link(I("calendar-days") + "Тренировать даты", "quiz/dates", "btn")}</div></div></section>
<div id="summary" aria-live="polite"></div><div class="between catalog"><h2>Билеты</h2><label>${I("search")}<input type="search" placeholder="Поиск по темам и датам" aria-label="Поиск по темам и датам"></label></div>
<div class="between tools"><div id="filters"></div></div><div id="list"></div>`;
  $("input").value = query;
  $("input").oninput = (e) => {
    query = e.target.value;
    list();
  };
  list();
}
const norm = (s) =>
  s.toLowerCase().trim().replaceAll("ё", "е").replace(/\s+/g, " ");
function list() {
  $("#summary").innerHTML = summary();
  $("#filters").innerHTML = ["Все", "Не изучены", "Изучены", "Избранное"]
    .map((f) =>
      B(
        (f == "Избранное" ? I("bookmark") : "") + f,
        `filter='${f}';list()`,
        filter == f ? "selected" : "",
      ),
    )
    .join("");
  $("#list").innerHTML =
    items
      .filter(
        ({ n, s }) =>
          (filter == "Все" ||
            (filter == "Избранное"
              ? db.stars.includes(n)
              : db.done.includes(n) == (filter == "Изучены"))) &&
          norm(n + " " + s).includes(norm(query)),
      )
      .map(
        ({ n, icon, title }) =>
          `<article>${link(`<b class="tile">${I(db.done.includes(n) ? "circle-check" : icon)}</b><div><small>${chip(n)}${n in db.scores ? " · Тест " + db.scores[n] + "/15" : ""}</small><h3>${title}</h3></div>`, "topic/" + n)}${studyButton(n, true)}${star(n, "list()")}${link(I("chevron-right"), "topic/" + n, "arrow")}</article>`,
      )
      .join("") || "<p>Здесь пока нет билетов. Измени фильтр или запрос.</p>";
}
function toggle(k, n) {
  db[k] = db[k].includes(n) ? db[k].filter((x) => x != n) : [...db[k], n];
  save();
}
function star(n, after) {
  return B(
    I("bookmark"),
    `toggle('stars',${n});${after}`,
    "icon " + (db.stars.includes(n) ? "marked" : ""),
    'aria-label="Избранное, билет ' +
      n +
      '" aria-pressed="' +
      db.stars.includes(n) +
      '"',
  );
}
const maps = {
  3: ["Балтика", "Ладога", "Новгород", "Смоленск", "Киев", "Чёрное море"],
  5: ["Балтика", "Ладога", "Новгород", "Смоленск", "Киев", "Чёрное море"],
  24: ["Швеция", "Финляндия", "Выборг", "Нарва", "Петербург", "Новгород"],
  31: ["Неман", "Смоленск", "Бородино", "Москва", "Тарутино", "Малоярославец"],
};
function map(n) {
  if (!maps[n]) return "";
  let pts =
    n == 31
      ? [
          [45, 70],
          [163, 110],
          [285, 90],
          [385, 57],
          [364, 172],
          [236, 200],
        ]
      : n == 24
        ? [
            [60, 80],
            [190, 35],
            [280, 89],
            [202, 166],
            [359, 135],
            [387, 214],
          ]
        : [
            [72, 30],
            [284, 51],
            [203, 94],
            [250, 146],
            [131, 192],
            [161, 246],
          ];
  return `<figure><b>${n == 31 ? "Движение армий в 1812 году" : n == 24 ? "Восточная Балтика" : "От Балтики к Чёрному морю"}</b><svg viewBox="0 0 470 275" class="map"><path fill="#73b3fc55" d="${n == 24 ? "M0 0H120L95 135L190 109L360 135L245 145L135 206L105 275H0Z" : n == 31 ? "M20 0L42 70L10 180L0 275H0Z" : "M0 0H160L120 60L0 88ZM0 227L190 212L375 275H0Z"}"/>${n == 24 ? "" : `<polyline points="${pts.join(" ")}" fill="none" stroke="#548bea" stroke-width="3" stroke-dasharray="6 4"/>`}${pts.map(([x, y], j) => `<circle cx="${x}" cy="${y}" r="5" fill="#326eef"/><text x="${x}" y="${y - 11}" text-anchor="middle" fill="currentColor">${n == 24 ? "" : j + 1 + ". "}${maps[n][j]}</text>`).join("")}</svg><small>Карта-схема без масштаба${n == 31 ? " · 1–4 наступление французов, 4–5 манёвр Кутузова, 6 встреча армий" : ""}</small></figure>`;
}
function terms(t) {
  return t.terms.map(([a, b]) => `<p><b>${a}</b> — ${b}.</p>`).join("");
}
function extra(t) {
  let related = [
    "4.1 9.2",
    "5.0 37.0",
    "5.1 7.1",
    "3.1 5.0",
    "4.1 6.0",
    "9.1 7.0",
    "5.2 9.2",
    "10.0 13.1",
    "6.2 7.1",
    "8.3 13.0",
    "12.2 13.2",
    "11.3 14.2",
    "11.1 18.1",
    "13.3 15.1",
    "16.1 17.1",
    "15.1 17.0",
    "16.3 19.0",
    "19.2 20.3",
    "18.0 20.2",
    "19.2 22.2",
    "17.3 24.0",
    "20.1 29.0",
    "24.1 25.0",
    "21.0 23.0",
    "23.2 27.0",
    "29.3 27.1",
    "26.2 28.2",
    "25.3 30.0",
    "23.2 26.1",
    "31.0 32.0",
    "30.1 35.0",
    "30.3 33.0",
    "32.3 34.3",
    "31.3 36.0",
    "31.3 36.0",
    "34.3 38.2",
    "34.3 35.3",
    "33.3 36.1",
  ][t.n - 1];
  return related
    .split(" ")
    .map((x) => {
      let [n, j] = x.split("."),
        [y, h, p] = items[n - 1].events[j];
      return `<p><b>${y} · ${h}.</b> ${p} ${link("Билет " + n, "topic/" + n + "/long")}</p>`;
    })
    .join("");
}
function simpleLesson(n) {
  const [cue, ...paragraphs] = simpleStories[n - 1];
  return `<div class="reading">
    <section class="cue">
      <small>Подсказка для пересказа</small>
      <p>${cue}</p>
      <button class="btn" aria-expanded="true" aria-controls="story" onclick="toggleStory(this)">Скрыть текст и пересказать</button>
    </section>
    <div id="story">${paragraphs.map((p) => "<p>" + p + "</p>").join("")}</div>
  </div>`;
}
function toggleStory(button) {
  const story = $("#story");
  story.hidden = !story.hidden;
  button.setAttribute("aria-expanded", String(!story.hidden));
  button.textContent = story.hidden
    ? "Показать текст"
    : "Скрыть текст и пересказать";
}
function lesson(t, kind) {
  if (kind === "simple") return simpleLesson(t.n);
  const { n, events, lead, example, ask, answer, myth } = t;
  let compact = kind == "short",
    oral = kind == "oral";
  return `<div class="reading">${oral ? "<h2>План выступления на 8 минут</h2><p>Это опорный текст. Разверни каждый пункт своими словами, объясни термины и приведи пример. При чтении вслух текст займёт меньше 8 минут.</p><ol>" + ["0:00–0:45 · Ввести тему и назвать главный тезис", ...events.map((e, j) => ["0:45", "2:00", "3:15", "4:30"][j] + " · " + e[1]), "5:45 · Разобрать пример и связать с эпохой", "7:15 · Сделать вывод и ответить на уточнение"].map((s) => "<li>" + s + "</li>").join("") + "</ol><h2>Пример ответа</h2>" : ""}
<p class="lead">${lead}</p>${events.map(([y, h, p]) => (oral ? `<p><b>${y} · ${h}.</b> ${p}</p>` : `<section class="event"><b>${y}</b><div><h3>${h}</h3>${compact ? "" : "<p>" + p + "</p>"}</div></section>`)).join("")}
${compact ? "" : map(n) + "<h2>Пример для разбора</h2><p>" + example + "</p>"}
<h2>${oral ? "Что пояснить по ходу ответа" : "Имена и понятия"}</h2>${terms(t)}
${compact ? "" : "<details " + (oral ? "open" : "") + "><summary>Связи с другими темами</summary>" + extra(t) + "</details>"}
<h2>Дополнительный вопрос</h2><b>${ask}</b><p>${answer}</p><details ${oral ? "open" : ""}><summary>Найди ошибку в утверждении</summary><p>«${myth}»</p><p>Это неверно. ${fix(t)}</p></details>${oral ? "<h2>Вывод</h2><p>" + lead + "</p>" : ""}</div>`;
}
function fix(t) {
  return corrections[t.n - 1];
}
function topic() {
  let n = t.n;
  main.innerHTML = `<div class="between">${back()}${star(n, "topic()")}</div><div class="between"><small>${chip(n)}</small>${studyButton(n)}</div><h1>${t.title}</h1><div class="tabs">${[
    ["short", "Кратко"],
    ["simple", "Простыми словами"],
    ["long", "Подробно"],
    ["oral", "Устный ответ"],
  ]
    .map(([a, s]) =>
      link(s, "topic/" + n + "/" + a, a == tab ? "selected" : ""),
    )
    .join("")}</div>
${lesson(t, tab)}<div id="summary" aria-live="polite">${summary()}</div><div class="actions">${studyButton(n)}${link("Тест · 15 вопросов", "quiz/" + n, "primary")}${link("Карточки", "cards/" + n, "btn")}${link("Репетиция и DeepSeek", "exam/" + n, "btn")}</div>${n < 38 ? link("Следующий билет " + I("arrow-right"), "topic/" + (n + 1) + (tab === "simple" ? "/simple" : ""), "back") : back()}`;
}
function questions(o) {
  const { n, events: e, terms: r, ask, answer, myth } = o,
    years = e.map((x) => x[0]),
    words = r.map((x) => x[0]),
    options = e.map((x) => x[1]);
  let qs = e.map(([a, h, p], i) => ({
    q: "В каком году? " + h,
    a,
    p,
    opts: i % 2 ? null : years,
  }));
  r.forEach(([a, h], j) =>
    qs.push({
      q: h,
      a,
      p:
        a +
        " — " +
        h +
        ". " +
        (e.find((x) =>
          x[2].toLowerCase().includes(a.toLowerCase().slice(0, -1)),
        )?.[2] || o.lead),
      opts: j == 1 ? words : null,
    }),
  );
  qs.push(
    {
      q: "Расположи события от раннего к позднему",
      rows: years,
      choices: options,
      order: true,
    },
    { q: "Сопоставь события и годы", rows: options, choices: years },
    { q: "Подбери имена и понятия", rows: r.map((x) => x[1]), choices: words },
    {
      q: "Выбери два верных соответствия",
      opts: mix(e.map(([y, h], j) => h + " — " + years[j < 2 ? j : 5 - j])),
      a: e.slice(0, 2).map(([y, h]) => h + " — " + y),
      multi: true,
      p: e.map(([y, h]) => y + " — " + h).join("<br>"),
    },
    {
      q:
        "Заполни пропуск в хронологии. " +
        e.map(([y, h], j) => (j == 2 ? "___ (" + h + ")" : y)).join(" → "),
      a: years[2],
      p: e[2][2],
    },
    {
      q: "Какое утверждение содержит ошибку?",
      opts: [myth, e[0][2].split(". ")[0] + ".", e[2][2].split(". ")[0] + "."],
      a: myth,
      p: fix(o),
    },
    {
      q: "Какое событие произошло в " + years[3] + " году?",
      opts: options,
      a: options[3],
      p: e[3][2],
    },
    { q: ask, a: answer, essay: true, p: o.example },
  );
  return qs.map((v, j) => ({ ...v, id: n + "-" + j, n }));
}
const all = items.flatMap(questions);
function tests() {
  main.innerHTML = `<h1>Тесты</h1><p>15 заданий на билет. После каждого ответа можно посмотреть объяснение.</p><div class="actions">${link(I("calendar-days") + "Даты · 15 вопросов", "quiz/dates", "primary")}${link("Вперемешку", "quiz/mix", "btn")}${db.bad.length ? link("Мои ошибки · " + db.bad.length, "quiz/errors", "btn") : ""}</div>${items.map((o) => link(`<b>${pad(o.n)}</b><span>${o.title}</span><small>${o.n in db.scores ? db.scores[o.n] + "/15" : ""}</small>${I("chevron-right")}`, "quiz/" + o.n, "row")).join("")}`;
}
function start(m) {
  mode = m;
  stack =
    m == "dates"
      ? mix(all.filter((o) => +o.id.split("-")[1] < 4)).slice(0, 15)
      : m == "errors"
        ? all.filter((o) => db.bad.includes(o.id))
        : m == "mix"
          ? mix(all).slice(0, 15)
          : all.filter((o) => o.n == m);
  idx = points = 0;
  wrong = [];
  if (!stack.length) return go("tests");
  question();
}
function question() {
  if (idx >= stack.length) {
    if (!wrong.length) celebrate();
    main.innerHTML =
      back("Все тесты", "tests") +
      "<h1>Результат · " +
      points +
      " из " +
      stack.length +
      '</h1><div class="actions">' +
      B("Пройти снова", "start(mode)", "primary") +
      (wrong.length
        ? B(
            "Повторить ошибки",
            "stack=wrong;wrong=[];points=idx=0;mode=null;question()",
            "btn",
          )
        : "") +
      "</div>" +
      wrong
        .map((o) =>
          link(chip(o.n) + " · " + o.q, "topic/" + o.n + "/long", "row"),
        )
        .join("");
    if (!mode)
      $("main .primary").onclick = () => {
        points = idx = 0;
        wrong = [];
        question();
      };
    return;
  }
  let o = (quiz = stack[idx]),
    choices = o.choices && mix(o.choices);
  if (choices && choices.join() == o.choices.join()) choices.reverse();
  let field = o.rows
    ? o.order
      ? choices
          .map((x, j) => B(x, "orderPick(this)", "choice", 'type="button"'))
          .join("")
      : mix(o.rows)
          .map(
            (x) =>
              `<label class="pair">${x}<select required data-k="${o.rows.indexOf(x)}"><option value="">Выбери ответ</option>${choices.map((c) => "<option>" + c + "</option>").join("")}</select></label>`,
          )
          .join("")
    : o.opts
      ? mix(o.opts)
          .map(
            (x) =>
              `<label class="choice"><input name="r" type="${o.multi ? "checkbox" : "radio"}" ${o.multi ? "" : "required"} value="${esc(x)}">${x}</label>`,
          )
          .join("")
      : o.essay
        ? '<textarea required placeholder="Сформулируй ответ своими словами"></textarea>'
        : '<input required autocomplete="off" placeholder="Год, слово или фамилия" aria-label="Ответ">';
  main.innerHTML =
    back("К тестам", "tests") +
    `<div class="between"><b>${chip(o.n)}</b><small>Вопрос ${idx + 1} из ${stack.length}</small></div><progress max="${stack.length}" value="${idx + 1}"></progress><h2>${o.q}</h2><form>${field}<button class="primary">Проверить</button></form><div id="result" aria-live="polite"></div>`;
  $("form").onsubmit = check;
  scrollTo(0, 0);
}
function orderPick(el) {
  el.classList.toggle("picked");
  let f = $("form");
  if (el.classList.contains("picked"))
    f.insertBefore(el, f.children[f.querySelectorAll(".picked").length - 1]);
  else f.insertBefore(el, f.lastChild);
}
function check(ev) {
  ev.preventDefault();
  let o = quiz,
    f = $("form"),
    ok = false;
  if (o.order) {
    if (f.querySelectorAll(".picked").length != 4)
      return ($("#result").textContent =
        "Выбери все четыре события по порядку.");
    ok = [...f.querySelectorAll(".picked")].every(
      (x, i) => x.textContent == o.choices[i],
    );
  } else if (o.rows)
    ok = [...f.querySelectorAll("select")].every(
      (x) => x.value == o.choices[x.dataset.k],
    );
  else if (o.multi) {
    let a = [...f.querySelectorAll(":checked")];
    if (a.length != 2)
      return ($("#result").textContent = "Отметь два варианта.");
    ok = a.every((x) => o.a.includes(x.value));
  } else if (!o.essay) {
    let s = o.opts ? $("input:checked").value : $("input").value;
    ok = norm(s).replace(/^(\d+)\s*(г\.?|год)$/, "$1") == norm(o.a);
  }
  f.querySelectorAll("button,input,textarea,select").forEach(
    (x) => (x.disabled = true),
  );
  f.lastChild.hidden = true;
  if (o.essay) {
    $("#result").innerHTML =
      "<h3>Сравни с примером</h3><p>" +
      o.a +
      "</p><p>В ответе есть главный тезис и его объяснение?</p>" +
      B("Да", "grade(true)", "primary") +
      B("Нужно повторить", "grade(false)", "btn");
    return;
  }
  grade(ok);
}
function grade(ok) {
  let o = quiz;
  if (ok) points++;
  else wrong.push(o);
  db.bad = db.bad.filter((v) => v != o.id);
  if (!ok) db.bad.push(o.id);
  if (idx === stack.length - 1 && items[Number(mode) - 1]) {
    db.scores[o.n] = points;
    db.history.push({ n: o.n, score: points, at: Date.now() });
  }
  save();
  $("#result").innerHTML =
    `<section class="feedback ${ok ? "good" : ""}"><h3>${ok ? "Верно" : "Стоит повторить"}</h3><p>${o.rows ? o.rows.map((v, i) => v + " — " + o.choices[i]).join("<br>") : [o.a].flat().join("<br>")}</p>${o.p && o.p != o.a ? "<p>" + o.p + "</p>" : ""}${B("Дальше " + I("arrow-right"), "idx++;question()", "primary")}</section>`;
  $("#result").scrollIntoView({ block: "nearest" });
}
function selectTopic(n) {
  return (
    '<select aria-label="Выбор билета" onchange="go(\'cards/\'+this.value)"><option value="0">Все билеты</option>' +
    items
      .map(
        (x) =>
          `<option value="${x.n}" ${x.n == n ? "selected" : ""}>${pad(x.n)}. ${x.title}</option>`,
      )
      .join("") +
    "</select>"
  );
}
function cards(n, reset = false) {
  scope = n;
  deck = mix(
    all.filter(
      (o) =>
        (!n || o.n == n) &&
        (+o.id.split("-")[1] < 7 || o.essay) &&
        (reset || !(db.due[o.id] > Date.now())),
    ),
  );
  draw();
}
function draw() {
  card = deck.shift();
  main.innerHTML =
    "<h1>Карточки</h1>" +
    selectTopic(scope) +
    (card
      ? `<p>Осталось ${deck.length + 1} · ${chip(card.n)}</p><button class="flash" onclick="flip()"><h2>${card.q}</h2><small>Показать ответ</small></button><div class="actions" id="rating"></div>`
      : "<h2>Повторение завершено</h2>" +
        B("Повторить все", "cards(scope,true)", "primary"));
}
function flip() {
  $(".flash").innerHTML =
    "<small>" + card.q + "</small><h2>" + card.a + "</h2><p>" + card.p + "</p>";
  $(".flash").onclick = null;
  $("#rating").innerHTML = ["Снова", "Через 10 мин", "Через 3 часа", "Завтра"]
    .map((s, i) => B(s, "rate(" + i + ")", "btn"))
    .join("");
}
function rate(i) {
  db.due[card.id] = Date.now() + [0, 10, 180, 1440][i] * 60000;
  if (!i) deck.splice(4, 0, card);
  save();
  draw();
}
const tutorUrl = "https://istorium38-tutor.nfrcf123.workers.dev";
const tutorStorage = "istorium38.tutorCode";
window.addEventListener("storage", (event) => {
  if (event.key !== tutorStorage && event.key !== null) return;
  const field = $("#accessCode");
  if (field) field.value = localStorage.getItem(tutorStorage) || "";
});
function tutorPanel() {
  return `<section class="tutor"><h2>Проверка с DeepSeek</h2>
  <p>Напиши ответ выше. Получишь оценку, разбор ошибок и дополнительный вопрос.</p>
  <label for="accessCode">Код доступа к проверке</label>
  <input id="accessCode" type="password" maxlength="64" autocomplete="off" placeholder="Код из формы подключения">
  <small>Здесь нужен общий код для двоих. Ключ API сюда не вводи. После первой успешной проверки код сохранится в этом браузере. На чужом устройстве нажми «Забыть код» после занятия.</small>
  <div class="actions">${B("Проверить ответ", "requestReview()", "primary", 'id="reviewButton"')}${B("Забыть код", "forgetCode()", "btn", 'id="forgetCode"')}</div>
  <small>При проверке текст ответа и номер билета отправятся на сервер тренажёра для платного запроса к DeepSeek. Модель может ошибаться.</small>
  <div id="verdict" aria-live="polite"></div></section>`;
}
function forgetCode() {
  localStorage.removeItem(tutorStorage);
  $("#accessCode").value = "";
  $("#verdict").textContent = "Код удалён из этого браузера.";
}
async function requestReview() {
  const button = $("#reviewButton"),
    target = $("#verdict"),
    field = $("#accessCode"),
    answer = $("textarea").value.trim(),
    n = t.n;
  const code = field.value.trim();
  if (!answer) {
    target.textContent = "Сначала запиши свой ответ в поле над таймером.";
    $("textarea").focus();
    return;
  }
  if (!code || code.startsWith("sk-")) {
    field.value = "";
    target.textContent =
      "Введи код доступа из локальной формы. Ключ API не подходит.";
    field.focus();
    return;
  }
  button.disabled = true;
  button.textContent = "Проверяю…";
  target.textContent = "Жду разбор DeepSeek…";
  try {
    const response = await fetch(tutorUrl + "/review", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + code,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ n, answer }),
      signal: AbortSignal.timeout(65000),
      credentials: "omit",
      redirect: "error",
    });
    const data = await response.json();
    if (!button.isConnected) return;
    if (response.ok && field.value.trim() === code) {
      try {
        localStorage.setItem(tutorStorage, code);
      } catch {
        target.textContent = "Не удалось сохранить код в браузере.\n\n" + data.message;
        return;
      }
    }
    if (response.status === 401 && localStorage.getItem(tutorStorage) === code) {
      localStorage.removeItem(tutorStorage);
      if (field.value.trim() === code) field.value = "";
    }
    target.textContent = data.message;
  } catch {
    target.textContent =
      "Нет ответа от сервера. Проверь соединение и повтори позже.";
  } finally {
    button.disabled = false;
    button.textContent = "Проверить ответ";
  }
}

function exam() {
  if (!t) {
    main.innerHTML =
      "<h1>Репетиция зачёта</h1><p>Выбери билет или вытяни случайный. Подготовь план без ограничения времени, затем запусти таймер и расскажи тему за 8 минут. После ответа сверься с конспектом.</p>" +
      B(
        I("shuffle") + "Вытянуть билет",
        "go('exam/'+pick(items).n)",
        "primary",
      );
    main.innerHTML += `<h2>Выбрать билет для проверки</h2><p>Запиши свой ответ. Для первой проверки с DeepSeek понадобится код доступа.</p>${items.map((x) => link(pad(x.n) + ". " + x.title, "exam/" + x.n, "row")).join("")}`;
    return;
  }
  secs = 480;
  main.innerHTML =
    back("Зачёт", "exam") +
    "<small>" +
    chip(t.n) +
    "</small><h1>" +
    t.title +
    '</h1><textarea maxlength="12000" placeholder="Здесь можно набросать план или записать ответ для проверки" aria-label="Твой ответ"></textarea><div class="actions"><strong id="timer">08:00</strong>' +
    B("Начать ответ", "clock()", "primary", 'id="clock"') +
    B("Завершить ответ", "reveal()", "btn") +
    "</div>" +
    tutorPanel() +
    '<div id="review"></div>';
  $("#accessCode").value = localStorage.getItem(tutorStorage) || "";
  $("textarea").value = db.draft[t.n] || "";
  $("textarea").oninput = (e) => {
    db.draft[t.n] = e.target.value;
    save();
  };
}
function clock() {
  if (run) {
    clearInterval(tick);
    run = false;
    $("#clock").textContent = "Продолжить";
    return;
  }
  run = true;
  let end = Date.now() + secs * 1000;
  $("#clock").textContent = "Пауза";
  tick = setInterval(() => {
    secs = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    $("#timer").textContent = pad(Math.floor(secs / 60)) + ":" + pad(secs % 60);
    if (!secs) reveal();
  }, 200);
}
function reveal() {
  clearInterval(tick);
  $("#clock").disabled = true;
  $("#review").innerHTML =
    "<h2>Самопроверка</h2>" +
    [
      "Назвал период и сформулировал тезис",
      "Объяснил причины и последствия",
      "Привёл конкретный пример",
      "Сделал вывод",
      ...t.events.map((e) => e[0] + " · " + e[1]),
    ]
      .map(
        (x) => '<label class="choice"><input type="checkbox">' + x + "</label>",
      )
      .join("") +
    '<div class="actions">' +
    B(I("copy") + "Запрос для ChatGPT", "promptCopy()", "primary") +
    link("Другой билет", "exam/" + pick(items.filter((x) => x != t)).n, "btn") +
    '</div><p id="note">Скопируй запрос и вставь в чат вручную. В него попадёт текст из поля выше.</p>' +
    lesson(t, "oral");
}
async function promptCopy() {
  let s =
    "Проведи устный зачёт по истории России. Тема — " +
    t.title +
    ". Время ответа 8 минут. " +
    ($("textarea").value.trim()
      ? "Проверь мой ответ, найди ошибки в датах, подскажи пропуски и поставь оценку от 2 до 5 с обоснованием. Затем задай один дополнительный вопрос и дождись ответа. Мой ответ — " +
        $("textarea").value
      : "Сначала попроси меня ответить, затем разбери ошибки, оцени ответ по пятибалльной шкале и задай уточняющий вопрос.");
  try {
    await navigator.clipboard.writeText(s);
    $("#note").innerHTML =
      'Скопировано. Вставь запрос в <a href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a>.';
  } catch {
    $("#note").innerHTML = "<textarea readonly>" + esc(s) + "</textarea>";
    $("#note textarea").select();
  }
}
function celebrate() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let j = 0; j < 52; j++) {
    let el = document.createElement("i");
    el.className = "confetti";
    el.style.background = pick(["#ffa872", "#4082ff", "#09b692", "#ab84f7"]);
    document.body.append(el);
    el.animate(
      [
        { transform: "none" },
        {
          transform:
            "translate(" +
            (Math.random() - 0.5) * 95 +
            "vw,-" +
            Math.random() * 65 +
            "vh) rotate(350deg)",
          offset: 0.45,
        },
        {
          transform:
            "translate(" +
            (Math.random() - 0.5) * 100 +
            "vw,55vh) rotate(700deg)",
        },
      ],
      1200 + j * 10,
    ).onfinish = () => el.remove();
  }
}
function sources() {
  main.innerHTML =
    back() +
    `<h1>Учебники и источники</h1><p>Это авторские конспекты по 38 вопросам первого семестра. Доступ к полным текстам всех трёх указанных изданий подтвердить не удалось. Постраничной сверки с ними нет.</p><h2>Для углубления</h2><p><a href="https://www.volgmed.ru/uploads/files/2018-11/97102-uchebnik_-_istoriya_rossii.pdf">ВолгГМУ · История России, PDF</a> — конспекты, документы и вопросы к семинарам. Обрати внимание на разделы о Смуте, реформах Петра и общественных движениях.</p><p><a href="https://urait.ru/content/istoriya-rossii-do-hh-veka-584917">В. В. Кириллов. История России до ХХ века</a> · Электронное издание по периоду курса.</p><p><a href="https://urait.ru/content/otechestvennaya-istoriya-582497">М. Б. Некрасова. Отечественная история</a> · На платформе представлено более позднее издание. Для поиска второго издания — ISBN 978-5-9916-1226-5.</p><p><a href="https://rusist.info/book/44158">Т. С. Георгиева. Русская культура. История и современность</a> · Библиографическая запись. На обложке — «История русской культуры».</p><p>Даты российских событий до 1918 года обычно даны по старому стилю. Для ранней Руси учитывай условность летописной хронологии.</p>`;
}
window.addEventListener("storage", (e) => {
  if (e.key !== "letopis1" || !e.newValue) return;
  db = { visited: [], history: [], ...JSON.parse(e.newValue) };
  if (view === "stats") stats();
  else if ($("#list")) list();
  else if (view === "topic" && t) {
    document
      .querySelectorAll(".study")
      .forEach((el) => (el.outerHTML = studyButton(t.n)));
    $("#summary").innerHTML = summary();
  }
});
window.onhashchange = render;
render();
