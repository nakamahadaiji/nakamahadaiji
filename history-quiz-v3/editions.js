"use strict";
// Add another entry when a new printed chapter is prepared. Each edition has an independent save.
window.ANKI_EDITIONS = [
  {id:"sites-temples", title:"遺跡・古墳・寺院編", path:"sites-temples.html", total:115, storageKey:"anki-tobatsu-v3:sites-temples", legacyKey:"anki-tobatsu-v2", legacyV1Key:"anki-tobatsu-v1", theme:"standard"}
];
window.ANKI_EDITION = window.ANKI_EDITIONS.find(e=>e.id===document.body.dataset.edition)||window.ANKI_EDITIONS[0];
