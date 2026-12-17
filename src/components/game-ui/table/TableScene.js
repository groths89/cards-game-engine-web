// The 3D card table. React tells it what the game looks like through update();
// it works out which cards moved and animates them there.
import {
    AmbientLight, CanvasTexture, CircleGeometry, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group,
    Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Quaternion,
    Raycaster, Scene, Shape, ShapeGeometry, SpotLight, SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CardTextures, createFeltTexture } from './cardTextures';
import { cardKey } from './rules';

const CARD_WIDTH = 1;
const CARD_HEIGHT = 1.4;
const CARD_DEPTH = 0.014;
const PILE_SCALE = 1.35;
const OPPONENT_SCALE = 0.72;
const HAND_DISTANCE = 4; // How far in front of the camera your hand floats
const MAX_PIXEL_RATIO = 2;

const FACE_DOWN = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
const FACE_UP = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
const UP = new Vector3(0, 1, 0);
const OUT = new Vector3(0, 0, 1);

const spin = (angle, base) => new Quaternion().setFromAxisAngle(UP, angle).multiply(base);
const easeOut = (t) => 1 - (1 - t) ** 3;

// A steady "random" number from -1 to 1 for each card, so the pile looks tossed but never jitters.
const jitter = (key, salt) => {
    let hash = salt * 7919;
    for (const char of key) hash = (hash * 33 + char.charCodeAt(0)) % 100003;
    return (hash / 100003) * 2 - 1;
};

const roundedRect = (width, height, radius) => {
    const [x, y] = [width / 2, height / 2];
    const shape = new Shape();
    shape.moveTo(-x + radius, -y);
    shape.lineTo(x - radius, -y).quadraticCurveTo(x, -y, x, -y + radius);
    shape.lineTo(x, y - radius).quadraticCurveTo(x, y, x - radius, y);
    shape.lineTo(-x + radius, y).quadraticCurveTo(-x, y, -x, y - radius);
    shape.lineTo(-x, -y + radius).quadraticCurveTo(-x, -y, -x + radius, -y);
    return shape;
};

// One shape with three material slots: face, back and edge.
const createCardGeometry = () => {
    const shape = roundedRect(CARD_WIDTH, CARD_HEIGHT, 0.08);
    const face = new ShapeGeometry(shape, 6);
    const { position, uv } = face.attributes;
    for (let i = 0; i < position.count; i += 1) {
        uv.setXY(i, position.getX(i) / CARD_WIDTH + 0.5, position.getY(i) / CARD_HEIGHT + 0.5);
    }
    const back = face.clone().rotateY(Math.PI);
    face.translate(0, 0, CARD_DEPTH / 2 + 0.001);
    back.translate(0, 0, -CARD_DEPTH / 2 - 0.001);
    const edge = new ExtrudeGeometry(shape, { depth: CARD_DEPTH, bevelEnabled: false, curveSegments: 6 });
    edge.translate(0, 0, -CARD_DEPTH / 2);
    return mergeGeometries([face.toNonIndexed(), back.toNonIndexed(), edge], true);
};

const createGlowTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255, 226, 120, 0.6)');
    gradient.addColorStop(1, 'rgba(255, 205, 25, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
};

export class TableScene {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {{onCardClick: (key: string) => void, onLayout: (seats: object) => void}} handlers
     *   onLayout receives where each player's name tag belongs, in pixels.
     * Throws if the browser cannot do WebGL.
     */
    constructor(canvas, handlers) {
        this.canvas = canvas;
        this.handlers = handlers;
        this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = PCFShadowMap;

        this.scene = new Scene();
        this.camera = new PerspectiveCamera(38, 1, 0.1, 100);
        this.scene.add(this.camera);
        this.handGroup = new Group();
        this.camera.add(this.handGroup);

        this.textures = new CardTextures(() => this.invalidate());
        this.cardGeometry = createCardGeometry();
        this.edgeMaterial = new MeshStandardMaterial({ color: '#e9e4d6', roughness: 0.8 });
        this.backMaterial = new MeshStandardMaterial({ map: this.textures.back(), roughness: 0.55 });
        this.raycaster = new Raycaster();

        this.tweens = new Set();
        this.hand = new Map();      // card key -> mesh
        this.pile = new Map();      // card key -> mesh
        this.opponents = new Map(); // player id -> meshes
        this.seats = new Map();     // player id -> { angle, position }
        this.state = null;
        this.lastSeq = null;
        this.hoveredKey = null;
        this.animate = true;
        this.size = new Vector2(1, 1);

        this.buildTable();
        this.buildLights();
        this.listen();
    }

