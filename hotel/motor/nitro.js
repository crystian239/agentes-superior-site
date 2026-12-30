// Leitor do formato .nitro: uint16 com a quantidade de arquivos e, para cada um, nome e conteúdo zlib.
export async function lerNitro(buffer) {
    const v = new DataView(buffer), arquivos = {};
    let p = 2;
    for (let i = v.getUint16(0); i > 0; i--) {
        const n = v.getUint16(p); p += 2;
        const nome = new TextDecoder().decode(new Uint8Array(buffer, p, n)); p += n;
        const t = v.getUint32(p); p += 4;
        const fluxo = new Blob([new Uint8Array(buffer, p, t)]).stream().pipeThrough(new DecompressionStream('deflate'));
        arquivos[nome] = await new Response(fluxo).arrayBuffer(); p += t;
    }
    return arquivos;
}

export function tela(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w); c.height = Math.max(1, h);
    return c;
}

export class Bundle {
    #cache = new Map();
    constructor(json, imagem) { this.json = json; this.imagem = imagem; }

    static async baixar(url) {
        const r = await fetch(url);
        if (!r.ok) throw new Error(`${r.status} ${url}`);
        const arquivos = await lerNitro(await r.arrayBuffer());
        const achar = fim => arquivos[Object.keys(arquivos).find(n => n.endsWith(fim))];
        return new Bundle(JSON.parse(new TextDecoder().decode(achar('.json'))), await createImageBitmap(new Blob([achar('.png')])));
    }

    // Imagem pronta (cor aplicada e espelhada) e sua posição em relação à origem do objeto.
    sprite(nome, cor = null) {
        const chave = `${nome}|${cor}`;
        if (this.#cache.has(chave)) return this.#cache.get(chave);
        const a = this.json.assets[nome], fonte = a?.source ?? nome, quadros = this.json.spritesheet.frames;
        const q = a && (quadros[`${this.json.name}_${fonte}`] ?? quadros[fonte]);
        let s = null;
        if (q) {
            const { w, h } = q.sourceSize, c = tela(w, h), ctx = c.getContext('2d', { willReadFrequently: true });
            if (a.flipH) { ctx.translate(w, 0); ctx.scale(-1, 1); }
            const desenhar = () => ctx.drawImage(this.imagem, q.frame.x, q.frame.y, q.frame.w, q.frame.h, q.spriteSourceSize.x, q.spriteSourceSize.y, q.frame.w, q.frame.h);
            desenhar();
            if (cor !== null && cor !== 0xffffff) {
                ctx.globalCompositeOperation = 'multiply';
                ctx.fillStyle = `#${cor.toString(16).padStart(6, '0')}`;
                ctx.fillRect(0, 0, w, h);
                ctx.globalCompositeOperation = 'destination-in';
                desenhar();
            }
            s = { imagem: c, w, h, x: a.flipH ? a.x - w : -a.x, y: -a.y };
        }
        this.#cache.set(chave, s);
        return s;
    }
}
