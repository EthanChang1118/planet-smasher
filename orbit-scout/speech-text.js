// Speech only. Keep the written labels and original scientific notation on screen.
(() => {
  'use strict';
  const digits = '零一二三四五六七八九';
  const readDigits = s => s.replace(/[0-9]/g, x => digits[x]);
  function four(group) {
    let out = '', zero = false;
    for (let i = 0; i < 4; i++) {
      const d = +group[i];
      if (d) {
        if (zero) out += '零';
        out += digits[d] + ['千','百','十',''][i];
        zero = false;
      } else if (out) zero = true;
    }
    return out;
  }
  function integer(raw) {
    const s = raw.replace(/^0+/, '');
    if (!s) return '零';
    if (s.length > 16) return readDigits(s);
    const groups = s.padStart(Math.ceil(s.length / 4) * 4, '0').match(/.{4}/g);
    let out = '', gap = false;
    groups.forEach((g, i) => {
      if (!+g) { gap = true; return; }
      if (out && (gap || +g < 1000)) out += '零';
      out += four(g) + ['','萬','億','兆'][groups.length - 1 - i];
      gap = false;
    });
    return out.replace(/^一十/, '十');
  }
  function number(s) {
    const [whole, fraction] = s.split('.');
    return integer(whole) + (fraction ? '點' + readDigits(fraction) : '');
  }
  const temp = s => (s[0] === '-' ? '零下' : '') + number(s.replace(/^-/, '')) + '度';
  function normalize(input) {
    return String(input ?? '')
      .replace(/[０-９Ａ-Ｚａ-ｚ．％＊]/g, c => String.fromCharCode(c.charCodeAt(0)-0xfee0))
      .replace(/\s+/g, ' ').trim()
      .replace(/[−﹣－]/g, '-')
      .replace(/(\d),(?=\d{3}(?:\D|$))/g, '$1')
      // Catalog identifiers are spoken independently of the language of the device.
      .replace(/(?:Sgr\.?|Sagittarius|人馬座)\s*A\s*\*/gi, '人馬座 A 星')
      .replace(/\bA\s*\*/g, 'A 星')
      .replace(/\bM\s*(31|51|87)(?!\d)(?:\s*\*)?/gi,
        (label, n) => '梅西耶' + number(n) + '號' + (label.endsWith('*') ? '的中央黑洞' : ''))
      .replace(/\bNGC\s*(\d+)\b/gi, (_, n) => '新總表編號' + number(n))
      .replace(/星系\s*新總表編號/g, '星系，它在新總表的編號是')
      .replace(/\b3D\b/gi, '立體')
      .replace(/(^|[^a-z])AU\b/gi, '$1天文單位')
      .replace(/(?:攝氏\s*)?(-?\d+(?:\.\d+)?)\s*(?:°\s*C|℃)?\s*[～~至到]\s*(-?\d+(?:\.\d+)?)\s*(?:°\s*C|℃)/gi,
        (_, lo, hi) => '攝氏' + temp(lo) + '到' + temp(hi))
      .replace(/(?:攝氏\s*)?(-?\d+(?:\.\d+)?)\s*(?:°\s*C|℃)/gi, (_, t) => '攝氏' + temp(t))
      .replace(/(\d+(?:\.\d+)?)\s*%/g, (_, n) => '百分之' + number(n))
      .replace(/(\d+(?:\.\d+)?)\s*(?:km|公里)\s*[\/／]\s*(?:s\b|秒)/gi, (_, n) => '每秒' + number(n) + '公里')
      .replace(/m\s*[\/／]\s*s(?:²|\^?2)/g, '公尺每秒平方')
      .replace(/(^|[^a-z])km\b/gi, '$1公里')
      .replace(/(\d)\s*°/g, '$1度')
      .replace(/(\d)\s*[~～]\s*(?=\d)/g, '$1到')
      .replace(/(^|[^\d])((?:18|19|20)\d{2})(?=年(?!前|後|間|以))/g,
        (_, prefix, year) => prefix + readDigits(year))
      .replace(/\d+(?:\.\d+)?/g, number)
      .replace(/選項\s*([一二三四])\s*[，,：:]\s*/g, '選項$1，')
      .replace(/[·•｜]/g, '，')
      .replace(/[✦★☆✓]/g, '')
      .replace(/\s*([，。！？、；：])\s*/g, '$1')
      .replace(/([！？。])[。；，]+/g, '$1')
      .replace(/，{2,}/g, '，')
      .replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g, '$1')
      .trim();
  }
  function phrases(input) {
    const out = [];
    const text = normalize(input);
    // Avoid cutting across scientific names or numbers. Some phones cap the length
    // of a single utterance. Prefer a clause boundary if a sentence is long.
    for (const sentence of text.match(/[^。！？；]+[。！？；]*/g) || []) {
      let rest = sentence.trim();
      while (rest.length > 44) {
        const head = rest.slice(0, 40);
        let cut = Math.max(head.lastIndexOf('，'), head.lastIndexOf('：'));
        if (cut < 9) cut = head.lastIndexOf('、');
        if (cut < 9) break;
        out.push(rest.slice(0, cut + 1).trim());
        rest = rest.slice(cut + 1).trim();
      }
      if (rest) out.push(rest);
    }
    return out;
  }
  window.orbitSpeechText = normalize;
  window.orbitPhrases = phrases;
})();