    // ---------------------------------------------------------------- Setup
    buildTable() {
        this.table = new Group();
        this.scene.add(this.table);

        const felt = new Mesh(
            new CircleGeometry(1, 96),
            new MeshStandardMaterial({ map: createFeltTexture(), roughness: 0.95 }),
        );
        felt.rotation.x = -Math.PI / 2;
        felt.receiveShadow = true;

        const rail = new Mesh(
            new TorusGeometry(1.06, 0.075, 24, 128),
            new MeshStandardMaterial({ color: '#3a1c12', roughness: 0.38, metalness: 0.1 }),
        );
        rail.rotation.x = Math.PI / 2;
        rail.castShadow = true;
        rail.receiveShadow = true;

        const trim = new Mesh(
            new TorusGeometry(0.985, 0.011, 12, 128),
            new MeshStandardMaterial({ color: '#f0b93a', roughness: 0.25, metalness: 0.75, emissive: '#6b4300' }),
        );
        trim.rotation.x = Math.PI / 2;

        const base = new Mesh(
            new CylinderGeometry(1.06, 0.9, 0.12, 96),
            new MeshStandardMaterial({ color: '#1d0d0a', roughness: 0.6 }),
        );
        base.position.y = -0.08;

        this.table.add(felt, rail, trim, base);

        this.turnGlow = new Mesh(
            new PlaneGeometry(4.4, 3.2),
            new MeshBasicMaterial({ map: createGlowTexture(), transparent: true, depthWrite: false }),
        );
        this.turnGlow.rotation.x = -Math.PI / 2;
        this.turnGlow.position.y = 0.012;
        this.turnGlow.visible = false;
        this.scene.add(this.turnGlow);
    }

    buildLights() {
        this.scene.add(new AmbientLight('#cfc6ff', 1.5));

        const lamp = new SpotLight('#fff1d6', 420, 40, Math.PI / 4.5, 0.7);
        lamp.position.set(0, 13, 2);
        lamp.castShadow = true;
        lamp.shadow.mapSize.set(1024, 1024);
        lamp.shadow.bias = -0.0004;
        lamp.shadow.radius = 5;
        this.scene.add(lamp, lamp.target);

        const rim = new DirectionalLight('#8d6bff', 1.1);
        rim.position.set(-8, 5, -8);
        this.scene.add(rim);

        // Lights your hand evenly wherever the camera is.
        const front = new DirectionalLight('#ffffff', 0.9);
        front.position.set(0, 2, 4);
        this.camera.add(front, front.target);
        front.target.position.set(0, 0, -HAND_DISTANCE);
    }

    listen() {
        this.resizeObserver = new ResizeObserver(() => this.resize());
        this.resizeObserver.observe(this.canvas.parentElement);

        this.onPointerMove = (event) => {
            if (event.pointerType === 'touch') return;
            this.setHovered(this.cardAt(event));
        };
        this.onPointerLeave = () => this.setHovered(null);
        this.onClick = (event) => {
            const key = this.cardAt(event);
            if (key) this.handlers.onCardClick(key);
        };
        this.canvas.addEventListener('pointermove', this.onPointerMove);
        this.canvas.addEventListener('pointerleave', this.onPointerLeave);
        this.canvas.addEventListener('click', this.onClick);
    }

    dispose() {
        cancelAnimationFrame(this.frame);
        this.disposed = true;
        this.resizeObserver.disconnect();
        this.canvas.removeEventListener('pointermove', this.onPointerMove);
        this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
        this.canvas.removeEventListener('click', this.onClick);
        this.textures.dispose();
        this.scene.traverse((object) => {
            object.geometry?.dispose();
            [object.material].flat().forEach((material) => {
                material?.map?.dispose();
                material?.dispose();
            });
        });
        this.renderer.dispose();
    }

