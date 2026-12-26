 import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import "./style.css";

const app = document.querySelector("#app");
const configured = !SUPABASE_URL.startsWith("YOUR_") && !SUPABASE_ANON_KEY.startsWith("YOUR_");
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let currentCode = "";
function getParticipantToken(code) {
  const key = `participant_${code}`;
  let token = localStorage.getItem(key);

  if (!token) {
    token = crypto.randomUUID();
    localStorage.setItem(key, token);
  }

  return token;
}


const TERMS_HTML = `
<section class="terms">
  <h2>利用規約</h2>
  <p>本利用規約は、匿名リンク交換サービス（以下「本サービス」）の利用条件を定めるものです。利用者は本サービスを利用することによって、本規約に同意したものとみなされます。</p>

  <h3>第1条（総則）</h3>
  <p>本規約は、本サービスを利用するすべての利用者に適用されます。利用者は本規約の内容を確認し、これを遵守するものとします。</p>

  <h3>第2条（サービスの目的）</h3>
  <p>本サービスは、ルーム番号を利用して利用者同士がURLを共有することを目的としたサービスです。利用者は本来の目的から逸脱しない範囲で利用するものとします。</p>

  <h3>第3条（利用資格）</h3>
  <p>利用者は、自らの責任において本サービスを利用するものとします。未成年者は保護者の同意を得たうえで利用してください。</p>

  <h3>第4条（禁止事項）</h3>
  <p>利用者は、法令に違反する行為、他人への嫌がらせ、脅迫、誹謗中傷、詐欺、迷惑行為、不正アクセスその他運営者が不適切と判断する行為を行ってはなりません。</p>

  <h3>第5条（ルームの作成）</h3>
  <p>利用者は任意の英数字6文字を指定してルームを作成できます。ただし、他の利用者がすでに使用している番号は指定できません。ルーム番号の管理は利用者自身の責任で行うものとします。</p>

  <h3>第6条（ルームへの参加）</h3>
  <p>利用者はルーム番号を入力することで対象のルームに参加できます。ルーム番号を知っている第三者が参加する可能性があるため、番号の取り扱いには十分注意してください。</p>

  <h3>第7条（リンクの投稿）</h3>
  <p>利用者は、共有する権利を有する適切なURLのみを投稿してください。第三者の権利を侵害するリンクや違法なコンテンツへのリンクは禁止します。</p>

  <h3>第8条（個人情報）</h3>
  <p>住所、電話番号、メールアドレス、学校名、パスワードなどの個人情報や秘密情報を投稿しないでください。利用者は自らの投稿内容について責任を負うものとします。</p>

       <h3>第9条（匿名性について）</h3>
   <p>本サービスでは、リンクの投稿者名や個人情報を表示せず、匿名でリンクを交換できます。投稿されたリンクは、原則として該当するルームの参加者が閲覧できます。</p>
  <h3>第10条（第三者のサイト）</h3>
  <p>投稿されたURLのリンク先は第三者が管理する場合があります。リンク先の安全性、正確性、合法性について運営者は保証しません。アクセスする際は十分注意してください。</p>

  <h3>第11条（知的財産権）</h3>
  <p>本サービスのプログラム、デザイン、ロゴその他のコンテンツに関する権利は、正当な権利者に帰属します。無断転載や不正利用を禁止します。</p>

  <h3>第12条（投稿内容の管理）</h3>
  <p>利用者は、自ら投稿したリンクが他人に閲覧される可能性があることを理解するものとします。運営者は必要に応じて不適切な投稿への対応を行う場合があります。</p>

  <h3>第13条（サービスの変更）</h3>
  <p>運営者は、必要に応じて本サービスの内容、機能、デザインなどを変更することがあります。変更によって一部機能が利用できなくなる場合があります。</p>

  <h3>第14条（サービスの停止）</h3>
  <p>システムの保守、障害、外部サービスの停止、その他やむを得ない事情がある場合、予告なくサービスを停止することがあります。</p>

  <h3>第15条（利用制限）</h3>
  <p>利用者が本規約に違反した場合、運営者は該当利用者の利用を制限することがあります。</p>

  <h3>第16条（免責事項）</h3>
  <p>運営者は、本サービスの完全性、正確性、継続性、安全性について保証するものではありません。利用者が本サービスを利用したことによって生じた損害について、法令上認められる範囲で責任を負わないものとします。</p>

  <h3>第17条（データの保存）</h3>
  <p>ルーム情報や投稿リンクはシステム上に保存されます。障害、設定変更、運営上の判断などによりデータが消失する可能性があります。重要な情報の保管場所として利用しないでください。</p>

  <h3>第18条（規約の変更）</h3>
  <p>運営者は必要に応じて本規約を変更できます。変更後の規約は本ページに掲載した時点から適用されます。</p>

  <h3>第19条（準拠法）</h3>
  <p>本規約の解釈には日本法を適用します。本サービスの利用に関して紛争が生じた場合は、関係法令に従って解決するものとします。</p>

  <h3>第20条（お問い合わせ）</h3>
  <p>本サービスに関するお問い合わせは、運営者が別途指定する方法で行うものとします。</p>

  <p>制定日：2026年12月26日</p>
</section>
`;

