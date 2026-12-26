import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import "./style.css";

const app = document.querySelector("#app");
const configured = !SUPABASE_URL.startsWith("YOUR_") && !SUPABASE_ANON_KEY.startsWith("YOUR_");
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let currentCode = "";

function shell(content) {
  app.innerHTML = `<header><div class="logo">↗</div><h1>匿名リンク交換</h1><p>ルーム番号だけで、匿名のリンク交換。</p></header><main>${content}</main><footer>個人情報やパスワードなど、大切な情報は投稿しないでください。</footer>`;
}
function home() {
  shell(`<section class="card"><h2>ルームを作成・入室</h2><p>作成側は好きな英数字6文字を設定。参加側はその番号を入力します。</p><div class="buttons"><button id="createView">ルームを作成する</button><button class="secondary" id="joinView">ルームに入室する</button></div></section><section class="card"><h3>サイト管理者</h3><button class="secondary" id="adminView">管理者ログイン</button></section>`);
  document.querySelector("#createView").onclick = createView;
  document.querySelector("#joinView").onclick = joinView;
  document.querySelector("#adminView").onclick = adminView;
}
function message(el, msg) { const node = document.querySelector(el); if (node) node.textContent = msg; }
function createView() {
  shell(`<section class="card"><h2>ルームを作成</h2><label>好きな英数字6文字</label><input id="code" maxlength="6" placeholder="例：A1B2C3" autocomplete="off"><button id="create">作成する</button><p class="status" id="status"></p><button class="text" id="back">戻る</button></section>`);
  const input = document.querySelector("#code");
  input.addEventListener("input", () => input.value = input.value.replace(/[^a-z0-9]/gi,"").slice(0,6).toUpperCase());
  document.querySelector("#create").onclick = async () => {
    const code = input.value.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) return message("#status","英数字ちょうど6文字で入力してください。");
    const { error } = await supabase.rpc("create_room", { p_code: code });
    if (error) return message("#status", error.message.includes("duplicate") ? "その番号は使用中です。別の番号にしてください。" : "作成できませんでした。入力内容を確認してください。");
    openRoom(code);
  };
  document.querySelector("#back").onclick = home;
}
function joinView() {
  shell(`<section class="card"><h2>ルームに入室</h2><label>ルーム番号</label><input id="code" maxlength="6" placeholder="英数字6文字" autocomplete="off"><button id="join">入室する</button><p class="status" id="status"></p><button class="text" id="back">戻る</button></section>`);
  const input = document.querySelector("#code");
  input.addEventListener("input", () => input.value = input.value.replace(/[^a-z0-9]/gi,"").slice(0,6).toUpperCase());
  document.querySelector("#join").onclick = async () => {
    const code = input.value.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) return message("#status","英数字ちょうど6文字で入力してください。");
    const { data, error } = await supabase.rpc("get_room_links", { p_code: code });
    if (error) return message("#status","ルームが見つかりません。番号を確認してください。");
    openRoom(code, data || []);
  };
  document.querySelector("#back").onclick = home;
}
async function openRoom(code, initialLinks) {
  currentCode = code;
  shell(`<section class="card"><div class="row"><h2>ルーム ${code}</h2><span class="tag">匿名ルーム</span></div><p>この6文字を相手に伝えてください。</p><button class="secondary" id="copy">番号をコピー</button><label>交換したいリンク</label><input id="url" type="url" placeholder="https://example.com"><button id="send">リンクを送信</button><p class="status" id="status"></p><h3>共有されたリンク</h3><div id="links" class="links"></div><button class="text" id="back">トップに戻る</button></section>`);
  document.querySelector("#copy").onclick = async () => {
    try { await navigator.clipboard.writeText(code); message("#status","ルーム番号をコピーしました。"); }
    catch { message("#status",`ルーム番号：${code}`); }
  };
  document.querySelector("#send").onclick = async () => {
    const raw = document.querySelector("#url").value.trim();
    let parsed; try { parsed = new URL(raw); } catch { return message("#status","正しいURLを入力してください。"); }
    if (!["http:","https:"].includes(parsed.protocol)) return message("#status","http / https のURLを入力してください。");
    const { error } = await supabase.rpc("add_room_link", { p_code: code, p_url: parsed.href });
    if (error) return message("#status","送信できませんでした。");
    document.querySelector("#url").value = "";
    await refreshLinks();
    message("#status","リンクを送信しました。");
  };
  async function refreshLinks() {
    const { data, error } = await supabase.rpc("get_room_links", { p_code: code });
    if (!error) renderLinks(data || []);
  }
  function renderLinks(rows) {
    const box = document.querySelector("#links"); box.innerHTML = "";
    if (!rows.length) { box.innerHTML = `<p class="muted">まだリンクはありません。</p>`; return; }
    rows.forEach(row => {
      const item = document.createElement("div"); item.className = "link";
      const a = document.createElement("a"); a.href = row.url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = row.url;
      const date = document.createElement("small"); date.textContent = new Date(row.created_at).toLocaleString("ja-JP");
      item.append(a,date); box.append(item);
    });
  }
  renderLinks(initialLinks || []);
  document.querySelector("#back").onclick = home;
  // 他の利用者の投稿も定期的に反映
  const timer = setInterval(async () => {
    if (currentCode !== code || !document.querySelector("#links")) return clearInterval(timer);
    await refreshLinks();
  }, 4000);
}
async function adminView() {
  shell(`<section class="card"><h2>管理者ログイン</h2><p>管理者アカウントのメールアドレスとパスワードを入力してください。</p><label>メールアドレス</label><input id="email" type="email" autocomplete="username"><label>パスワード</label><input id="password" type="password" autocomplete="current-password"><button id="login">ログイン</button><p class="status" id="status"></p><button class="text" id="back">戻る</button></section>`);
  document.querySelector("#back").onclick = home;
  document.querySelector("#login").onclick = async () => {
    const email = document.querySelector("#email").value.trim();
    const password = document.querySelector("#password").value;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return message("#status","ログインできません。認証情報を確認してください。");
    await adminDashboard();
  };
}
async function adminDashboard() {
  const { data, error } = await supabase.rpc("admin_get_all_rooms");
  if (error) { await supabase.auth.signOut(); return home(); }
  const groups = data || [];
  let content = `<section class="card"><div class="row"><h2>管理者ダッシュボード</h2><span class="tag">管理者専用</span></div><p>すべてのルームと投稿リンクを確認できます。</p>`;
  if (!groups.length) content += `<p class="muted">まだルームはありません。</p>`;
  for (const room of groups) {
    content += `<div class="adminroom"><h3>ルーム ${escapeHtml(room.code)} <small>(${room.links.length}件)</small></h3>`;
    for (const link of room.links) content += `<div class="link"><a href="${safeHref(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.url)}</a><small>${new Date(link.created_at).toLocaleString("ja-JP")}</small></div>`;
    content += `</div>`;
  }
  content += `<button class="secondary" id="logout">ログアウト</button></section>`;
  shell(content);
  document.querySelector("#logout").onclick = async () => { await supabase.auth.signOut(); home(); };
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function safeHref(s) { try { const u = new URL(s); return ["http:","https:"].includes(u.protocol) ? escapeHtml(u.href) : "#"; } catch { return "#"; } }

if (!configured) {
  shell(`<section class="card"><h2>公開前の設定が必要です</h2><p>src/config.js に Supabase の Project URL と anon key を設定すると動作します。</p><p class="status">設定値を入れるまではデータベースに接続しません。</p></section>`);
} else home();
