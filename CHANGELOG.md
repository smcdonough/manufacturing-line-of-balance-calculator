# Changelog

## v1.0.0 — Dec 23, 2026

First release of the manufacturing line of balance calculator: a single-page web app (`index.html`, no build step) that turns contract delivery schedules into the cumulative quantity of every part needed by each date, checks it against stock, orders and actual progress, and shows the assembly down the left and time buckets across the top.

### Planning
- **Line of balance grid** by contract and contract line, cumulative or per-bucket, in day, week or month buckets on calendar dates.
- **Shop calendar:** working weekdays and holidays; make-part lead times count working days, buy-part lead times calendar days.
- **Supply allocation** in due-date sequence, with a **supply rule** toggle: strict make-to-order (default; a contract line uses only its reserved contract stock and pegged orders) or shared after own (also free stock and unpegged orders).
- **Supply colors:** stock, in time, late, no promise date, no supply.
- **Cell detail pop-up** listing the deliveries behind each quantity and the stock and orders covering them.
- **Progress against the line** at a status date, plus the **classic LOB views**: objective, program and progress charts with the line of balance.
- **Work center load** against capacity, from routings (setup and run hours per operation) or run hours per unit.

### Data
- 14 tables, each with edit, Upload file (CSV, tab-delimited or Excel), Copy CSV and Purge: customer, vendor and work center masters, shop calendar holidays, item master, routing, bill of materials, contracts, contract lines, delivery schedule, sales orders, contract stock, purchase and work orders, inventory transactions.
- Industry-standard table and field names; tables are kept on a separate **table maintenance page** (`index.html#tables`) in load order.
- Sample data for a hydraulic pump program; edits are saved in the browser, with undo, and older saved data is migrated.

### Documentation
- [README](README.md): features, ERD with per-table sections, and the table load sequence.
- [Algorithm](docs/lob-algorithm.md) ([PDF](docs/lob-algorithm.pdf)): how the calculation works, step by step.
- [SAP mapping](docs/sap-mapping.md): the SAP table and field for every table and column.
