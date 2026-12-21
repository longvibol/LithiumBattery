import {
  Component,
  Input,
  AfterViewInit,
  OnDestroy,
  OnChanges,
  ViewChild,
  ElementRef,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { topology, terminalGroups, bLabel } from "./topology";
@Component({
  selector: "community-3d",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `<section>
    <h2>WebGL pack preview</h2>
    <p>
      Drag to orbit, scroll or pinch to zoom. Conceptual geometry; use the
      existing wiring studio for detailed BMS routing.
    </p>
    <div class="presets">
      <button (click)="spin = !spin">{{ spin ? "Pause" : "Rotate" }}</button
      ><button (click)="reset()">Reset camera</button
      ><button (click)="strips = !strips; rebuild()">Toggle strips</button
      ><button (click)="wires = !wires; rebuild()">Toggle sense wires</button>
    </div>
    <p>{{ error }}</p>
    <div #host class="webgl-host"></div>
    <p>
      Green: cells · silver: same-node links · red: conceptual BMS sense wires.
      B− is node zero.
    </p>
  </section>`,
})
export class Community3D implements AfterViewInit, OnDestroy, OnChanges {
  @Input() s = 4;
  @Input() p = 2;
  @ViewChild("host") host!: ElementRef<HTMLDivElement>;
  spin = false;
  strips = true;
  wires = true;
  error = "";
  private renderer?: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000);
  private controls?: OrbitControls;
  private group = new THREE.Group();
  private observer?: ResizeObserver;
  private frame = 0;
  ngAfterViewInit() {
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true });
      this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      this.host.nativeElement.appendChild(this.renderer.domElement);
      this.scene.background = new THREE.Color(0x142735);
      this.scene.add(
        this.group,
        new THREE.HemisphereLight(0xffffff, 0x445566, 2),
      );
      const light = new THREE.DirectionalLight(0xffffff, 3);
      light.position.set(10, 20, 15);
      this.scene.add(light);
      this.controls = new OrbitControls(this.camera, this.renderer.domElement);
      this.observer = new ResizeObserver(() => {
        const el = this.host.nativeElement;
        this.renderer!.setSize(el.clientWidth, el.clientHeight);
        this.camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
        this.camera.updateProjectionMatrix();
      });
      this.observer.observe(this.host.nativeElement);
      this.rebuild();
      this.reset();
      const loop = () => {
        this.frame = requestAnimationFrame(loop);
        this.controls!.autoRotate = this.spin;
        this.controls!.update();
        this.renderer!.render(this.scene, this.camera);
      };
      loop();
    } catch {
      this.error = "WebGL unavailable. Use the original 3D Studio.";
    }
  }
  ngOnChanges() {
    if (this.renderer) {
      this.rebuild();
      this.reset();
    }
  }
  reset() {
    const size = Math.max(8, Math.sqrt(this.s * this.p) * 3);
    this.camera.position.set(size, size, size);
    this.controls?.target.set(0, 0, 0);
    this.controls?.update();
  }
  private clear() {
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
      if (o instanceof THREE.Sprite) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    this.group.clear();
  }
  rebuild() {
    if (!this.renderer) return;
    this.clear();
    const cells = topology(this.s, this.p, Math.min(8, this.s));
    if (!cells.length) {
      this.error = "Preview supports up to 384 cells.";
      return;
    }
    this.error = "";
    const cx =
        (Math.min(...cells.map((c) => c.x)) +
          Math.max(...cells.map((c) => c.x))) /
        2,
      cz =
        (Math.min(...cells.map((c) => c.y)) +
          Math.max(...cells.map((c) => c.y))) /
        2;
    const pos = (c: (typeof cells)[number], y: number) =>
      new THREE.Vector3((c.x - cx) * 1.2, y, (c.y - cz) * 1.2);
    const mesh = (g: THREE.BufferGeometry, color: number, p: THREE.Vector3) => {
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color }));
      m.position.copy(p);
      this.group.add(m);
      return m;
    };
    const link = (
      a: THREE.Vector3,
      b: THREE.Vector3,
      color: number,
      r: number,
    ) => {
      const d = b.clone().sub(a);
      if (d.length() < 0.001) return;
      const m = mesh(
        new THREE.CylinderGeometry(r, r, d.length(), 8),
        color,
        a.clone().add(b).multiplyScalar(0.5),
      );
      m.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        d.normalize(),
      );
    };
    for (const c of cells) {
      mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.6, 24), 0x79b843, pos(c, 0));
      for (const top of [true, false])
        mesh(
          new THREE.CylinderGeometry(0.31, 0.31, 0.09, 20),
          top !== c.flip ? 0xe4e8ed : 0x687681,
          pos(c, top ? 1.35 : -1.35),
        );
    }
    const bx = Math.max(...cells.map((c) => c.x)) - cx + 3;
    mesh(
      new THREE.BoxGeometry(1.5, 0.3, Math.max(3, this.s * 0.18)),
      0x26745c,
      new THREE.Vector3(bx, 0, 0),
    );
    for (const [node, ts] of terminalGroups(cells)) {
      const points = ts.map((t) => pos(t.cell, t.top ? 1.48 : -1.48));
      if (this.strips)
        for (let i = 1; i < points.length; i++)
          link(points[i - 1], points[i], 0xc8d0d7, 0.075);
      if (this.wires) {
        const end = new THREE.Vector3(bx, 0.25, (node - this.s / 2) * 0.18);
        link(points[0], end, 0xe44949, 0.025);
        const canvas = document.createElement("canvas");
        canvas.width = 128;
        canvas.height = 64;
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "white";
        ctx.font = "bold 32px sans-serif";
        ctx.fillText(bLabel(node), 8, 40);
        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: new THREE.CanvasTexture(canvas),
            depthTest: false,
          }),
        );
        sprite.position
          .copy(points[0])
          .add(new THREE.Vector3(0, ts[0].top ? 0.45 : -0.45, 0));
        sprite.scale.set(0.9, 0.45, 1);
        this.group.add(sprite);
      }
    }
  }
  ngOnDestroy() {
    cancelAnimationFrame(this.frame);
    this.observer?.disconnect();
    this.controls?.dispose();
    this.clear();
    this.renderer?.dispose();
  }
}
