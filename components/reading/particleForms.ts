import * as THREE from "three";
import { projects } from "@/data/portfolio";

type Point = [number, number, number];

/** All builders produce point attributes. No surface geometry is rendered. */
export class ParticleForm {
  private positions: number[] = [];
  private attributes: number[] = [];
  private seed = 7136;

  random() { this.seed = (1664525 * this.seed + 1013904223) >>> 0; return this.seed / 4294967296; }
  point(x: number, y: number, z: number, strength = 1, size = .045, face = 0) {
    this.positions.push(x, y, z);
    this.attributes.push(this.random(), size * (.8 + this.random() * .4), strength, face);
    return this;
  }
  line(a: Point, b: Point, strength = .8, step = .025) {
    const count = Math.max(2, Math.ceil(Math.hypot(...a.map((v, i) => v - b[i])) / step));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      this.point(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, strength);
    }
    return this;
  }
  path(points: Point[], strength = .8) {
    for (let i = 1; i < points.length; i++) this.line(points[i - 1], points[i], strength);
    return this;
  }
  ring(radius: number, z = 0, count = 420, strength = .7) {
    for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2, jitter = (this.random() - .5) * .018;
      this.point(Math.cos(a) * (radius + jitter), Math.sin(a) * (radius + jitter), z + (this.random() - .5) * .018, strength, .04);
    }
    return this;
  }
  sphere(radius: number, count: number, center: Point = [0, 0, 0]) {
    for (let i = 0; i < count; i++) {
      const y = 1 - 2 * (i + .5) / count, r = Math.sqrt(1 - y * y), angle = i * 2.399963;
      const x = Math.cos(angle) * r, z = Math.sin(angle) * r;
      this.point(center[0] + x * radius, center[1] + y * radius, center[2] + z * radius, .3 + .65 * Math.max(0, x * -.3 + y * .4 + z * .75));
    }
    return this;
  }
  box(width: number, height: number, depth: number, center: Point = [0, 0, 0]) {
    const [x, y, z] = center, w = width / 2, h = height / 2, d = depth / 2;
    for (const dz of [-d, d]) this.path([[x-w,y-h,z+dz],[x+w,y-h,z+dz],[x+w,y+h,z+dz],[x-w,y+h,z+dz],[x-w,y-h,z+dz]]);
    for (const dx of [-w, w]) for (const dy of [-h, h]) this.line([x+dx,y+dy,z-d],[x+dx,y+dy,z+d]);
    // Sparse surfaces give the silhouette volume while leaving the paper visible.
    for (let i = 0; i < 700; i++) {
      const side = i % 6, u = (this.random() - .5) * 2, v = (this.random() - .5) * 2;
      this.point(x + (side < 2 ? (side ? w : -w) : u*w), y + (side >= 2 && side < 4 ? (side === 2 ? h : -h) : v*h), z + (side >= 4 ? (side === 4 ? d : -d) : (side < 2 ? u : v)*d), .15 + this.random() * .22, .036);
    }
    return this;
  }
  triangle(a: Point, b: Point, c: Point, count = 650) {
    for (let i = 0; i < count; i++) {
      const u = Math.sqrt(this.random()), v = this.random();
      this.point(...a.map((x, j) => x * (1-u) + b[j] * u * (1-v) + c[j] * u * v) as Point, .17 + this.random() * .3, .037);
    }
    return this.path([a, b, c, a], .9);
  }
  geometry() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("aParticle", new THREE.Float32BufferAttribute(this.attributes, 4));
    geometry.computeBoundingSphere();
    return geometry;
  }
}

function star(c: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8 - Math.PI / 2, r = i % 2 ? radius * .25 : i % 4 ? radius * .57 : radius;
    const px = x + Math.cos(angle) * r, py = y + Math.sin(angle) * r;
    if (!i) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath(); c.stroke();
}

