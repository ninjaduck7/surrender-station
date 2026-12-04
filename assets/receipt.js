(() => {
  const id = location.hash.slice(1);
  if (!/^WF(?:-[0-9A-F]{4}){4}$/.test(id)) {
    location.replace('index.html');
    return;
  }
  document.getElementById('serial').textContent = id;
  const qr = new QRCode(2, 0); // Version 2, medium error correction.
  qr.addData(id);
  qr.make();
  const n = qr.getModuleCount();
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '-4 -4 ' + (n + 8) + ' ' + (n + 8));
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.style.background = 'white';
  let modules = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (qr.isDark(y, x)) modules += 'M' + x + ' ' + y + 'h1v1h-1z';
    }
  }
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', modules);
  svg.appendChild(path);
  document.getElementById('qr').appendChild(svg);
})();
