import {readdir,writeFile} from 'node:fs/promises';
// Vite lazy walk chunks must be part of the installed offline build too.
const assets=(await readdir('dist/assets')).filter(p=>/\.(js|css)$/.test(p)).map(p=>'/assets/'+p);
await writeFile('dist/precache-v0200.json',JSON.stringify({assets}));
