var e=`import type { AddedLabel } from "@/model/annotations/added-labels";\r
import type { Measurer } from "@/model/annotations/measurers-generator";\r
import type { Route } from "@/model/economy/routes-generator";\r
import type { Biome } from "@/model/physical/biomes-generator";\r
import type { Feature } from "@/model/physical/features-generator";\r
import type { Ice } from "@/model/physical/ice-generator";\r
import type { ReliefIcon } from "@/model/physical/relief-generator";\r
import type { River } from "@/model/physical/river-generator";\r
import type { Burg } from "@/model/political/burgs-generator";\r
import type { Province } from "@/model/political/provinces-generator";\r
import type { State } from "@/model/political/states-generator";\r
import type { Zone } from "@/model/political/zones-generator";\r
import type { Culture } from "@/model/society/cultures-generator";\r
import type { Religion } from "@/model/society/religions-generator";\r
import type { MapEvent } from "@/model/story/events";\r
import type { Marker } from "@/model/story/markers-generator";\r
import type { Deal, Market } from "@/types/economy";\r
import type { Journey } from "./journey";\r
import type { Legend } from "./legend";\r
\r
export type TypedArray = Uint8Array | Uint16Array | Uint32Array | Int8Array | Int16Array | Float32Array | Float64Array;\r
\r
export interface PackedGraph {\r
  cells: {\r
    i: number[]; // cell indices\r
    c: number[][]; // neighboring cells\r
    v: number[][]; // neighboring vertices\r
    p: [number, number][]; // cell polygon points\r
    b: boolean[]; // cell is on border\r
    h: TypedArray; // cell heights\r
    t: TypedArray; // cell terrain types\r
    r: TypedArray; // river id passing through cell\r
    f: TypedArray; // feature id occupying cell\r
    fl: TypedArray; // flux presence in cell\r
    s: TypedArray; // cell suitability\r
    pop: TypedArray; // cell population\r
    conf: TypedArray; // cell water confidence\r
    haven: TypedArray; // cell is a haven\r
    g: number[]; // cell ground type\r
    culture: TypedArray; // cell culture id\r
    biome: TypedArray; // cell biome id\r
    harbor: TypedArray; // cell harbour presence\r
    burg: TypedArray; // cell burg id\r
    religion: TypedArray; // cell religion id\r
    state: TypedArray; // cell state id\r
    area: TypedArray; // cell area\r
    province: TypedArray; // cell province id\r
    good: Uint16Array; // cell good id\r
    market: Uint16Array; // cell market id\r
    prosperity: Uint8Array; // cell rural prosperity %, 0 if none\r
    development: Uint8Array; // technological development, 1–100; 0 where nobody lives\r
    routes: Record<number, Record<number, number>>;\r
  };\r
  vertices: {\r
    i: number[]; // vertex indices\r
    c: [number, number, number][]; // neighboring cells\r
    v: number[][]; // neighboring vertices\r
    x: number[]; // x coordinates\r
    y: number[]; // y coordinates\r
    p: [number, number][]; // vertex points\r
  };\r
  rivers: River[];\r
  relief: ReliefIcon[];\r
  biomes: Biome[];\r
  features: Feature[];\r
  burgs: Burg[];\r
  states: State[];\r
  cultures: Culture[];\r
  routes: Route[];\r
  religions: Religion[];\r
  zones: Zone[];\r
  markers: Marker[];\r
  events: MapEvent[];\r
  ice: Ice[];\r
  provinces: Province[];\r
  markets: Market[];\r
  deals: Deal[];\r
  measurers: Measurer[];\r
  addedLabels: AddedLabel[];\r
  journeys: Journey[];\r
  legends: Legend[];\r
}\r
`;export{e as default};