    // ---------------------------------------------------------------- Drawing
    // Frames are only drawn while something moves, so an idle table costs no battery.
    invalidate() {
        if (!this.frame && !this.disposed) this.frame = requestAnimationFrame((now) => this.draw(now));
    }

    draw(now) {
        this.frame = null;
        for (const tween of [...this.tweens]) tween(now);
        this.renderer.render(this.scene, this.camera);
        if (this.tweens.size) this.invalidate();
    }

    /** Moves a mesh to a new position, rotation and scale. Replaces any move it was still making. */
    move(mesh, target, { duration = 420, delay = 0, arc = 0, onDone } = {}) {
        const finish = () => {
            mesh.position.copy(target.position);
            mesh.quaternion.copy(target.quaternion);
            mesh.scale.setScalar(target.scale);
            this.tweens.delete(mesh.userData.tween);
            mesh.userData.tween = null;
            onDone?.();
        };
        this.tweens.delete(mesh.userData.tween);
        if (!this.animate) {
            finish();
            this.invalidate();
            return;
        }

        const from = { position: mesh.position.clone(), quaternion: mesh.quaternion.clone(), scale: mesh.scale.x };
        let start = null;
        const tween = (now) => {
            start ??= now + delay;
            if (now < start) return;
            const t = Math.min(1, (now - start) / duration);
            if (t === 1) {
                finish();
                return;
            }
            const eased = easeOut(t);
            mesh.position.lerpVectors(from.position, target.position, eased);
            mesh.position.y += Math.sin(Math.PI * t) * arc;
            mesh.quaternion.slerpQuaternions(from.quaternion, target.quaternion, eased);
            mesh.scale.setScalar(from.scale + (target.scale - from.scale) * eased);
        };
        mesh.userData.tween = tween;
        this.tweens.add(tween);
        this.invalidate();
    }

