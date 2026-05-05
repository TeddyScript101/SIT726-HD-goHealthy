const { Jimp } = require('jimp');
const path = require('path');

async function cropLogo() {
  const imagePath = path.join(__dirname, 'assets', 'logo.png');
  const image = await Jimp.read(imagePath);

  // Tagline is at the bottom. We crop the image to remove the bottom ~20%.
  // Using 78% height should safely remove the tagline while keeping the logo and "GoHealthy" text.
  const newHeight = Math.floor(image.bitmap.height * 0.78);
  image.crop(0, 0, image.bitmap.width, newHeight);

  await image.write(imagePath);
  console.log('Logo cropped to remove tagline.');
}

cropLogo().catch(console.error);