function shell(content, showAdmin = false) {
  app.innerHTML = `
    <header>
      <div class="logo">↗</div>
      <h1>匿名リンク交換</h1>
<p>ルーム番号だけで、匿名のリンク交換。</p>

<div class="description">
  <h2>匿名リンク交換とは？</h2>

  <p>
    匿名リンク交換は、個人情報を公開せずに、ルーム番号だけを使って
    利用者同士がURLを交換できるサービスです。
    面倒な会員登録や個人情報の共有をせず、手軽にリンクを送り合えます。
  </p>

  <h3>匿名で安心して交換</h3>
  <p>
    リンクの投稿時に名前を表示する必要はありません。
    相手にメールアドレスや電話番号などを教えずに、
    ルーム内でリンクを共有できます。
  </p>

  <h3>先送りによるトラブルを減らす</h3>
  <p>
    金銭や商品の受け渡しを伴わず、URLそのものを直接交換する用途に
    利用できます。そのため、商品や代金を先に送ることによる
    トラブルのリスクを減らせます。
  </p>

  <h3>ルーム番号だけで簡単に参加</h3>
  <p>
    ルームを作成する人が英数字6文字の番号を設定し、
    参加する人が同じ番号を入力するだけで交換を始められます。
    難しい操作は必要ありません。
  </p>

  <h3>シンプルで使いやすい交換システム</h3>
  <p>
    ルーム内でリンクを投稿すると、参加者同士で共有できます。
    お互いにリンクを送り合うことで、スムーズな交換が可能です。
  </p>

  <p>
    ※本サービスはすべての詐欺やトラブルを防止するものではありません。
    ルーム番号の共有先やリンク先の安全性には十分注意してください。
  </p>
</div>
    </header>
    <main>${content}</main>
    <footer>
      <p>個人情報やパスワードなど、大切な情報は投稿しないでください。</p>
           <div style="max-height:150px; overflow-y:auto; padding:12px; border:1px solid #444; border-radius:10px; margin-top:12px;">
        ${TERMS_HTML}
      </div>
      ${showAdmin ? '<button id="adminView" class="text" style="font-size:11px;opacity:.4;margin-top:25px;">管理者ログイン</button>' : ''}
    </footer>
  `;
  if (showAdmin) {
    document.querySelector("#adminView").onclick = adminView;
  }
}


function home() {
  shell(`
    <section class="card">
      <h2>ルームを作成・入室</h2>
      <p>作成側は好きな英数字6文字を設定。参加側はその番号を入力します。</p>
      <div class="buttons">
        <button id="createView">ルームを作成する</button>
        <button class="secondary" id="joinView">ルームに入室する</button>
      </div>
    </section>
  `, true);

  document.querySelector("#createView").onclick = createView;
  document.querySelector("#joinView").onclick = joinView;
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
    if (error) return message("#status","作成できませんでした。別の番号を試してください。");

    const token = getParticipantToken(code);
    const { error: joinError } = await supabase.rpc("join_room", {
      p_code: code,
      p_token: token
    });

    if (joinError) return message("#status","入室できませんでした。");

localStorage.removeItem(`submitted_${code}`);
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

    const token = getParticipantToken(code);
    const { error } = await supabase.rpc("join_room", {
      p_code: code,
      p_token: token
    });

    if (error) return message("#status","入室できません。ルーム番号を確認してください。");

    openRoom(code);
  };

  document.querySelector("#back").onclick = home;
}

