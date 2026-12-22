# Mapping to SAP tables and fields

Last updated Dec 22, 2026. This file maps each table and field in
`index.html` to the SAP ECC 6.0 / SAP S/4HANA table and field that holds
the same data. Update it in the same commit whenever a table or field is
added or renamed.

The calculator uses standard industry names; uploads read the headers in
the [field reference](../README.md#tables), not SAP field names. Use this
mapping to build an extract from SAP (for example with SQVI, SE16N, a CDS
view or a query) whose columns are renamed to the calculator's headers.

**Notation:** `TABLE-FIELD`. Where SAP keeps the value in more than one
place, the usual source is listed first. "Derived" means SAP has no
stored field and the value is calculated.

**S/4HANA notes:**

- Customers and vendors are maintained as business partners (`BUT000`),
  but `KNA1` and `LFA1` are still filled and are the simplest source.
- Material documents are stored in `MATDOC`; `MKPF`/`MSEG` and `MSKA`
  remain as compatibility views.

## Contents

1. [Customer master](#1-customer-master)
2. [Vendor master](#2-vendor-master)
3. [Work center master](#3-work-center-master)
4. [Shop calendar and holidays](#4-shop-calendar-and-holidays)
5. [Item master](#5-item-master)
6. [Routing](#6-routing)
7. [Bill of materials](#7-bill-of-materials)
8. [Contracts](#8-contracts)
9. [Contract lines](#9-contract-lines)
10. [Delivery schedule](#10-delivery-schedule)
11. [Sales orders](#11-sales-orders)
12. [Contract stock](#12-contract-stock)
13. [Purchase and work orders](#13-purchase-and-work-orders)
14. [Inventory transactions](#14-inventory-transactions)
15. [Concepts](#15-concepts)

## 1. Customer master

SAP: customer general data, `KNA1` (transaction XD03, or BP in S/4HANA).

| Calculator field | SAP field | SAP description | Notes |
|---|---|---|---|
| Customer No. | `KNA1-KUNNR` | Customer number | Key |
| Name | `KNA1-NAME1` | Name 1 | |
| City | `KNA1-ORT01` | City | Add `KNA1-REGIO` (region) for "Rockford, IL" style values |
| Country | `KNA1-LAND1` | Country key | |

## 2. Vendor master

SAP: vendor general data, `LFA1` (XK03, or BP in S/4HANA).

| Calculator field | SAP field | SAP description | Notes |
|---|---|---|---|
| Vendor No. | `LFA1-LIFNR` | Vendor (supplier) number | Key |
| Name | `LFA1-NAME1` | Name 1 | |
| City | `LFA1-ORT01` | City | Add `LFA1-REGIO` for region |
| Country | `LFA1-LAND1` | Country key | |

## 3. Work center master

SAP: work center header `CRHD`, texts `CRTX`, capacity `KAKO` (CR03).

| Calculator field | SAP field | SAP description | Notes |
|---|---|---|---|
| Work Center | `CRHD-ARBPL` | Work center | Key together with `CRHD-WERKS` (plant); internal ID is `CRHD-OBJID` |
| Description | `CRTX-KTEXT` | Work center short text | Join on `OBJTY`/`OBJID`, language `SPRAS` |
| Department | `CRHD-VERAN` | Person responsible for the work center | Or the cost center, `CRCO-KOSTL` |
| Capacity (h/day) | Derived from `KAKO` | Capacity header | (`KAKO-ENDZT` − `KAKO-BEGZT` − `KAKO-PAUSE`) × `KAKO-NGRAD`/100 × `KAKO-AZNOR`; link through `CRCA` (work center to capacity) |

## 4. Shop calendar and holidays

SAP: factory calendar `TFACD`, holiday calendar `THOC`, public holidays
`THOL` with texts in `THOLT` (SCAL). The plant's calendar is `T001W-FABKL`.

| Calculator field | SAP field | SAP description | Notes |
|---|---|---|---|
| Calendar code (on the page) | `TFACD-IDENT` | Factory calendar ID | |
| Working weekdays (on the page) | `TFACD-MOTAG` … `TFACD-SOTAG` | Monday … Sunday is a workday | |
| Holiday Date | Derived from `THOL` | Public holiday rule | `THOL` stores rules (fixed date, Easter-based, weekday-based); `TFACS` holds the resulting working-day pattern per year. Easiest: list the non-working days from `TFACS` or function `DATE_CONVERT_TO_FACTORYDATE` |
| Description | `THOLT` | Public holiday texts | By holiday ID and language |

## 5. Item master

SAP: material master `MARA` (general), `MAKT` (texts), `MARC` (plant),
`MARD` (storage location stock) (MM03).

| Calculator field | SAP field | SAP description | Notes |
|---|---|---|---|
| Part No. | `MARA-MATNR` | Material number | Key, with `MARC-WERKS` for plant data |
| Description | `MAKT-MAKTX` | Material description | Language `MAKT-SPRAS` |
| Make/Buy | `MARC-BESKZ` | Procurement type | `E` in-house = Make, `F` external = Buy (`X` both: choose one) |
| Lead Time (make) | `MARC-DZEIT` | In-house production time | Working days, as in the calculator |
| Lead Time (buy) | `MARC-PLIFZ` | Planned delivery time | Calendar days, as in the calculator; add `MARC-WEBAZ` (GR processing time) if wanted |
| On Hand | `MARD-LABST` | Unrestricted-use stock | Sum over the plant's storage locations. Excludes sales order stock, which goes to Contract stock |
| Primary Vendor No. | `EORD-LIFNR` where `EORD-FLIFN` = X | Source list: fixed vendor | Or the purchasing info record `EINA-LIFNR` |
| Work Center | `PLPO-ARBID` of the first operation | Routing operation work center | SAP has no work center on the material; take it from the routing (resolve `ARBID` to `CRHD-ARBPL`) |
| Run Hrs/Unit | Derived from `PLPO` | Standard values | Sum of the run standard values per base quantity; see Routing. Only needed for parts without a routing |

## 6. Routing

SAP: material-to-routing link `MAPL`, routing header `PLKO`, operations
`PLPO` (CA03). Link `MAPL` → `PLAS` (sequence/operation assignment) →
`PLPO`.

| Calculator field | SAP field | SAP description | Notes |
|---|---|---|---|
| Part No. | `MAPL-MATNR` | Material | With `MAPL-WERKS`, task list group `MAPL-PLNNR` and counter `MAPL-PLNAL` |
| Operation No. | `PLPO-VORNR` | Operation number | Key with Part No. |
| Description | `PLPO-LTXA1` | Operation short text | |
| Work Center | `PLPO-ARBID` → `CRHD-ARBPL` | Work center (object ID) | |
| Setup Hrs | `PLPO-VGW01` | Standard value 1 | Setup in most standard value keys (`PLPO-VGE01` = unit; convert minutes to hours) |
| Run Hrs/Unit | `PLPO-VGW02` / `PLPO-BMSCH` | Standard value 2 per base quantity | Machine time in most keys; add `PLPO-VGW03` (labor) if the work center is labor-bound. Check the standard value key `CRHD-VGWTS` |

## 7. Bill of materials

SAP: material-to-BOM link `MAST`, BOM header `STKO`, items `STPO` (CS03).

| Calculator field | SAP field | SAP description | Notes |
|---|---|---|---|
| Parent Part No. | `MAST-MATNR` | Material | With `MAST-WERKS`, BOM `MAST-STLNR`, usage `MAST-STLAN` (1 = production) |
| Component Part No. | `STPO-IDNRK` | BOM component | |
| Qty Per | `STPO-MENGE` / `STKO-BMENG` | Component quantity per base quantity | The calculator's quantity is per one parent |

## 8. Contracts

SAP: sales document header `VBAK` with document category `VBTYP` = `G`
(contract), for example type `WK1` value contract or `CQ` quantity
contract (VA43). For dated deliveries, see the note under Delivery
schedule.

| Calculator field | SAP field | SAP description | Notes |
|---|---|---|---|
| Contract No. | `VBAK-VBELN` | Sales document | Key |
| Description | `VBAK-BSTNK` | Customer purchase order number | SAP has no header description field; the customer reference or a header text (`STXH`, text ID per document type) is used |
| Customer No. | `VBAK-KUNNR` | Sold-to party | Also `VBPA-KUNNR` with `PARVW` = `AG` |
| Customer Name | `KNA1-NAME1` | Name 1 | Via the customer number |
| Contract Value | `VBAK-NETWR` | Net value | Calculated in the calculator from the lines, as in SAP |

## 9. Contract lines

SAP: sales document items `VBAP`.

| Calculator field | SAP field | SAP description | Notes |
|---|---|---|---|
| Contract No. | `VBAP-VBELN` | Sales document | |
| Line No. | `VBAP-POSNR` | Item | Key with Contract No. |
| Part No. | `VBAP-MATNR` | Material | |
| Order Qty | `VBAP-ZMENG` | Target quantity | Contracts carry a target quantity; on a sales order or scheduling agreement use `VBAP-KWMENG` |
| Unit Price | `VBAP-NETPR` | Net price | Per `VBAP-KPEIN` (pricing unit) |
| Extended Price | `VBAP-NETWR` | Net value of the item | |

## 10. Delivery schedule

SAP: schedule lines `VBEP`. A plain contract (`VBTYP` = `G`) has no
schedule lines: dated deliveries come from release orders referencing it,
or the contract is set up as a scheduling agreement (`VBTYP` = `E`,
VA33) whose schedule lines are the delivery schedule. Extract from
whichever the business uses.

| Calculator field | SAP field | SAP description | Notes |
|---|---|---|---|
| Contract No. | `VBEP-VBELN` | Sales document | |
| Line No. | `VBEP-POSNR` | Item | |
| Delivery No. | `VBEP-ETENR` | Schedule line number | |
| Delivery Date | `VBEP-EDATU` | Schedule line date | Requested delivery date; the confirmed date is the same field on the confirmed line |
| Quantity | `VBEP-WMENG` | Order quantity in sales units | Confirmed quantity is `VBEP-BMENG` |

## 11. Sales orders

SAP: sales order header `VBAK` (`VBTYP` = `C`, type `OR`), items `VBAP`,
schedule lines `VBEP` (VA03).

| Calculator field | SAP field | SAP description | Notes |
|---|---|---|---|
| SO No. | `VBAK-VBELN` | Sales document | |
| Line No. | `VBAP-POSNR` | Item | Key with SO No. |
| Customer No. | `VBAK-KUNNR` | Sold-to party | |
| Customer Name | `KNA1-NAME1` | Name 1 | |
| Part No. | `VBAP-MATNR` | Material | |
| Quantity | `VBAP-KWMENG` | Cumulative order quantity | |
| Delivery Date | `VBEP-EDATU` | Schedule line date | First schedule line; or `VBAK-VDATU` (requested delivery date) |
| Contract No. | `VBAP-VGBEL` | Reference document | Filled when the order is a release against a contract |
| Contract Line No. | `VBAP-VGPOS` | Reference item | |

## 12. Contract stock

SAP: sales order stock, special stock type `E` (make-to-order), table
`MSKA` (MMBE, MB25). Defense and project-based shops may hold it as
project stock instead: special stock `Q`, table `MSPR`, keyed by WBS
element.

| Calculator field | SAP field | SAP description | Notes |
|---|---|---|---|
| Contract No. | `MSKA-VBELN` | Sales document | |
| Line No. | `MSKA-POSNR` | Sales document item | |
| Part No. | `MSKA-MATNR` | Material | |
| Reserved Qty | `MSKA-KALAB` | Unrestricted-use sales order stock | Sum over storage locations and batches |

## 13. Purchase and work orders

SAP: purchase orders `EKKO`/`EKPO`/`EKET` (ME23N); production orders
`AUFK`/`AFKO`/`AFPO` (CO03). Extract the two separately and combine them.

| Calculator field | Purchase order (PO) | Work order (WO) | Notes |
|---|---|---|---|
| Order No. | `EKPO-EBELN` + `EKPO-EBELP` | `AFPO-AUFNR` | A PO line is one calculator order; join number and item, e.g. `4500012345/10` |
| Order Type | `EKKO-BSTYP` = `F` → PO | `AUFK-AUTYP` = `10` → WO | Order type `AUFK-AUART` (e.g. `PP01`) if more detail is wanted |
| Part No. | `EKPO-MATNR` | `AFPO-MATNR` | |
| Vendor No. | `EKKO-LIFNR` | — | |
| Vendor Name | `LFA1-NAME1` | — | |
| Work Center | — | `AFVC-ARBID` → `CRHD-ARBPL` | Of the order's first (or bottleneck) operation; join `AFKO-AUFPL` = `AFVC-AUFPL` |
| Quantity | `EKET-MENGE` − `EKET-WEMNG` | `AFPO-PSMNG` − `AFPO-WEMNG` | Open quantity: ordered minus received / delivered |
| Due Date | `EKET-EINDT` | `AFKO-GLTRP` | Delivery date of the schedule line / basic finish date |
| Promise Date | `EKES-EINDT` | `AFKO-GLTRS` | Vendor confirmation (order acknowledgment or shipping notification) / scheduled finish date |
| Pegged Contract No. | `EKKN-VBELN` | `AFPO-KDAUF` | Account assignment category `EKPO-KNTTP` = `E` (sales order); for project stock, `EKKN-PS_PSP_PNR` / `AFPO-PROJN` |
| Pegged Line No. | `EKKN-VBELP` | `AFPO-KDPOS` | |

Exclude deleted lines (`EKPO-LOEKZ`), lines with the delivery-completed
flag (`EKPO-ELIKZ`) and orders that are technically complete or closed
(`JEST` status `TECO`/`CLSD`).

## 14. Inventory transactions

SAP: material documents `MATDOC` (S/4HANA) or `MKPF`/`MSEG` (ECC)
(MB51).

| Calculator field | SAP field | SAP description | Notes |
|---|---|---|---|
| Transaction No. | `MSEG-MBLNR` + `MSEG-ZEILE` | Material document and item | Add `MSEG-MJAHR` (year) to make it unique |
| Transaction Date | `MKPF-BUDAT` | Posting date | `MATDOC-BUDAT` in S/4HANA |
| Part No. | `MSEG-MATNR` | Material | |
| Transaction Type | `MSEG-BWART` | Movement type | See below |
| Quantity | `MSEG-MENGE` | Quantity | Make reversals negative (`MSEG-SHKZG` and the reversal movement types) |
| Reference | `MSEG-EBELN` / `MSEG-AUFNR` / `MSEG-KDAUF` | Purchase order / order / sales order | Or `MKPF-XBLNR` (reference document) |

| Calculator transaction type | SAP movement type | Reversal |
|---|---|---|
| PO Receipt | `101` with `MSEG-EBELN` filled | `102` |
| WO Completion | `101` with `MSEG-AUFNR` filled | `102` |
| Shipment | `601` (goods issue for delivery) | `602` |
| Scrap | `551` (scrapping) | `552` |

## 15. Concepts

| Calculator concept | SAP equivalent |
|---|---|
| Strict make-to-order supply rule | Individual customer requirements: planning strategy 20 (make-to-order), MRP planning segment per sales order item (strategy group `MARC-STRGR`) |
| Shared after own supply rule | Individual requirements first, then net requirements stock and unpegged orders, as a planner would cover a shortage by stock transfer (movement type `412 E`) |
| Pegging | MRP pegged requirements (MD09) and account assignment to the sales order item |
| Lead-time offset of the BOM | MRP lead-time scheduling with in-house production time and planned delivery time |
| Grid colors and status | No direct equivalent; compare the stock/requirements list (MD04) exception messages |
| Work center load | Capacity evaluation (CM01) |
| Status date | The key date of the analysis |
