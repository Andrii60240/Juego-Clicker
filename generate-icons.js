// generate-icons.js
const sharp = require('sharp');
const fs = require('fs');

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

if (!fs.existsSync('icons')) {
  fs.mkdirSync('icons');
}

sizes.forEach((s) => {
  sharp('icon.svg')
    .resize(s, s)
    .png()
    .toFile('icons/icon-' + s + '.png')
    .then(() => console.log('icon-' + s + '.png done'))
    .catch((err) => console.error(s, err));
});