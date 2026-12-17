// Draws card faces, the card back and the felt onto canvases, for use as 3D textures.
import { CanvasTexture, SRGBColorSpace } from 'three';
import jackImage from '../../../assets/jack-face-card.jpg';
import queenImage from '../../../assets/queen-face-card.jpg';
import kingImage from '../../../assets/king-face-card.jpg';
import logoImage from '../../../assets/gregs-games-social-logo-v2.png';

const WIDTH = 500;
const HEIGHT = 700;
const RED = '#d42440';
const BLACK = '#1b1833';
const FACE_IMAGES = { J: jackImage, Q: queenImage, K: kingImage };

// Pip positions as fractions of the pip area, the way printed cards lay them out.
const L = 0, C = 0.5, R = 1;
const PIPS = {
    2: [[C, 0], [C, 1]],
    3: [[C, 0], [C, 0.5], [C, 1]],
    4: [[L, 0], [R, 0], [L, 1], [R, 1]],
    5: [[L, 0], [R, 0], [C, 0.5], [L, 1], [R, 1]],
    6: [[L, 0], [R, 0], [L, 0.5], [R, 0.5], [L, 1], [R, 1]],
    7: [[L, 0], [R, 0], [C, 0.25], [L, 0.5], [R, 0.5], [L, 1], [R, 1]],
    8: [[L, 0], [R, 0], [C, 0.25], [L, 0.5], [R, 0.5], [C, 0.75], [L, 1], [R, 1]],
    9: [[L, 0], [R, 0], [L, 1 / 3], [R, 1 / 3], [C, 0.5], [L, 2 / 3], [R, 2 / 3], [L, 1], [R, 1]],
    10: [[L, 0], [R, 0], [C, 1 / 6], [L, 1 / 3], [R, 1 / 3], [L, 2 / 3], [R, 2 / 3], [C, 5 / 6], [L, 1], [R, 1]],
};

// Suit outlines in a 100 x 100 box.
const SUIT_PATHS = {
    H: 'M50 94 C20 68 4 50 4 30 C4 14 16 5 28 5 C38 5 46 11 50 20 C54 11 62 5 72 5 C84 5 96 14 96 30 C96 50 80 68 50 94 Z',
    D: 'M50 3 C60 22 72 37 86 50 C72 63 60 78 50 97 C40 78 28 63 14 50 C28 37 40 22 50 3 Z',
    S: 'M50 4 C62 24 95 40 95 62 C95 76 84 83 74 83 C66 83 59 79 55 73 C56 84 61 91 69 96 L31 96 C39 91 44 84 45 73 C41 79 34 83 26 83 C16 83 5 76 5 62 C5 40 38 24 50 4 Z',
    C: 'M50 4 C63 4 72 13 72 25 C72 31 70 36 66 40 C69 39 72 38 76 38 C88 38 97 47 97 59 C97 71 88 80 76 80 C67 80 59 76 55 69 C56 82 61 91 69 96 L31 96 C39 91 44 82 45 69 C41 76 33 80 24 80 C12 80 3 71 3 59 C3 47 12 38 24 38 C28 38 31 39 34 40 C30 36 28 31 28 25 C28 13 37 4 50 4 Z',
};

const newCanvas = (width, height) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return [canvas, canvas.getContext('2d')];
};

const toTexture = (canvas) => {
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
};

const loadImage = (src) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
});

const drawSuit = (ctx, suit, x, y, size, flipped = false) => {
    ctx.save();
    ctx.translate(x, y);
    if (flipped) ctx.rotate(Math.PI);
    ctx.scale(size / 100, size / 100);
    ctx.translate(-50, -50);
    ctx.fill(new Path2D(SUIT_PATHS[suit]));
    ctx.restore();
};

// Fills a box with an image, cropping from the bottom so faces stay in view.
const drawCover = (ctx, image, x, y, width, height) => {
    const scale = Math.max(width / image.width, height / image.height);
    const sourceWidth = width / scale;
    ctx.drawImage(image, (image.width - sourceWidth) / 2, 0, sourceWidth, height / scale, x, y, width, height);
};

const drawFace = (ctx, rank, suit) => {
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = suit === 'H' || suit === 'D' ? RED : BLACK;

    for (const flipped of [false, true]) {
        ctx.save();
        if (flipped) {
            ctx.translate(WIDTH, HEIGHT);
            ctx.rotate(Math.PI);
        }
        // Large indexes, so a tightly fanned hand stays readable.
        ctx.font = '900 112px "Exo 2 Variable", "Arial Black", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        if (rank === '10') ctx.letterSpacing = '-10px';
        ctx.fillText(rank, 64, 108, 104);
        drawSuit(ctx, suit, 64, 162, 74);
        ctx.restore();
    }

    if (rank === 'A') {
        drawSuit(ctx, suit, WIDTH / 2, HEIGHT / 2, 260);
    } else if (PIPS[rank]) {
        for (const [x, y] of PIPS[rank]) {
            drawSuit(ctx, suit, 168 + x * 164, 130 + y * 440, 92, y > 0.5);
        }
    }
};

