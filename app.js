import { nanoid } from "nanoid";

const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

const Tabs = (() => {
  const tabs = $$(".tab");
  tabs.forEach(t => t.addEventListener("click", () => {
    tabs.forEach(x => x.classList.remove("active"));
    t.classList.add("active");
    $$(".section").forEach(s => s.classList.remove("active"));
    $(`#section-${t.dataset.section}`).classList.add("active");
  }));
})();

/* Simple dark mode toggle just flips a class on body */
const toggleDark = $("#toggle-dark");
toggleDark.addEventListener("click", () => {
  document.body.classList.toggle("light");
  // store preference
  localStorage.setItem("sa_val_theme", document.body.classList.contains("light") ? "light" : "dark");
});
const savedTheme = localStorage.getItem("sa_val_theme");
if (savedTheme === "light") document.body.classList.add("light");

/* Game toggle for search */
let currentGame = "SA";
$("#game-sa").addEventListener("click", (e) => {
  currentGame = "SA";
  $("#game-sa").classList.add("active");
  $("#game-val").classList.remove("active");
});
$("#game-val").addEventListener("click", (e) => {
  currentGame = "VAL";
  $("#game-val").classList.add("active");
  $("#game-sa").classList.remove("active");
});

/* Mocked search: returns a small fake profile based on input */
const sampleProfiles = {
  SA: (name) => ({
    game: "서든어택",
    nick: name,
    level: Math.floor(Math.random()*80)+1,
    kd: (Math.random()*3).toFixed(2),
    lastPlayed: ["1시간 전","오늘","어제","3일 전"][Math.floor(Math.random()*4)]
  }),
  VAL: (name) => ({
    game: "발로란트",
    nick: name,
    rank: ["Iron","Bronze","Silver","Gold","Platinum","Diamond","Immortal","Radiant"][Math.floor(Math.random()*8)],
    acs: Math.floor(Math.random()*300)+50,
    lastPlayed: ["방금","오늘","어제","1주 전"][Math.floor(Math.random()*4)]
  })
};

const renderSearchResult = (data) => {
  const out = $("#search-result");
  out.classList.remove("empty");
  out.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div style="flex:1;min-width:160px">
        <div style="font-weight:700">${data.nick}</div>
        <div style="color:var(--muted);font-size:13px">${data.game} • 최근: ${data.lastPlayed}</div>
      </div>
      <div style="display:flex;gap:12px;align-items:center">
        ${data.level ? `<div class="stat">레벨 <div class="stat-val">${data.level}</div></div>` : ""}
        ${data.kd ? `<div class="stat">K/D <div class="stat-val">${data.kd}</div></div>` : ""}
        ${data.rank ? `<div class="stat">랭크 <div class="stat-val">${data.rank}</div></div>` : ""}
        ${data.acs ? `<div class="stat">ACS <div class="stat-val">${data.acs}</div></div>` : ""}
      </div>
    </div>
  `;
};

/* Handle search form submit */
$("#search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#username").value.trim();
  if (!name) {
    $("#search-result").classList.add("empty");
    $("#search-result").innerHTML = `<div class="placeholder">닉네임을 입력하세요</div>`;
    return;
  }
  // simulate network delay
  $("#search-result").classList.remove("empty");
  $("#search-result").innerHTML = `<div class="placeholder">검색중...</div>`;
  setTimeout(() => {
    const data = (currentGame === "SA") ? sampleProfiles.SA(name) : sampleProfiles.VAL(name);
    renderSearchResult(data);
  }, 500 + Math.random()*700);
});

/* Forum: localStorage-backed posts */
const STORAGE_KEY = "sa_val_posts_v1";
const readPosts = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
};
const writePosts = (arr) => localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));

const renderPosts = () => {
  const container = $("#posts");
  const posts = readPosts().slice().reverse(); // newest first
  if (!posts.length) {
    container.innerHTML = `<div class="result empty"><div class="placeholder">글이 없습니다. 첫 글을 작성해보세요.</div></div>`;
    return;
  }
  container.innerHTML = "";
  posts.forEach(p => {
    const el = document.createElement("div");
    el.className = "post";
    el.innerHTML = `
      <div class="meta"><div>${escapeHtml(p.title)} • ${escapeHtml(p.author)}</div><div>${new Date(p.created).toLocaleString()}</div></div>
      <div class="content">${escapeHtml(p.content)}</div>
      <div style="display:flex;gap:8px;justify-content:flex-end">
        <button class="btn btn-ghost" data-id="${p.id}" data-action="reply">답글</button>
        <button class="btn" data-id="${p.id}" data-action="delete">삭제</button>
      </div>
    `;
    container.appendChild(el);
  });
};

/* Post form handling */
$("#post-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const author = $("#post-author").value.trim();
  const title = $("#post-title").value.trim();
  const content = $("#post-content").value.trim();
  if (!author || !title || !content) return;
  const posts = readPosts();
  posts.push({
    id: nanoid(),
    author, title, content,
    created: Date.now()
  });
  writePosts(posts);
  $("#post-form").reset();
  renderPosts();
});

/* Delegation for post buttons */
$("#posts").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = btn.dataset.id;
  const action = btn.dataset.action;
  if (action === "delete") {
    const posts = readPosts().filter(p => p.id !== id);
    writePosts(posts);
    renderPosts();
  } else if (action === "reply") {
    const posts = readPosts();
    const post = posts.find(p => p.id === id);
    if (post) {
      $("#post-author").value = post.author;
      $("#post-title").value = "Re: " + post.title;
      $("#post-content").value = `>@${post.author}\n\n`;
      // switch to form input focus
      $("#section-forum .post-form .input");
      $("#post-content").focus();
      // ensure forum tab active
      $$(".tab").forEach(t => t.classList.remove("active"));
      const forumTab = $$(".tab").find(t => t.dataset.section === "forum");
      forumTab.classList.add("active");
      $$(".section").forEach(s => s.classList.remove("active"));
      $("#section-forum").classList.add("active");
    }
  }
});

/* Clear posts button */
$("#clear-posts").addEventListener("click", () => {
  if (!confirm("모든 게시물을 삭제하시겠습니까?")) return;
  writePosts([]);
  renderPosts();
});

/* Sample data injection */
$("#refresh-sample").addEventListener("click", () => {
  const sample = [
    { id: nanoid(), author: "유저A", title: "플레이팁 공유", content: "중거리에서 스윙을 조절하면 좋아요.", created: Date.now() - 1000*60*60 },
    { id: nanoid(), author: "유저B", title: "팀원 구함", content: "저녁 8시에 같이 하실 분 구합니다.", created: Date.now() - 1000*60*60*5 },
    { id: nanoid(), author: "유저C", title: "발로란트 문의", content: "스파이크 수비 팁 있나요?", created: Date.now() - 1000*60*60*24 }
  ];
  writePosts(sample);
  renderPosts();
});

/* Utilities */
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

/* Initialize */
renderPosts();

/* Minimal accessible focus styles */
document.addEventListener("keydown", (e) => {
  if (e.key === "Tab") document.body.classList.add("show-focus");
});