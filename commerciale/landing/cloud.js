(() => {
  const views = {
    orbitale: {title:'Prospettiva 3D', description:'La distribuzione dell?attivit? in rapporto a prezzo e tempo, con i livelli della sessione.'},
    frontale: {title:'Vista frontale', description:'Il tempo scorre in orizzontale: osserva come i cluster si distribuiscono sui prezzi.'},
    laterale: {title:'Vista laterale', description:'La prospettiva del profilo mette in evidenza la distribuzione verticale sui livelli di prezzo.'},
    alto: {title:'Vista dall?alto', description:'Una lettura della nuvola dall?alto lungo il tempo e la profondit? grafica.'}
  };
  const image = document.getElementById('cloudImage');
  const dialog = document.getElementById('cloudDialog');
  const dialogImage = document.getElementById('cloudDialogImage');
  const caption = document.getElementById('cloudDialogCaption');
  const tabs = [...document.querySelectorAll('[data-cloud-view]')];
  function select(name) {
    const view = views[name]; if (!view) return;
    image.src = `gold-${name}.png`; image.alt = `Nuvola XAUUSD: ${view.title}`;
    document.getElementById('cloudViewTitle').textContent = view.title;
    document.getElementById('cloudViewDescription').textContent = view.description;
    for (const tab of tabs) tab.setAttribute('aria-selected', String(tab.dataset.cloudView === name));
    dialogImage.src = image.src; dialogImage.alt = image.alt; caption.textContent = `${view.title} ? Schermata reale XAUUSD`;
  }
  for (const tab of tabs) tab.addEventListener('click', () => select(tab.dataset.cloudView));
  document.getElementById('cloudOpen').addEventListener('click', () => { dialogImage.src = image.src; dialogImage.alt = image.alt; if (typeof dialog.showModal === 'function') dialog.showModal(); else window.open(image.src, '_blank', 'noopener'); });
})();