/** The canvas is a sampling mask only; it never becomes a rendered card/image plane. */
export function cardParticles(index: number, back: boolean, small: boolean) {
  const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 832;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  if (!c) throw new Error("Particle card sampling unavailable");
  c.strokeStyle = "white"; c.fillStyle = "white"; c.lineWidth = 2.4; c.textAlign = "center";
  c.beginPath(); c.roundRect(13, 13, 486, 806, 22); c.stroke();
  c.lineWidth = 1.5; c.beginPath(); c.roundRect(25, 25, 462, 782, 15); c.stroke();
  for (const x of [45, 467]) for (const y of [47, 785]) star(c, x, y, 9);
  c.beginPath(); c.ellipse(256, 390, 165, 237, 0, 0, Math.PI * 2); c.stroke();
  c.globalAlpha = .5; c.beginPath(); c.ellipse(256, 390, 153, 223, 0, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
  if (back) {
    star(c, 256, 390, 95);
    c.beginPath(); c.arc(256, 390, 51, 0, Math.PI * 2); c.stroke();
    c.font = '23px "IBM Plex Mono", monospace'; c.fillText("W · Y", 256, 564);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; star(c, 256 + Math.cos(a) * 112, 390 + Math.sin(a) * 177, i % 3 ? 4 : 8); }
  } else {
    c.font = '21px "IBM Plex Mono", monospace'; c.fillText(projects[index].number, 256, 93);
    if (index === 0) {
      star(c, 256, 385, 110); c.beginPath(); c.arc(256, 385, 53, 0, Math.PI * 2); c.stroke();
      for (let i = 0; i < 8; i++) star(c, 256 + Math.cos(i*Math.PI/4) * 120, 385 + Math.sin(i*Math.PI/4) * 151, 8);
    } else if (index === 1 || index === 5) {
      c.beginPath(); c.moveTo(116,385); c.bezierCurveTo(206,266,306,266,396,385); c.bezierCurveTo(306,504,206,504,116,385); c.stroke();
      for (const r of [67, 38, 16]) { c.beginPath(); c.arc(256,385,r,0,Math.PI*2); c.stroke(); }
      star(c, 256, 214, 20); star(c, 256, 558, 20);
      if (index === 5) { c.strokeRect(148, 272, 216, 226); c.setLineDash([5,8]); c.beginPath(); c.moveTo(106,385); c.lineTo(406,385); c.stroke(); c.setLineDash([]); }
    } else if (index === 3) {
      c.beginPath(); c.arc(256,385,112,0,Math.PI*2); c.stroke();
      for (const r of [38, 77]) { c.beginPath(); c.ellipse(256,385,r,112,0,0,Math.PI*2); c.stroke(); c.beginPath(); c.ellipse(256,385,112,r,0,0,Math.PI*2); c.stroke(); }
    } else {
      for (const r of [110, 98, 34]) { c.beginPath(); c.arc(256,385,r,0,Math.PI*2); c.stroke(); }
      for (let i = 0; i < 8; i++) {
        const a = i*Math.PI/4; c.beginPath(); c.moveTo(256 + Math.cos(a)*34,385 + Math.sin(a)*34); c.lineTo(256 + Math.cos(a)*97,385 + Math.sin(a)*97); c.stroke();
      }
      if (index === 4) { c.beginPath(); c.moveTo(139,449); c.lineTo(199,410); c.lineTo(239,442); c.lineTo(306,331); c.lineTo(370,303); c.stroke(); }
    }
    c.font = '32px "Manrope Variable", sans-serif'; c.fillText(projects[index].title, 256, 716);
    c.font = '13px "IBM Plex Mono", monospace'; c.fillText(projects[index].arcana, 256, 752);
  }
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height).data, step = small ? 6 : 4;
  const form = new ParticleForm();
  for (let y = 0; y < canvas.height; y += step) for (let x = 0; x < canvas.width; x += step) {
    let weight = 0, sx = 0, sy = 0, strongest = 0;
    for (let dy = 0; dy < step && y+dy < canvas.height; dy++) for (let dx = 0; dx < step && x+dx < canvas.width; dx++) {
      const alpha = pixels[((y+dy)*canvas.width+x+dx)*4+3] / 255;
      weight += alpha; sx += (x+dx)*alpha; sy += (y+dy)*alpha; strongest = Math.max(strongest, alpha);
    }
    if (weight < .2) continue;
    form.point((sx/weight/canvas.width-.5)*2.3, (.5-sy/weight/canvas.height)*3.72, back ? -.043 : .043, strongest * (back ? .74 : 1), small ? .06 : .044, back ? -1 : 1);
  }
  return form.geometry();
}

export function knotParticles(small: boolean) {
  const form = new ParticleForm(), count = small ? 300 : 480;
  const point = (t: number) => new THREE.Vector3((2+Math.cos(3*t))*Math.cos(2*t)*.43, (2+Math.cos(3*t))*Math.sin(2*t)*.43, Math.sin(3*t)*.43);
  const up = new THREE.Vector3(0,0,1), normal = new THREE.Vector3(), binormal = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const t = i/count*Math.PI*2, p = point(t), tangent = point(t+.001).sub(p).normalize();
    normal.crossVectors(tangent, up).normalize(); binormal.crossVectors(tangent,normal).normalize();
    for (let j = 0; j < 7; j++) {
      const angle = j/7*Math.PI*2, v = p.clone().addScaledVector(normal, Math.cos(angle)*.145).addScaledVector(binormal, Math.sin(angle)*.145);
      form.point(v.x,v.y,v.z,.3+.55*Math.max(0,Math.cos(angle)),.043);
    }
  }
  return form.geometry();
}