const drawFaceArt = (ctx, image, suit) => {
    const [x, y, width, height] = [122, 60, 256, 580];
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 14);
    ctx.clip();
    drawCover(ctx, image, x, y, width, height);
    ctx.restore();
    ctx.lineWidth = 5;
    ctx.strokeStyle = suit === 'H' || suit === 'D' ? RED : BLACK;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 14);
    ctx.stroke();
};

const drawBack = (ctx) => {
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.beginPath();
    ctx.roundRect(24, 24, WIDTH - 48, HEIGHT - 48, 22);
    ctx.clip();
    const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    gradient.addColorStop(0, '#6a43d8');
    gradient.addColorStop(1, '#2d1a78');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 5;
    for (let offset = -HEIGHT; offset < WIDTH + HEIGHT; offset += 44) {
        ctx.beginPath();
        ctx.moveTo(offset, 0);
        ctx.lineTo(offset + HEIGHT, HEIGHT);
        ctx.moveTo(offset, 0);
        ctx.lineTo(offset - HEIGHT, HEIGHT);
        ctx.stroke();
    }
    ctx.strokeStyle = '#fecd19';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(44, 44, WIDTH - 88, HEIGHT - 88, 14);
    ctx.stroke();
};

const drawBackLogo = (ctx, logo) => {
    ctx.fillStyle = '#1b1150';
    ctx.beginPath();
    ctx.arc(WIDTH / 2, HEIGHT / 2, 158, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const height = 250;
    const width = height * (logo.width / logo.height);
    ctx.drawImage(logo, (WIDTH - width) / 2, (HEIGHT - height) / 2, width, height);
};

export class CardTextures {
    // onChange is called when artwork finishes loading, so the scene can redraw.
    constructor(onChange) {
        this.onChange = onChange;
        this.faces = new Map();
        this.disposed = false;
    }

    // Paints now, then again once fonts and artwork have arrived.
    create(paint, assets) {
        const [canvas, ctx] = newCanvas(WIDTH, HEIGHT);
        paint(ctx, []);
        const texture = toTexture(canvas);
        Promise.all(assets).then((loaded) => {
            if (this.disposed) return;
            ctx.reset();
            paint(ctx, loaded);
            texture.needsUpdate = true;
            this.onChange();
        }).catch(() => {}); // The card is still playable without its artwork
        return texture;
    }

    face(rank, suit) {
        const key = rank + suit;
        if (!this.faces.has(key)) {
            const image = FACE_IMAGES[rank];
            this.faces.set(key, this.create((ctx, [, art]) => {
                drawFace(ctx, rank, suit);
                if (art) drawFaceArt(ctx, art, suit);
            }, [document.fonts.load('900 112px "Exo 2 Variable"'), ...(image ? [loadImage(image)] : [])]));
        }
        return this.faces.get(key);
    }

    back() {
        if (!this.backTexture) {
            this.backTexture = this.create((ctx, [logo]) => {
                drawBack(ctx);
                if (logo) drawBackLogo(ctx, logo);
            }, [loadImage(logoImage)]);
        }
        return this.backTexture;
    }

    dispose() {
        this.disposed = true;
        this.faces.forEach((texture) => texture.dispose());
        this.backTexture?.dispose();
    }
}

// Felt with a soft glow in the middle, a fine weave and an inlaid ring of suits.
export const createFeltTexture = () => {
    const size = 1024;
    const middle = size / 2;
    const [canvas, ctx] = newCanvas(size, size);
    const gradient = ctx.createRadialGradient(middle, middle, 0, middle, middle, middle);
    gradient.addColorStop(0, '#2fa06a');
    gradient.addColorStop(0.65, '#16714c');
    gradient.addColorStop(1, '#0a4332');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 26000; i += 1) {
        ctx.fillStyle = i % 2 ? 'rgba(255, 255, 255, 0.035)' : 'rgba(0, 0, 0, 0.06)';
        ctx.fillRect(Math.random() * size, Math.random() * size, 3, 1);
    }

    ctx.strokeStyle = 'rgba(254, 205, 25, 0.55)';
    ctx.lineWidth = 4;
    for (const radius of [268, 282]) {
        ctx.beginPath();
        ctx.arc(middle, middle, radius, 0, Math.PI * 2);
        ctx.stroke();
    }
    return toTexture(canvas);
};
