# tire-size-calc

Tire size geometry with zero dependencies: diameter, sidewall, revolutions per km, rim-width range (ETRTO), equivalent sizes when changing rim (±3 % rule), speedometer error, and inch ↔ metric conversion.

Powers the free calculator at **[Pneu pro Meu Carro](https://pneupromeucarro.com.br/calculadora)** (Brazilian tire price comparator).

```bash
npm i tire-size-calc
```

```ts
import { parseDim, geometry, alternatives, diameterDelta, realSpeed, inchToMetric } from "tire-size-calc";

const a = parseDim("185/65 R15")!;
geometry(a);                 // { sidewall: 120.25, diameter: 621.5, circumference: 1952.5, revsPerKm: 512.2 }
alternatives(a, 3, 16);      // sizes in rim 16 within ±3 % diameter, sorted by |Δ|
diameterDelta(a, parseDim("195/55 R16")!);   // -0.1 (%)
realSpeed(a, parseDim("205/50 R16")!, 100);  // 100.5 km/h shown as 100
inchToMetric(31, 10.5, 15);  // { exact: { width: 266.7, aspect: 76.7 }, options: [265/75 R15 (-1.1 %), 265/80 R15 (+2.2 %)] }
```

## API

| function | returns |
|---|---|
| `parseDim("205/55R16")` | `{ width, aspect, rim }` or `null` |
| `geometry(dim)` | sidewall, diameter, circumference (mm), revsPerKm |
| `rimWidths(dim)` | `{ min, max, ideal }` rim width in inches (ETRTO factors) |
| `alternatives(dim, tol = 3, rim?)` | equivalent sizes with `delta` (%) |
| `diameterDelta(a, b)` | diameter change in % |
| `realSpeed(a, b, shown)` | true speed when the speedometer shows `shown` |
| `inchToMetric(od, width, rim)` | two nearest metric sizes |
| `metricToInch(dim)` | `{ od, width }` in inches |
| `label(dim)` / `slugOf(dim)` | `"185/65 R15"` / `"185-65-r15"` |

Validated against ETRTO tables (23 test cases) in the main project. MIT.
