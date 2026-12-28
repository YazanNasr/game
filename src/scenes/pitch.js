// The stadium is painted on a small pixel grid and scaled by the browser.
class PitchScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }

  draw() {
    const { canvas } = this;
    canvas.width = 640;
    canvas.height = Math.round(Math.min(1800, Math.max(240, 640 * canvas.clientHeight / canvas.clientWidth)));
    this.h = canvas.height;
    // Tall windows show more sky and foreground without stretching the goals.
    this.fieldScale = Math.min(this.h, 600);
    this.touchline = Math.round(this.h * .75);
    this.ground = this.touchline + Math.round(this.fieldScale * .11);
    this.seed = 248;
    this.sky();
    this.skyline();
    this.floodlights();
    this.stands();
    this.grass();
    this.goal();
    this.ctx.save();
    this.ctx.translate(640, 0);
    this.ctx.scale(-1, 1);
    this.goal();
    this.ctx.restore();
  }

  // Keep details in the same places when resizing the window.
  random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  rect(x, y, w, h, color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  line(x, y, endX, endY, color, size = 1) {
    const steps = Math.max(Math.abs(endX - x), Math.abs(endY - y), 1);
    for (let i = 0; i <= steps; i++) {
      this.rect(x + (endX - x) * i / steps, y + (endY - y) * i / steps, size, size, color);
    }
  }

  glow(x, y, radius, color) {
    const light = this.ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + "00");
    this.rect(x - radius, y - radius, radius * 2, radius * 2, light);
  }

  sky() {
    const horizon = this.touchline;
    const sky = this.ctx.createLinearGradient(0, 0, 0, horizon);
    ["#393281", "#8260c6", "#dc75b0", "#ff9078", "#ffd583", "#ffe99b"].forEach(
      (color, i) => sky.addColorStop(i / 5, color)
    );
    this.rect(0, 0, 640, horizon, sky);
    for (let i = 0; i < 95; i++) {
      const x = this.random() * 640, y = this.random() * horizon * .38;
      this.rect(x, y, 1, 1, "#fff6d79c");
      if (i % 13 === 0) {
        this.rect(x - 1, y, 3, 1, "#ffe9d5b0");
        this.rect(x, y - 1, 1, 3, "#ffe9d5b0");
      }
    }

    const sunY = horizon - Math.round(this.fieldScale * .21);
    this.glow(320, sunY, 144, "#ffb64fff");
    this.glow(320, sunY, 83, "#ffdc66ff");
    for (let y = -41; y <= 41; y++) {
      const r = Math.round(Math.sqrt(41 * 41 - y * y));
      if (y < 4 || y % 7 > 0) this.rect(320 - r, sunY + y, 2 * r, 1, "#fff8bd");
    }

    // Layers of sunlit clouds, with darker banks at the edges.
    this.cloud(50, horizon * .36, 112, 39, "#9356ab", "#fa8f9d", "#ffb084");
    this.cloud(606, horizon * .32, 129, 41, "#9356ab", "#f688a3", "#ffa986");
    this.cloud(174, horizon * .49, 77, 16, "#ef809a", "#ffac87", "#ffce92");
    this.cloud(470, horizon * .53, 83, 22, "#ed779a", "#ffa47e", "#ffd38b");
    this.cloud(12, horizon * .59, 139, 44, "#bd579a", "#f47d89", "#ffbd81");
    this.cloud(625, horizon * .62, 122, 39, "#bd579a", "#f47d89", "#ffbd81");
    for (let i = 0; i < 38; i++) {
      const x = this.random() * 640;
      const y = (.34 + this.random() * .42) * horizon;
      this.rect(x, y, 4 + this.random() * 48, this.random() * 2 + 1, "#ffce9275");
    }
    for (const [x, y, s] of [[226, .39, 3], [239, .36, 2], [247, .4, 2], [397, .49, 2], [405, .46, 3]]) {
      this.line(x - s, y * horizon, x, y * horizon + s / 2, "#853f73");
      this.line(x, y * horizon + s / 2, x + s, y * horizon - 1, "#853f73");
    }
  }

  cloud(cx, base, width, height, shadow, mid, edge) {
    const puffs = [];
    for (let x = -width; x <= width; x += 6 + this.random() * 25) {
      const r = height * (1 - Math.abs(x / width)) * (.4 + this.random() * .75);
      puffs.push({ x, r });
    }
    for (let x = -width; x <= width; x += 2) {
      let top = 1;
      for (const puff of puffs) {
        const dx = (x - puff.x) * .78;
        if (Math.abs(dx) < puff.r) top = Math.max(top, Math.sqrt(puff.r ** 2 - dx ** 2));
      }
      top = Math.round(top);
      const rim = Math.round(top * .2 + 1);
      this.rect(cx + x, base - top, 2, top, edge);
      this.rect(cx + x, base - top + 1, 2, top - 1, mid);
      this.rect(cx + x, base - top + rim, 2, top - rim, shadow);
    }
    for (let i = 0; i < 18; i++) {
      this.rect(cx + (this.random() * 2 - 1) * width, base + this.random() * 6, 6 + this.random() * 24, 1, mid);
    }
  }

  skyline() {
    const base = this.touchline - 20;
    for (const [layer, color] of ["#e17a85", "#b85b87", "#774585"].entries()) {
      for (let x = 0; x < 640;) {
        const width = Math.floor(7 + this.random() * 16);
        const distance = Math.min(1, Math.abs(x - 320) / 140);
        const height = Math.round((.18 + this.random() * .22 + distance * .55 - layer * .12) * this.fieldScale * .31);
        const y = base - height;
        const side = x < 320 ? x + width - 3 : x;
        this.rect(x, y, width, height, color);
        this.rect(side, y, 3, height, "#ffb07962");
        if (this.random() < .55) {
          this.rect(x + 3, y - 4, width - 6, 4, color);
          this.rect(x + 5, y - 11, 1, 9, color);
          this.rect(x + 5, y - 12, 1, 1, "#ffdf95");
        }
        for (let row = y + 3; row < base; row += 5) {
          for (let col = x + 2; col < x + width - 2; col += 4) {
            if (this.random() < .32) this.rect(col, row, 2, 2, "#ffcc84ad");
          }
        }
        x += width + Math.floor(this.random() * 4);
      }
    }
  }

  floodlights() {
    for (const x of [90, 550]) {
      const y = this.touchline - Math.round(this.fieldScale * .515);
      const end = this.touchline - 34;
      for (let i = y; i < end; i += 10) {
        this.line(x - 5, i, x + 5, i + 10, "#4d3873");
        this.line(x + 5, i, x - 5, i + 10, "#4d3873");
      }
      for (const dx of [-7, 5]) {
        this.rect(x + dx, y, 3, end - y, "#34295e");
        this.rect(x + dx + 2, y, 1, end - y, "#975698");
      }
      this.rect(x - 25, y - 12, 50, 26, "#332852");
      this.rect(x - 23, y - 10, 46, 22, "#75618f");
      for (let j = -1; j <= 1; j++) {
        for (let i = -3; i <= 3; i++) {
          this.rect(x + i * 6 - 2, y + j * 7 - 2, 5, 5, "#fffdf1");
        }
      }
      this.glow(x, y, 58, "#ffefafa8");
      this.glow(x, y, 34, "#fffbe399");
    }
  }

  stands() {
    const bottom = this.touchline;
    const roof = x => bottom - 42 - Math.round((Math.abs(x - 320) / 320) ** 2 * this.fieldScale * .21);
    for (let x = 12; x < 640; x += 44) {
      const y = roof(x);
      this.rect(x, y - 16, 1, 17, "#4e3061");
      const color = x < 320 ? "#fe5d56" : "#53bcff";
      this.rect(x + 1, y - 16, 6, 6, color);
      this.rect(x + 7, y - 15, 6, 5, color);
      this.rect(x + 1, y - 14, 6, 2, "#fff5dabe");
    }

    // Curved tiers, aisle gaps and rows of spectators.
    for (let x = 0; x < 640; x++) {
      const y = roof(x);
      this.rect(x, y, 1, bottom - y, "#302553");
      this.rect(x, y, 1, 2, "#ff9e88");
      this.rect(x, y + 3, 1, 2, "#633878");
      this.rect(x, y + 6, 1, 2, "#161e46");
      this.rect(x, y + 8, 1, 1, "#c574ab");
      if (x % 14 < 10) this.rect(x, y + 4, 1, 2, "#ffdfbf");
    }
    const crowd = ["#584184", "#ab568c", "#8d6cb0", "#dec0bc", "#6f72aa", "#e99a83", "#3a467a"];
    for (let y = bottom - 17; y > roof(0); y -= 4) {
      for (let x = 0; x < 640; x += 3) {
        if (y < roof(x) + 11 || x % 69 < 5) continue;
        const dx = x + Math.round(this.random());
        const color = this.random() < .28 ? (x < 320 ? "#ee6372" : "#508ded")
          : crowd[Math.floor(this.random() * crowd.length)];
        this.rect(dx, y - this.random(), 2, 2, color);
        this.rect(dx - 1, y + 2, 4, 1, "#514175");
      }
    }
    for (let x = 0; x < 640; x++) {
      const y = Math.round((roof(x) + bottom) / 2) - 5;
      this.rect(x, y, 1, 8, "#201b47");
      this.rect(x, y, 1, 2, "#664782");
      if (x % 44 > 3) this.rect(x, y + 3, 1, 2, x < 320 ? "#d45473" : "#4d79dc");
    }

    this.rect(0, bottom - 16, 640, 16, "#151a3b");
    this.rect(0, bottom - 16, 640, 1, "#9081b4");
    for (let x = 0; x < 640; x += 40) {
      this.rect(x, bottom - 13, 39, 10, "#363264");
      this.rect(x, bottom - 13, 39, 1, "#61588c");
      const color = x < 320 ? "#ff6474" : "#53c3ff";
      for (let i = 0; i < 3; i++) {
        const start = x + 10 + 6 * i;
        this.line(start, bottom - 8, start + 2, bottom - 11, color, 3);
      }
    }
  }

  grass() {
    const top = this.touchline;
    const depth = Math.round(this.fieldScale * .25);
    const fieldEnd = top + depth;
    const turf = this.ctx.createLinearGradient(0, top, 0, fieldEnd);
    turf.addColorStop(0, "#47b969");
    turf.addColorStop(.23, "#8ada58");
    turf.addColorStop(.55, "#44c459");
    turf.addColorStop(1, "#118356");
    this.rect(0, top, 640, this.h - top, turf);
    for (let y = 0; y < this.h - top; y++) {
      const span = 44 + 35 * y / depth;
      for (let i = -8; i < 8; i += 2) {
        this.rect(320 + span * i, top + y, span, 1, "#116c4c28");
      }
    }
    for (let i = 0; i < 2800; i++) {
      this.rect(this.random() * 640, top + this.random() * (this.h - top), 1 + this.random() * 3, 1,
        i % 2 ? "#12663d30" : "#e1ff8838");
    }
    const chalk = "#ecffd1";
    const mid = this.ground;
    this.rect(0, top + 4, 640, 2, chalk);
    this.rect(0, fieldEnd - 13, 640, 3, chalk);
    this.rect(319, top + 4, 3, depth - 14, chalk);
    // Paint the center circle in perspective.
    const ry = Math.round(depth * .25);
    for (let x = -79; x <= 79; x++) {
      const outer = ry * Math.sqrt(1 - (x / 79) ** 2);
      const inner = (ry - 2) * Math.sqrt(Math.max(0, 1 - (x / 75) ** 2));
      this.rect(320 + x, mid - outer, 1, Math.ceil(outer - inner), chalk);
      this.rect(320 + x, mid + inner, 1, Math.ceil(outer - inner), chalk);
    }
    this.rect(315, mid - 1, 11, 3, chalk);
    for (const side of [0, 640]) {
      const sign = side === 0 ? 1 : -1;
      const y = top + Math.round(depth * .175);
      const end = fieldEnd - Math.round(depth * .23);
      this.rect(side, y, sign * 159, 2, chalk);
      this.rect(side, end, sign * 113, 2, chalk);
      this.line(side + sign * 159, y, side + sign * 113, end, chalk, 2);
      this.rect(side + sign * 118, mid, sign * 6, 2, chalk);
    }
    if (this.h > fieldEnd) {
      const shade = this.ctx.createLinearGradient(0, fieldEnd, 0, this.h);
      shade.addColorStop(0, "#142b4400");
      shade.addColorStop(1, "#142b44db");
      this.rect(0, fieldEnd, 640, this.h - fieldEnd, shade);
    }
    for (let i = 0; i < 600; i++) {
      const x = this.random() * 640, y = this.h - this.random() * 7;
      this.line(x, y, x + 1, y - this.random() * 2, i % 2 ? "#14714e" : "#47b650");
    }
  }

  goal() {
    const floor = this.ground;
    const top = floor - Math.round(this.fieldScale * .355);
    const front = 81;
    const back = 13;
    const slope = 23;
    const height = floor - top;

    // Ground shadow and the shaded interior of the net.
    for (let i = 0; i < 7; i++) this.rect(back - i * 2, floor + i, 74, 1, "#11453577");
    for (let y = 0; y < height; y++) {
      const edge = back + slope * (1 - y / height);
      this.rect(edge, top + y, front - edge, 1, "#18214e85");
    }
    // Interwoven diagonal mesh, clipped to the sloping rear support.
    for (let y = 0; y < height; y++) {
      const edge = Math.round(back + slope * (1 - y / height));
      for (let x = edge; x < front; x++) {
        if ((x + y) % 10 === 0 || (x - y) % 10 === 0) this.rect(x, top + y, 1, 1, "#e7f6ffd9");
      }
    }
    this.line(back, floor - 3, back + slope, top, "#35456d", 5);
    this.line(back + 1, floor - 3, back + slope + 1, top, "#c6d8ee", 3);
    this.rect(back, floor - 3, 72, 5, "#405674");
    this.rect(back, floor - 3, 72, 3, "#c2dbed");
    this.rect(back + slope - 1, top - 3, front - back - slope + 7, 9, "#31415e");
    this.rect(back + slope, top - 2, front - back - slope + 5, 6, "#becde3");
    this.rect(back + slope, top - 2, front - back - slope + 5, 3, "#ffffff");
    this.rect(front - 3, top - 2, 10, height + 4, "#33405e");
    this.rect(front - 2, top - 2, 8, height + 2, "#abbfdc");
    this.rect(front, top - 2, 5, height + 1, "#ffffff");
    this.rect(front - 2, top - 2, 7, 5, "#ffffff");
    this.rect(front - 3, floor, 10, 2, "#4e776b");
  }
}
