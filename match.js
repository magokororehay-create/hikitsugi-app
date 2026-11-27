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
    if (!hits.length) return null;
    // 長い名前を優先（「架空一」と「架空一郎」が両方いれば長い方）。同じ長さで2人以上なら決めない。
    hits.sort(function (a, b) { return norm(b.name).length - norm(a.name).length; });
    if (hits.length > 1 && norm(hits[0].name).length === norm(hits[1].name).length) return null;
    return { id: hits[0].id, name: hits[0].name };
  }

  root.matchPatient = matchPatient;
  root.normPatientName = norm;
})(typeof window !== 'undefined' ? window : globalThis);