async function openRoom(code) {
  currentCode = code;
  const token = getParticipantToken(code);

  shell(`<section class="card">
    <div class="row"><h2>ルーム ${code}</h2><span class="tag">匿名ルーム</span></div>
    <p>この6文字を相手に伝えてください。</p>
    <button class="secondary" id="copy">番号をコピー</button>
    <label>交換したいリンク</label>
    <input id="url" type="url" placeholder="https://example.com">
    <button id="send">リンクを送信</button>
    <p class="status" id="status"></p>
    <h3 id="linkTitle">交換状況</h3>
    <div id="links" class="links"></div>
<button id="complete" class="secondary" hidden>交換完了</button>
<button class="text" id="back">トップに戻る</button>
  </section>`);

  document.querySelector("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(code);
      message("#status","ルーム番号をコピーしました。");
    } catch {
      message("#status",`ルーム番号：${code}`);
    }
  };

  document.querySelector("#send").onclick = async () => {
    const raw = document.querySelector("#url").value.trim();
    let parsed;

    try {
      parsed = new URL(raw);
    } catch {
      return message("#status","正しいURLを入力してください。");
    }

    if (!["http:","https:"].includes(parsed.protocol)) {
      return message("#status","http / https のURLを入力してください。");
    }

    const button = document.querySelector("#send");
    button.disabled = true;

    let fileTitle = null;

if (
  parsed.hostname === "gigafile.nu" ||
  parsed.hostname.endsWith(".gigafile.nu") ||
  parsed.hostname === "gigafile.jp" ||
  parsed.hostname.endsWith(".gigafile.jp") ||
  parsed.hostname === "xgf.nu"
) {
  try {
    const response = await fetch("/api/gigafile-title", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ url: parsed.href })
    });

    const result = await response.json();
    fileTitle = result.title || null;
  } catch (error) {
    console.error("GigaFile title error:", error);
    fileTitle = null;
  }
}

const { error } = await supabase.rpc("submit_room_link", {
  p_code: code,
  p_token: token,
  p_url: parsed.href,
  p_file_title: fileTitle
});

    if (error) {
  button.disabled = false;
  return message("#status","送信できませんでした。すでに送信済みか、ルームが満員の可能性があります。");
}

   
    document.querySelector("#url").value = "";
    document.querySelector("#url").disabled = true;
    message("#status","リンクを送信しました。相手の入力を待っています。");
    await refreshRoom();
  };

  async function refreshRoom() {
    if (currentCode !== code || !document.querySelector("#links")) return;

   const { data, error } = await supabase.rpc("get_room_state", {
  p_code: code,
  p_token: token
});

    if (error || !data) return;

    const box = document.querySelector("#links");
    const sendButton = document.querySelector("#send");
    const urlInput = document.querySelector("#url");
   const previews = document.createElement("div");

(data.previews || []).forEach(row => {
  const item = document.createElement("div");
  item.className = "link";
  item.textContent = row.file_title || "リンクを受信しました";
  previews.append(item);
});

    if (data.status === "waiting") {
      box.innerHTML = `<p class="muted">相手のリンクを待っています。</p>`;
     box.append(previews);

   
      if (data.own_submitted) {
  message("#status","リンクを送信しました。相手の入力を待っています。");
  sendButton.disabled = true;
  urlInput.disabled = true;
} else {
  sendButton.disabled = false;
  urlInput.disabled = false;
}
      return;
    }

    if (data.status === "countdown") {
      sendButton.disabled = true;
      urlInput.disabled = true;
      message("#status","リンクがそろいました！まもなく公開します。");

      const remaining = Math.max(0, Math.ceil((new Date(data.reveal_at).getTime() - Date.now()) / 1000));
      box.innerHTML = `<p class="muted">リンク公開まで</p><h2 style="text-align:center;font-size:48px;">${remaining}</h2>`;
     box.append(previews);
      return;
    }

    if (data.status === "revealed") {
      sendButton.disabled = true;
      urlInput.disabled = true;
     document.querySelector("#complete").hidden = false;
      message("#status","リンクが公開されました！");
      box.innerHTML = "";

      (data.links || []).forEach(row => {
        const item = document.createElement("div");
        item.className = "link";

        const a = document.createElement("a");
        a.href = row.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = row.url;

        const date = document.createElement("small");
        date.textContent = new Date(row.created_at).toLocaleString("ja-JP");

        const copyButton = document.createElement("button");
copyButton.textContent = "リンクをコピー";
copyButton.className = "secondary";

copyButton.onclick = async () => {
  try {
    await navigator.clipboard.writeText(row.url);
    message("#status", "リンクをコピーしました！");
  } catch {
    message("#status", "コピーできませんでした。");
  }
};

item.append(a, date, copyButton);
box.append(item);
      });
    }
  }

  

  refreshRoom();

  const timer = setInterval(() => {
    if (currentCode !== code || !document.querySelector("#links")) {
      clearInterval(timer);
      return;
    }
    refreshRoom();
  }, 500);

 document.querySelector("#complete").onclick = async () => {
  const button = document.querySelector("#complete");
  button.disabled = true;

  const { data, error } = await supabase.rpc("complete_room", {
    p_code: code,
    p_token: token
  });

  if (error) {
    button.disabled = false;
    return message("#status", "交換完了に失敗しました：" + error.message);
  }

  if (data === true) {
    message("#status", "2人の交換が完了しました。ルームをリセットしました。");
  } else {
    message("#status", "交換完了を記録しました。相手の操作を待っています。");
  }
};
  document.querySelector("#back").onclick = home;
}
async function adminView() {
  shell(`
    <section class="card">
      <h2>管理者ログイン</h2>
      <p>管理者専用パスワードを入力してください。</p>
      <label>パスワード</label>
      <input id="password" type="password" autocomplete="current-password">
      <button id="login">ログイン</button>
      <p class="status" id="status"></p>
      <button class="text" id="back">戻る</button>
    </section>
  `);

  document.querySelector("#back").onclick = home;
  document.querySelector("#login").onclick = async () => {
    const password = document.querySelector("#password").value;
    const button = document.querySelector("#login");
    button.disabled = true;
    message("#status", "確認中...");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });

      const result = await response.json();

      if (!response.ok) {
        message("#status", result.error || "ログインできませんでした。");
        return;
      }

      await adminDashboard();
    } catch (error) {
      console.error(error);
      message("#status", "通信に失敗しました。");
    } finally {
      button.disabled = false;
    }
  };
}