    // ---------------------------------------------------------------- Cards
    createCard(card) {
        const face = card
            ? new MeshStandardMaterial({ map: this.textures.face(card.rank, card.suit), roughness: 0.55 })
            : this.edgeMaterial; // Other players' cards: we do not know what they are
        const mesh = new Mesh(this.cardGeometry, [face, this.backMaterial, this.edgeMaterial]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.key = card ? cardKey(card) : null;
        return mesh;
    }

    removeCard(mesh) {
        this.tweens.delete(mesh.userData.tween);
        mesh.removeFromParent();
        if (mesh.userData.key) mesh.material[0].dispose();
        this.invalidate();
    }

    placeAt(mesh, { position, quaternion, scale }) {
        mesh.position.copy(position);
        mesh.quaternion.copy(quaternion);
        mesh.scale.setScalar(scale);
    }

    cardAt(event) {
        const bounds = this.canvas.getBoundingClientRect();
        const pointer = new Vector2(
            ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
            -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
        );
        this.raycaster.setFromCamera(pointer, this.camera);
        return this.raycaster.intersectObjects([...this.hand.values()], false)[0]?.object.userData.key || null;
    }

    setHovered(key) {
        if (key === this.hoveredKey) return;
        this.hoveredKey = key;
        this.canvas.style.cursor = key ? 'pointer' : '';
        this.layoutHand({ duration: 140 });
    }

    // ---------------------------------------------------------------- Layout
    resize() {
        const { clientWidth: width, clientHeight: height } = this.canvas.parentElement;
        if (!width || !height) return;
        this.size.set(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
        this.renderer.setSize(width, height, false);

        // Wide screens get a wide table, phones held upright get a tall one.
        const aspect = width / height;
        this.isPortrait = aspect < 0.85;
        this.radius = this.isPortrait ? { x: 3.3, z: 4.5 } : { x: 6, z: 3.5 };
        this.table.scale.set(this.radius.x, 2.4, this.radius.z);

        // Pull back until the table fits across the screen.
        this.camera.aspect = aspect;
        const halfFov = Math.tan((this.camera.fov * Math.PI) / 360);
        const fitWidth = (this.radius.x * 1.22) / (halfFov * aspect);
        const fitHeight = (this.radius.z * (this.isPortrait ? 1.55 : 1.5)) / halfFov;
        const distance = Math.max(fitWidth, fitHeight);
        const tilt = this.isPortrait ? 1.12 : 0.9; // Radians above the table
        // Look at a point nearer to you than the middle, which leaves room for your hand.
        const focus = new Vector3(0, 0, this.radius.z * (this.isPortrait ? 0.22 : 0.42));
        this.camera.position.set(0, Math.sin(tilt) * distance, focus.z + Math.cos(tilt) * distance);
        this.camera.lookAt(focus);
        this.camera.updateProjectionMatrix();
        this.camera.updateMatrixWorld(true);

        if (this.state) {
            this.layoutSeats();
            this.layoutAll({ duration: 0 });
        }
        this.invalidate();
    }

    layoutAll(options) {
        this.layoutHand(options);
        this.layoutPile(options);
        this.opponents.forEach((_, id) => this.layoutOpponent(id, options));
    }

    // You sit at the front. Play runs clockwise, so the next player is on your left.
    layoutSeats() {
        const { players, myId } = this.state;
        const myIndex = Math.max(0, players.findIndex((p) => p.id === myId));
        const others = players.slice(myIndex + 1).concat(players.slice(0, myIndex));
        const spread = others.length > 1 ? Math.min(200, 130 + others.length * 12) * (Math.PI / 180) : 0;

        this.seats.clear();
        this.seats.set(players[myIndex]?.id, { position: new Vector3(0, 0, this.radius.z * 0.82), isMe: true });

        const tags = {};
        const margin = this.size.x < 700 ? 58 : 96; // Half a name tag, so none run off the screen
        others.forEach((player, i) => {
            const angle = Math.PI / 2 + spread / 2 - (others.length > 1 ? (i / (others.length - 1)) * spread : 0);
            const at = (factor, y = 0) => new Vector3(
                Math.cos(angle) * this.radius.x * factor, y, -Math.sin(angle) * this.radius.z * factor);
            const position = at(0.74);
            // Cards are turned so their bottom edge points at their owner.
            this.seats.set(player.id, { position, turn: Math.atan2(position.x / this.radius.x, position.z / this.radius.z) });

            const tag = at(1.14, 0.3).project(this.camera);
            tags[player.id] = {
                x: Math.round(Math.min(Math.max(((tag.x + 1) / 2) * this.size.x, margin), this.size.x - margin)),
                y: Math.round(((1 - tag.y) / 2) * this.size.y),
            };
        });
        this.handlers.onLayout(tags);
    }

    handSlots() {
        // Measured at the distance the hand floats at, so it fits any screen.
        const visibleHeight = 2 * HAND_DISTANCE * Math.tan((this.camera.fov * Math.PI) / 360);
        const visibleWidth = visibleHeight * this.camera.aspect;
        const scale = Math.min(visibleHeight * 0.195, visibleWidth * 0.25);
        const count = this.hand.size;
        const room = Math.min(visibleWidth * 0.94, visibleHeight * 1.5) - scale;
        const step = count > 1 ? Math.min(scale * 0.62, room / (count - 1)) : 0;
        const bottom = -visibleHeight / 2 + (CARD_HEIGHT * scale) / 2 + visibleHeight * 0.015;

        return [...this.hand.keys()].map((key, i) => {
            const offset = i - (count - 1) / 2;
            const lean = count > 1 ? offset / ((count - 1) / 2) : 0; // -1 at the left end, 1 at the right
            const isSelected = this.state.selected.has(key);
            const lift = (isSelected ? 0.34 : 0) + (key === this.hoveredKey ? 0.14 : 0);
            return {
                key,
                position: new Vector3(
                    offset * step,
                    bottom - lean * lean * scale * 0.12 + lift * scale,
                    -HAND_DISTANCE + i * 0.012 * scale),
                // A slight turn lets each card tuck in front of the one before it.
                quaternion: new Quaternion().setFromAxisAngle(OUT, -lean * 0.09),
                scale,
            };
        });
    }

    layoutHand(options = {}) {
        if (!this.state) return;
        const { playable } = this.state;
        for (const { key, ...target } of this.handSlots()) {
            const mesh = this.hand.get(key);
            this.lightHandCard(mesh, !playable || playable.has(key));
            this.move(mesh, target, options.deal
                ? { duration: 450, delay: options.deal.get(key) || 0 }
                : { duration: 220, ...options });
        }
        this.invalidate();
    }

    // The lamp doesn't reach your hand, so those cards carry some light of their own.
    lightHandCard(mesh, isPlayable) {
        const [face] = mesh.material;
        face.color.set(isPlayable ? '#ffffff' : '#8d88a8');
        face.emissiveMap = face.map;
        face.emissive.set(isPlayable ? '#8a8a80' : '#000000');
    }

    unlightCard(mesh) {
        const [face] = mesh.material;
        face.color.set('#ffffff');
        face.emissive.set('#000000');
    }

    pileSlot(key, index, spot, count) {
        const gap = this.isPortrait ? 0.62 : 0.8;
        const offset = (spot - (count - 1) / 2) * gap;
        return {
            position: new Vector3(
                offset * PILE_SCALE + jitter(key, 1) * 0.28, 0.03 + index * 0.02, jitter(key, 2) * 0.28 - 0.1),
            quaternion: spin(jitter(key, 3) * 0.3, FACE_UP),
            scale: PILE_SCALE,
        };
    }

    layoutPile(options = {}) {
        [...this.pile.values()].forEach((mesh, index) => {
            const { key, spot, count } = mesh.userData;
            this.move(mesh, this.pileSlot(key, index, spot, count), options);
        });
    }

    layoutOpponent(id, options = {}) {
        const seat = this.seats.get(id);
        const meshes = this.opponents.get(id);
        if (!seat || !meshes) return;
        meshes.forEach((mesh, i) => {
            const lean = meshes.length > 1 ? (i / (meshes.length - 1)) * 2 - 1 : 0;
            const width = Math.min(0.95, 0.12 * meshes.length) * (this.isPortrait ? 0.6 : 1);
            const offset = new Vector3(lean * width, 0.02 + i * 0.016, lean * lean * 0.12).applyAxisAngle(UP, seat.turn);
            this.move(mesh, {
                position: seat.position.clone().add(offset),
                quaternion: spin(seat.turn - lean * 0.35, FACE_DOWN),
                scale: OPPONENT_SCALE * (this.isPortrait ? 0.8 : 1),
            }, options.deal ? { duration: 450, delay: i * 60 } : options);
        });
    }

    // ---------------------------------------------------------------- Game updates
    /**
     * @param state.players    everyone in seating order: { id, hand_size }
     * @param state.myId       your player id
     * @param state.hand       your cards, already sorted
     * @param state.pile       the cards on the pile, oldest first
     * @param state.selected   Set of card keys
     * @param state.playable   Set of card keys that may be played, or null when they all may
     * @param state.turnId     whose turn it is
     * @param state.lastAction the latest move: { seq, type, player_id, cards, cleared }
     */
    update(state, { animate = true } = {}) {
        this.animate = animate;
        this.state = state;
        if (!this.radius) this.resize();
        this.layoutSeats();

        const action = state.lastAction;
        const isNewAction = !!action && this.lastSeq !== null && action.seq > this.lastSeq;
        const handBefore = new Set(this.hand.keys());
        const isDeal = state.hand.filter((card) => !handBefore.has(cardKey(card))).length > 3;

        if (isDeal) this.sweepPile();
        if (isNewAction) this.playAction(action);
        // Catches up on anything we did not see happen, for example after reconnecting.
        if (!action?.cleared || !isNewAction) this.syncPile(state.pile);

        this.syncHand(state.hand, isDeal && this.lastSeq !== null);
        this.syncOpponents(state, isDeal && this.lastSeq !== null);
        this.lastSeq = action?.seq ?? 0;

        const turnSeat = this.seats.get(state.turnId);
        this.turnGlow.visible = !!turnSeat;
        this.turnGlow.scale.setScalar(this.isPortrait ? 0.55 : 0.9);
        if (turnSeat) {
            this.turnGlow.position.x = turnSeat.position.x;
            this.turnGlow.position.z = turnSeat.position.z;
        }
        this.invalidate();
    }

    // Flies the cards of a move onto the pile, then sweeps the pile away if the move cleared it.
    playAction(action) {
        const cards = action.cards.filter((card) => !this.pile.has(cardKey(card)));
        const seat = this.seats.get(action.player_id);

        cards.forEach((card, spot) => {
            const key = cardKey(card);
            let mesh = this.hand.get(key);
            if (mesh) {
                this.hand.delete(key);
                this.unlightCard(mesh);
                this.scene.attach(mesh);
            } else {
                mesh = this.createCard(card);
                this.scene.add(mesh);
                this.placeAt(mesh, {
                    position: (seat?.position || new Vector3()).clone().add(new Vector3(0, 0.3 + spot * 0.03, 0)),
                    quaternion: spin(seat?.turn || 0, FACE_DOWN),
                    scale: OPPONENT_SCALE,
                });
            }
            this.addToPile(key, mesh, spot, cards.length, { duration: 520, delay: spot * 70, arc: 0.9 });
        });

        if (action.cleared) this.sweepPile(cards.length ? 1000 : 250);
    }

    addToPile(key, mesh, spot, count, options) {
        Object.assign(mesh.userData, { key, spot, count });
        this.pile.set(key, mesh);
        this.move(mesh, this.pileSlot(key, this.pile.size - 1, spot, count), options);
    }

    sweepPile(delay = 0) {
        const swept = [...this.pile.values()];
        this.pile.clear();
        const away = () => swept.forEach((mesh, i) => this.move(mesh, {
            position: new Vector3(this.radius.x * 1.9, 0.6 + i * 0.02, -this.radius.z * 1.3),
            quaternion: spin(2 + jitter(mesh.userData.key, 4) * 2, FACE_DOWN),
            scale: PILE_SCALE * 0.5,
        }, { duration: 520, delay: i * 25, arc: 0.6, onDone: () => this.removeCard(mesh) }));

        if (delay && this.animate) setTimeout(() => !this.disposed && away(), delay);
        else away();
    }

    syncPile(cards) {
        const wanted = new Set(cards.map(cardKey));
        this.pile.forEach((mesh, key) => {
            if (!wanted.has(key)) {
                this.pile.delete(key);
                this.removeCard(mesh);
            }
        });
        cards.filter((card) => !this.pile.has(cardKey(card))).forEach((card) => {
            const mesh = this.createCard(card);
            this.scene.add(mesh);
            this.addToPile(cardKey(card), mesh, 0, 1, { duration: 0 });
        });
    }

    syncHand(cards, isDeal) {
        const wanted = new Set(cards.map(cardKey));
        this.hand.forEach((mesh, key) => {
            if (!wanted.has(key)) this.removeCard(mesh);
        });

        const deal = isDeal ? new Map() : null;
        const next = new Map();
        cards.forEach((card, i) => {
            const key = cardKey(card);
            let mesh = this.hand.get(key);
            if (!mesh) {
                mesh = this.createCard(card);
                // New cards start on the table, where the dealer would be.
                this.scene.add(mesh);
                this.placeAt(mesh, { position: new Vector3(0, 0.4, 0), quaternion: FACE_DOWN, scale: OPPONENT_SCALE });
                this.handGroup.attach(mesh);
                deal?.set(key, i * 60);
            }
            next.set(key, mesh);
        });
        this.hand = next;
        this.layoutHand(deal ? { deal } : { duration: this.lastSeq === null ? 0 : 220 });
    }

    syncOpponents({ players, myId }, isDeal) {
        const present = new Set(players.map((p) => p.id));
        this.opponents.forEach((meshes, id) => {
            if (!present.has(id)) {
                meshes.forEach((mesh) => this.removeCard(mesh));
                this.opponents.delete(id);
            }
        });

        players.filter((player) => player.id !== myId).forEach((player) => {
            const meshes = this.opponents.get(player.id) || [];
            this.opponents.set(player.id, meshes);
            while (meshes.length > player.hand_size) this.removeCard(meshes.pop());
            while (meshes.length < player.hand_size) {
                const mesh = this.createCard(null);
                this.placeAt(mesh, { position: new Vector3(0, 0.4, 0), quaternion: FACE_DOWN, scale: OPPONENT_SCALE });
                this.scene.add(mesh);
                meshes.push(mesh);
            }
            this.layoutOpponent(player.id, isDeal ? { deal: true } : { duration: this.lastSeq === null ? 0 : 260 });
        });
    }
}
