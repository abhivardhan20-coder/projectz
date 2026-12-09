import type { AssetDefinition, Vec3 } from './types';
import * as A from './appliances';
import * as P from './props';
import * as C from './connections';
import { LaundryKit, ResourceManager } from './core';
const d=(id:string,name:string,subtitle:string,category:AssetDefinition['category'],dimensions:Vec3,build:AssetDefinition['build'],description:string,materialSlots:AssetDefinition['materialSlots']):AssetDefinition=>({id,name,subtitle,category,dimensions,build,description,materialSlots,version:1,variants:['reference','graphite','clay']});
export const definitions:AssetDefinition[]=[
  d('LU_Washer_FrontLoad','Washing machine','Front load · 60 cm','appliance',[.60,.65,.85],A.buildWasher,'A hollow stainless drum, glazed hinged door, compartmented detergent drawer and service hatch. Separate hot, cold, drain and power connections.',['enamel','brushed','rubber','glass','charcoal']),
  d('LU_Dryer_ElectricVented','Electric dryer','Vented · 60 cm','appliance',[.60,.65,.85],A.buildDryer,'A matching electric vented dryer with a hollow drum, removable lint cassette, rear exhaust collar and independent power lead.',['enamel','brushed','rubber','glass','charcoal']),
  d('LU_UtilitySink','Utility sink','Stainless steel','furniture',[.65,.55,1.18],P.buildSink,'A deep open basin, rolled rim, gooseneck faucet and supporting frame. Rim at 0.90 m; faucet top at 1.18 m.',['brushed','chrome','pvc']),
  d('LU_UtilityShelf','Utility shelf','Five adjustable decks','furniture',[1.2,.35,1.8],P.buildShelf,'Five formed shelf decks, slotted uprights and rear cross bracing. Every deck exposes a reusable placement surface.',['shelf','steel']),
  d('LU_DetergentBottle','Detergent bottle','Molded handle · 28 cm','accessory',[.14,.09,.28],P.buildBottle,'Muted teal molded plastic with a true handle opening, recessed generic label and separate dosing cap.',['teal','label','cream']),
  d('LU_LaundryBasket','Laundry basket','Perforated · 60 cm','accessory',[.60,.40,.30],P.buildBasket,'A tapered open basket with connected perforated walls, a continuous reinforced rim and handle openings.',['cream']),
  d('LU_RefillBottle','Refill bottle','Small bottle','accessory',[.075,.065,.205],P.buildRefillBottle,'A compact refill variant sharing the family’s neck, cap and material language.',['teal','cream']),
  d('LU_PumpDispenser','Pump dispenser','Reusable pump top','accessory',[.075,.065,.225],P.buildPumpBottle,'A compact dispenser with a separate pump stem, top and spout.',['teal','cream']),
  d('LU_FoldedTowel','Folded towel','Layered fabric','accessory',[.42,.27,.065],P.buildTowel,'Soft folded volumes with restrained weave and a readable folded edge.',['towel','towelTeal']),
  d('LU_TowelStack','Towel stack','Three seeded layers','accessory',[.44,.29,.195],P.buildTowelStack,'A configurable stack of one to five towels with deterministic, bounded placement offsets.',['towel','towelTeal']),
  d('LU_NestedBaskets','Nested baskets','Three identical baskets','accessory',[.60,.40,.48],P.buildNestedBaskets,'Identical basket geometry at identical scale, offset vertically for simplified rigid nesting.',['cream']),
  d('LU_WasherSupplyBox','Washer supply box','Hot + cold valves','connection',[.30,.09,.26],C.buildSupplyBox,'A wall-mounted recessed utility box, brass fittings and independent hot/cold valve markers.',['pvc','brass','hot','cold']),
  d('LU_DrainStandpipe','Drain standpipe','Trap + receiving guide','connection',[.16618,.112,.57707],C.buildStandpipe,'A receiving standpipe and visible trap. The drain hose enters through a supported hook.',['pvc','rubber']),
  d('LU_PowerOutlet','Power outlet','Visual connector','connection',[.09,.0169,.145],C.buildPowerOutlet,'A generic visual power connection with a detachable lead socket.',['pvc','charcoal']),
  d('LU_ExhaustSleeve','Exhaust sleeve','100 mm visual duct','connection',[.161,.1105,.161],C.buildExhaustSleeve,'A stainless wall flange, open sleeve and clamp-compatible exhaust connector.',['brushed','steel']),
  d('LU_SinkSupplyValves','Sink supply valves','Hot + cold stubs','connection',[.222,.073,.058],C.buildSinkValves,'Independent brass supply stubs with hot and cold compatibility tags.',['brass','hot','cold']),
  d('LU_WallDrainConnector','Wall drain connector','Open pipe flange','connection',[.09,.10,.09],C.buildDrainConnector,'A wall drain receiver with an open, thick-walled pipe mouth.',['pvc']),
  d('LU_DuctClamp','Duct clamp','Removable steel band','connection',[.10703,.019,.107],C.buildClamp,'A steel clamp band sized for the 100 mm exhaust family.',['steel']),
  d('LU_BraidedSupplyHose','Braided supply hose','Flexible water connection','connection',[.56998,.03518,.06770],C.buildSupplyHose,'A routed flexible water hose with brass threaded end fittings.',['brushed','brass']),
  d('LU_CorrugatedDrainHose','Washer drain hose','Flexible corrugated','connection',[.553,.034,.15818],C.buildDrainHose,'A narrower flexible drain route with readable corrugation and open collars.',['rubber']),
  d('LU_ExhaustDuct','Dryer exhaust duct','Semi-rigid · Ø 100 mm','connection',[.57644,.12314,.14522],C.buildExhaustDuct,'A hollow semi-rigid exhaust route with economical helical detail.',['brushed','steel']),
  d('LU_PowerLead','Power lead','Detachable visual lead','connection',[.58273,.03173,.06897],C.buildPowerLead,'A smooth power cable with aligned connector ends.',['rubber']),
  d('LU_RigidPipe','Rigid pipe','Thick-walled plumbing','connection',[.44268,.038,.28182],C.buildRigidPipe,'A reusable rigid plumbing route with hollow ends.',['pvc']),
];
export const primaryIds=definitions.slice(0,6).map(d=>d.id);
export const createLaundryKit=(options:{resources?:ResourceManager;seed?:number}={})=>new LaundryKit(definitions,options.seed??42,options.resources);
export { ResourceManager };
