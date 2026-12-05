(() => {
  const dialog = document.querySelector('#privacy-dialog');
  const key = 'vivalimpo-cookie-choice';
  const version = 1;
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {
    saved = null;
  }
  const valid = saved?.version === version && saved.expires > Date.now()
    && ['accepted', 'essential'].includes(saved.choice);
  if (!valid) dialog.show();

  document.querySelectorAll('[data-cookie-choice]').forEach(button => {
    button.addEventListener('click', () => {
      try {
        localStorage.setItem(key, JSON.stringify({
          version,
          choice: button.dataset.cookieChoice,
          expires: Date.now() + 180 * 86400000
        }));
      } catch {

      }
      dialog.close();
    });
  });
  document.querySelectorAll('[data-cookie-settings]').forEach(button => {
    button.addEventListener('click', () => dialog.show());
  });
})();
