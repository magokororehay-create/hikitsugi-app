// match.js — 文字起こしの冒頭（「11月27日 〇〇さんの訪問」）から利用者を選ぶ。画面だけで使う（GAS には送らない）。
// 音声の文字起こしは名前の字体がずれることがある（嵜→崎 など）ので、よくある異体字をそろえてから比べる。
// テストは tests/match_test.mjs。
(function (root) {
  var VARIANTS = { '嵜': '崎', '﨑': '崎', '髙': '高', '邊': '辺', '邉': '辺', '澤': '沢', '齋': '斎', '齊': '斉', '濱': '浜',
                   '廣': '広', '嶋': '島', '嶌': '島', '櫻': '桜', '冨': '富', '德': '徳', '瀨': '瀬', '藏': '蔵', '惠': '恵',
                   '國': '国', '槇': '槙', '條': '条', '舘': '館', '萬': '万', '眞': '真', '龍': '竜', '彌': '弥' };
  var HEAD_CHARS = 80;   // 冒頭のこの字数だけを見る（本文の途中の人名・地名に引っぱられないように）

  function norm(s) {
    return String(s == null ? '' : s).replace(/[\s　]+/g, '').replace(/[\s\S]/g, function (c) { return VARIANTS[c] || c; });
  }

  // patients: [{id, name}]。見つかれば {id, name}、無い・決めきれないときは null。
  function matchPatient(text, patients) {
    var head = norm(String(text == null ? '' : text).slice(0, HEAD_CHARS));
    if (!head) return null;
    var hits = (patients || []).filter(function (p) {
      var n = norm(p.name);
      return n.length >= 2 && head.indexOf(n) >= 0;
    });
    if (hits.length !== 1) return null;
    return { id: hits[0].id, name: hits[0].name };
  }

  // 入力と応答の所有者を決める画面共通の判定。元の状態は変更しない。
  var state = {
    open: function (s, id) {
      var clear = !!s.owner && s.owner !== id;
      return { owner: id, transcript: clear ? '' : s.transcript, addition: clear ? '' : s.addition,
        result: clear ? null : s.result, generation: s.generation + 1 };
    },
    list: function (s) {
      return { owner: null, transcript: s.owner ? '' : s.transcript, addition: '', result: null,
        generation: s.generation + 1 };
    },
    accepts: function (s, request, result) {
      return !!(s.cur && result && s.generation === request.generation && s.cur.id === request.patientId &&
        result.patientId === request.patientId && result.requestId === request.requestId);
    },
    conflict: function (draft, current) {
      return { draft: draft, current: current.memo || '', baseVersion: current.version };
    },
    diagnostics: function (d) {
      return { action: d.action, sec: d.sec, ok: !!d.ok, device: d.device, net: d.net, via: d.via,
        attempts: (d.attempts || []).map(function (a) { return { sec: a.sec, aborted: !!a.aborted, failed: !!a.failed }; }) };
    },
    recoverSave: async function (check, retry) {
      var status = await check();
      if (!status || !status.ok) return status && status.authError ? status : null;
      if (status.data.state === 'done') return { ok: true, data: status.data };
      return await retry();
    }
  };

  root.matchPatient = matchPatient;
  root.normPatientName = norm;
  root.HKstate = state;
})(typeof window !== 'undefined' ? window : globalThis);
