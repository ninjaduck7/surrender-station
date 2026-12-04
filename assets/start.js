document.getElementById('surrender').addEventListener('click', () => {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  location.assign('receipt.html#WF-' + hex.match(/.{4}/g).join('-'));
});
