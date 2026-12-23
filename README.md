# manufacturing-line-of-balance-calculator

A single-page web app that calculates a manufacturing line of balance (LOB).
Open `index.html` in a browser; it has no build step and no dependencies
beyond Google Fonts.

- **Results grid:** the bill of materials runs down the left, time buckets
  across to the right. Each cell is the cumulative (or per-bucket) quantity
  of a part that must be finished to meet the contract line's delivery
  schedule, offset by cumulative lead time.
- **Customer master:** contracts and sales orders pick their customer from it.
- **Table maintenance page:** the table editors (edit, upload, copy CSV,
  purge) and the field reference are on their own page, `index.html#tables`,
  linked from the main page and linking to the data model below. The tables
  appear in load order, with a contents list at the top; `#tables/routing`,
  `#tables/item-master` and so on open a table directly.
- **Routing:** operations per make part with work center, setup hours and
  run hours per unit.
- **Work center load:** hours per work center and time bucket against
  capacity, from the routings (or run hours per unit on parts without one).
- **Work center master:** make parts name a primary work center and work
  orders name their work center (capacity recorded for reference only).
- **Vendor master:** buy parts name a primary vendor and purchase orders
  name their vendor.
- **Sales orders:** firm customer orders, one row per line. A line against a
  contract line adds to that line's deliveries; a line with no contract is
  standalone demand, viewed under "Sales orders (no contract)".
- **Supply rule:** strict make-to-order (default) fills a contract line only
  from its reserved contract stock and pegged orders; shared after own also
  uses free on-hand stock and unpegged orders. Orders are used in due-date
  sequence.
- **Supply coverage colors:** blue = stock, green = order promised in time,
  yellow = order promised late, purple = order with no promise date,
  red = no supply.
- **Classic LOB views:** objective chart, program (set-back) chart and
  progress chart with the stepped line of balance, for one contract line.
- **Progress chart:** actual (from inventory transactions) versus the line of
  balance at a chosen status date.
- **Calendar dates:** buckets are days, ISO weeks or months from a horizon
  start date.
- **Shop calendar:** working weekdays and holidays. Manufacturing lead time
  counts working days; purchasing lead time counts calendar days unless set
  to working days.
- **Each table** can be uploaded from CSV, tab-delimited text or Excel,
  copied out as CSV, and purged. Headers are matched ignoring case, spaces
  and punctuation; see the field reference at the bottom of the page.

How the calculation works, step by step: [docs/lob-algorithm.md](docs/lob-algorithm.md) (also as a PDF,
[docs/lob-algorithm.pdf](docs/lob-algorithm.pdf); rebuild it with
`node tools/build-pdf.js` whenever the markdown changes).

SAP equivalents of every table and field: [docs/sap-mapping.md](docs/sap-mapping.md).

Release notes: [CHANGELOG.md](CHANGELOG.md).

Tables: Customer master, Vendor master, Work center master, Routing, Contracts, Contract lines, Delivery schedule, Sales orders, Shop calendar,
Item master, Contract stock, Bill of materials, Purchase and work orders, Inventory
transactions.

Data is sample data, edited in the page and saved only in your browser
(localStorage).

## Data model

Keep this diagram, the load sequence and the table sections up to date
whenever a table or a link between tables changes. The SAP table and field for
each column are in [docs/sap-mapping.md](docs/sap-mapping.md).

Contents:

