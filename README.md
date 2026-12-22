# manufacturing-line-of-balance-calculator

A single-page web app that calculates a manufacturing line of balance (LOB).
Open `index.html` in a browser; it has no build step and no dependencies
beyond Google Fonts.

- **Results grid:** the bill of materials runs down the left, time buckets
  across to the right. Each cell is the cumulative (or per-bucket) quantity
  of a part that must be finished to meet the contract line's delivery
  schedule, offset by cumulative lead time.
- **Customer master:** contracts and sales orders pick their customer from it.
- **Sales orders:** firm customer orders, one row per line. A line against a
  contract line adds to that line's deliveries; a line with no contract is
  standalone demand, viewed under "Sales orders (no contract)".
- **Supply coverage colors:** each requirement is filled from stock reserved
  for its contract line (contract stock) first, then free on-hand stock, then
  orders pegged to its line, then unpegged orders, each in due-date sequence: blue = stock, green = order promised in time,
  yellow = order promised late, purple = order with no promise date,
  red = no supply.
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

Tables: Customer master, Contracts, Contract lines, Delivery schedule, Sales orders, Shop calendar,
Item master, Contract stock, Bill of materials, Purchase and work orders, Inventory
transactions.

Data is sample data, edited in the page and saved only in your browser
(localStorage).

## Data model

Keep this diagram and the load sequence up to date whenever a table or a
link between tables changes.

```mermaid
erDiagram
    CUSTOMER_MASTER ||--o{ CONTRACTS : "buys under"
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
| 2 | Shop calendar holidays | — (working weekdays are set on the page) |
| 3 | Item master | — |
| 4 | Bill of materials | Item master |
| 5 | Contracts | Customer master |
| 6 | Contract lines | Contracts, Item master |
| 7 | Delivery schedule | Contract lines |
| 8 | Sales orders | Customer master, Item master, Contract lines (optional) |
| 9 | Contract stock | Contract lines, Item master, Bill of materials |
| 10 | Purchase and work orders | Item master, Contract lines and Bill of materials (for pegging) |
| 11 | Inventory transactions | Item master |

Purging a table also clears what depends on it: purging the item master
clears contract lines, BOM rows, sales orders, contract stock, orders and
transactions; purging contracts clears their lines and deliveries; purging
customers leaves contracts and sales orders with no customer.
