import { Community3D } from "./community";
import { restore } from "./portable";
import { OrdersPage } from "./orders";
import { storage, backup } from "./local-storage";
import { ProductionPage } from "./production-page";
import { ShrinkPage } from "./shrink-page";
import { plans } from "./planner";
import { EngineeringReview } from "./engineering";
import { WiringStudio } from "./wiring";
import { Component } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { FormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
@Component({
  selector: "app-root",
  standalone: true,
  imports: [
    Community3D,
    FormsModule,
    CommonModule,
    WiringStudio,
    EngineeringReview,
    ShrinkPage,
    ProductionPage,
    OrdersPage,
  ],
  templateUrl: "./app.html",
})
class App {
  backup = backup;
  lang = "en";
  menu = false;
  brand = localStorage.getItem("studio-brand") || "LITHIUM BATTERY";
  saveBrand() {
    localStorage.setItem("studio-brand", this.brand);
  }
  async restoreFile(e: Event) {
    const input = e.target as HTMLInputElement;
    try {
      if (input.files?.[0]) await restore(input.files[0]);
    } catch (err) {
      alert(String(err));
    } finally {
      input.value = "";
    }
  }
  share() {
    if (this.custom) {
      alert("Basic links do not support custom voltage settings.");
      return;
    }
    const u = new URL(location.href);
    u.search = "";
    for (const k of ["s", "p", "ah", "chem"] as const)
      u.searchParams.set(k, String(this[k]));
    if (!navigator.clipboard) {
      prompt("Copy design link", u.toString());
      return;
    }
    navigator.clipboard
      .writeText(u.toString())
      .then(() => alert("Design link copied"))
      .catch(() => prompt("Copy design link", u.toString()));
  }
  constructor() {
    const q = new URLSearchParams(location.search);
    if (q.has("s") && q.has("p")) {
      const s = Number(q.get("s")),
        p = Number(q.get("p")),
        ah = Number(q.get("ah"));
      if (
        Number.isInteger(s) &&
        s >= 1 &&
        s <= 72 &&
        Number.isInteger(p) &&
        p >= 1 &&
        p <= 1000 &&
        ah > 0 &&
        Number.isFinite(ah)
      ) {
        this.s = s;
        this.p = p;
        this.ah = ah;
        this.chem = q.get("chem") === "LiIon" ? "LiIon" : "LFP";
        this.tab = "Designer";
      }
    }
  }
  lessons = [
    {
      en: "Series increases voltage; parallel increases capacity.",
      km: "ការតភ្ជាប់ស៊េរីបង្កើនវ៉ុល និងប៉ារ៉ាឡែលបង្កើនសមត្ថភាព។",
    },
    {
      en: "Check the cell datasheet and equipment voltage range before selecting a pack.",
      km: "ពិនិត្យឯកសារបច្ចេកទេសកោសិកា និងជួរវ៉ុលឧបករណ៍ជាមុន។",
    },
    {
      en: "BMS sense labels identify electrical nodes, not physical cell positions.",
      km: "ស្លាកខ្សែ BMS សម្គាល់ចំណុចអគ្គិសនី មិនមែនទីតាំងកោសិកាទេ។",
    },
  ];
  library = [
    { name: "EVE Energy", url: "https://www.evebattery.com/" },
    { name: "Molicel", url: "https://www.molicel.com/" },
    { name: "Samsung SDI", url: "https://www.samsungsdi.com/" },
  ];
  print() {
    window.print();
  }

  packagingDimensions: { w: number; h: number; l: number } | null = null;
  openPackaging(d: { w: number; h: number; l: number }) {
    this.packagingDimensions = d;
    this.navigate("Heat Shrink PVC");
  }
  query = "";
  navQuery = "";
  dark = false;
  voltageChem = "all";
  materialKind = "all";
  minAmps: number | null = null;
  referenceDefaults(key: string): any[][] {
    switch (key) {
      case "voltage":
        return this.series.map((n) =>
          [n, n * 2.5, n * 3.2, n * 3.65, n * 3, n * 3.7, n * 4.2].map(
            (v) => Math.round(v * 100) / 100,
          ),
        );
      case "awg":
        return this.awg;
      case "nickel":
        return this.nickel;
      case "soc":
        return this.soc.map((v, i) => [100 - i * 10, v]);
      default:
        return [];
    }
  }
  referenceCache: Record<string, any[][]> = {};
  refs(key: string): any[][] {
    if (!this.referenceCache[key]) {
      let saved: any = null;
      try {
        saved = JSON.parse(storage.getItem("lithium-pro-ref-" + key) || "null");
      } catch {}
      this.referenceCache[key] = Array.isArray(saved)
        ? saved
        : this.referenceDefaults(key).map((r) => [...r]);
    }
    return this.referenceCache[key];
  }
  refKey = "";
  refIndex = -1;
  refDraft: any[] = [];
  refError = "";
  refFields: Record<string, string[]> = {
    voltage: [
      "Series count",
      "LFP low V",
      "LFP nominal V",
      "LFP full V",
      "Li-ion low V",
      "Li-ion nominal V",
      "Li-ion full V",
    ],
    awg: ["AWG gauge", "Area mm²", "Reference A"],
    nickel: ["Dimensions mm", "Minimum reference A", "Maximum reference A"],
    soc: ["SOC %", "Cell voltage V"],
    catalog: [
      "Category",
      "Manufacturer",
      "Model",
      "Specifications",
      "Source / datasheet",
      "Notes",
    ],
  };
  textField(key: string, i: number) {
    return (
      key === "catalog" || ((key === "awg" || key === "nickel") && i === 0)
    );
  }
  editRef(key: string, index = -1) {
    this.refKey = key;
    this.refIndex = index;
    this.refError = "";
    this.refDraft =
      index < 0
        ? this.refFields[key].map(() => "")
        : [...this.refs(key)[index]];
  }
  saveRef() {
    const k = this.refKey,
      r = this.refDraft.map((v, i) =>
        this.textField(k, i)
          ? String(v ?? "").trim()
          : v === "" || v === null || v === undefined
            ? NaN
            : Number(v),
      );
    const n = r.map((v) => (typeof v === "number" ? v : NaN));
    if (
      r.some((v, i) =>
        this.textField(k, i)
          ? (i === 0 || (k === "catalog" && i === 2)) && !v
          : typeof v !== "number" || !Number.isFinite(v) || v < 0,
      ) ||
      (k === "voltage" &&
        (!Number.isInteger(n[0]) ||
          n[0] < 1 ||
          n[0] > 72 ||
          !(
            n[1] > 0 &&
            n[1] < n[2] &&
            n[2] < n[3] &&
            n[4] > 0 &&
            n[4] < n[5] &&
            n[5] < n[6]
          ))) ||
      (k === "soc" && (n[0] > 100 || n[1] <= 0)) ||
      (k === "awg" && n[1] <= 0) ||
      (k === "nickel" && n[1] > n[2])
    ) {
      this.refError =
        "Check required fields, numeric ranges and voltage/current ordering.";
      return;
    }
    const rows = this.refs(k);
    if (
      k !== "catalog" &&
      rows.some(
        (x, i) =>
          i !== this.refIndex &&
          String(x[0]).toLowerCase() === String(r[0]).toLowerCase(),
      )
    ) {
      this.refError = "This reference already exists.";
      return;
    }
    if (this.refIndex < 0) rows.push(r);
    else rows[this.refIndex] = r;
    this.persist("ref-" + k, rows);
    this.refKey = "";
  }
  deleteRef(k: string, i: number) {
    if (confirm("Delete this reference?")) {
      this.refs(k).splice(i, 1);
      this.persist("ref-" + k, this.refs(k));
      this.refKey = "";
    }
  }
  resetRef(k: string) {
    if (
      confirm("Replace all custom rows in this table with original defaults?")
    ) {
      this.referenceCache[k] = this.referenceDefaults(k).map((r) => [...r]);
      this.persist("ref-" + k, this.refs(k));
      this.refKey = "";
    }
  }
  refRows(k: string) {
    return this.refs(k)
      .map((r, i) => ({ r, i }))
      .filter(
        ({ r }) =>
          (k !== "voltage" ||
            !/^\d+s$/i.test(this.query.trim()) ||
            r[0] === Number(this.query.trim().slice(0, -1))) &&
          this.matches(
            k === "voltage"
              ? [
                  r[0] + "S",
                  ...r.map((v) => (typeof v === "number" ? v.toFixed(2) : v)),
                  ...r,
                  "LiFePO4 Li-ion",
                ]
              : k === "soc"
                ? [r[0] + "%", ...r]
                : r,
          ) &&
          (this.minAmps === null ||
            !["awg", "nickel"].includes(k) ||
            Number(r[r.length - 1]) >= this.minAmps),
      );
  }
  editKey = "";
  editIndex = -1;
  recordDraft: any = {};
  recordError = "";
  recordFields: Record<string, string[]> = {
    projects: ["name", "customer", "cellCost", "bmsCost", "otherCost", "price"],
    inventory: ["item", "qty", "unitCost"],
    customers: ["name", "contact"],
    measurements: ["id", "v", "ah", "ir"],
  };
  recordText(k: string) {
    return ["name", "customer", "item", "contact", "id"].includes(k);
  }
  editRecord(
    key: "projects" | "inventory" | "customers" | "measurements",
    i: number,
  ) {
    this.editKey = key;
    this.editIndex = i;
    this.recordDraft = { ...this[key][i] };
    this.recordError = "";
  }
  saveRecord() {
    const key = this.editKey as
      | "projects"
      | "inventory"
      | "customers"
      | "measurements";
    const r = { ...this.recordDraft };
    for (const f of this.recordFields[key]) {
      if (this.recordText(f)) {
        r[f] = String(r[f] ?? "").trim();
        if (!r[f] && f !== "contact" && f !== "customer") {
          this.recordError = "Required field missing.";
          return;
        }
      } else {
        if (
          r[f] === null ||
          r[f] === "" ||
          !Number.isFinite(Number(r[f])) ||
          Number(r[f]) < 0
        ) {
          this.recordError = "Enter valid nonnegative numbers.";
          return;
        }
        r[f] = Number(r[f]);
      }
    }
    this[key][this.editIndex] = r;
    this.persist(key, this[key]);
    this.editKey = "";
  }
  get visibleTabs() {
    return this.tabs.filter((t) => this.matches([t], this.navQuery));
  }
  matches(values: unknown[], query = this.query) {
    return query
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .every((t) => values.map(String).join(" ").toLowerCase().includes(t));
  }
  navigate(t: string) {
    this.tab = t;
    this.menu = false;
    this.query = "";
    this.refKey = "";
    this.editKey = "";
    window.scrollTo(0, 0);
  }
  get voltageRows() {
    const exact = this.query.trim().match(/^(\d+)s$/i);
    return this.series.filter(
      (n) =>
        (!exact || n === Number(exact[1])) &&
        this.matches([
          n + "S",
          n,
          ...(this.voltageChem === "ion"
            ? []
            : [
                "LFP LiFePO4",
                ...[2.5, 3.2, 3.65].map((v) => (n * v).toFixed(2)),
              ]),
          ...(this.voltageChem === "lfp"
            ? []
            : ["Li-ion", ...[3, 3.7, 4.2].map((v) => (n * v).toFixed(2))]),
        ]),
    );
  }
  get socRows() {
    return this.soc
      .map((v, i) => ({ v, percent: 100 - i * 10 }))
      .filter((r) => this.matches([r.percent + "%", r.v]));
  }
  materialRows(rows: (string | number)[][]) {
    return rows.filter(
      (r) =>
        this.matches(r) &&
        (this.minAmps === null || Number(r[r.length - 1]) >= this.minAmps),
    );
  }
  filtered(rows: any[]) {
    return rows
      .map((x, i) => ({ x, i }))
      .filter((r) => this.matches(Object.values(r.x)));
  }
  tab = "Start here";
  tabs = [
    "Learning center",
    "WebGL Studio",
    "Community settings",
    "Datasheet library",
    "Start here",
    "Designer",
    "3D Studio",
    "Engineering review",
    "Smart selector",
    "Projects",
    "Inventory",
    "Customers",
    "Cell matching",
    "Voltage tables",
    "Materials",
    "Diagnostics",
    "Component catalog",
    "Heat Shrink PVC",
    "Insulation paper",
    "Cell holders",
    "Insulation tape",
    "Battery enclosures",
    "Product labels",
    "Quality control",
    "Production orders",
  ];
  chem = "LFP";
  custom = false;
  customNom = 3.2;
  customLow = 2.5;
  customHigh = 3.65;
  hours = 4;
  stock = 1000;
  get cellNom() {
    return this.custom ? this.customNom : this.chem === "LFP" ? 3.2 : 3.7;
  }
  get cellLow() {
    return this.custom ? this.customLow : this.chem === "LFP" ? 2.5 : 3;
  }
  get cellHigh() {
    return this.custom ? this.customHigh : this.chem === "LFP" ? 3.65 : 4.2;
  }
  get voltageValid() {
    return (
      [this.cellLow, this.cellNom, this.cellHigh].every(
        (v) => Number.isFinite(v) && v > 0,
      ) &&
      this.cellLow < this.cellNom &&
      this.cellNom < this.cellHigh
    );
  }
  get suggestions() {
    return plans({
      nominal: this.cellNom,
      low: this.cellLow,
      high: this.cellHigh,
      ah: this.ah,
      rating: this.rating,
      watts: this.watts,
      hours: this.hours,
      efficiency: this.eff,
      usable: this.usable,
      target: this.targetV,
      min: this.minV,
      max: this.maxV,
      stock: this.stock,
    });
  }
  example() {
    this.chem = "LFP";
    this.custom = false;
    this.ah = 15;
    this.rating = 10;
    this.watts = 100;
    this.hours = 4;
    this.targetV = 48;
    this.minV = 37.5;
    this.maxV = 54.75;
    this.stock = 100;
    this.eff = 90;
    this.usable = 80;
  }
  s = 4;
  p = 2;
  ah = 15;
  watts = 100;
  eff = 90;
  usable = 80;
  rating = 10;
  target = 30;
  original = 15;
  measured = 12;
  remaining = 8;
  amps = 5;
  series = Array.from({ length: 72 }, (_, i) => i + 1);
  awg = [
    ["30", 0.05, 0.8],
    ["28", 0.08, 1.4],
    ["26", 0.13, 2.2],
    ["24", 0.2, 3.5],
    ["22", 0.33, 7],
    ["20", 0.52, 11],
    ["18", 0.82, 16],
    ["16", 1.31, 22],
    ["14", 2.08, 32],
    ["12", 3.31, 41],
    ["10", 5.26, 55],
    ["8", 8.37, 73],
    ["6", 13.3, 101],
    ["4", 21.2, 135],
    ["2", 33.6, 181],
    ["1", 42.4, 211],
    ["1/0", 53.5, 245],
    ["2/0", 67.4, 283],
    ["3/0", 85, 328],
    ["4/0", 107.2, 380],
  ];
  nickel = [
    ["0.10 × 6", 5, 8],
    ["0.10 × 8", 8, 10],
    ["0.15 × 8", 10, 15],
    ["0.15 × 10", 15, 20],
    ["0.20 × 8", 18, 25],
    ["0.20 × 10", 25, 35],
    ["0.20 × 12", 35, 45],
    ["0.20 × 15", 45, 60],
  ];
  soc = [3.65, 3.4, 3.35, 3.33, 3.3, 3.28, 3.25, 3.2, 3.1, 2.9, 2.5];
  get valid() {
    return (
      this.voltageValid &&
      Number.isInteger(this.s) &&
      this.s >= 1 &&
      this.s <= 72 &&
      Number.isInteger(this.p) &&
      this.p >= 1 &&
      this.p <= 1000 &&
      [this.ah, this.watts, this.eff, this.usable, this.rating].every(
        (v) => Number.isFinite(v) && v > 0,
      ) &&
      this.eff <= 100 &&
      this.usable <= 100
    );
  }
  get nom() {
    return this.s * this.cellNom;
  }
  get full() {
    return this.s * this.cellHigh;
  }
  get low() {
    return this.s * this.cellLow;
  }
  get energy() {
    return this.nom * this.p * this.ah;
  }
  get current() {
    return this.watts / ((this.low * this.eff) / 100);
  }
  get groups() {
    return this.series.slice(0, this.valid ? this.s : 0);
  }
  math = Math;
  angle = 35;
  tilt = 55;
  explode = 0;
  spin = false;
  shape = "cylinder";
  name = "";
  customer = "";
  cellCost = 0;
  bmsCost = 0;
  otherCost = 0;
  price = 0;
  targetV = 12;
  minV = 10;
  maxV = 15;
  targetWh = 100;
  item = "";
  qty = 0;
  unitCost = 0;
  contact = "";
  cellId = "";
  cellV = 3.2;
  cellAh = 15;
  cellIR = 0;
  projects: any[] = this.read("projects");
  inventory: any[] = this.read("inventory");
  customers: any[] = this.read("customers");
  measurements: any[] = this.read("measurements");
  storageError = "";
  read(key: string): any[] {
    try {
      const v = JSON.parse(storage.getItem("lithium-pro-" + key) || "[]");
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }
  persist(key: string, rows: any[]) {
    try {
      storage.setItem("lithium-pro-" + key, JSON.stringify(rows));
      this.storageError = "";
    } catch {
      this.storageError = "Unable to save locally; export your data.";
    }
  }
  get cost() {
    return this.s * this.p * this.cellCost + this.bmsCost + this.otherCost;
  }
  get candidates() {
    if (
      ![this.targetV, this.minV, this.maxV, this.targetWh, this.ah].every(
        (x) => Number.isFinite(x) && x > 0,
      ) ||
      this.minV >= this.maxV
    )
      return [];
    if (!this.voltageValid) return [];
    const n = this.cellNom;
    const low = this.cellLow;
    const high = this.cellHigh;
    return this.series
      .filter((s) => s * low >= this.minV && s * high <= this.maxV)
      .map((s) => ({
        s,
        p: Math.ceil(this.targetWh / (s * n * this.ah)),
        v: s * n,
      }))
      .filter((x) => x.p <= 1000)
      .sort(
        (a, b) => Math.abs(a.v - this.targetV) - Math.abs(b.v - this.targetV),
      );
  }
  get cells() {
    if (!this.valid) return [];
    return Array.from(
      { length: Math.min(this.s, 24) * Math.min(this.p, 12) },
      (_, i) => ({
        x: Math.floor(i / Math.min(this.p, 12)),
        y: i % Math.min(this.p, 12),
      }),
    );
  }
  projectIndex = -1;
  saveProject() {
    if (!this.valid || !this.name.trim()) return;
    const record = {
      name: this.name,
      customer: this.customer,
      chem: this.chem,
      custom: this.custom,
      customNom: this.customNom,
      customLow: this.customLow,
      customHigh: this.customHigh,
      s: this.s,
      p: this.p,
      ah: this.ah,
      watts: this.watts,
      eff: this.eff,
      usable: this.usable,
      rating: this.rating,
      cellCost: this.cellCost,
      bmsCost: this.bmsCost,
      otherCost: this.otherCost,
      price: this.price,
      date: new Date().toISOString(),
    };
    if (this.projectIndex >= 0) this.projects[this.projectIndex] = record;
    else this.projects.push(record);
    this.projectIndex = -1;
    this.persist("projects", this.projects);
  }
  openProject(x: any) {
    this.projectIndex = this.projects.indexOf(x);
    this.custom = false;
    for (const k of [
      "name",
      "customer",
      "chem",
      "custom",
      "customNom",
      "customLow",
      "customHigh",
      "s",
      "p",
      "ah",
      "watts",
      "eff",
      "usable",
      "rating",
      "cellCost",
      "bmsCost",
      "otherCost",
      "price",
    ] as const) {
      if (x[k] !== undefined) (this as any)[k] = x[k];
    }
    this.tab = "Designer";
  }
  add(key: string) {
    if (
      key === "inventory" &&
      this.item.trim() &&
      Number.isFinite(this.qty) &&
      this.qty >= 0 &&
      Number.isFinite(this.unitCost) &&
      this.unitCost >= 0
    ) {
      this.inventory.push({
        item: this.item,
        qty: this.qty,
        unitCost: this.unitCost,
      });
      this.item = "";
      this.persist(key, this.inventory);
    }
    if (key === "customers" && this.customer.trim()) {
      this.customers.push({ name: this.customer, contact: this.contact });
      this.persist(key, this.customers);
    }
    if (
      key === "measurements" &&
      this.cellId.trim() &&
      [this.cellV, this.cellAh, this.cellIR].every(
        (x) => Number.isFinite(x) && x >= 0,
      )
    ) {
      this.measurements.push({
        id: this.cellId,
        v: this.cellV,
        ah: this.cellAh,
        ir: this.cellIR,
      });
      this.persist(key, this.measurements);
    }
  }
  remove(
    key: "projects" | "inventory" | "customers" | "measurements",
    i: number,
  ) {
    if (!confirm("Delete this record?")) return;
    this[key].splice(i, 1);
    if (key === "projects") this.projectIndex = -1;
    this.persist(key, this[key]);
    this.editKey = "";
  }
  exportData() {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            projects: this.projects,
            inventory: this.inventory,
            customers: this.customers,
            measurements: this.measurements,
            references: Object.fromEntries(
              Object.keys(this.refFields).map((k) => [k, this.refs(k)]),
            ),
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lithium-workshop.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  size() {
    if (this.target > 0 && this.ah > 0)
      this.p = Math.ceil(this.target / this.ah);
  }
  ratio(a: number, b: number) {
    return Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b > 0
      ? a / b
      : null;
  }
}
bootstrapApplication(App).catch(console.error);

if ("serviceWorker" in navigator && !["4200"].includes(location.port))
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("./sw.js").catch(console.warn),
  );
