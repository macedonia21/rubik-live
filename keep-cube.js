// Keeps the real cube connected between the lesson page and the race page. A browser ends a Bluetooth connection when the page
// that made it closes. So that page stays open underneath, and the other page opens in a frame that covers it and takes the cube over.
const place = l => l.pathname.replace(/index\.html$/, '');

/** Goes on with the cube of the page underneath, if there is one, and makes `link` keep the cube.
    leaving() is called before the cube is handed to the other page */
export function keepCube(conn, link, leaving = () => {}) {
  const below = window !== parent && parent.cubeBelow;
  if (below) { // this page is in the frame: the link goes back to the page underneath
    link.addEventListener('click', e => { if (plain(e)) { e.preventDefault(); parent.history.back(); } });
    conn.home = parent; // a cube picked here must also outlive this page
    conn.picked = d => { below.device = d; };
    conn.take(below.device);
    return;
  }
  const home = place(location);
  let frame = null, title = '';
  const cover = () => {
    leaving(); const device = conn.release(); title = document.title;
    window.cubeBelow = { device };
    for (const el of document.body.children) el.inert = true;
    document.documentElement.classList.add('covered'); document.documentElement.style.overflow = 'hidden';
    frame = document.createElement('iframe'); frame.src = link.href; frame.allow = 'bluetooth; clipboard-write';
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:1000;background:#1a1d22';
    frame.onload = () => { document.title = frame.contentDocument.title; frame.title = document.title; frame.contentWindow.focus(); };
    document.body.append(frame);
  };
  const uncover = () => {
    const { device } = window.cubeBelow;
    frame.remove(); frame = null; delete window.cubeBelow; document.title = title;
    for (const el of document.body.children) el.inert = false;
    document.documentElement.classList.remove('covered'); document.documentElement.style.overflow = '';
    link.focus({ preventScroll: true }); link.blur(); conn.take(device);
  };
  link.addEventListener('click', e => { if (plain(e) && conn.connected) { e.preventDefault(); cover(); history.pushState(null, '', link.href); } });
  addEventListener('popstate', () => {
    const here = place(location) === home;
    if (frame) { if (here) uncover(); }
    else if (!here) { if (conn.connected && place(location) === place(link)) cover(); else location.reload(); } // the address is the other page's, so show that page
  });
}
const plain = e => !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;
