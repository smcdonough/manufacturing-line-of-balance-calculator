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
