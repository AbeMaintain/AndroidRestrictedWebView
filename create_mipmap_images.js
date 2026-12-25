const { Jimp } = require('jimp');
const decodeIco = require('decode-ico');
const fs = require('fs');

const sizes = {
    xxxhdpi: 192,
    xxhdpi: 144,
    xhdpi: 96,
    hdpi: 72,
    mdpi: 48,
    ldpi: 36,
};

async function readImage(imageUrl) {
    const response = await fetch(imageUrl);
    if (!response.ok) throw new Error(`Could not download the icon: HTTP ${response.status}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    // Jimp can't decode .ico files (header 00 00 01 00), so take the largest image inside
    if (buffer.length < 4 || buffer.readUInt32BE(0) !== 0x00000100) return Jimp.read(buffer);
    const largest = decodeIco(buffer).reduce((a, b) => (b.width > a.width ? b : a));
    if (largest.type === 'png') return Jimp.read(Buffer.from(largest.data));
    return Jimp.fromBitmap({ width: largest.width, height: largest.height, data: Buffer.from(largest.data) });
}

async function main(imageUrl) {
    const image = await readImage(imageUrl);
    await image.clone().resize({ w: 512, h: 512 }).write('app/src/main/ic_launcher-playstore.png');
    for (const [sizeName, sizePixels] of Object.entries(sizes)) {
        const mipmapFolder = `app/src/main/res/mipmap-${sizeName}`;
        if (!fs.existsSync(mipmapFolder)) {
            fs.mkdirSync(mipmapFolder, { recursive: true });
        }
        const launcherPath = `app/src/main/res/mipmap-${sizeName}/ic_launcher.png`;
        const roundPath = `app/src/main/res/mipmap-${sizeName}/ic_launcher_round.png`;
        const resized = image.clone().resize({ w: sizePixels, h: sizePixels });
        await resized.write(launcherPath);
        await resized.clone().circle().write(roundPath);
    }
}
if (require.main === module) {
    const arg = process.argv[2];
    if (!arg) throw new Error('missing argument');
    main(arg);
}
