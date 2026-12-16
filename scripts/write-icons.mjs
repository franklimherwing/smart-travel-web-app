import sharp from 'sharp';
// Generate the PNG sizes already referenced by the installed Home-screen app.
await Promise.all([192,512].map(size=>sharp('public/icons/icon.svg').resize(size,size).png().toFile('public/icons/icon-'+size+'.png')));
