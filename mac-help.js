// The "?" beside the GAN address field: how to find the cube's MAC address on this computer or Android phone.
const row = (name, url) => `<li><b>${name}</b> <code>${url}</code> <button type="button" data-copy="${url}">Chép</button></li>`;
const CHROME = row('Chrome', 'chrome://bluetooth-internals/#devices'), EDGE = row('Edge', 'edge://bluetooth-internals/#devices');
const isEdge = /\bEdgA?\//.test(navigator.userAgent), isMac = /Mac/.test(navigator.platform);

const css = `
.mac-q{flex:none;width:44px;min-width:44px;height:44px;min-height:44px;padding:0;border:1px solid #3a3f49;border-radius:50%;background:#2a2e36;color:#eef0f3;font-weight:800;font-size:18px;cursor:pointer;vertical-align:middle;margin-left:8px}
#macHelp{box-sizing:border-box;width:min(520px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:16px;border:1px solid #3a3f49;border-radius:14px;background:#22262d;color:#eef0f3;font-size:15px;line-height:1.5;text-align:left}
#macHelp::backdrop{background:#000a}
#macHelp :is(h2,p,ol,ul){margin:0 0 12px}#macHelp h2{font-size:18px}
#macHelp ol{padding-left:1.4em}#macHelp ol>li{margin-bottom:8px}#macHelp ul{list-style:none;padding:0;margin:8px 0 0}
#macHelp ul li{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-bottom:8px}#macHelp b{color:inherit}
#macHelp code{flex:1 1 auto;overflow-wrap:anywhere;font:14px ui-monospace,Consolas,monospace;color:#ffd500;user-select:all}
#macHelp button{min-height:44px;padding:0 16px;border:1px solid #3a3f49;border-radius:10px;background:#2a2e36;color:#eef0f3;font:inherit;font-weight:600;cursor:pointer}
#macHelp .last{margin:0}#macHelp[open]{display:block}#macHelp form{right:auto;position:sticky;top:-8px;z-index:1;float:right;margin:-8px -8px 0 8px}#macHelp .x{width:36px;min-height:36px;padding:0;border:0;color:#b4bac3;font-size:18px}
#macHelp small{display:block;font-size:14px;color:#b4bac3}
:is(.mac-q,#macHelp button):focus-visible{outline:3px solid #ff5800;outline-offset:2px}`;

const html = `<form method="dialog"><button class="x" aria-label="Đóng" title="Đóng">✕</button></form>
<h2 id="macHelpTitle">Cách xem địa chỉ MAC của khối GAN</h2>
<ol>
  <li>Chép địa chỉ của trình duyệt bạn đang dùng, mở tab mới, dán vào thanh địa chỉ rồi bấm Enter.
    <ul>${isEdge ? EDGE + CHROME : CHROME + EDGE}</ul>
    <small>Trình duyệt không cho mở trang này bằng một cú bấm.</small></li>
  <li>Xoay khối vài nước để khối không ngủ, rồi bấm <b>Start Scan</b>.</li>
  <li>Tìm khối có tên bắt đầu bằng <b>GAN</b> và chép dòng <b>Address</b>, ví dụ <b>AB:12:34:56:78:9A</b>.</li>
  <li>Bấm <b>Stop Scan</b>, quay lại đây và dán vào ô địa chỉ.</li>
</ol>
${isMac ? '<p><b>Máy Mac:</b> địa chỉ ở trang này không phải địa chỉ thật. Hãy xem trong app của GAN trên điện thoại.</p>' : ''}
<p class="last"><small>Nếu trình duyệt báo trang này bị tắt: mở <code>chrome://chrome-urls</code> hoặc <code>edge://edge-urls</code>, bấm <b>Enable internal debugging pages</b>, rồi thử lại.</small></p>`;

/** Puts the "?" after the field's label */
export function macHelp(label) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  const box = Object.assign(document.createElement('dialog'), { id: 'macHelp', innerHTML: html });
  box.setAttribute('aria-labelledby', 'macHelpTitle'); document.body.append(box);
  const q = Object.assign(document.createElement('button'), { type: 'button', className: 'mac-q', textContent: '?', title: 'Cách xem địa chỉ MAC' });
  q.setAttribute('aria-label', 'Cách xem địa chỉ MAC'); q.setAttribute('aria-haspopup', 'dialog');
  q.onclick = () => { for (const b of box.querySelectorAll('[data-copy]')) b.textContent = 'Chép'; box.showModal(); };
  label.after(q);
  box.onclick = async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Đã chép'; }
    catch { getSelection().selectAllChildren(b.previousElementSibling); b.textContent = 'Bấm Ctrl+C'; } // no clipboard on plain http addresses
  };
}