- [Entity-relationship diagram](#entity-relationship-diagram)
- [Table load sequence](#table-load-sequence)
- [Tables](#tables)
  1. [Customer master](#1-customer-master) — `CUSTOMER_MASTER`
  2. [Vendor master](#2-vendor-master) — `VENDOR_MASTER`
  3. [Work center master](#3-work-center-master) — `WORK_CENTER_MASTER`
  4. [Shop calendar holidays](#4-shop-calendar-holidays) — `SHOP_CALENDAR`, `HOLIDAYS`
  5. [Item master](#5-item-master) — `ITEM_MASTER`
  6. [Routing](#6-routing) — `ROUTING`
  7. [Bill of materials](#7-bill-of-materials) — `BILL_OF_MATERIALS`
  8. [Contracts](#8-contracts) — `CONTRACTS`
  9. [Contract lines](#9-contract-lines) — `CONTRACT_LINES`
  10. [Delivery schedule](#10-delivery-schedule) — `DELIVERY_SCHEDULE`
  11. [Sales orders](#11-sales-orders) — `SALES_ORDERS`
  12. [Contract stock](#12-contract-stock) — `CONTRACT_STOCK`
  13. [Purchase and work orders](#13-purchase-and-work-orders) — `PURCHASE_AND_WORK_ORDERS`
  14. [Inventory transactions](#14-inventory-transactions) — `INVENTORY_TRANSACTIONS`

### Entity-relationship diagram

Each entity name matches a table section below.

```mermaid
erDiagram
    CUSTOMER_MASTER ||--o{ CONTRACTS : "buys under"
    VENDOR_MASTER |o--o{ ITEM_MASTER : "primary vendor of (buy parts)"
    WORK_CENTER_MASTER |o--o{ ITEM_MASTER : "primary work center of (make parts)"
    WORK_CENTER_MASTER |o--o{ PURCHASE_AND_WORK_ORDERS : "runs (work orders)"
    ITEM_MASTER ||--o{ ROUTING : "made by operations (make parts)"
    WORK_CENTER_MASTER |o--o{ ROUTING : "runs operation"
    VENDOR_MASTER |o--o{ PURCHASE_AND_WORK_ORDERS : "supplies (purchase orders)"
    CUSTOMER_MASTER ||--o{ SALES_ORDERS : places
    CONTRACTS ||--o{ CONTRACT_LINES : contains
    ITEM_MASTER ||--o{ CONTRACT_LINES : "ordered as end item"
    CONTRACT_LINES ||--o{ DELIVERY_SCHEDULE : "delivered by"
    CONTRACT_LINES |o--o{ SALES_ORDERS : "released by (optional)"
    ITEM_MASTER ||--o{ SALES_ORDERS : "ordered as"
    ITEM_MASTER ||--o{ BILL_OF_MATERIALS : "parent of"
    ITEM_MASTER ||--o{ BILL_OF_MATERIALS : "component in"
    CONTRACT_LINES ||--o{ CONTRACT_STOCK : "reserves"
    ITEM_MASTER ||--o{ CONTRACT_STOCK : "stocked as"
    ITEM_MASTER ||--o{ PURCHASE_AND_WORK_ORDERS : "supplied by"
    CONTRACT_LINES |o--o{ PURCHASE_AND_WORK_ORDERS : "pegged to (optional)"
    ITEM_MASTER ||--o{ INVENTORY_TRANSACTIONS : "moved by"
    SHOP_CALENDAR ||--o{ HOLIDAYS : has

    CUSTOMER_MASTER {
        string customer_no PK
        string name
        string city
        string country
    }
    VENDOR_MASTER {
        string vendor_no PK
        string name
        string city
        string country
    }
    WORK_CENTER_MASTER {
        string work_center PK
        string description
        string department
        number capacity_hours_per_day
    }
    CONTRACTS {
        string contract_no PK
        string description
        string customer_no FK
    }
    CONTRACT_LINES {
        string contract_no PK,FK
        string line_no PK
        string part_no FK
        number order_qty
        number unit_price
    }
    DELIVERY_SCHEDULE {
        string contract_no PK,FK
        string line_no PK,FK
        number delivery_no PK
        date delivery_date
        number quantity
    }
    SALES_ORDERS {
        string so_no PK
        string line_no PK
        string customer_no FK
        string part_no FK
        number quantity
        date delivery_date
        string contract_no FK "optional"
        string contract_line_no FK "optional"
    }
    ITEM_MASTER {
        string part_no PK
        string description
        string make_buy "Make or Buy"
        number lead_time "working days (make) or calendar days (buy)"
        number on_hand "free stock"
        string primary_vendor_no FK "buy parts, optional"
        string work_center FK "make parts, optional"
        number run_hours_per_unit "make parts"
    }
    ROUTING {
        string part_no PK,FK
        string operation_no PK
        string description
        string work_center FK
        number setup_hours
        number run_hours_per_unit
    }
    BILL_OF_MATERIALS {
        string parent_part_no PK,FK
        string component_part_no PK,FK
        number qty_per
    }
    CONTRACT_STOCK {
        string contract_no PK,FK
        string line_no PK,FK
        string part_no PK,FK "must be in the line's BOM"
        number reserved_qty
    }
    PURCHASE_AND_WORK_ORDERS {
        string order_no PK
        string order_type "PO or WO"
        string part_no FK
        string vendor_no FK "purchase orders, optional"
        string work_center FK "work orders, optional"
        number quantity
        date due_date
        date promise_date "blank = none"
        string pegged_contract_no FK "optional"
        string pegged_line_no FK "optional"
    }
    INVENTORY_TRANSACTIONS {
        string transaction_no
        date transaction_date
        string part_no FK
        string transaction_type "PO Receipt, WO Completion, Shipment, Scrap"
        number quantity
        string reference
    }
    SHOP_CALENDAR {
        string calendar_code PK
        string working_weekdays
        boolean purchasing_lt_in_working_days
    }
    HOLIDAYS {
        date date PK
        string description
    }
```

### Table load sequence

Upload tables in this order, so every row finds the rows it refers to.
Copy CSV writes the same headers that Upload file reads.

| # | Table | Depends on |
|---|---|---|
| 1 | Customer master | — |
| 2 | Vendor master | — |
| 3 | Work center master | — |
| 4 | Shop calendar holidays | — (working weekdays are set on the page) |
| 5 | Item master | Vendor master (primary vendor), Work center master (primary work center) |
| 6 | Routing | Item master, Work center master |
| 7 | Bill of materials | Item master |
| 8 | Contracts | Customer master |
| 9 | Contract lines | Contracts, Item master |
| 10 | Delivery schedule | Contract lines |
| 11 | Sales orders | Customer master, Item master, Contract lines (optional) |
| 12 | Contract stock | Contract lines, Item master, Bill of materials |
| 13 | Purchase and work orders | Item master, Vendor master, Work center master, Contract lines and Bill of materials (for pegging) |
| 14 | Inventory transactions | Item master |

Purging a table also clears what depends on it: purging the item master
clears routings, contract lines, BOM rows, sales orders, contract stock, orders and
transactions; purging contracts clears their lines and deliveries; purging
customers leaves contracts and sales orders with no customer; purging
vendors leaves parts and purchase orders with no vendor; purging work
centers leaves parts, routing operations and work orders with no work
center.

### Tables

One section per table, in load order. Columns are the headers that Upload
file reads and Copy CSV writes.

#### 1. Customer master

One row per customer. ERD entity: `CUSTOMER_MASTER`.

- **Key:** Customer No.
- **Columns:** Customer No., Name, City, Country
- **Refers to:** —
- **Used by:** Contracts, Sales orders

[↑ Back to contents](#data-model)

#### 2. Vendor master

One row per supplier. ERD entity: `VENDOR_MASTER`.

- **Key:** Vendor No.
- **Columns:** Vendor No., Name, City, Country
- **Refers to:** —
- **Used by:** Item master (buy parts), Purchase orders

[↑ Back to contents](#data-model)

#### 3. Work center master

One row per work center, with its capacity. ERD entity: `WORK_CENTER_MASTER`.

- **Key:** Work Center
- **Columns:** Work Center, Description, Department, Capacity (h/day)
- **Refers to:** —
- **Used by:** Item master (make parts), Routing, Work orders
- **Notes:** Capacity feeds the work center load only; the line of balance assumes unlimited capacity.

[↑ Back to contents](#data-model)

#### 4. Shop calendar holidays

Non-working dates. Working weekdays and the calendar code are set on the page. ERD entity: `SHOP_CALENDAR`, `HOLIDAYS`.

- **Key:** Date
- **Columns:** Date, Description
- **Refers to:** —
- **Used by:** Lead-time offsets of make parts, work center capacity

[↑ Back to contents](#data-model)

#### 5. Item master

One row per part, made or bought. ERD entity: `ITEM_MASTER`.

- **Key:** Part No.
- **Columns:** Part No., Description, Make/Buy, Lead Time, On Hand, Primary Vendor No., Work Center, Run Hrs/Unit
- **Refers to:** Vendor master, Work center master
- **Used by:** Every other part-level table
- **Notes:** Lead time is in working days for make parts and calendar days for buy parts. On hand is free stock. Run Hrs/Unit is used only for make parts without a routing.

[↑ Back to contents](#data-model)

#### 6. Routing

The operations that make each make part. ERD entity: `ROUTING`.

- **Key:** Part No. + Operation No.
- **Columns:** Part No., Operation No., Description, Work Center, Setup Hrs, Run Hrs/Unit
- **Refers to:** Item master, Work center master
- **Used by:** Work center load
- **Notes:** Make parts only. Setup is charged once per work order.

[↑ Back to contents](#data-model)

#### 7. Bill of materials

One row per parent part and component. ERD entity: `BILL_OF_MATERIALS`.

- **Key:** Parent Part No. + Component Part No.
- **Columns:** Parent Part No., Component Part No., Qty Per
- **Refers to:** Item master
- **Used by:** Requirement explosion, Contract stock and order pegging
- **Notes:** Qty per one parent. Loops are refused.

[↑ Back to contents](#data-model)

#### 8. Contracts

One row per customer contract. ERD entity: `CONTRACTS`.

- **Key:** Contract No.
- **Columns:** Contract No., Description, Customer No., Customer Name, Contract Value
- **Refers to:** Customer master
- **Used by:** Contract lines
- **Notes:** Contract value is calculated from the lines. A new customer number with a name is added to the customer master.

[↑ Back to contents](#data-model)

#### 9. Contract lines

The end items sold on each contract. ERD entity: `CONTRACT_LINES`.

- **Key:** Contract No. + Line No.
- **Columns:** Contract No., Line No., Part No., Order Qty, Unit Price, Extended Price
- **Refers to:** Contracts, Item master
- **Used by:** Delivery schedule, Sales orders, Contract stock, Order pegging
- **Notes:** Extended price = order qty × unit price.

[↑ Back to contents](#data-model)

#### 10. Delivery schedule

Dated delivery quantities for each contract line; this is the demand the line of balance is built from. ERD entity: `DELIVERY_SCHEDULE`.

- **Key:** Contract No. + Line No. + Delivery No.
- **Columns:** Contract No., Line No., Delivery No., Delivery Date, Quantity
- **Refers to:** Contract lines
- **Used by:** Line of balance
- **Notes:** Without a delivery number, deliveries on the same line and date add together.

[↑ Back to contents](#data-model)

#### 11. Sales orders

Customer orders, either against a contract line (added to its delivery schedule) or standalone. ERD entity: `SALES_ORDERS`.

- **Key:** SO No. + Line No.
- **Columns:** SO No., Line No., Customer No., Customer Name, Part No., Quantity, Delivery Date, Contract No., Contract Line No.
- **Refers to:** Customer master, Item master, Contract lines (optional)
- **Used by:** Line of balance
- **Notes:** Blank contract = standalone demand, which uses free stock and unpegged orders.

[↑ Back to contents](#data-model)

#### 12. Contract stock

On-hand stock reserved for one contract line. ERD entity: `CONTRACT_STOCK`.

- **Key:** Contract No. + Line No. + Part No.
- **Columns:** Contract No., Line No., Part No., Reserved Qty
- **Refers to:** Contract lines, Item master, Bill of materials
- **Used by:** Supply allocation (used first)
- **Notes:** The part must be in the line's bill of materials.

[↑ Back to contents](#data-model)

#### 13. Purchase and work orders

Open supply: purchase orders for buy parts, work orders for make parts. ERD entity: `PURCHASE_AND_WORK_ORDERS`.

- **Key:** Order No.
- **Columns:** Order No., Order Type, Part No., Vendor No., Vendor Name, Work Center, Quantity, Due Date, Promise Date, Pegged Contract No., Pegged Line No.
- **Refers to:** Item master, Vendor master, Work center master, Contract lines and Bill of materials (pegging)
- **Used by:** Supply allocation, Work center load
- **Notes:** Order type is PO or WO. Under strict make-to-order a contract line uses only orders pegged to it; unpegged orders serve standalone sales orders (and every line under shared after own).

[↑ Back to contents](#data-model)

#### 14. Inventory transactions

Receipts, completions, shipments and scrap. ERD entity: `INVENTORY_TRANSACTIONS`.

- **Key:** Transaction No.
- **Columns:** Transaction No., Transaction Date, Part No., Transaction Type, Quantity, Reference
- **Refers to:** Item master
- **Used by:** Actuals (progress against the line)
- **Notes:** Types: PO Receipt, WO Completion, Shipment, Scrap. Scrap subtracts; a negative quantity reverses one.

[↑ Back to contents](#data-model)