async function adminDashboard() {
  let response;

  try {
    response = await fetch("/api/admin/rooms", { cache: "no-store" });
  } catch (error) {
    console.error(error);
    return home();
  }

  if (response.status === 401) return adminView();

  if (!response.ok) {
    shell(`<section class="card"><p class="status">データ取得に失敗しました。</p><button id="back">戻る</button></section>`);
    document.querySelector("#back").onclick = home;
    return;
  }

  const groups = await response.json();

  let content = `<section class="card"><div class="row"><h2>管理者ダッシュボード</h2><span class="tag">管理者専用</span></div><p>すべてのルームと投稿リンクを確認できます。</p>`;

  if (!groups.length) content += `<p class="muted">まだルームはありません。</p>`;

  for (const room of groups) {
    content += `<div class="adminroom"><h3>ルーム ${escapeHtml(room.code)} <small>(${room.links.length}件)</small></h3>`;

    for (const link of room.links) {
  content += `<div class="link"><a href="${safeHref(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.url)}</a><small>${new Date(link.created_at).toLocaleString("ja-JP")}</small></div>`;
}

const oldLinks = room.history || [];

if (oldLinks.length) {
  content += `<h4>過去の交換履歴（${oldLinks.length}件）</h4>`;

  for (const link of oldLinks) {
    content += `<div class="link">
      <a href="${safeHref(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.file_title || link.url)}</a>
      <small>${new Date(link.created_at || link.archived_at).toLocaleString("ja-JP")}</small>
    </div>`;
  }
}

content += `</div>`;
  }

  content += `<button class="secondary" id="logout">ログアウト</button></section>`;

  shell(content);

  document.querySelector("#logout").onclick = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      home();
    }
  };
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function safeHref(s) { try { const u = new URL(s); return ["http:","https:"].includes(u.protocol) ? escapeHtml(u.href) : "#"; } catch { return "#"; } }

if (!configured) {
  shell(`<section class="card"><h2>公開前の設定が必要です</h2><p>src/config.js に Supabase の Project URL と anon key を設定すると動作します。</p><p class="status">設定値を入れるまではデータベースに接続しません。</p></section>`);
} else home();
